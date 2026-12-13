package com.briefready.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Body of POST /api/briefs/analyze. */
public record AnalyzeRequest(
        @NotBlank(message = "Paste the client's message before analyzing.")
        @Size(min = 15, max = 8000,
              message = "The client request must be between 15 and 8000 characters.")
        String clientRequest
) {
}
