package com.europass.dto;

import com.europass.model.enums.ExerciseType;
import com.europass.model.enums.LanguageCode;
import com.europass.model.enums.LearningTrack;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public class CurriculumDTOs {

    public record ExerciseResponse(
            UUID id,
            UUID moduleId,
            LanguageCode language,
            LearningTrack track,
            String moduleTitle,
            ExerciseType type,
            String title,
            String targetText,
            String audioPromptUrl,
            String optionsJson,
            String metadataJson,
            Integer orderIndex,
            BigDecimal bestScore,
            boolean completed,
            UUID targetStudentId,
            String targetStudentName,
            boolean personalized
    ) {}

    public record CreateSpeechExerciseRequest(
            @NotNull(message = "Selecione o modulo da frase")
            UUID moduleId,

            @NotBlank(message = "Informe o titulo do exercicio")
            @Size(min = 3, max = 180)
            String title,

            @NotBlank(message = "Informe a frase alvo para pronuncia")
            @Size(min = 4, max = 1000)
            String targetText,

            String speechLang,
            String context,
            UUID targetStudentId
    ) {}

    public record StudentSummaryResponse(
            UUID id,
            String name,
            String email,
            String targetCountry
    ) {}

    public record ModuleResponse(
            UUID id,
            LanguageCode language,
            LearningTrack track,
            String title,
            String description,
            Integer orderIndex,
            int totalExercises,
            int completedExercises,
            int progressPercent,
            List<ExerciseResponse> exercises
    ) {}

    public record SubmitExerciseRequest(
            @NotNull @Min(0) @Max(100)
            BigDecimal accuracyScore,
            BigDecimal fluencyScore,
            BigDecimal completenessScore,
            String rawTranscription,
            List<String> failedWords
    ) {}

    public record ReadinessMetric(
            LearningTrack track,
            String label,
            String description,
            int scorePercent,
            int completedExercises,
            int totalExercises,
            String statusLabel
    ) {}

    public record PassportReadyDashboardResponse(
            int overallReadinessPercent,
            int completedExercisesCount,
            int totalExercisesCount,
            int dueFlashcardsCount,
            int pendingTasksCount,
            int remainingCredits,
            List<ReadinessMetric> competencies,
            List<BookingDTOs.PostLessonTaskResponse> pendingTasks
    ) {}

    public record FlashcardResponse(
            UUID id,
            String cardFront,
            String cardBack,
            String audioUrl,
            Integer intervalDays,
            Integer repetitionCount,
            Double easeFactor,
            LocalDate nextReviewDate,
            boolean dueToday
    ) {}

    public record ReviewFlashcardRequest(
            @NotNull @Min(0) @Max(5)
            Integer quality
    ) {}

    public record ProgressLogResponse(
            UUID id,
            UUID exerciseId,
            String exerciseTitle,
            BigDecimal accuracyScore,
            BigDecimal fluencyScore,
            String rawTranscription,
            Instant completedAt
    ) {}
}
