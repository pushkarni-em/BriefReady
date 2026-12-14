package com.briefready.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.briefready.dto.AuthUserResponse;
import com.briefready.dto.EmailRequest;
import com.briefready.dto.LoginRequest;
import com.briefready.dto.RegisterRequest;
import com.briefready.dto.ResetPasswordRequest;
import com.briefready.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService service;
    private final AuthenticationManager manager;
    private final SecurityContextRepository contexts;

    public AuthController(
            AuthService service,
            AuthenticationManager manager,
            SecurityContextRepository contexts) {

        this.service = service;
        this.manager = manager;
        this.contexts = contexts;
    }

    // CSRF TOKEN
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken());
    }

    // REGISTER
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> register(
            @Valid @RequestBody RegisterRequest request) {

        service.register(request);

        return Map.of(
                "message",
                "Account created successfully. You can now log in."
        );
    }

    // FORGOT PASSWORD
    @PostMapping("/forgot-password")
    public Map<String, String> forgot(
            @Valid @RequestBody EmailRequest request) {

        service.forgotPassword(request.email());

        return Map.of(
                "message",
                "If an account exists, password reset instructions will be sent shortly."
        );
    }

    // RESET PASSWORD
    @PostMapping("/reset-password")
    public Map<String, String> reset(
            @Valid @RequestBody ResetPasswordRequest request) {

        service.resetPassword(
                request.token(),
                request.password()
        );

        return Map.of(
                "message",
                "Password updated successfully. Please log in."
        );
    }

    // LOGIN
    @PostMapping("/login")
    public AuthUserResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {

        String email = request.email().trim().toLowerCase();

        Authentication authentication = manager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        email,
                        request.password()
                )
        );

        SecurityContext context =
                SecurityContextHolder.createEmptyContext();

        context.setAuthentication(authentication);

        SecurityContextHolder.setContext(context);

        contexts.saveContext(
                context,
                httpRequest,
                httpResponse
        );

        return AuthUserResponse.from(
                service.findByEmail(email)
        );
    }

    // CURRENT LOGGED-IN USER
    @GetMapping("/me")
    public AuthUserResponse me(Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in."
            );
        }

        return AuthUserResponse.from(
                service.findByEmail(authentication.getName())
        );
    }

    // LOGOUT
    @PostMapping("/logout")
    public Map<String, String> logout(HttpServletRequest request) {

        SecurityContextHolder.clearContext();

        HttpSession session = request.getSession(false);

        if (session != null) {
            session.invalidate();
        }

        return Map.of(
                "message",
                "You have been logged out."
        );
    }
}