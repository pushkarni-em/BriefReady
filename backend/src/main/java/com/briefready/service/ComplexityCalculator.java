package com.briefready.service;

import java.util.List;

import org.springframework.stereotype.Component;

import com.briefready.dto.BriefResponse;
import com.briefready.dto.BriefResponse.ComplexityAssessment;

@Component
public class ComplexityCalculator {

    public ComplexityAssessment calculate(BriefResponse response) {

        int deliverablePoints = safeSize(response.deliverablesChecklist());
        int technicalPoints = safeSize(response.technicalRequirements()) * 2;
        int integrationPoints = safeSize(response.integrations()) * 3;
        int unclearPoints = safeSize(response.unclearRequirements());

        int totalScore = deliverablePoints
                + technicalPoints
                + integrationPoints
                + unclearPoints;

        String level;
        String explanation;

        if (totalScore <= 5) {
            level = "LOW";
            explanation = "This project has relatively few requirements and appears straightforward.";
        } else if (totalScore <= 12) {
            level = "MEDIUM";
            explanation = "This project has a moderate number of requirements and may need some planning.";
        } else {
            level = "HIGH";
            explanation = "This project has several requirements, technical considerations, or integrations and may need significant planning.";
        }

        return new ComplexityAssessment(
                level,
                totalScore,
                deliverablePoints,
                technicalPoints,
                integrationPoints,
                unclearPoints,
                explanation
        );
    }

    private int safeSize(List<?> items) {
        return items == null ? 0 : items.size();
    }
}