package com.briefready.share.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "client_submissions")
public class ClientSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "share_id", nullable = false)
    private ProjectShare projectShare;

    @Column(nullable = false, length = 50)
    private String decision;

    @Column(name = "payment_methods", columnDefinition = "text")
    private String paymentMethods;

    @Column(columnDefinition = "text")
    private String comments;

    // Stores additional client design preferences as JSON
    @Column(name = "client_preferences", columnDefinition = "text")
    private String clientPreferences;

    @Column(nullable = false)
    private Integer version;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;

    protected ClientSubmission() {
    }

    // Constructor with client preferences
    public ClientSubmission(
            ProjectShare projectShare,
            String decision,
            String paymentMethods,
            String comments,
            String clientPreferences,
            Integer version
    ) {
        this.projectShare = projectShare;
        this.decision = decision;
        this.paymentMethods = paymentMethods;
        this.comments = comments;
        this.clientPreferences = clientPreferences;
        this.version = version;
        this.submittedAt = Instant.now();
    }

    // Retained for compatibility with existing service code
    public ClientSubmission(
            ProjectShare projectShare,
            String decision,
            String paymentMethods,
            String comments,
            Integer version
    ) {
        this(
                projectShare,
                decision,
                paymentMethods,
                comments,
                null,
                version
        );
    }

    public Long getId() {
        return id;
    }

    public ProjectShare getProjectShare() {
        return projectShare;
    }

    public String getDecision() {
        return decision;
    }

    public String getPaymentMethods() {
        return paymentMethods;
    }

    public String getComments() {
        return comments;
    }

    public String getClientPreferences() {
        return clientPreferences;
    }

    public Integer getVersion() {
        return version;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }
}