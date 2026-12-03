package com.europass.controller;

import com.europass.dto.CurriculumDTOs.FlashcardResponse;
import com.europass.dto.CurriculumDTOs.ReviewFlashcardRequest;
import com.europass.model.User;
import com.europass.service.SrsFlashcardService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/flashcards")
@RequiredArgsConstructor
public class FlashcardController {

    private final SrsFlashcardService flashcardService;

    @GetMapping
    public ResponseEntity<List<FlashcardResponse>> listFlashcards(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "false") boolean dueOnly
    ) {
        return ResponseEntity.ok(flashcardService.listMyFlashcards(user, dueOnly));
    }

    @PostMapping("/{cardId}/review")
    public ResponseEntity<FlashcardResponse> reviewFlashcard(
            @AuthenticationPrincipal User user,
            @PathVariable UUID cardId,
            @Valid @RequestBody ReviewFlashcardRequest request
    ) {
        return ResponseEntity.ok(flashcardService.reviewCard(user, cardId, request.quality()));
    }
}
