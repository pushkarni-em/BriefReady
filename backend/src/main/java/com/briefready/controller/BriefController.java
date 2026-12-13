package com.briefready.controller;

import com.briefready.dto.AnalyzeRequest;
import com.briefready.dto.BriefResponse;
import com.briefready.service.BriefService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class BriefController {

    private final BriefService briefService;

    public BriefController(BriefService briefService) {
        this.briefService = briefService;
    }

    @PostMapping("/briefs/analyze")
    public BriefResponse analyze(@Valid @RequestBody AnalyzeRequest request) {
        return briefService.analyze(request.clientRequest());
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }
}
