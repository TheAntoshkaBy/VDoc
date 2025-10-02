package com.example.poc;

import jakarta.servlet.AsyncEvent;
import jakarta.servlet.AsyncListener;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingRequestWrapper;
import org.springframework.web.util.ContentCachingResponseWrapper;

@Component
public class LoggingFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(LoggingFilter.class);

    private static final int MAX_BODY_CHARS = 2000;
    private static final Set<String> BINARY_PREFIXES = Set.of("image/", "video/", "audio/");
    private static final Set<String> BINARY_EXACT = Set.of("application/octet-stream", "application/pdf");
    private static final Pattern SENSITIVE = Pattern.compile(
        "(?i)(password|pass|token|secret|authorization|api[_-]?key)");

    @Override
    protected boolean shouldNotFilterAsyncDispatch() { // не логируем второй раз на async-dispatch
        return true;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
        throws ServletException, IOException {

        ContentCachingRequestWrapper req = request instanceof ContentCachingRequestWrapper
            ? (ContentCachingRequestWrapper) request
            : new ContentCachingRequestWrapper(request);
        ContentCachingResponseWrapper res = response instanceof ContentCachingResponseWrapper
            ? (ContentCachingResponseWrapper) response
            : new ContentCachingResponseWrapper(response);

        long start = System.currentTimeMillis();
        chain.doFilter(req, res);

        if (request.isAsyncStarted()) {
            request.getAsyncContext()
                   .addListener(new AsyncListener() {
                       @Override
                       public void onComplete(AsyncEvent event) {
                           try {
                               logOnce(req, res, start);
                               res.copyBodyToResponse();
                           } catch (IOException ignored) {
                           }
                       }

                       @Override
                       public void onTimeout(AsyncEvent event) {
                       }

                       @Override
                       public void onError(AsyncEvent event) {
                       }

                       @Override
                       public void onStartAsync(AsyncEvent event) {
                       }
                   });
        } else {
            logOnce(req, res, start);
            res.copyBodyToResponse();
        }
    }

    private void logOnce(ContentCachingRequestWrapper req, ContentCachingResponseWrapper res, long startMs) {
        long duration = System.currentTimeMillis() - startMs;

        String method = req.getMethod();
        String path = req.getRequestURI();

        String reqCt = Optional.ofNullable(req.getContentType())
                               .orElse("");
        String resCt = Optional.ofNullable(res.getContentType())
                               .orElse("");

        String reqBody =
            shouldLogBody(reqCt) ? maskedLimited(string(req.getContentAsByteArray(), req.getCharacterEncoding()))
                : "[binary]";
        String resBody =
            shouldLogBody(resCt) ? maskedLimited(string(res.getContentAsByteArray(), res.getCharacterEncoding()))
                : "[binary]";

        log.info("➡️ REQUEST: method={} path={} body={}",
                 method, path, reqBody);

        log.info("⬅️ RESPONSE: status={} duration={}ms body={}",
                 res.getStatus(), duration, resBody);
    }

    private static boolean shouldLogBody(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return true; // обычно текст
        }
        String ct = contentType.toLowerCase();
        if (BINARY_EXACT.contains(ct)) {
            return false;
        }
        for (String p : BINARY_PREFIXES) {
            if (ct.startsWith(p)) {
                return false;
            }
        }
        return true; // application/json, text/* и т.п.
    }

    private static String string(byte[] bytes, String enc) {
        if (bytes == null || bytes.length == 0) {
            return "";
        }
        Charset cs = (enc != null) ? Charset.forName(enc) : StandardCharsets.UTF_8;
        return new String(bytes, cs);
    }

    private static String maskedLimited(String s) {
        if (s == null) {
            return "";
        }
        // маскируем простые случаи ключ=значение и "key":"value"
        String x = s.replaceAll("(\"?" + SENSITIVE.pattern() + "\"?\\s*:\\s*\")([^\"]*)(\")", "$1***$3")
                    .replaceAll("(" + SENSITIVE.pattern() + "\\s*=\\s*)([^&\\s]+)", "$1***");
        return (x.length() <= MAX_BODY_CHARS) ? x : x.substring(0, MAX_BODY_CHARS) + "...(truncated)";
    }

    private static String clientIp(HttpServletRequest req) {
        String xff = req.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}