package com.briefready.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * The structured result returned to the frontend.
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
        List<ComplexityItem> technicalRequirements,
        List<ComplexityItem> integrations,
        List<ClarificationQuestion> clarificationQuestions,
        List<ExtractedItem> extractedItems,
        List<VagueTerm> vagueTerms,
        List<String> unresolvedDecisions,
        ComplexityAssessment complexity
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record WebsiteContext(
            String domain,
            String businessType,
            String purpose,
            List<String> targetAudience
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record SuggestedFeature(String feature, String reason) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ConfirmedRequirement(String text, String evidence) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record UnclearRequirement(String text, String evidence, String whyUnclear) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record MissingInformation(String topic, String whyItMatters) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ProjectBrief(
            String title,
            String overview,
            List<String> confirmedScope,
            List<String> openItems
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record DeliverableItem(String item, String status, String evidence) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ComplexityItem(String text, String evidence) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ExtractedItem(String category, String text, String status, String evidence) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record VagueTerm(String term, String evidence, String whyVague) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record UnresolvedDecision(String text) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ClarificationQuestion(String question, String priority, String relatesTo) {}

    /** The calculated complexity result returned by our Java backend. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ComplexityAssessment(
            String level,
            int totalScore,
            int deliverablePoints,
            int technicalPoints,
            int integrationPoints,
            int unclearPoints,
            String explanation
    ) {}

    /** Returns this response with the calculated complexity attached. */
    public BriefResponse withComplexity(ComplexityAssessment result) {
        return new BriefResponse(
                summary,
                websiteContext,
                suggestedFeatures,
                confirmedRequirements,
                unclearRequirements,
                missingInformation,
                projectBrief,
                deliverablesChecklist,
                technicalRequirements,
                integrations,
                clarificationQuestions,
                extractedItems,
                vagueTerms,
                unresolvedDecisions,
                result
        );
    }
}