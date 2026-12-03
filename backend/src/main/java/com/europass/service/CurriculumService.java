package com.europass.service;

import com.europass.dto.BookingDTOs.PostLessonTaskResponse;
import com.europass.dto.CurriculumDTOs.*;
import com.europass.exception.ResourceNotFoundException;
import com.europass.model.CourseModule;
import com.europass.model.Exercise;
import com.europass.model.StudentProgress;
import com.europass.model.User;
import com.europass.model.enums.LearningTrack;
import com.europass.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CurriculumService {

    private final CourseModuleRepository moduleRepository;
    private final ExerciseRepository exerciseRepository;
    private final StudentProgressRepository progressRepository;
    private final SrsFlashcardRepository flashcardRepository;
    private final PostLessonTaskRepository postLessonTaskRepository;
    private final SrsFlashcardService flashcardService;
    private final BookingService bookingService;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<ModuleResponse> listModulesWithProgress(User student) {
        List<CourseModule> modules = moduleRepository.findAllByOrderByOrderIndexAsc();
        List<Exercise> allExercises = exerciseRepository.findAllWithModuleOrdered();
        Map<UUID, BigDecimal> bestScores = bestScoreByExercise(student.getId());

        Map<UUID, List<Exercise>> byModule = allExercises.stream()
                .collect(Collectors.groupingBy(e -> e.getModule().getId()));

        List<ModuleResponse> result = new ArrayList<>();
        for (CourseModule mod : modules) {
            List<Exercise> modExercises = byModule.getOrDefault(mod.getId(), List.of());
            List<ExerciseResponse> exerciseDTOs = modExercises.stream()
                    .map(e -> {
                        BigDecimal best = bestScores.get(e.getId());
                        boolean done = best != null && best.compareTo(BigDecimal.valueOf(70)) >= 0;
                        return new ExerciseResponse(
                                e.getId(),
                                mod.getId(),
                                mod.getLanguage(),
                                mod.getTrack(),
                                mod.getTitle(),
                                e.getType(),
                                e.getTitle(),
                                e.getTargetText(),
                                e.getAudioPromptUrl(),
                                e.getOptionsJson(),
                                e.getMetadataJson(),
                                e.getOrderIndex(),
                                best != null ? best : BigDecimal.ZERO,
                                done
                        );
                    })
                    .toList();

            int completed = (int) exerciseDTOs.stream().filter(ExerciseResponse::completed).count();
            int total = exerciseDTOs.size();
            int percent = total == 0 ? 0 : Math.round((completed * 100f) / total);

            result.add(new ModuleResponse(
                    mod.getId(),
                    mod.getLanguage(),
                    mod.getTrack(),
                    mod.getTitle(),
                    mod.getDescription(),
                    mod.getOrderIndex(),
                    total,
                    completed,
                    percent,
                    exerciseDTOs
            ));
        }

        return result;
    }

    @Transactional
    public ProgressLogResponse submitExerciseAttempt(User student, UUID exerciseId, SubmitExerciseRequest req) {
        Exercise exercise = exerciseRepository.findById(exerciseId)
                .orElseThrow(() -> new ResourceNotFoundException("Exercicio nao encontrado."));

        String failedJson = "[]";
        try {
            if (req.failedWords() != null) {
                failedJson = objectMapper.writeValueAsString(req.failedWords());
                flashcardService.addCriticalWordsToRecyclingDeck(student, req.failedWords(), exercise.getTargetText());
            }
        } catch (Exception ignored) {
        }

        StudentProgress saved = progressRepository.save(StudentProgress.builder()
                .student(student)
                .exercise(exercise)
                .accuracyScore(req.accuracyScore())
                .fluencyScore(req.fluencyScore() != null ? req.fluencyScore() : req.accuracyScore())
                .completenessScore(req.completenessScore() != null ? req.completenessScore() : req.accuracyScore())
                .rawTranscription(req.rawTranscription())
                .failedWordsJson(failedJson)
                .build());

        return new ProgressLogResponse(
                saved.getId(),
                exercise.getId(),
                exercise.getTitle(),
                saved.getAccuracyScore(),
                saved.getFluencyScore(),
                saved.getRawTranscription(),
                saved.getCompletedAt()
        );
    }

    /**
     * Dashboard de Prontidao Operacional ("Passport Ready") baseado em competencias
     * praticas de sobrevivencia na Europa em vez de escalas abstratas A1/B2.
     */
    @Transactional(readOnly = true)
    public PassportReadyDashboardResponse getPassportReadyDashboard(User student) {
        List<ModuleResponse> modules = listModulesWithProgress(student);

        Map<LearningTrack, List<ExerciseResponse>> byTrack = new EnumMap<>(LearningTrack.class);
        for (ModuleResponse mod : modules) {
            byTrack.computeIfAbsent(mod.track(), k -> new ArrayList<>()).addAll(mod.exercises());
        }

        List<ReadinessMetric> metrics = List.of(
                buildMetric(LearningTrack.IMMIGRATION, "Pronto para Alfandega", "Controlo de fronteira, vistos e justificativa de entrada", byTrack),
                buildMetric(LearningTrack.HOUSING, "Pronto para Alugar Imovel", "Negociacao com senhorios, caucao e contratos europeus", byTrack),
                buildMetric(LearningTrack.WORK_CORPORATE, "Pronto para Entrevista de Trabalho", "Apresentacao tecnica, reunioes e vocabulario corporativo", byTrack),
                buildMetric(LearningTrack.HEALTHCARE, "Pronto para Emergencia Medica", "Triagem no SNS/NHS, sintomas, alergias e farmacia", byTrack),
                buildMetric(LearningTrack.BANKING, "Pronto para Financas e Documentos", "NIF, PPS, recibos de vencimento e abertura de conta", byTrack),
                buildMetric(LearningTrack.DAILY_ROUTINE, "Pronto para Rotina Local", "Falsos amigos e regionalismos PT-PT e UK", byTrack)
        );

        int totalExercises = modules.stream().mapToInt(ModuleResponse::totalExercises).sum();
        int completedExercises = modules.stream().mapToInt(ModuleResponse::completedExercises).sum();
        int overall = metrics.isEmpty()
                ? 0
                : (int) Math.round(metrics.stream().mapToInt(ReadinessMetric::scorePercent).average().orElse(0));

        int dueCards = flashcardRepository
                .findByStudentIdAndNextReviewDateLessThanEqualOrderByNextReviewDateAsc(student.getId(), LocalDate.now())
                .size();

        List<PostLessonTaskResponse> pendingTasks = postLessonTaskRepository
                .findByStudentIdOrderByCompletedAscCreatedAtDesc(student.getId())
                .stream()
                .filter(t -> !t.isCompleted())
                .map(bookingService::toTaskResponse)
                .toList();

        return new PassportReadyDashboardResponse(
                overall,
                completedExercises,
                totalExercises,
                dueCards,
                pendingTasks.size(),
                student.getLessonCredits() != null ? student.getLessonCredits() : 0,
                metrics,
                pendingTasks
        );
    }

    private ReadinessMetric buildMetric(
            LearningTrack track,
            String label,
            String description,
            Map<LearningTrack, List<ExerciseResponse>> byTrack
    ) {
        List<ExerciseResponse> list = byTrack.getOrDefault(track, List.of());
        int total = list.size();
        int completed = (int) list.stream().filter(ExerciseResponse::completed).count();
        int score = total == 0
                ? 0
                : (int) Math.round(list.stream()
                        .mapToDouble(e -> e.bestScore() != null ? e.bestScore().doubleValue() : 0.0)
                        .average()
                        .orElse(0.0));

        String statusLabel = score >= 80
                ? "Pronto para embarque"
                : (score >= 40 ? "Em preparacao" : "Treino pendente");

        return new ReadinessMetric(track, label, description, score, completed, total, statusLabel);
    }

    private Map<UUID, BigDecimal> bestScoreByExercise(UUID studentId) {
        Map<UUID, BigDecimal> best = new HashMap<>();
        for (StudentProgress sp : progressRepository.findByStudentIdWithExercise(studentId)) {
            UUID exId = sp.getExercise().getId();
            best.merge(exId, sp.getAccuracyScore(), BigDecimal::max);
        }
        return best;
    }
}
