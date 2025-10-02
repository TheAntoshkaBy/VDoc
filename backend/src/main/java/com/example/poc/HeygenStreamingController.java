package com.example.poc;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/heygen")
public class HeygenStreamingController {

    private final WebClient heygen;

    public HeygenStreamingController(@Value("${HEYGEN_API_KEY:}") String apiKey) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "HEYGEN_API_KEY is empty");
        }

        this.heygen = WebClient.builder()
                               .baseUrl("https://api.heygen.com")
                               .defaultHeader("X-API-KEY", apiKey)
                               .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                               .build();
    }

    @PostMapping("/session/new")
    public Mono<ResponseEntity<String>> newSession(@RequestBody NewReq req) {
        var body = new java.util.LinkedHashMap<String, Object>();
        body.put("version", "v2");
        body.put("avatar_id", req.avatarId() != null ? req.avatarId() : "Thaddeus_ProfessionalLook2_public");
        if (req.voiceId() != null && !req.voiceId()
                                         .isBlank()) {
            body.put("voice_id", req.voiceId());
        }
        body.put("quality", (req.quality() == null || req.quality()
                                                         .isBlank()) ? "medium" : req.quality());

        return heygen.post()
                     .uri("/v1/streaming.new")
                     .contentType(MediaType.APPLICATION_JSON)
                     .bodyValue(body)
                     .exchangeToMono(res -> res.bodyToMono(String.class)
                                               .map(b -> ResponseEntity.status(res.statusCode())
                                                                       .body(b)));
    }

    @PostMapping("/session/start")
    public Mono<ResponseEntity<String>> start(@RequestBody StartReq req) {
        return heygen.post()
                     .uri("/v1/streaming.start")
                     .contentType(MediaType.APPLICATION_JSON)
                     .bodyValue(Map.of("session_id", req.sessionId()))
                     .exchangeToMono(res -> res.bodyToMono(String.class)
                                               .map(b -> ResponseEntity.status(res.statusCode())
                                                                       .body(b)));
    }

    @PostMapping("/session/task")
    public Mono<ResponseEntity<String>> task(@RequestBody TaskReq req) {
        var body = new java.util.LinkedHashMap<String, Object>();
        body.put("session_id", req.sessionId());
        body.put("text", req.text());
        body.put("task_type", (req.taskType() == null || req.taskType()
                                                            .isBlank()) ? "repeat" : req.taskType());
        return heygen.post()
                     .uri("/v1/streaming.task")
                     .contentType(MediaType.APPLICATION_JSON)
                     .bodyValue(body)
                     .exchangeToMono(res -> res.bodyToMono(String.class)
                                               .map(b -> ResponseEntity.status(res.statusCode())
                                                                       .body(b)));
    }

    @PostMapping("/session/stop")
    public Mono<ResponseEntity<String>> stop(@RequestBody StopReq req) {
        return heygen.post()
                     .uri("/v1/streaming.stop")
                     .contentType(MediaType.APPLICATION_JSON)
                     .bodyValue(Map.of("session_id", req.sessionId()))
                     .exchangeToMono(res -> res.bodyToMono(String.class)
                                               .map(b -> ResponseEntity.status(res.statusCode())
                                                                       .body(b)));
    }

    record NewReq(String avatarId, String voiceId, String quality) {

    }

    record StartReq(String sessionId) {

    }

    record TaskReq(String sessionId, String text, String taskType) {

    }

    record StopReq(String sessionId) {

    }
}