package com.briefready.service;

import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.briefready.dto.RegisterRequest;
import com.briefready.entity.AppUser;
import com.briefready.repository.AppUserRepository;

@Service
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder encoder;

    public AuthService(
            AppUserRepository users,
            PasswordEncoder encoder) {

        this.users = users;
        this.encoder = encoder;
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
}