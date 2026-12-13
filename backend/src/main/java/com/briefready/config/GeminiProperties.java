package com.briefready.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Settings for the Gemini API. Bound from the "gemini.*" properties.
 * The API key is read from the GEMINI_API_KEY environment variable.
 */
@ConfigurationProperties(prefix = "gemini")
public record GeminiProperties(String apiKey, String model, String baseUrl, int timeoutSeconds) {

    public boolean hasApiKey() {
        return apiKey != null && !apiKey.isBlank();
    }
}
