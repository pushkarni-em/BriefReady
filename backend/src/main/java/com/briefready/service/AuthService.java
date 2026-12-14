package com.briefready.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.briefready.dto.RegisterRequest;
import com.briefready.entity.AppUser;
import com.briefready.entity.PasswordResetToken;
import com.briefready.repository.AppUserRepository;
import com.briefready.repository.PasswordResetTokenRepository;

@Service
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final PasswordResetTokenRepository resets;
    private final EmailService mail;

    public AuthService(
            AppUserRepository users,
            PasswordEncoder encoder,
            PasswordResetTokenRepository resets,
            EmailService mail) {

        this.users = users;
        this.encoder = encoder;
        this.resets = resets;
        this.mail = mail;
    }

    // REGISTER
    @Transactional
    public AppUser register(RegisterRequest req) {

        String email = normalize(req.email());

        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists."
            );
        }

        String name = req.name().trim();

        if (name.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter your name."
            );
        }

        if (req.password() == null
                || !req.password().matches("(?=.*[A-Za-z])(?=.*\\d).{8,72}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Use 8–72 characters with at least one letter and one number."
            );
        }

        AppUser user = new AppUser(
                name,
                email,
                encoder.encode(req.password())
        );

        user.setEmailVerified(true);

        return users.save(user);
    }

    // FORGOT PASSWORD
    @Transactional
    public void forgotPassword(String email) {

        users.findByEmail(normalize(email))
                .ifPresent(user -> {

                    Instant since = Instant.now().minusSeconds(60);

                    boolean recent = resets.findAll()
                            .stream()
                            .anyMatch(token ->
                                    token.getUser().getId().equals(user.getId())
                                            && token.getCreatedAtSafe().isAfter(since)
                            );

                    if (!recent) {

                        resets.deleteForUser(user.getId());

                        String raw = rawToken();

                        resets.save(
                                new PasswordResetToken(
                                        user,
                                        hash(raw),
                                        Instant.now().plus(Duration.ofMinutes(30))
                                )
                        );

                        mail.sendPasswordReset(user.getEmail(), raw);
                    }
                });
    }

    // RESET PASSWORD
    @Transactional
    public void resetPassword(String raw, String password) {

        if (password == null
                || !password.matches("(?=.*[A-Za-z])(?=.*\\d).{8,72}")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Use 8–72 characters with at least one letter and one number."
            );
        }

        PasswordResetToken token = resets
                .findByTokenHash(hash(raw))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "This reset link is invalid or has expired."
                ));

        if (token.getConsumedAt() != null
                || token.getExpiresAt().isBefore(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This reset link is invalid or has expired."
            );
        }

        token.getUser().setPasswordHash(encoder.encode(password));

        token.consume();

        resets.deleteForUser(token.getUser().getId());
    }

    // FIND USER
    @Transactional(readOnly = true)
    public AppUser findByEmail(String email) {

        return users.findByEmail(normalize(email))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));
    }

    // NORMALIZE EMAIL
    private String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    // GENERATE RANDOM TOKEN
    private String rawToken() {

        byte[] bytes = new byte[32];

        new SecureRandom().nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    // HASH TOKEN
    private String hash(String raw) {

        try {

            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256")
                            .digest(raw.getBytes(StandardCharsets.UTF_8))
            );

        } catch (NoSuchAlgorithmException e) {

            throw new IllegalStateException(e);
        }
    }
}