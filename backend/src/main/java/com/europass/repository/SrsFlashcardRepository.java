package com.europass.repository;

import com.europass.model.SrsFlashcard;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface SrsFlashcardRepository extends JpaRepository<SrsFlashcard, UUID> {
    List<SrsFlashcard> findByStudentIdAndNextReviewDateLessThanEqualOrderByNextReviewDateAsc(
            UUID studentId,
            LocalDate date
    );
    List<SrsFlashcard> findByStudentIdOrderByNextReviewDateAsc(UUID studentId);
    boolean existsByStudentIdAndCardFrontIgnoreCase(UUID studentId, String cardFront);
}
