package com.briefready.service;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.junit.jupiter.api.Test;

import com.briefready.dto.BriefResponse;
import com.briefready.dto.BriefResponse.ClarificationQuestion;
import com.briefready.dto.BriefResponse.ConfirmedRequirement;
import com.briefready.dto.BriefResponse.DeliverableItem;
import com.briefready.dto.BriefResponse.MissingInformation;
import com.briefready.dto.BriefResponse.ProjectBrief;
import com.briefready.dto.BriefResponse.UnclearRequirement;
import com.briefready.dto.BriefResponse.WebsiteContext;
import com.briefready.exception.AiServiceException;

class BriefValidatorTest {

    private static final String MESSAGE =
            "Hi! We're a small bakery and need a website. People should be able to order cakes online. "
                    + "We'd also like a blog maybe. Need it before Diwali if possible.";

    private final BriefValidator validator = new BriefValidator();

    private BriefResponse response(
            List<ConfirmedRequirement> confirmed,
            List<DeliverableItem> deliverables,
            List<ClarificationQuestion> questions) {

        return new BriefResponse(
                "Summary",
                new WebsiteContext("", "", "", List.of()),
                List.of(),
                confirmed,
                List.of(new UnclearRequirement("Blog", "We'd also like a blog maybe", "")),
                List.of(new MissingInformation("Budget", "")),
                new ProjectBrief(
                        "Bakery website",
                        "Overview",
                        List.of("invented scope"),
                        List.of("invented open item")),
                deliverables,
                List.of(),
                List.of(),
                questions,
                List.of(),
                List.of(),
                List.of(),
                null
        );
    }

    @Test
    void keepsConfirmedRequirementWhenQuoteAppearsInMessage() {
        BriefResponse result = validator.validate(
                response(
                        List.of(new ConfirmedRequirement(
                                "Online cake ordering",
                                "people should be able to order cakes online")),
                        List.of(),
                        List.of()),
                MESSAGE);

        assertEquals(1, result.confirmedRequirements().size());
        assertEquals("Online cake ordering", result.confirmedRequirements().get(0).text());
    }

    @Test
    void movesRequirementToUnclearWhenQuoteIsNotInMessage() {
        BriefResponse result = validator.validate(
                response(
                        List.of(new ConfirmedRequirement(
                                "Use a Shopify store",
                                "we want to use Shopify")),
                        List.of(),
                        List.of()),
                MESSAGE);

        assertTrue(result.confirmedRequirements().isEmpty());

        assertTrue(result.unclearRequirements().stream()
                .anyMatch(u -> u.text().equals("Use a Shopify store")
                        && u.whyUnclear().equals(BriefValidator.DEMOTED_REASON)));
    }

    @Test
    void downgradesDeliverableWithoutVerifiableEvidence() {
        BriefResponse result = validator.validate(
                response(
                        List.of(new ConfirmedRequirement("Website", "need a website")),
                        List.of(new DeliverableItem("Logo design", "CONFIRMED", "design a logo")),
                        List.of()),
                MESSAGE);

        assertEquals("NEEDS_CLARIFICATION",
                result.deliverablesChecklist().get(0).status());
    }

    @Test
    void derivesScopeAndOpenItemsFromValidatedListsOnly() {
        BriefResponse result = validator.validate(
                response(
                        List.of(new ConfirmedRequirement("Website", "need a website")),
                        List.of(),
                        List.of()),
                MESSAGE);

        assertEquals(List.of("Website"), result.projectBrief().confirmedScope());
        assertEquals(List.of("Blog", "Budget"), result.projectBrief().openItems());
    }

    @Test
    void sortsQuestionsByPriorityAndFixesUnknownPriority() {
        BriefResponse result = validator.validate(
                response(
                        List.of(new ConfirmedRequirement("Website", "need a website")),
                        List.of(),
                        List.of(
                                new ClarificationQuestion("Low one?", "LOW", "Blog"),
                                new ClarificationQuestion("Budget?", "high", "Budget"),
                                new ClarificationQuestion("Odd one?", "URGENT", "Other"))),
                MESSAGE);

        assertEquals("Budget?", result.clarificationQuestions().get(0).question());
        assertEquals("MEDIUM", result.clarificationQuestions().get(1).priority());
        assertEquals("LOW", result.clarificationQuestions().get(2).priority());
    }

    @Test
    void rejectsAnalysisWithNothingUsable() {
        BriefResponse empty = new BriefResponse(
                "",
                null,
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                null,
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                null
        );

        assertThrows(AiServiceException.class,
                () -> validator.validate(empty, MESSAGE));
    }

    @Test
    void ignoresCaseAndPunctuationWhenMatchingQuotes() {
        assertTrue(BriefValidator.appearsIn(
                "WE'D ALSO like a BLOG, maybe!",
                BriefValidator.normalize(MESSAGE)));
    }
}