package com.briefready.service;

import com.briefready.config.GeminiProperties;
import com.briefready.exception.AiServiceException;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Thin wrapper around the Gemini generateContent endpoint.
 * This is the only class that talks to Google, and the only place the API key is used.
 */
@Component
public class GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);

    private final GeminiProperties properties;
    private final RestClient restClient;

    public GeminiClient(GeminiProperties properties) {
        this.properties = properties;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        Duration timeout = Duration.ofSeconds(Math.max(properties.timeoutSeconds(), 5));
        factory.setConnectTimeout(timeout);
        factory.setReadTimeout(timeout);

        this.restClient = RestClient.builder()
                .baseUrl(properties.baseUrl())
                .requestFactory(factory)
                .build();
    }

    /**
     * Sends the prompts to Gemini and returns the raw JSON text the model produced.
     *
     * @throws AiServiceException with a user-safe message when the call cannot be completed
     */
    public String generateJson(String systemPrompt, String userPrompt) {
        if (!properties.hasApiKey()) {
            throw new AiServiceException(HttpStatus.SERVICE_UNAVAILABLE,
                    "The AI service is not configured. Set the GEMINI_API_KEY environment variable on the server.");
        }

        Map<String, Object> body = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt))),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", userPrompt)))),
                "generationConfig", Map.of(
                        "temperature", 0.2,
                        "responseMimeType", "application/json")
        );

        JsonNode response;
        try {
            response = restClient.post()
                    .uri("/models/{model}:generateContent", properties.model())
                    .header("x-goog-api-key", properties.apiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException ex) {
            // Log the status only. Never log headers, which carry the API key.
            log.warn("Gemini returned HTTP {}", ex.getStatusCode().value());
            if (ex.getStatusCode().value() == 429) {
                throw new AiServiceException(HttpStatus.TOO_MANY_REQUESTS,
                        "The AI service is busy right now. Wait a moment and try again.", ex);
            }
            throw new AiServiceException(HttpStatus.BAD_GATEWAY,
                    "The AI service could not process this request. Try again in a moment.", ex);
        } catch (ResourceAccessException ex) {
            throw new AiServiceException(HttpStatus.GATEWAY_TIMEOUT,
                    "The AI service took too long to respond. Try again, or shorten the message.", ex);
        }

        return extractText(response);
    }

    private String extractText(JsonNode response) {
        if (response == null) {
            throw new AiServiceException(HttpStatus.BAD_GATEWAY, "The AI service returned an empty response.");
        }

        String blockReason = response.path("promptFeedback").path("blockReason").asText("");
        if (!blockReason.isEmpty()) {
            throw new AiServiceException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "The AI service declined to analyze this message. Edit it and try again.");
        }

        JsonNode candidate = response.path("candidates").path(0);
        String finishReason = candidate.path("finishReason").asText("");
        if ("MAX_TOKENS".equals(finishReason)) {
            throw new AiServiceException(HttpStatus.BAD_GATEWAY,
                    "The analysis was cut off. Try a shorter client message.");
        }

        String text = candidate.path("content").path("parts").path(0).path("text").asText("");
        if (text.isBlank()) {
            throw new AiServiceException(HttpStatus.BAD_GATEWAY, "The AI service returned no analysis.");
        }
        return text;
    }
}
