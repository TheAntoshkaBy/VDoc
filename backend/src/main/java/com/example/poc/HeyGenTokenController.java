package com.example.poc;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/heygen")
public class HeyGenTokenController {
    private final WebClient http;

    public HeyGenTokenController(@Value("${HEYGEN_API_KEY}") String apiKey) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("HEYGEN_API_KEY is not set");
        }
        log.info("API KEY: " + apiKey);
        this.http = WebClient.builder()
                             .baseUrl("https://api.heygen.com")
                             .defaultHeader("X-Api-Key", apiKey) // важный заголовок для create_token
                             .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                             .build();
    }

    @PostMapping(value = "/token", produces = MediaType.APPLICATION_JSON_VALUE)
    public Mono<Map> createToken() {
        log.info("token creation process");
        return http.post()
                   .uri("/v1/streaming.create_token")
                   .retrieve()
                   .bodyToMono(Map.class);
    }
}
