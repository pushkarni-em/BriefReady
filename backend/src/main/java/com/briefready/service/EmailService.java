package com.briefready.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private final JavaMailSender sender;
    private final String from;
    private final String frontend;

    public EmailService(JavaMailSender sender,
                        @Value("${spring.mail.username}") String from,
                        @Value("${app.frontend-url}") String frontend) {
        this.sender = sender;
        this.from = from;
        this.frontend = frontend.replaceAll("/$", "");
    }

    public void sendVerification(String email, String token) {
        send(email, "Verify your BriefReady email",
                "Welcome to BriefReady!\n\nVerify your email using this link (valid for 24 hours):\n"
                        + frontend + "/verify-email?token=" + token
                        + "\n\nIf you did not create this account, ignore this email.");
    }

    public void sendPasswordReset(String email, String token) {
        send(email, "Reset your BriefReady password",
                "A password reset was requested for your account. This link expires in 30 minutes:\n"
                        + frontend + "/reset-password?token=" + token
                        + "\n\nIf you did not request this, ignore this email.");
    }

    private void send(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        try {
            sender.send(message);
        } catch (MailException ex) {
            // Do not let SMTP failures reveal whether an account exists on public recovery endpoints.
            log.error("BriefReady email delivery failed", ex);
        }
    }
}
