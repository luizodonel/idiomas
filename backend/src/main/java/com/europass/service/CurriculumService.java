package com.europass.service;

import com.europass.dto.BookingDTOs.PostLessonTaskResponse;
import com.europass.dto.CurriculumDTOs.*;
import com.europass.exception.BusinessException;
import com.europass.exception.ResourceNotFoundException;
import com.europass.model.CourseModule;
import com.europass.model.Exercise;
import com.europass.model.StudentProgress;
import com.europass.model.User;
import com.europass.model.enums.ExerciseType;
import com.europass.model.enums.LanguageCode;
import com.europass.model.enums.LearningTrack;
import com.europass.model.enums.UserRole;
import com.europass.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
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
    private final UserRepository userRepository;
    private final SrsFlashcardService flashcardService;
    private final BookingService bookingService;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<ModuleResponse> listModulesWithProgress(User viewer) {
        List<CourseModule> modules = moduleRepository.findAllByOrderByOrderIndexAsc();
        boolean isTeacherOrAdmin = viewer.getRole() == UserRole.TEACHER || viewer.getRole() == UserRole.ADMIN;

        List<Exercise> visibleExercises = isTeacherOrAdmin
                ? exerciseRepository.findAllWithModuleOrdered()
                : exerciseRepository.findVisibleForStudent(viewer.getId());

        Map<UUID, BigDecimal> bestScores = bestScoreByExercise(viewer.getId());

        Map<UUID, List<Exercise>> byModule = visibleExercises.stream()
                .collect(Collectors.groupingBy(e -> e.getModule().getId()));

        List<ModuleResponse> result = new ArrayList<>();
        for (CourseModule mod : modules) {
            List<Exercise> modExercises = byModule.getOrDefault(mod.getId(), List.of());
            List<ExerciseResponse> exerciseDTOs = modExercises.stream()
                    .map(e -> toExerciseResponse(e, mod, bestScores.get(e.getId())))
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

    @Transactional(readOnly = true)
    public List<StudentSummaryResponse> listStudentsForTeacher(User teacher) {
        if (teacher.getRole() != UserRole.TEACHER && teacher.getRole() != UserRole.ADMIN) {
            throw new BusinessException("Apenas professores podem listar alunos.", HttpStatus.FORBIDDEN);
        }
        return userRepository.findByRole(UserRole.STUDENT).stream()
                .sorted(Comparator.comparing(User::getName, String.CASE_INSENSITIVE_ORDER))
                .map(s -> new StudentSummaryResponse(s.getId(), s.getName(), s.getEmail(), s.getTargetCountry()))
                .toList();
    }

    /**
     * Permite ao professor cadastrar novas frases de pronuncia para todos os alunos (targetStudentId == null)
     * ou de forma personalizada para um aluno especifico.
     */
    @Transactional
    public ExerciseResponse createSpeechExercise(User teacher, CreateSpeechExerciseRequest req) {
        if (teacher.getRole() != UserRole.TEACHER && teacher.getRole() != UserRole.ADMIN) {
            throw new BusinessException("Apenas professores podem cadastrar frases de exercicios.", HttpStatus.FORBIDDEN);
        }

        CourseModule module = moduleRepository.findById(req.moduleId())
                .orElseThrow(() -> new ResourceNotFoundException("Modulo nao encontrado."));

        User targetStudent = null;
        if (req.targetStudentId() != null) {
            targetStudent = userRepository.findById(req.targetStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Aluno especificado nao encontrado."));
            if (targetStudent.getRole() != UserRole.STUDENT) {
                throw new BusinessException("O destinatario da frase personalizada deve ser um aluno.", HttpStatus.BAD_REQUEST);
            }
        }

        String speechLang = (req.speechLang() != null && !req.speechLang().isBlank())
                ? req.speechLang().trim()
                : (module.getLanguage() == LanguageCode.PT_PT ? "pt-PT" : "en-GB");

        String context = (req.context() != null && !req.context().isBlank())
                ? req.context().trim()
                : (targetStudent != null ? "Aula personalizada - " + module.getTitle() : module.getTitle());

        String metadataJson;
        try {
            metadataJson = objectMapper.writeValueAsString(Map.of(
                    "speechLang", speechLang,
                    "context", context,
                    "passingScore", 80
            ));
        } catch (Exception ex) {
            metadataJson = "{\"speechLang\":\"" + speechLang + "\"}";
        }

        int nextOrder = exerciseRepository.findByModuleIdOrderByOrderIndexAsc(module.getId()).size() + 1;

        Exercise saved = exerciseRepository.save(Exercise.builder()
                .module(module)
                .type(ExerciseType.SPEECH_PRONUNCIATION)
                .title(req.title().trim())
                .targetText(req.targetText().trim())
                .metadataJson(metadataJson)
                .targetStudent(targetStudent)
                .createdByTeacher(teacher)
                .orderIndex(nextOrder)
                .build());

        return toExerciseResponse(saved, module, BigDecimal.ZERO);
    }

    @Transactional
    public void deleteExercise(User teacher, UUID exerciseId) {
        if (teacher.getRole() != UserRole.TEACHER && teacher.getRole() != UserRole.ADMIN) {
            throw new BusinessException("Apenas professores podem remover exercicios.", HttpStatus.FORBIDDEN);
        }
        Exercise exercise = exerciseRepository.findById(exerciseId)
                .orElseThrow(() -> new ResourceNotFoundException("Exercicio nao encontrado."));
        exerciseRepository.delete(exercise);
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

    private ExerciseResponse toExerciseResponse(Exercise e, CourseModule mod, BigDecimal best) {
        boolean done = best != null && best.compareTo(BigDecimal.valueOf(70)) >= 0;
        User target = e.getTargetStudent();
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
                done,
                target != null ? target.getId() : null,
                target != null ? target.getName() : null,
                target != null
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
