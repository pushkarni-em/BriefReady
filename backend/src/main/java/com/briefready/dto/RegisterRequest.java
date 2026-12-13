package com.briefready.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Enter your name.")
        @Size(max = 100, message = "Name must be 100 characters or fewer.")
        String name,
        @NotBlank(message = "Enter your email address.")
        @Email(message = "Enter a valid email address.")
        @Size(max = 254, message = "Email address is too long.")
        String email,
        @NotBlank(message = "Enter a password.")
        @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters.")
        @jakarta.validation.constraints.Pattern(regexp = "(?=.*[A-Za-z])(?=.*\\d).{8,72}", message = "Use at least one letter and one number in your password.")
        String password
) {}
