
package com.briefready.share.service;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.briefready.entity.AppUser;
import com.briefready.share.entity.ClientSubmission;
import com.briefready.share.entity.ProjectShare;
import com.briefready.share.repository.ClientSubmissionRepository;
import com.briefready.share.repository.ProjectShareRepository;

@Service
public class ProjectShareService {

    private final ProjectShareRepository projectShareRepository;
    private final ClientSubmissionRepository clientSubmissionRepository;

    private final SecureRandom secureRandom = new SecureRandom();

    public ProjectShareService(
            ProjectShareRepository projectShareRepository,
            ClientSubmissionRepository clientSubmissionRepository
    ) {
        this.projectShareRepository = projectShareRepository;
        this.clientSubmissionRepository = clientSubmissionRepository;
    }

    // CREATE A NEW SHARE LINK
    @Transactional
    public ShareCreation createShare(
            AppUser owner,
            String projectTitle,
            String projectHistoryId,
            String projectData
    ) {

        String rawToken = generateToken();
        String tokenHash = hashToken(rawToken);

        ProjectShare share = new ProjectShare(
                owner,
                projectTitle,
                projectHistoryId,
                projectData,
                tokenHash,
                Instant.now().plus(30, ChronoUnit.DAYS)
        );

        projectShareRepository.save(share);

        return new ShareCreation(share, rawToken);
    }

    // OLD METHOD - KEPT FOR COMPATIBILITY
    @Transactional
    public ShareCreation createShare(
            AppUser owner,
            String projectTitle,
            String projectData
    ) {
        return createShare(owner, projectTitle, null, projectData);
    }

    // FIND A SHARE LINK THAT CAN BE VIEWED
    @Transactional(readOnly = true)
    public ProjectShare getViewableShare(String rawToken) {

        String tokenHash = hashToken(rawToken);

        ProjectShare share = projectShareRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Share link not found."
                ));

        if (share.isRevoked()) {
            throw new IllegalArgumentException(
                    "This link has been revoked."
            );
        }

        if (share.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException(
                    "This link has expired."
            );
        }

        return share;
    }

    // FIND A SHARE LINK THAT CAN ACCEPT SUBMISSIONS
    @Transactional(readOnly = true)
    public ProjectShare getActiveShare(String rawToken) {

        ProjectShare share = getViewableShare(rawToken);

        if (share.isLocked()) {
            throw new IllegalArgumentException(
                    "This link is currently locked."
            );
        }

        return share;
    }

    // SAVE CLIENT FEEDBACK WITH ADDITIONAL PREFERENCES
    @Transactional
    public ClientSubmission submitFeedback(
            String rawToken,
            String decision,
            String paymentMethods,
            String comments,
            String clientPreferences
    ) {

        ProjectShare share = getActiveShare(rawToken);

        int version = clientSubmissionRepository
                .findTopByProjectShareOrderByVersionDesc(share)
                .map(submission -> submission.getVersion() + 1)
                .orElse(1);

        ClientSubmission submission = new ClientSubmission(
                share,
                decision,
                paymentMethods,
                comments,
                clientPreferences,
                version
        );

        return clientSubmissionRepository.save(submission);
    }

    // OLD METHOD - KEPT FOR COMPATIBILITY
    @Transactional
    public ClientSubmission submitFeedback(
            String rawToken,
            String decision,
            String paymentMethods,
            String comments
    ) {
        return submitFeedback(
                rawToken,
                decision,
                paymentMethods,
                comments,
                null
        );
    }

    // GET ALL SHARES CREATED BY A DEVELOPER
    @Transactional(readOnly = true)
    public List<ProjectShare> getDeveloperShares(AppUser owner) {

        return projectShareRepository
                .findByOwnerOrderByCreatedAtDesc(owner);
    }

    // GET SUBMISSION HISTORY FOR A SHARE
    @Transactional(readOnly = true)
    public List<ClientSubmission> getSubmissions(
            Long shareId,
            AppUser owner
    ) {

        ProjectShare share = projectShareRepository
                .findByIdAndOwner(shareId, owner)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Share not found."
                ));

        return clientSubmissionRepository
                .findByProjectShareOrderBySubmittedAtDesc(share);
    }

    // LOCK OR UNLOCK A SHARE LINK
    @Transactional
    public void updateLockStatus(
            Long shareId,
            AppUser owner,
            boolean locked
    ) {

        ProjectShare share = getOwnedShare(shareId, owner);
        share.setLocked(locked);
    }

    // REVOKE A SHARE LINK PERMANENTLY
    @Transactional
    public void revokeShare(
            Long shareId,
            AppUser owner
    ) {

        ProjectShare share = getOwnedShare(shareId, owner);
        share.setRevoked(true);
    }

    // FIND A SHARE OWNED BY THE DEVELOPER
    private ProjectShare getOwnedShare(
            Long shareId,
            AppUser owner
    ) {

        return projectShareRepository
                .findByIdAndOwner(shareId, owner)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Share not found."
                ));
    }

    // GENERATE A SECURE RANDOM TOKEN
    private String generateToken() {

        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    // CONVERT TOKEN INTO SHA-256 HASH
    private String hashToken(String token) {

        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(
                            java.nio.charset.StandardCharsets.UTF_8
                    )
            );

            return java.util.HexFormat.of().formatHex(hash);

        } catch (Exception e) {
            throw new IllegalStateException(
                    "Unable to hash share token.",
                    e
            );
        }
    }

    // RETURN SAVED SHARE AND ORIGINAL TOKEN
    public record ShareCreation(
            ProjectShare share,
            String rawToken
    ) {}
}
