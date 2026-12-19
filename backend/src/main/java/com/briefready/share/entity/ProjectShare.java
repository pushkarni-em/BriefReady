
package com.briefready.share.entity;

import java.time.Instant;

import com.briefready.entity.AppUser;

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
@Table(name = "project_shares")
public class ProjectShare {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private AppUser owner;

    @Column(name = "project_title", nullable = false)
    private String projectTitle;

    @Column(name = "project_history_id", length = 100)
    private String projectHistoryId;

    @Column(name = "project_data", nullable = false, columnDefinition = "text")
    private String projectData;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    private boolean locked = false;

    @Column(nullable = false)
    private boolean revoked = false;

    protected ProjectShare() {
    }

    public ProjectShare(
            AppUser owner,
            String projectTitle,
            String projectHistoryId,
            String projectData,
            String tokenHash,
            Instant expiresAt
    ) {
        this.owner = owner;
        this.projectTitle = projectTitle;
        this.projectHistoryId = projectHistoryId;
        this.projectData = projectData;
        this.tokenHash = tokenHash;
        this.createdAt = Instant.now();
        this.expiresAt = expiresAt;
    }

    public Long getId() {
        return id;
    }

    public AppUser getOwner() {
        return owner;
    }

    public String getProjectTitle() {
        return projectTitle;
    }

    public String getProjectHistoryId() {
        return projectHistoryId;
    }

    public String getProjectData() {
        return projectData;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public boolean isLocked() {
        return locked;
    }

    public boolean isRevoked() {
        return revoked;
    }

    public void setLocked(boolean locked) {
        this.locked = locked;
    }

    public void setRevoked(boolean revoked) {
        this.revoked = revoked;
    }
}
