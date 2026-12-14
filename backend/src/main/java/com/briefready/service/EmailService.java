package com.briefready.service;

import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class EmailService {

    private static final Logger log =
            LoggerFactory.getLogger(EmailService.class);

    private final RestClient restClient;
    private final String frontend;

    public EmailService(
            RestClient.Builder builder,
            @Value("${RESEND_API_KEY:}") String apiKey,
            @Value("${app.frontend-url}") String frontend) {

        this.restClient = builder
                .baseUrl("https://api.resend.com")
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .defaultHeader("Content-Type", "application/json")
                .build();

        this.frontend = frontend.replaceAll("/$", "");
    }

    public void sendVerification(String email, String token) {
        send(email,
                "Verify your BriefReady email",
                "Welcome to BriefReady!\n\nVerify your email using this link (valid for 24 hours):\n"
                        + frontend + "/verify-email?token=" + token
                        + "\n\nIf you did not create this account, ignore this email.");
    }

    public void sendPasswordReset(String email, String token) {
        send(email,
                "Reset your BriefReady password",
                "A password reset was requested for your account. This link expires in 30 minutes:\n"
                        + frontend + "/reset-password?token=" + token
                        + "\n\nIf you did not request this, ignore this email.");
    }

    private void send(String to, String subject, String body) {

        Map<String, Object> request = Map.of(
                "from", "BriefReady <onboarding@resend.dev>",
                "to", List.of(to),
                "subject", subject,
                "text", body
        );

        try {
            restClient.post()
                    .uri("/emails")
                    .body(request)
                    .retrieve()
                    .body(String.class);

            log.info("BriefReady email request accepted by Resend");

        } catch (RestClientException ex) {
            log.error("BriefReady email delivery failed", ex);
        }
    }
}