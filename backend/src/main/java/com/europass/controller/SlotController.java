package com.europass.controller;

import com.europass.dto.BookingDTOs.BulkSlotCreateRequest;
import com.europass.dto.BookingDTOs.SlotResponse;
import com.europass.model.User;
import com.europass.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SlotController {

    private final BookingService bookingService;

    /**
     * Criacao de grade semanal em lote com blocos obrigatorios de 50m aula + 10m buffer.
     */
    @PostMapping("/teacher/slots/bulk")
    public ResponseEntity<List<SlotResponse>> createBulkSlots(
            @AuthenticationPrincipal User teacher,
            @Valid @RequestBody BulkSlotCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBulkSlots(teacher, request));
    }

    @GetMapping("/teacher/slots")
    public ResponseEntity<List<SlotResponse>> listTeacherSlots(@AuthenticationPrincipal User teacher) {
        return ResponseEntity.ok(bookingService.getTeacherSlots(teacher));
    }

    /**
     * Lista slots disponiveis convertendo UTC em tempo de execucao para o fuso horario do aluno.
     */
    @GetMapping("/slots/available")
    public ResponseEntity<List<SlotResponse>> getAvailableSlots(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) String timezone
    ) {
        return ResponseEntity.ok(bookingService.getAvailableSlots(user, from, to, timezone));
    }
}
