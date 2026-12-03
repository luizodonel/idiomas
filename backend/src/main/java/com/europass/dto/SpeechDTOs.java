package com.europass.dto;

import java.math.BigDecimal;
import java.util.List;

public class SpeechDTOs {

    public record WordAssessment(
            String word,
            BigDecimal accuracyScore,
            String errorType
    ) {}

    public record PronunciationAssessmentResponse(
            String provider,
            String referenceText,
            String recognizedText,
            BigDecimal accuracyScore,
            BigDecimal fluencyScore,
            BigDecimal completenessScore,
            List<WordAssessment> words,
            String audioStorageUrl,
            int addedFlashcardsCount
    ) {}
}
