package com.europass.service;

import com.europass.dto.CurriculumDTOs.FlashcardResponse;
import com.europass.exception.BusinessException;
import com.europass.exception.ResourceNotFoundException;
import com.europass.model.SrsFlashcard;
import com.europass.model.User;
import com.europass.repository.SrsFlashcardRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Implementacao do algoritmo SM-2 (SuperMemo 2) de repeticao espacada
 * para reciclagem automatica de palavras com baixa acuracia fonetica.
 */
@Service
@RequiredArgsConstructor
public class SrsFlashcardService {

    private final SrsFlashcardRepository flashcardRepository;

    @Transactional(readOnly = true)
    public List<FlashcardResponse> listMyFlashcards(User student, boolean dueOnly) {
        LocalDate today = LocalDate.now();
        List<SrsFlashcard> cards = dueOnly
                ? flashcardRepository.findByStudentIdAndNextReviewDateLessThanEqualOrderByNextReviewDateAsc(student.getId(), today)
                : flashcardRepository.findByStudentIdOrderByNextReviewDateAsc(student.getId());

        return cards.stream().map(c -> toResponse(c, today)).toList();
    }

    @Transactional
    public int addCriticalWordsToRecyclingDeck(User student, List<String> failedWords, String contextSentence) {
        if (failedWords == null || failedWords.isEmpty()) {
            return 0;
        }

        int added = 0;
        for (String rawWord : failedWords) {
            if (rawWord == null) continue;
            String clean = rawWord.replaceAll("[^\\p{L}\\p{N}'-]", "").trim();
            if (clean.length() < 3) continue;

            if (!flashcardRepository.existsByStudentIdAndCardFrontIgnoreCase(student.getId(), clean)) {
                String back = contextSentence != null && !contextSentence.isBlank()
                        ? "Palavra critica reciclada do treino de fala. Contexto: \"" + contextSentence + "\""
                        : "Palavra critica identificada no treino de pronuncia. Pratique em voz alta.";

                flashcardRepository.save(SrsFlashcard.builder()
                        .student(student)
                        .cardFront(clean)
                        .cardBack(back)
                        .intervalDays(1)
                        .repetitionCount(0)
                        .easeFactor(2.5)
                        .nextReviewDate(LocalDate.now())
                        .build());
                added++;
            }
        }
        return added;
    }

    /**
     * Aplica o algoritmo SM-2 com nota de qualidade (0 a 5):
     * - quality < 3: reinicia repeticoes e agenda revisao para 1 dia.
     * - quality >= 3: calcula proximo intervalo (1d -> 6d -> interval * easeFactor)
     *   e ajusta easeFactor com piso minimo de 1.3.
     */
    @Transactional
    public FlashcardResponse reviewCard(User student, UUID cardId, int quality) {
        SrsFlashcard card = flashcardRepository.findById(cardId)
                .orElseThrow(() -> new ResourceNotFoundException("Flashcard nao encontrado."));

        if (!card.getStudent().getId().equals(student.getId())) {
            throw new BusinessException("Acesso negado a este flashcard.", HttpStatus.FORBIDDEN);
        }

        double ef = card.getEaseFactor();
        int repetitions = card.getRepetitionCount();
        int interval = card.getIntervalDays();

        if (quality < 3) {
            repetitions = 0;
            interval = 1;
        } else {
            if (repetitions == 0) {
                interval = 1;
            } else if (repetitions == 1) {
                interval = 6;
            } else {
                interval = (int) Math.round(interval * ef);
            }
            repetitions++;
        }

        ef = ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
        if (ef < 1.3) {
            ef = 1.3;
        }

        card.setRepetitionCount(repetitions);
        card.setIntervalDays(Math.max(1, interval));
        card.setEaseFactor(Math.round(ef * 100.0) / 100.0);
        card.setNextReviewDate(LocalDate.now().plusDays(card.getIntervalDays()));

        return toResponse(flashcardRepository.save(card), LocalDate.now());
    }

    private FlashcardResponse toResponse(SrsFlashcard c, LocalDate today) {
        return new FlashcardResponse(
                c.getId(),
                c.getCardFront(),
                c.getCardBack(),
                c.getAudioUrl(),
                c.getIntervalDays(),
                c.getRepetitionCount(),
                c.getEaseFactor(),
                c.getNextReviewDate(),
                !c.getNextReviewDate().isAfter(today)
        );
    }
}
