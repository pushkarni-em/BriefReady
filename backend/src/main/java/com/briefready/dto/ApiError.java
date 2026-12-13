package com.briefready.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.Map;

/** Error body returned for every failed request. */
@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record ApiError(String message, Map<String, String> fieldErrors) {

    public static ApiError of(String message) {
        return new ApiError(message, Map.of());
    }
}
