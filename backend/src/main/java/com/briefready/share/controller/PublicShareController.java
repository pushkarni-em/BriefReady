package com.briefready.share.controller;

import java.time.Instant;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.briefready.share.entity.ClientSubmission;
import com.briefready.share.entity.ProjectShare;
import com.briefready.share.service.ProjectShareService;

@RestController
@RequestMapping("/api/share/public")
public class PublicShareController {

    private final ProjectShareService shareService;

    private static final Set<String> ALLOWED_DECISIONS = Set.of(
            "PROCEED",
            "REQUEST_CHANGES",
            "ON_HOLD",
            "REJECT"
    );

    public PublicShareController(
            ProjectShareService shareService) {

        this.shareService = shareService;
    }

    // OPEN A SHARED PROJECT
    // Clients can view locked projects.
    @GetMapping("/{token}")
    public PublicProjectResponse getSharedProject(
            @PathVariable String token) {

        ProjectShare share =
                shareService.getViewableShare(token);

        return new PublicProjectResponse(
                share.getProjectTitle(),
                share.getProjectData(),
                share.getExpiresAt()
        );
    }

    // SUBMIT CLIENT FEEDBACK
    // Locked projects cannot accept submissions.
    @PostMapping("/{token}/submit")
    @ResponseStatus(HttpStatus.CREATED)
    public SubmissionResponse submitFeedback(
            @PathVariable String token,
            @RequestBody ClientFeedbackRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Feedback request cannot be empty."
            );
        }

        if (request.decision() == null
                || !ALLOWED_DECISIONS.contains(request.decision())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select a valid project decision."
            );
        }

        if (request.comments() != null
                && request.comments().length() > 5000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Comments cannot exceed 5000 characters."
            );
        }

        if (request.paymentMethods() != null
                && request.paymentMethods().length() > 1000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment methods information is too long."
            );
        }

        if (request.clientPreferences() != null
                && request.clientPreferences().length() > 20000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Client preferences cannot exceed 20000 characters."
            );
        }

        ClientSubmission submission =
                shareService.submitFeedback(
                        token,
                        request.decision(),
                        request.paymentMethods(),
                        request.comments(),
                        request.clientPreferences()
                );

        return new SubmissionResponse(
                submission.getId(),
                submission.getDecision(),
                submission.getVersion(),
                submission.getSubmittedAt(),
                "Your feedback has been submitted successfully."
        );
    }

    // CLIENT FEEDBACK REQUEST
    public record ClientFeedbackRequest(
            String decision,
            String paymentMethods,
            String comments,
            String clientPreferences
    ) {}

    // PUBLIC PROJECT RESPONSE
    public record PublicProjectResponse(
            String projectTitle,
            String projectData,
            Instant expiresAt
    ) {}

    // CLIENT SUBMISSION RESPONSE
    public record SubmissionResponse(
            Long submissionId,
            String decision,
            Integer version,
            Instant submittedAt,
            String message
    ) {}
}