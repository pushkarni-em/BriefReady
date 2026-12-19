package com.briefready.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.briefready.dto.BriefResponse;
import com.briefready.dto.BriefResponse.ClarificationQuestion;
import com.briefready.dto.BriefResponse.ComplexityItem;
import com.briefready.dto.BriefResponse.ConfirmedRequirement;
import com.briefready.dto.BriefResponse.DeliverableItem;
import com.briefready.dto.BriefResponse.ExtractedItem;
import com.briefready.dto.BriefResponse.MissingInformation;
import com.briefready.dto.BriefResponse.ProjectBrief;
import com.briefready.dto.BriefResponse.SuggestedFeature;
import com.briefready.dto.BriefResponse.UnclearRequirement;
import com.briefready.dto.BriefResponse.VagueTerm;
import com.briefready.dto.BriefResponse.WebsiteContext;
import com.briefready.exception.AiServiceException;

@Component
public class BriefValidator {

    static final String DEMOTED_REASON = "The client's message does not state this clearly enough to treat it as confirmed.";
    private static final String DEFAULT_UNCLEAR_REASON = "The client did not say exactly what they mean.";
    private static final String DEFAULT_MISSING_REASON = "It affects scope, price or timeline.";
    private static final String UNTITLED = "Untitled project";
    private static final int MAX_ITEMS_PER_LIST = 25;
    private static final int MAX_QUESTIONS = 8;
    private static final Set<String> PRIORITIES = Set.of("HIGH", "MEDIUM", "LOW");

