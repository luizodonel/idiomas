package com.europass.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "student_progress")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Column(name = "accuracy_score", nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal accuracyScore = BigDecimal.ZERO;

    @Column(name = "fluency_score", nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal fluencyScore = BigDecimal.ZERO;

    @Column(name = "completeness_score", nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal completenessScore = BigDecimal.ZERO;

    @Column(name = "raw_transcription", columnDefinition = "TEXT")
    private String rawTranscription;

    @Column(name = "failed_words_json", columnDefinition = "TEXT")
    private String failedWordsJson;

    @Column(name = "audio_storage_url", length = 500)
    private String audioStorageUrl;

    @Column(name = "completed_at", nullable = false)
    @Builder.Default
    private Instant completedAt = Instant.now();
}
