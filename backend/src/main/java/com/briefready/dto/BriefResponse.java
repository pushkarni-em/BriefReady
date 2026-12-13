package com.briefready.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * The structured result returned to the frontend.
 *
 * The same shape is requested from Gemini, then checked and cleaned by
 * BriefValidator before it leaves the server.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record BriefResponse(
        String summary,
        WebsiteContext websiteContext,
        List<SuggestedFeature> suggestedFeatures,
        List<ConfirmedRequirement> confirmedRequirements,
        List<UnclearRequirement> unclearRequirements,
        List<MissingInformation> missingInformation,
        ProjectBrief projectBrief,
        List<DeliverableItem> deliverablesChecklist,
        List<ClarificationQuestion> clarificationQuestions,
        List<ExtractedItem> extractedItems,
        List<VagueTerm> vagueTerms,
        List<String> unresolvedDecisions
) {

    /** Identifies the type, purpose and audience of the requested website. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record WebsiteContext(
            String domain,
            String businessType,
            String purpose,
            List<String> targetAudience
    ) {
    }

    /** A recommendation based on the website's context, not a confirmed requirement. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record SuggestedFeature(String feature, String reason) {
    }

    /** Something the client clearly said. Evidence is a quote from their message. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ConfirmedRequirement(String text, String evidence) {
    }

    /** Something the client mentioned, but not precisely enough to act on. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record UnclearRequirement(String text, String evidence, String whyUnclear) {
    }

    /** Information the client did not provide at all. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record MissingInformation(String topic, String whyItMatters) {
    }

    /** Brief assembled only from confirmed facts; open items are listed separately. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ProjectBrief(
            String title,
            String overview,
            List<String> confirmedScope,
            List<String> openItems
    ) {
    }

    /** Status is CONFIRMED or NEEDS_CLARIFICATION. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record DeliverableItem(String item, String status, String evidence) {
    }

    /** A directly extracted project fact grouped by its kind. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ExtractedItem(String category, String text, String status, String evidence) {
    }

    /** A vague phrase copied from the request with an explanation. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record VagueTerm(String term, String evidence, String whyVague) {
    }

    /** Important decisions the request leaves unsettled. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record UnresolvedDecision(String text) {
    }

    /** Priority is HIGH, MEDIUM or LOW. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ClarificationQuestion(String question, String priority, String relatesTo) {
    }
}