    public BriefResponse validate(BriefResponse raw, String clientRequest) {

        if (raw == null) {
            throw new AiServiceException(HttpStatus.BAD_GATEWAY,
                    "The AI service returned an unusable analysis.");
        }

        String normalizedMessage = normalize(clientRequest);

        // Clean website context.
        WebsiteContext rawContext = raw.websiteContext();

        WebsiteContext websiteContext = rawContext == null
                ? new WebsiteContext("", "", "", List.of())
                : new WebsiteContext(
                        clean(rawContext.domain()),
                        clean(rawContext.businessType()),
                        clean(rawContext.purpose()),
                        cleanList(rawContext.targetAudience(), 10));

        // Clean and limit suggested features.
        List<SuggestedFeature> suggestedFeatures = new ArrayList<>();

        for (SuggestedFeature item : safe(raw.suggestedFeatures())) {

            String feature = clean(item.feature());
            String reason = clean(item.reason());

            if (feature.isEmpty() || reason.isEmpty()) {
                continue;
            }

            suggestedFeatures.add(new SuggestedFeature(feature, reason));
        }

        suggestedFeatures = limit(suggestedFeatures, 5);

        List<ConfirmedRequirement> confirmed = new ArrayList<>();
        List<UnclearRequirement> unclear = new ArrayList<>();

        for (UnclearRequirement item : safe(raw.unclearRequirements())) {

            String text = clean(item.text());

            if (text.isEmpty()) {
                continue;
            }

            String reason = clean(item.whyUnclear());

            unclear.add(new UnclearRequirement(
                    text,
                    clean(item.evidence()),
                    reason.isEmpty() ? DEFAULT_UNCLEAR_REASON : reason));
        }

        for (ConfirmedRequirement item : safe(raw.confirmedRequirements())) {

            String text = clean(item.text());

            if (text.isEmpty()) {
                continue;
            }

            String evidence = clean(item.evidence());

            if (appearsIn(evidence, normalizedMessage)) {
                confirmed.add(new ConfirmedRequirement(text, evidence));
            } else {
                unclear.add(new UnclearRequirement(
                        text,
                        "",
                        DEMOTED_REASON));
            }
        }

        // Clean missing information.
        List<MissingInformation> missing = new ArrayList<>();

        for (MissingInformation item : safe(raw.missingInformation())) {

            String topic = clean(item.topic());

            if (topic.isEmpty()) {
                continue;
            }

            String why = clean(item.whyItMatters());

            missing.add(new MissingInformation(
                    topic,
                    why.isEmpty() ? DEFAULT_MISSING_REASON : why));
        }

        // Validate deliverables using evidence.
        List<DeliverableItem> deliverables = new ArrayList<>();

        for (DeliverableItem item : safe(raw.deliverablesChecklist())) {

            String name = clean(item.item());

            if (name.isEmpty()) {
                continue;
            }

            String evidence = clean(item.evidence());

            boolean claimedConfirmed = "CONFIRMED".equals(upper(item.status()));

            boolean verified = claimedConfirmed
                    && appearsIn(evidence, normalizedMessage);

            deliverables.add(new DeliverableItem(
                    name,
                    verified ? "CONFIRMED" : "NEEDS_CLARIFICATION",
                    verified ? evidence : ""));
        }

        // NEW: Validate technical requirements.
        List<ComplexityItem> technicalRequirements =
                validateComplexityItems(
                        raw.technicalRequirements(),
                        normalizedMessage);

        // NEW: Validate integrations.
        List<ComplexityItem> integrations =
                validateComplexityItems(
                        raw.integrations(),
                        normalizedMessage);

        // Clean clarification questions.
        List<ClarificationQuestion> questions = new ArrayList<>();

        for (ClarificationQuestion item : safe(raw.clarificationQuestions())) {

            String question = clean(item.question());

            if (question.isEmpty()) {
                continue;
            }

            String priority = upper(item.priority());

            questions.add(new ClarificationQuestion(
                    question,
                    PRIORITIES.contains(priority) ? priority : "MEDIUM",
                    clean(item.relatesTo())));
        }

        questions.sort((a, b) ->
                Integer.compare(rank(a.priority()), rank(b.priority())));

        // Apply limits.
        confirmed = limit(confirmed, MAX_ITEMS_PER_LIST);
        unclear = limit(unclear, MAX_ITEMS_PER_LIST);
        missing = limit(missing, MAX_ITEMS_PER_LIST);
        deliverables = limit(deliverables, MAX_ITEMS_PER_LIST);
        technicalRequirements = limit(technicalRequirements, MAX_ITEMS_PER_LIST);
        integrations = limit(integrations, MAX_ITEMS_PER_LIST);
        questions = limit(questions, MAX_QUESTIONS);

        if (confirmed.isEmpty() && unclear.isEmpty() && missing.isEmpty()) {
            throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "The AI service did not return a usable analysis. Try again.");
        }

        // Scope and open items are derived from validated lists.
        List<String> confirmedScope = confirmed.stream()
                .map(ConfirmedRequirement::text)
                .toList();

        List<String> openItems = new ArrayList<>();

        unclear.forEach(item -> openItems.add(item.text()));
        missing.forEach(item -> openItems.add(item.topic()));

        ProjectBrief rawBrief = raw.projectBrief();

        String title = rawBrief == null ? "" : clean(rawBrief.title());

        // Derive overview exclusively from verified requirements.
        String overview = confirmed.isEmpty()
                ? ""
                : "Confirmed client requirements: "
                        + confirmed.stream()
                                .map(ConfirmedRequirement::text)
                                .reduce((a, b) -> a + "; " + b)
                                .orElse("");

        ProjectBrief brief = new ProjectBrief(
                title.isEmpty() ? UNTITLED : title,
                overview,
                confirmedScope,
                limit(openItems, MAX_ITEMS_PER_LIST * 2));

        // Clean extracted items.
        List<ExtractedItem> extracted = new ArrayList<>();

