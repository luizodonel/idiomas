package com.europass.controller;

import com.europass.dto.CurriculumDTOs.*;
import com.europass.model.User;
import com.europass.service.CurriculumService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CurriculumController {

    private final CurriculumService curriculumService;

    @GetMapping("/modules")
    public ResponseEntity<List<ModuleResponse>> listModules(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(curriculumService.listModulesWithProgress(user));
    }

    @PostMapping("/exercises/{exerciseId}/submit")
    public ResponseEntity<ProgressLogResponse> submitExercise(
            @AuthenticationPrincipal User user,
            @PathVariable UUID exerciseId,
            @Valid @RequestBody SubmitExerciseRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(curriculumService.submitExerciseAttempt(user, exerciseId, request));
    }

    @GetMapping("/dashboard/passport-ready")
    public ResponseEntity<PassportReadyDashboardResponse> getPassportReadyDashboard(
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(curriculumService.getPassportReadyDashboard(user));
    }

    @GetMapping("/teacher/students")
    public ResponseEntity<List<StudentSummaryResponse>> listStudents(@AuthenticationPrincipal User teacher) {
        return ResponseEntity.ok(curriculumService.listStudentsForTeacher(teacher));
    }

    @PostMapping("/teacher/exercises/speech")
    public ResponseEntity<ExerciseResponse> createSpeechExercise(
            @AuthenticationPrincipal User teacher,
            @Valid @RequestBody CreateSpeechExerciseRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(curriculumService.createSpeechExercise(teacher, request));
    }

    @DeleteMapping("/teacher/exercises/{exerciseId}")
    public ResponseEntity<Void> deleteExercise(
            @AuthenticationPrincipal User teacher,
            @PathVariable UUID exerciseId
    ) {
        curriculumService.deleteExercise(teacher, exerciseId);
        return ResponseEntity.noContent().build();
    }
}
