package com.elearn.lms.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.boot.availability.ApplicationAvailability;
import org.springframework.boot.availability.ReadinessState;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestController
public class HealthController {
    private final ApplicationAvailability availability;
    public HealthController(ApplicationAvailability availability) { this.availability = availability; }


    @GetMapping("/health")
    public ResponseEntity<?> health() {
        Map<String, Object> body = new HashMap<>();
        boolean ready = availability.getReadinessState() == ReadinessState.ACCEPTING_TRAFFIC;
        body.put("status", ready ? "UP" : "STARTING");
        body.put("LocalDateTime", Instant.now().toString());
        return ResponseEntity.status(ready ? 200 : 503).body(body);
    }
}