        for (ExtractedItem item : safe(raw.extractedItems())) {

            String category = upper(item.category());

            if (!Set.of(
                    "DELIVERABLE",
                    "FEATURE",
                    "CONSTRAINT",
                    "DATE",
                    "RESPONSIBILITY").contains(category)) {
                continue;
            }

            String text = clean(item.text());

            if (text.isEmpty()) {
                continue;
            }

            String status = upper(item.status());
            String evidence = clean(item.evidence());

            boolean hasQuote = appearsIn(evidence, normalizedMessage);

            if (("CONFIRMED".equals(status) || "UNCLEAR".equals(status))
                    && !hasQuote) {
                status = "MISSING";
            }

            if (!Set.of("CONFIRMED", "UNCLEAR", "MISSING").contains(status)) {
                status = "UNCLEAR";
            }

            extracted.add(new ExtractedItem(
                    category,
                    text,
                    status,
                    hasQuote ? evidence : ""));
        }

        // Clean vague terms.
        List<VagueTerm> vagueTerms = new ArrayList<>();

        for (VagueTerm item : safe(raw.vagueTerms())) {

            String term = clean(item.term());
            String evidence = clean(item.evidence());

            if (!term.isEmpty() && appearsIn(evidence, normalizedMessage)) {
                vagueTerms.add(new VagueTerm(
                        term,
                        evidence,
                        clean(item.whyVague())));
            }
        }

        List<String> unresolved = cleanList(
                raw.unresolvedDecisions(),
                MAX_ITEMS_PER_LIST);

        // Return the complete validated response.
        return new BriefResponse(
                clean(raw.summary()),
                websiteContext,
                suggestedFeatures,
                confirmed,
                unclear,
                missing,
                brief,
                deliverables,
                technicalRequirements,
                integrations,
                questions,
                limit(extracted, MAX_ITEMS_PER_LIST * 3),
               limit(vagueTerms, MAX_ITEMS_PER_LIST),
                unresolved,
                null);


    }

    /**
     * NEW:
     * Validates technical requirements and integrations.
     * An item is accepted only if its evidence exists in the client's message.
     */
    private List<ComplexityItem> validateComplexityItems(
            List<ComplexityItem> items,
            String normalizedMessage) {

        List<ComplexityItem> validated = new ArrayList<>();

        for (ComplexityItem item : safe(items)) {

            String text = clean(item.text());
            String evidence = clean(item.evidence());

            if (text.isEmpty()) {
                continue;
            }

            if (appearsIn(evidence, normalizedMessage)) {
                validated.add(new ComplexityItem(text, evidence));
            }
        }

        return limit(validated, MAX_ITEMS_PER_LIST);
    }

    /**
     * True when the quote, ignoring case, punctuation and spacing,
     * occurs in the client message.
     */
    static boolean appearsIn(String evidence, String normalizedMessage) {

        String normalizedEvidence = normalize(evidence);

        return normalizedEvidence.length() >= 3
                && normalizedMessage.contains(normalizedEvidence);
    }

    static String normalize(String value) {

        if (value == null) {
            return "";
        }

        return value.toLowerCase(Locale.ROOT)
                .replaceAll("[^\\p{L}\\p{N}]+", " ")
                .trim();
    }

    private static String clean(String value) {
        return value == null ? "" : value.strip();
    }

    private static String upper(String value) {
        return clean(value).toUpperCase(Locale.ROOT);
    }

    private static int rank(String priority) {

        return switch (priority) {
            case "HIGH" -> 0;
            case "MEDIUM" -> 1;
            default -> 2;
        };
    }

    private static <T> List<T> safe(List<T> list) {

        return list == null
                ? List.of()
                : list.stream()
                        .filter(java.util.Objects::nonNull)
                        .toList();
    }

    private static List<String> cleanList(List<String> values, int max) {

        if (values == null) {
            return List.of();
        }

        return values.stream()
                .filter(java.util.Objects::nonNull)
                .map(BriefValidator::clean)
                .filter(value -> !value.isEmpty())
                .limit(max)
                .toList();
    }

    private static <T> List<T> limit(List<T> list, int max) {

        return list.size() <= max
                ? list
                : new ArrayList<>(list.subList(0, max));
    }
}