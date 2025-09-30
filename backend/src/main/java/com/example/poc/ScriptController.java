package com.example.poc;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
@RestController
@RequestMapping("/api/script")
public class ScriptController {

    private final AtomicInteger idx = new AtomicInteger(0);

    /** Возвращает следующую строку: { "text": "..." } или 204 No Content, если кончились */
    @GetMapping("/next")
    public ResponseEntity<Map<String, String>> next() {
        log.info("String returned");
        return ResponseEntity.ok(Map.of("text", "Hello it is me!"));
    }
}