package com.europass.config;

import com.europass.model.LessonSlot;
import com.europass.model.SrsFlashcard;
import com.europass.model.User;
import com.europass.model.enums.SlotStatus;
import com.europass.model.enums.UserRole;
import com.europass.repository.LessonSlotRepository;
import com.europass.repository.SrsFlashcardRepository;
import com.europass.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.*;
import java.time.temporal.ChronoUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final LessonSlotRepository slotRepository;
    private final SrsFlashcardRepository flashcardRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        User teacher = userRepository.findByEmailIgnoreCase("professora@europassidiomas.eu")
                .orElseGet(() -> userRepository.save(User.builder()
                        .name("Dra. Sofia Almeida")
                        .email("professora@europassidiomas.eu")
                        .passwordHash(passwordEncoder.encode("prof1234"))
                        .role(UserRole.TEACHER)
                        .targetCountry("PT")
                        .timezone("Europe/Lisbon")
                        .lessonCredits(0)
                        .build()));

        User student = userRepository.findByEmailIgnoreCase("aluno@europassidiomas.eu")
                .orElseGet(() -> userRepository.save(User.builder()
                        .name("Lucas Ferreira")
                        .email("aluno@europassidiomas.eu")
                        .passwordHash(passwordEncoder.encode("aluno123"))
                        .role(UserRole.STUDENT)
                        .targetCountry("IE")
                        .timezone("America/Sao_Paulo")
                        .lessonCredits(6)
                        .build()));

        // Gera grade inicial de slots 50m + 10m buffer se a professora ainda nao tiver slots futuros
        Instant now = Instant.now();
        Instant horizon = now.plus(14, ChronoUnit.DAYS);
        if (slotRepository.findByTeacherBetween(teacher.getId(), now, horizon).isEmpty()) {
            ZoneId teacherZone = ZoneId.of(teacher.getTimezone());
            LocalDate today = LocalDate.now(teacherZone);
            int[] startHours = {10, 11, 14, 15, 18, 19};

            for (int dayOffset = 2; dayOffset <= 10; dayOffset++) {
                LocalDate date = today.plusDays(dayOffset);
                if (date.getDayOfWeek() == DayOfWeek.SUNDAY) continue;
                for (int hour : startHours) {
                    Instant startUtc = ZonedDateTime.of(date, LocalTime.of(hour, 0), teacherZone).toInstant();
                    Instant endUtc = startUtc.plus(LessonSlot.ACTIVE_LESSON_MINUTES, ChronoUnit.MINUTES);
                    Instant bufferedStart = startUtc.minus(LessonSlot.TECHNICAL_BUFFER_MINUTES, ChronoUnit.MINUTES);
                    Instant bufferedEnd = endUtc.plus(LessonSlot.TECHNICAL_BUFFER_MINUTES, ChronoUnit.MINUTES);

                    if (!slotRepository.existsConflictingSlot(teacher.getId(), bufferedStart, bufferedEnd)) {
                        slotRepository.save(LessonSlot.builder()
                                .teacher(teacher)
                                .startTime(startUtc)
                                .endTime(endUtc)
                                .status(SlotStatus.AVAILABLE)
                                .build());
                    }
                }
            }
            log.info("Grade inicial de slots 50m+10m criada para a professora {}", teacher.getEmail());
        }

        // Flashcards iniciais no deck SM-2 do aluno
        if (flashcardRepository.findByStudentIdOrderByNextReviewDateAsc(student.getId()).isEmpty()) {
            seedFlashcard(student, "Autocarro / Paragem / Bicha", "Termos obrigatorios em PT-PT para Onibus / Ponto / Fila.");
            seedFlashcard(student, "Ground floor vs First floor", "No UK e Irlanda, Ground floor e o terreo e First floor corresponde ao 2o andar.");
            seedFlashcard(student, "Recibo de vencimento (Payslip)", "Comprovante salarial mensal exigido por senhorios e bancos europeus.");
        }
    }

    private void seedFlashcard(User student, String front, String back) {
        flashcardRepository.save(SrsFlashcard.builder()
                .student(student)
                .cardFront(front)
                .cardBack(back)
                .intervalDays(1)
                .repetitionCount(0)
                .easeFactor(2.5)
                .nextReviewDate(LocalDate.now())
                .build());
    }
}
