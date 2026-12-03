package com.europass.dto;

import com.europass.model.enums.BookingStatus;
import com.europass.model.enums.SlotStatus;
import jakarta.validation.constraints.*;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public class BookingDTOs {

    public record BulkSlotCreateRequest(
            @NotNull(message = "Data inicial obrigatoria")
            LocalDate startDate,

            @NotNull(message = "Data final obrigatoria")
            LocalDate endDate,

            @NotEmpty(message = "Selecione ao menos um dia da semana")
            List<DayOfWeek> daysOfWeek,

            @NotNull(message = "Horario inicial obrigatorio")
            LocalTime dailyStartTime,

            @NotNull(message = "Horario final obrigatorio")
            LocalTime dailyEndTime,

            String timezone
    ) {}

    public record SlotResponse(
            UUID id,
            UUID teacherId,
            String teacherName,
            Instant startTimeUtc,
            Instant endTimeUtc,
            String startTimeLocal,
            String endTimeLocal,
            String studentTimezone,
            int activeDurationMinutes,
            int bufferMinutes,
            SlotStatus status
    ) {}

    public record CreateBookingRequest(
            @NotNull(message = "Informe o slot desejado")
            UUID slotId,
            String notes
    ) {}

    public record PostLessonTaskInput(
            @NotBlank(message = "Titulo da tarefa obrigatorio")
            String title,
            String description
    ) {}

    public record RegisterPostLessonTasksRequest(
            @NotEmpty(message = "Informe as tarefas praticas pos-aula")
            @Size(min = 1, max = 3, message = "Registre ate 3 tarefas praticas por aula")
            List<PostLessonTaskInput> tasks
    ) {}

    public record PostLessonTaskResponse(
            UUID id,
            UUID bookingId,
            String title,
            String description,
            boolean completed,
            Instant completedAt,
            Instant createdAt
    ) {}

    public record BookingResponse(
            UUID id,
            UUID slotId,
            UUID teacherId,
            String teacherName,
            UUID studentId,
            String studentName,
            Instant startTimeUtc,
            Instant endTimeUtc,
            String startTimeLocal,
            String endTimeLocal,
            String timezone,
            String meetingLink,
            boolean isPreLessonCompleted,
            Instant cancellationDeadline,
            boolean canCancel,
            BookingStatus status,
            String notes,
            List<PostLessonTaskResponse> postLessonTasks
    ) {}
}
