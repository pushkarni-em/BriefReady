package com.briefready.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "app_users", uniqueConstraints = @UniqueConstraint(name = "uk_app_users_email", columnNames = "email"))
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 100) private String name;
    @Column(nullable = false, length = 254, unique = true) private String email;
    @Column(name = "password_hash", nullable = false, length = 100) private String passwordHash;
    @Column(name = "email_verified", nullable = false, columnDefinition = "boolean default true") private boolean emailVerified = false;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    protected AppUser() {}
    public AppUser(String name, String email, String passwordHash) { this.name=name; this.email=email; this.passwordHash=passwordHash; this.createdAt=Instant.now(); }
    @PrePersist void onCreate(){ if(createdAt==null) createdAt=Instant.now(); }
    public Long getId(){return id;} public String getName(){return name;} public String getEmail(){return email;}
    public String getPasswordHash(){return passwordHash;} public Instant getCreatedAt(){return createdAt;}
    public boolean isEmailVerified(){return emailVerified;} public void setEmailVerified(boolean value){emailVerified=value;}
    public void setPasswordHash(String value){passwordHash=value;}
}
