package com.example.poc;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ClickController {
    private static final Logger log = LoggerFactory.getLogger(ClickController.class);
    @GetMapping("/click")
    public ResponseEntity<String> click() {
        log.info("нажатие произошло");
        return ResponseEntity.ok("нажатие принято");
    }
}
