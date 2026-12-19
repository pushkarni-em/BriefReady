package com.briefready.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.briefready.dto.BriefResponse;
import com.briefready.exception.AiServiceException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Orchestrates one analysis:
 * build prompt, call Gemini, parse JSON, validate it, and calculate complexity.
 */
@Service
public class BriefService {

    private final GeminiClient geminiClient;
    private final PromptBuilder promptBuilder;
    private final BriefValidator validator;
    private final ComplexityCalculator complexityCalculator;
    private final ObjectMapper objectMapper;

    public BriefService(GeminiClient geminiClient,
                        PromptBuilder promptBuilder,
                        BriefValidator validator,
                        ComplexityCalculator complexityCalculator,
                        ObjectMapper objectMapper) {
        this.geminiClient = geminiClient;
        this.promptBuilder = promptBuilder;
        this.validator = validator;
        this.complexityCalculator = complexityCalculator;
        this.objectMapper = objectMapper;
    }

    public BriefResponse analyze(String clientRequest) {
        String json = geminiClient.generateJson(
                promptBuilder.systemPrompt(),
                promptBuilder.userPrompt(clientRequest));

        BriefResponse parsed = parse(json);

        BriefResponse validated = validator.validate(parsed, clientRequest);

        BriefResponse.ComplexityAssessment complexity =
                complexityCalculator.calculate(validated);

        return validated.withComplexity(complexity);
    }

    private BriefResponse parse(String json) {
        try {
            return objectMapper.readValue(stripCodeFence(json), BriefResponse.class);
        } catch (JsonProcessingException ex) {
            throw new AiServiceException(HttpStatus.BAD_GATEWAY,
                    "The AI service returned a response in an unexpected format. Try again.", ex);
        }
    }

    /** Models occasionally wrap JSON in a code fence even when told not to. */
    private static String stripCodeFence(String text) {
        String trimmed = text.strip();

        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            int lastFence = trimmed.lastIndexOf("```");

            if (firstNewline > 0 && lastFence > firstNewline) {
                return trimmed.substring(firstNewline + 1, lastFence).strip();
            }
        }

        return trimmed;
    }
}