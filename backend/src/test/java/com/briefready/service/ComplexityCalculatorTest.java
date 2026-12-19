package com.briefready.service;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import org.junit.jupiter.api.Test;

import com.briefready.dto.BriefResponse;
import com.briefready.dto.BriefResponse.ComplexityAssessment;
import com.briefready.dto.BriefResponse.ComplexityItem;
import com.briefready.dto.BriefResponse.DeliverableItem;
import com.briefready.dto.BriefResponse.UnclearRequirement;

class ComplexityCalculatorTest {

    private final ComplexityCalculator calculator = new ComplexityCalculator();

    private BriefResponse createResponse(
            int deliverableCount,
            int technicalCount,
            int integrationCount,
            int unclearCount) {

        return new BriefResponse(
                "Test project",
                null,
                List.of(),
                List.of(),
                createUnclearRequirements(unclearCount),
                List.of(),
                null,
                createDeliverables(deliverableCount),
                createComplexityItems(technicalCount),
                createComplexityItems(integrationCount),
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                null
        );
    }

    private List<DeliverableItem> createDeliverables(int count) {
        return java.util.stream.IntStream.range(0, count)
                .mapToObj(i -> new DeliverableItem(
                        "Deliverable " + i, "CONFIRMED", "evidence"))
                .toList();
    }

    private List<ComplexityItem> createComplexityItems(int count) {
        return java.util.stream.IntStream.range(0, count)
                .mapToObj(i -> new ComplexityItem(
                        "Item " + i, "evidence"))
                .toList();
    }

    private List<UnclearRequirement> createUnclearRequirements(int count) {
        return java.util.stream.IntStream.range(0, count)
                .mapToObj(i -> new UnclearRequirement(
                        "Unclear item " + i, "evidence", "Not clear"))
                .toList();
    }

    @Test
    void calculatesLowComplexity() {

        BriefResponse response = createResponse(2, 0, 0, 1);

        ComplexityAssessment result = calculator.calculate(response);

        assertEquals(3, result.totalScore());
        assertEquals("LOW", result.level());
    }

    @Test
    void calculatesMediumComplexity() {

        BriefResponse response = createResponse(3, 2, 1, 0);

        ComplexityAssessment result = calculator.calculate(response);

        assertEquals(10, result.totalScore());
        assertEquals("MEDIUM", result.level());
    }

    @Test
    void calculatesHighComplexity() {

        BriefResponse response = createResponse(5, 2, 2, 0);

        ComplexityAssessment result = calculator.calculate(response);

        assertEquals(15, result.totalScore());
        assertEquals("HIGH", result.level());
    }

    @Test
    void verifiesScoreBreakdown() {

        BriefResponse response = createResponse(3, 2, 1, 2);

        ComplexityAssessment result = calculator.calculate(response);

        assertEquals(3, result.deliverablePoints());
        assertEquals(4, result.technicalPoints());
        assertEquals(3, result.integrationPoints());
        assertEquals(2, result.unclearPoints());
        assertEquals(12, result.totalScore());
        assertEquals("MEDIUM", result.level());
    }

    @Test
    void handlesEmptyLists() {

        BriefResponse response = createResponse(0, 0, 0, 0);

        ComplexityAssessment result = calculator.calculate(response);

        assertEquals(0, result.totalScore());
        assertEquals("LOW", result.level());
    }
}