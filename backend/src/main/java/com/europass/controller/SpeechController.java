package com.europass.controller;

import com.europass.dto.SpeechDTOs.PronunciationAssessmentResponse;
import com.europass.model.User;
import com.europass.service.SpeechAssessmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/speech")
@RequiredArgsConstructor
public class SpeechController {

    private final SpeechAssessmentService speechAssessmentService;

    /**
     * Camada B: Recebe audio gravado via MediaRecorder (WebM/WAV), persiste em S3/R2,
     * avalia via Azure Pronunciation Assessment e recicla palavras criticas no Deck SM-2.
     */
    @PostMapping(value = "/assess", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PronunciationAssessmentResponse> assessPronunciation(
            @AuthenticationPrincipal User student,
            @RequestPart("audio") MultipartFile audio,
            @RequestParam("referenceText") String referenceText,
            @RequestParam(value = "language", defaultValue = "en-GB") String language,
            @RequestParam(value = "exerciseId", required = false) UUID exerciseId,
            @RequestParam(value = "clientTranscript", required = false) String clientTranscript
    ) {
        return ResponseEntity.ok(speechAssessmentService.assessPronunciation(
                student, audio, referenceText, language, exerciseId, clientTranscript
        ));
    }
}
