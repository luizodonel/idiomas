package com.europass.controller;

import com.europass.dto.BookingDTOs.*;
import com.europass.model.User;
import com.europass.service.BookingService;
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
public class BookingController {

    private final BookingService bookingService;

    @GetMapping("/bookings")
    public ResponseEntity<List<BookingResponse>> getMyBookings(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(bookingService.getMyBookings(user));
    }

    @PostMapping("/bookings")
    public ResponseEntity<BookingResponse> createBooking(
            @AuthenticationPrincipal User student,
            @Valid @RequestBody CreateBookingRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.bookSlot(student, request));
    }

    @PostMapping("/bookings/{id}/cancel")
    public ResponseEntity<BookingResponse> cancelBooking(
            @AuthenticationPrincipal User user,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(bookingService.cancelBooking(user, id));
    }

    @PostMapping("/bookings/{id}/complete-pre-lesson")
    public ResponseEntity<BookingResponse> completePreLesson(
            @AuthenticationPrincipal User student,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(bookingService.completePreLesson(student, id));
    }

    @PostMapping("/teacher/bookings/{id}/tasks")
    public ResponseEntity<List<PostLessonTaskResponse>> registerPostLessonTasks(
            @AuthenticationPrincipal User teacher,
            @PathVariable UUID id,
            @Valid @RequestBody RegisterPostLessonTasksRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.registerPostLessonTasks(teacher, id, request));
    }

    @PatchMapping("/bookings/tasks/{taskId}/complete")
    public ResponseEntity<PostLessonTaskResponse> completePostLessonTask(
            @AuthenticationPrincipal User student,
            @PathVariable UUID taskId
    ) {
        return ResponseEntity.ok(bookingService.completePostLessonTask(student, taskId));
    }
}
