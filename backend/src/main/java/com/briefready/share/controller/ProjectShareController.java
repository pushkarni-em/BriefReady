
package com.briefready.share.controller;

import java.time.Instant;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.briefready.entity.AppUser;
import com.briefready.service.AuthService;
import com.briefready.share.entity.ProjectShare;
import com.briefready.share.service.ProjectShareService;

@RestController
@RequestMapping("/api/share")
public class ProjectShareController {

    private final ProjectShareService shareService;
    private final AuthService authService;

    public ProjectShareController(
            ProjectShareService shareService,
            AuthService authService) {

        this.shareService = shareService;
        this.authService = authService;
    }

    // CREATE A SHARE LINK
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ShareResponse createShare(
            @RequestBody CreateShareRequest request,
            Authentication authentication) {

        AppUser owner = getLoggedInUser(authentication);

        if (request.projectTitle() == null
                || request.projectTitle().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Project title is required."
            );
        }

        if (request.projectData() == null
                || request.projectData().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Project data is required."
            );
        }

        ProjectShareService.ShareCreation result =
                shareService.createShare(
                        owner,
                        request.projectTitle().trim(),
                        request.projectHistoryId(),
                        request.projectData()
                );

        ProjectShare share = result.share();

        return new ShareResponse(
                share.getId(),
                share.getProjectTitle(),
                result.rawToken(),
                share.getExpiresAt()
        );
    }

    // GET ALL SHARES CREATED BY THE DEVELOPER
    @GetMapping
    public List<ShareSummary> getMyShares(
            Authentication authentication) {

        AppUser owner = getLoggedInUser(authentication);

        return shareService.getDeveloperShares(owner)
                .stream()
                .map(share -> new ShareSummary(
                        share.getId(),
                        share.getProjectTitle(),
                        share.getProjectHistoryId(),
                        share.getCreatedAt(),
                        share.getExpiresAt(),
                        share.isLocked(),
                        share.isRevoked()
                ))
                .toList();
    }

    // GET CLIENT SUBMISSION HISTORY
    @GetMapping("/{shareId}/submissions")
    public List<SubmissionResponse> getSubmissions(
            @PathVariable Long shareId,
            Authentication authentication) {

        AppUser owner = getLoggedInUser(authentication);

        return shareService.getSubmissions(shareId, owner)
                .stream()
                .map(submission -> new SubmissionResponse(
                        submission.getId(),
                        submission.getDecision(),
                        submission.getPaymentMethods(),
                        submission.getComments(),
                        submission.getClientPreferences(),
                        submission.getVersion(),
                        submission.getSubmittedAt()
                ))
                .toList();
    }

    // LOCK OR UNLOCK A SHARE LINK
    @PatchMapping("/{shareId}/lock")
    public MessageResponse updateLockStatus(
            @PathVariable Long shareId,
            @RequestBody LockRequest request,
            Authentication authentication) {

        AppUser owner = getLoggedInUser(authentication);

        shareService.updateLockStatus(
                shareId,
                owner,
                request.locked()
        );

        return new MessageResponse(
                request.locked()
                        ? "Share link locked successfully."
                        : "Share link unlocked successfully."
        );
    }

    // REVOKE A SHARE LINK
    @DeleteMapping("/{shareId}")
    public MessageResponse revokeShare(
            @PathVariable Long shareId,
            Authentication authentication) {

        AppUser owner = getLoggedInUser(authentication);

        shareService.revokeShare(shareId, owner);

        return new MessageResponse(
                "Share link revoked successfully."
        );
    }

    // GET THE CURRENTLY LOGGED-IN DEVELOPER
    private AppUser getLoggedInUser(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in."
            );
        }

        return authService.findByEmail(
                authentication.getName()
        );
    }

    // REQUEST AND RESPONSE DTOs

    public record CreateShareRequest(
            String projectTitle,
            String projectHistoryId,
            String projectData
    ) {}

    public record LockRequest(
            boolean locked
    ) {}

    public record ShareResponse(
            Long id,
            String projectTitle,
            String token,
            Instant expiresAt
    ) {}

    public record ShareSummary(
            Long id,
            String projectTitle,
            String projectHistoryId,
            Instant createdAt,
            Instant expiresAt,
            boolean locked,
            boolean revoked
    ) {}

    public record SubmissionResponse(
            Long id,
            String decision,
            String paymentMethods,
            String comments,
            String clientPreferences,
            Integer version,
            Instant submittedAt
    ) {}

    public record MessageResponse(
            String message
    ) {}
}
