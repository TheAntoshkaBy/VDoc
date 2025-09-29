package com.example.poc;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

public class HeygenApiClient {
    private final WebClient http;

    public HeygenApiClient(@Value("${HEYGEN_API_KEY:}") String apiKey) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("HEYGEN_API_KEY is not set");
        }
        this.http = WebClient.builder()
                             .baseUrl("https://api.heygen.com") // базовый URL из доки
                             .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                             .build();
    }

    /** Создать сессию (вернёт Map с session_id и прочим) */
    public Mono<Map> createSession(String avatarId, String voiceId) {
        return http.post().uri("/v1/streaming-avatar/sessions")
                   .bodyValue(Map.of("avatar_id", avatarId, "voice_id", voiceId))
                   .retrieve().bodyToMono(Map.class);
    }

    /** Произнести текст в рамках сессии */
    public Mono<Void> say(String sessionId, String text) {
        return http.post().uri("/v1/streaming-avatar/say")
                   .bodyValue(Map.of("session_id", sessionId, "text", text))
                   .retrieve().bodyToMono(Void.class);
    }
}
