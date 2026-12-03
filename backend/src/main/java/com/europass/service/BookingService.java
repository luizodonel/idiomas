package com.europass.service;

import com.europass.dto.BookingDTOs.*;
import com.europass.exception.BusinessException;
import com.europass.exception.ResourceNotFoundException;
import com.europass.model.Booking;
import com.europass.model.LessonSlot;
import com.europass.model.PostLessonTask;
import com.europass.model.User;
import com.europass.model.enums.BookingStatus;
import com.europass.model.enums.SlotStatus;
import com.europass.model.enums.UserRole;
import com.europass.repository.BookingRepository;
import com.europass.repository.LessonSlotRepository;
import com.europass.repository.PostLessonTaskRepository;
import com.europass.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BookingService {

    private static final DateTimeFormatter ISO_LOCAL_FMT = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    private final LessonSlotRepository slotRepository;
    private final BookingRepository bookingRepository;
    private final PostLessonTaskRepository postLessonTaskRepository;
    private final UserRepository userRepository;

    @Value("${europass.jitsi.base-url:https://meet.jit.si}")
    private String jitsiBaseUrl;

    /**
     * Cria grade semanal em lote aplicando rigorosamente o bloco de 60 minutos:
     * 50 minutos de aula ativa + 10 minutos de intervalo tecnico obrigatorio.
     */
    @Transactional
    public List<SlotResponse> createBulkSlots(User teacher, BulkSlotCreateRequest req) {
        if (teacher.getRole() != UserRole.TEACHER && teacher.getRole() != UserRole.ADMIN) {
            throw new BusinessException("Apenas professores podem gerar grade de horarios.", HttpStatus.FORBIDDEN);
        }
        if (req.endDate().isBefore(req.startDate())) {
            throw new BusinessException("A data final deve ser igual ou posterior a data inicial.", HttpStatus.BAD_REQUEST);
        }
        if (ChronoUnit.DAYS.between(req.startDate(), req.endDate()) > 60) {
            throw new BusinessException("O intervalo maximo por geracao em lote e de 60 dias.", HttpStatus.BAD_REQUEST);
        }
        if (!req.dailyEndTime().isAfter(req.dailyStartTime().plusMinutes(LessonSlot.ACTIVE_LESSON_MINUTES - 1L))) {
            throw new BusinessException("O intervalo diario precisa comportar ao menos uma aula de 50 minutos.", HttpStatus.BAD_REQUEST);
        }

        ZoneId teacherZone = resolveZone(req.timezone() != null && !req.timezone().isBlank()
                ? req.timezone()
                : teacher.getTimezone());

        List<SlotResponse> created = new ArrayList<>();
        LocalDate date = req.startDate();

        while (!date.isAfter(req.endDate())) {
            if (req.daysOfWeek().contains(date.getDayOfWeek())) {
                LocalTime cursor = req.dailyStartTime();
                while (!cursor.plusMinutes(LessonSlot.ACTIVE_LESSON_MINUTES).isAfter(req.dailyEndTime())) {
                    Instant startUtc = ZonedDateTime.of(date, cursor, teacherZone).toInstant();
                    Instant endUtc = startUtc.plus(LessonSlot.ACTIVE_LESSON_MINUTES, ChronoUnit.MINUTES);

                    // Regra do buffer tecnico de 10 minutos antes e depois de cada aula ativa de 50m
                    Instant bufferedStart = startUtc.minus(LessonSlot.TECHNICAL_BUFFER_MINUTES, ChronoUnit.MINUTES);
                    Instant bufferedEnd = endUtc.plus(LessonSlot.TECHNICAL_BUFFER_MINUTES, ChronoUnit.MINUTES);

                    if (startUtc.isAfter(Instant.now())
                            && !slotRepository.existsConflictingSlot(teacher.getId(), bufferedStart, bufferedEnd)) {
                        LessonSlot saved = slotRepository.save(LessonSlot.builder()
                                .teacher(teacher)
                                .startTime(startUtc)
                                .endTime(endUtc)
                                .status(SlotStatus.AVAILABLE)
                                .build());
                        created.add(toSlotResponse(saved, teacherZone));
                    }

                    // Avanca exatamente 60 minutos (50m aula + 10m intervalo tecnico)
                    cursor = cursor.plusMinutes(LessonSlot.TOTAL_BLOCK_MINUTES);
                }
            }
            date = date.plusDays(1);
        }

        return created;
    }

    /**
     * Lista horarios disponiveis em UTC convertendo dinamicamente para o fuso horario do aluno.
     */
    @Transactional(readOnly = true)
    public List<SlotResponse> getAvailableSlots(User viewer, Instant from, Instant to, String overrideTimezone) {
        Instant rangeStart = from != null && from.isAfter(Instant.now()) ? from : Instant.now();
        Instant rangeEnd = to != null ? to : rangeStart.plus(14, ChronoUnit.DAYS);
        ZoneId targetZone = resolveZone(overrideTimezone != null && !overrideTimezone.isBlank()
                ? overrideTimezone
                : viewer.getTimezone());

        return slotRepository.findByStatusBetween(SlotStatus.AVAILABLE, rangeStart, rangeEnd)
                .stream()
                .map(slot -> toSlotResponse(slot, targetZone))
                .toList();
    }

    /**
     * Reserva atomica com trava pessimista (SELECT ... FOR UPDATE) + @Version Optimistic Locking,
     * validacao de creditos do aluno e geracao da sala Jitsi Meet isolada da VPS.
     */
    @Transactional
    public BookingResponse bookSlot(User authenticatedStudent, CreateBookingRequest req) {
        User student = userRepository.findById(authenticatedStudent.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Aluno nao encontrado."));

        if (student.getRole() == UserRole.TEACHER) {
            throw new BusinessException("Contas de professor nao podem reservar aulas como aluno.", HttpStatus.BAD_REQUEST);
        }
        if (student.getLessonCredits() == null || student.getLessonCredits() <= 0) {
            throw new BusinessException(
                    "Saldo de creditos insuficiente para agendar nova aula de 50 minutos.",
                    HttpStatus.PAYMENT_REQUIRED
            );
        }

        // Lock transacional no slot para impedir overbooking simultaneo
        LessonSlot slot = slotRepository.findByIdWithLock(req.slotId())
                .orElseThrow(() -> new ResourceNotFoundException("Horario nao encontrado."));

        if (slot.getStatus() != SlotStatus.AVAILABLE || bookingRepository.existsBySlotId(slot.getId())) {
            throw new BusinessException(
                    "Este horario ja foi reservado ou nao esta mais disponivel.",
                    HttpStatus.CONFLICT
            );
        }
        if (!slot.getStartTime().isAfter(Instant.now())) {
            throw new BusinessException("Nao e possivel reservar um horario que ja iniciou.", HttpStatus.BAD_REQUEST);
        }

        // Garantia adicional do contrato de duracao 50m
        long durationMinutes = ChronoUnit.MINUTES.between(slot.getStartTime(), slot.getEndTime());
        if (durationMinutes != LessonSlot.ACTIVE_LESSON_MINUTES) {
            throw new BusinessException("Slot fora do padrao obrigatorio de 50 minutos de aula ativa.");
        }

        slot.setStatus(SlotStatus.BOOKED);
        slotRepository.save(slot);

        student.setLessonCredits(student.getLessonCredits() - 1);
        userRepository.save(student);

        UUID bookingId = UUID.randomUUID();
        String roomSecret = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String cleanBase = jitsiBaseUrl.endsWith("/")
                ? jitsiBaseUrl.substring(0, jitsiBaseUrl.length() - 1)
                : jitsiBaseUrl;
        String meetingLink = String.format("%s/europass-%s-%s", cleanBase, bookingId, roomSecret);

        Booking booking = Booking.builder()
                .id(bookingId)
                .slot(slot)
                .student(student)
                .meetingLink(meetingLink)
                .preLessonCompleted(false)
                .cancellationDeadline(slot.getStartTime().minus(24, ChronoUnit.HOURS))
                .status(BookingStatus.CONFIRMED)
                .notes(req.notes() != null ? req.notes().trim() : null)
                .build();

        booking = bookingRepository.save(booking);
        return toBookingResponse(booking, resolveZone(student.getTimezone()));
    }

    /**
     * Cancela reserva bloqueando estritamente quando faltarem menos de 24 horas para o inicio.
     */
    @Transactional
    public BookingResponse cancelBooking(User actor, UUID bookingId) {
        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Agendamento nao encontrado."));

        boolean isOwner = booking.getStudent().getId().equals(actor.getId());
        boolean isTeacherOrAdmin = actor.getRole() == UserRole.TEACHER || actor.getRole() == UserRole.ADMIN;
        if (!isOwner && !isTeacherOrAdmin) {
            throw new BusinessException("Voce nao tem permissao para cancelar este agendamento.", HttpStatus.FORBIDDEN);
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new BusinessException("Apenas agendamentos confirmados podem ser cancelados.");
        }

        // Regra obrigatoria: bloqueio de cancelamento/reagendamento com menos de 24 horas
        Instant now = Instant.now();
        if (!isTeacherOrAdmin && now.isAfter(booking.getCancellationDeadline())) {
            throw new BusinessException(
                    "Cancelamento bloqueado: o prazo minimo de 24 horas antes do inicio da aula ja foi ultrapassado.",
                    HttpStatus.UNPROCESSABLE_ENTITY
            );
        }

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        LessonSlot slot = booking.getSlot();
        if (slot.getStartTime().isAfter(now)) {
            slot.setStatus(SlotStatus.AVAILABLE);
            slotRepository.save(slot);
        }

        User student = booking.getStudent();
        student.setLessonCredits(student.getLessonCredits() + 1);
        userRepository.save(student);

        return toBookingResponse(booking, resolveZone(actor.getTimezone()));
    }

    /**
     * Gatilho de desbloqueio da aula ao vivo (Microlearning obrigatorio de 5 minutos).
     */
    @Transactional
    public BookingResponse completePreLesson(User student, UUID bookingId) {
        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Agendamento nao encontrado."));

        if (!booking.getStudent().getId().equals(student.getId()) && student.getRole() != UserRole.ADMIN) {
            throw new BusinessException("Apenas o aluno titular pode concluir o aquecimento desta aula.", HttpStatus.FORBIDDEN);
        }

        booking.setPreLessonCompleted(true);
        booking = bookingRepository.save(booking);
        return toBookingResponse(booking, resolveZone(student.getTimezone()));
    }

    /**
     * Professora registra ate 3 tarefas praticas pos-aula que geram pendencias para o aluno.
     */
    @Transactional
    public List<PostLessonTaskResponse> registerPostLessonTasks(
            User teacher,
            UUID bookingId,
            RegisterPostLessonTasksRequest req
    ) {
        if (teacher.getRole() != UserRole.TEACHER && teacher.getRole() != UserRole.ADMIN) {
            throw new BusinessException("Apenas professores podem registrar tarefas pos-aula.", HttpStatus.FORBIDDEN);
        }

        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Agendamento nao encontrado."));

        List<PostLessonTask> saved = new ArrayList<>();
        for (PostLessonTaskInput input : req.tasks()) {
            PostLessonTask task = PostLessonTask.builder()
                    .booking(booking)
                    .student(booking.getStudent())
                    .title(input.title().trim())
                    .description(input.description() != null ? input.description().trim() : null)
                    .completed(false)
                    .build();
            saved.add(postLessonTaskRepository.save(task));
        }

        return saved.stream().map(this::toTaskResponse).toList();
    }

    @Transactional
    public PostLessonTaskResponse completePostLessonTask(User student, UUID taskId) {
        PostLessonTask task = postLessonTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Tarefa pratica nao encontrada."));

        if (!task.getStudent().getId().equals(student.getId()) && student.getRole() != UserRole.ADMIN) {
            throw new BusinessException("Apenas o aluno destinatario pode validar esta tarefa.", HttpStatus.FORBIDDEN);
        }

        task.setCompleted(true);
        task.setCompletedAt(Instant.now());
        return toTaskResponse(postLessonTaskRepository.save(task));
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(User user) {
        ZoneId zone = resolveZone(user.getTimezone());
        List<Booking> list = (user.getRole() == UserRole.TEACHER || user.getRole() == UserRole.ADMIN)
                ? bookingRepository.findByTeacherIdWithDetails(user.getId())
                : bookingRepository.findByStudentIdWithDetails(user.getId());
        return list.stream().map(b -> toBookingResponse(b, zone)).toList();
    }

    @Transactional(readOnly = true)
    public List<SlotResponse> getTeacherSlots(User teacher) {
        ZoneId zone = resolveZone(teacher.getTimezone());
        Instant from = Instant.now().minus(1, ChronoUnit.DAYS);
        Instant to = Instant.now().plus(30, ChronoUnit.DAYS);
        return slotRepository.findByTeacherBetween(teacher.getId(), from, to)
                .stream()
                .map(s -> toSlotResponse(s, zone))
                .toList();
    }

    private SlotResponse toSlotResponse(LessonSlot s, ZoneId zone) {
        return new SlotResponse(
                s.getId(),
                s.getTeacher().getId(),
                s.getTeacher().getName(),
                s.getStartTime(),
                s.getEndTime(),
                s.getStartTime().atZone(zone).format(ISO_LOCAL_FMT),
                s.getEndTime().atZone(zone).format(ISO_LOCAL_FMT),
                zone.getId(),
                LessonSlot.ACTIVE_LESSON_MINUTES,
                LessonSlot.TECHNICAL_BUFFER_MINUTES,
                s.getStatus()
        );
    }

    private BookingResponse toBookingResponse(Booking b, ZoneId zone) {
        LessonSlot s = b.getSlot();
        boolean canCancel = b.getStatus() == BookingStatus.CONFIRMED
                && Instant.now().isBefore(b.getCancellationDeadline());

        List<PostLessonTaskResponse> tasks = postLessonTaskRepository
                .findByBookingIdOrderByCreatedAtAsc(b.getId())
                .stream()
                .map(this::toTaskResponse)
                .toList();

        // Seguranca pedagogica: so expoe o link Jitsi se o microlearning pre-aula estiver concluido
        // (ou se quem consulta for a professora)
        return new BookingResponse(
                b.getId(),
                s.getId(),
                s.getTeacher().getId(),
                s.getTeacher().getName(),
                b.getStudent().getId(),
                b.getStudent().getName(),
                s.getStartTime(),
                s.getEndTime(),
                s.getStartTime().atZone(zone).format(ISO_LOCAL_FMT),
                s.getEndTime().atZone(zone).format(ISO_LOCAL_FMT),
                zone.getId(),
                b.isPreLessonCompleted() ? b.getMeetingLink() : null,
                b.isPreLessonCompleted(),
                b.getCancellationDeadline(),
                canCancel,
                b.getStatus(),
                b.getNotes(),
                tasks
        );
    }

    public PostLessonTaskResponse toTaskResponse(PostLessonTask t) {
        return new PostLessonTaskResponse(
                t.getId(),
                t.getBooking().getId(),
                t.getTitle(),
                t.getDescription(),
                t.isCompleted(),
                t.getCompletedAt(),
                t.getCreatedAt()
        );
    }

    private ZoneId resolveZone(String tz) {
        try {
            return (tz == null || tz.isBlank()) ? ZoneId.of("UTC") : ZoneId.of(tz);
        } catch (Exception e) {
            return ZoneId.of("UTC");
        }
    }
}
