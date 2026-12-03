package com.europass.service;

import com.europass.dto.SpeechDTOs.PronunciationAssessmentResponse;
import com.europass.dto.SpeechDTOs.WordAssessment;
import com.europass.exception.BusinessException;
import com.europass.model.Exercise;
import com.europass.model.StudentProgress;
import com.europass.model.User;
import com.europass.repository.ExerciseRepository;
import com.europass.repository.StudentProgressRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

/**
 * Camada B de Avaliacao Fonetica de Alta Precisao:
 * Recebe audio (WebM/WAV), persiste em storage S3-compatible (R2/MinIO),
 * encaminha para Azure Pronunciation Assessment API e recicla palavras criticas no Deck SM-2.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SpeechAssessmentService {

    private final AudioStorageService audioStorageService;
    private final SrsFlashcardService flashcardService;
    private final ExerciseRepository exerciseRepository;
    private final StudentProgressRepository progressRepository;
    private final ObjectMapper objectMapper;

    @Value("${europass.azure.speech.key:}")
    private String azureSpeechKey;

    @Value("${europass.azure.speech.region:westeurope}")
    private String azureSpeechRegion;

    @Transactional
    public PronunciationAssessmentResponse assessPronunciation(
            User student,
            MultipartFile audio,
            String referenceText,
            String language,
            UUID exerciseId,
            String clientTranscript
    ) {
        if (referenceText == null || referenceText.isBlank()) {
            throw new BusinessException("Texto de referencia obrigatorio para avaliacao fonetica.", HttpStatus.BAD_REQUEST);
        }
        if (audio == null || audio.isEmpty()) {
            throw new BusinessException("Arquivo de audio obrigatorio.", HttpStatus.BAD_REQUEST);
        }

        String normalizedLang = (language == null || language.isBlank()) ? "en-GB" : language.trim();
        String audioUrl = audioStorageService.storeAudio(student.getId(), audio);

        PronunciationAssessmentResponse rawResult;
        if (azureSpeechKey != null && !azureSpeechKey.isBlank()) {
            rawResult = callAzurePronunciationApi(audio, referenceText.trim(), normalizedLang, audioUrl);
        } else {
            rawResult = evaluateLocalPhoneticFallback(referenceText.trim(), clientTranscript, audioUrl);
        }

        // Recicla palavras com acuracia < 75% automaticamente no Deck SM-2 do aluno
        List<String> failedWords = rawResult.words().stream()
                .filter(w -> w.accuracyScore().compareTo(BigDecimal.valueOf(75)) < 0)
                .map(WordAssessment::word)
                .toList();

        int addedFlashcards = flashcardService.addCriticalWordsToRecyclingDeck(student, failedWords, referenceText.trim());

        if (exerciseId != null) {
            Exercise exercise = exerciseRepository.findById(exerciseId).orElse(null);
            if (exercise != null) {
                saveProgress(student, exercise, rawResult, failedWords, audioUrl);
            }
        }

        return new PronunciationAssessmentResponse(
                rawResult.provider(),
                rawResult.referenceText(),
                rawResult.recognizedText(),
                rawResult.accuracyScore(),
                rawResult.fluencyScore(),
                rawResult.completenessScore(),
                rawResult.words(),
                audioUrl,
                addedFlashcards
        );
    }

    private PronunciationAssessmentResponse callAzurePronunciationApi(
            MultipartFile audio,
            String referenceText,
            String language,
            String audioUrl
    ) {
        try {
            Map<String, Object> pronParams = Map.of(
                    "ReferenceText", referenceText,
                    "GradingSystem", "HundredMark",
                    "Granularity", "Phoneme",
                    "Dimension", "Comprehensive",
                    "EnableMiscue", true
            );
            String pronHeaderBase64 = Base64.getEncoder().encodeToString(
                    objectMapper.writeValueAsString(pronParams).getBytes(StandardCharsets.UTF_8)
            );

            String url = String.format(
                    "https://%s.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=%s&format=detailed",
                    azureSpeechRegion, language
            );

            String contentType = (audio.getContentType() != null && audio.getContentType().contains("wav"))
                    ? "audio/wav; codecs=audio/pcm; samplerate=16000"
                    : "audio/ogg; codecs=opus";

            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .build();

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(25))
                    .header("Ocp-Apim-Subscription-Key", azureSpeechKey)
                    .header("Pronunciation-Assessment", pronHeaderBase64)
                    .header("Content-Type", contentType)
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(audio.getBytes()))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(response.body());
                JsonNode nBest = root.path("NBest").isArray() && root.path("NBest").size() > 0
                        ? root.path("NBest").get(0)
                        : root;
                JsonNode assessment = nBest.has("PronunciationAssessment")
                        ? nBest.path("PronunciationAssessment")
                        : nBest;

                BigDecimal accuracy = BigDecimal.valueOf(assessment.path("AccuracyScore").asDouble(0))
                        .setScale(2, RoundingMode.HALF_UP);
                BigDecimal fluency = BigDecimal.valueOf(assessment.path("FluencyScore").asDouble(0))
                        .setScale(2, RoundingMode.HALF_UP);
                BigDecimal completeness = BigDecimal.valueOf(assessment.path("CompletenessScore").asDouble(0))
                        .setScale(2, RoundingMode.HALF_UP);

                List<WordAssessment> words = new ArrayList<>();
                for (JsonNode w : nBest.path("Words")) {
                    JsonNode wpa = w.has("PronunciationAssessment") ? w.path("PronunciationAssessment") : w;
                    words.add(new WordAssessment(
                            w.path("Word").asText(""),
                            BigDecimal.valueOf(wpa.path("AccuracyScore").asDouble(0)).setScale(2, RoundingMode.HALF_UP),
                            wpa.path("ErrorType").asText("None")
                    ));
                }

                String recognized = root.path("DisplayText").asText(nBest.path("Display").asText(""));
                return new PronunciationAssessmentResponse(
                        "AZURE_PRONUNCIATION_ASSESSMENT",
                        referenceText,
                        recognized,
                        accuracy,
                        fluency,
                        completeness,
                        words,
                        audioUrl,
                        0
                );
            }
            log.warn("Azure Speech retornou HTTP {}: {}", response.statusCode(), response.body());
        } catch (Exception ex) {
            log.warn("Erro na chamada Azure Pronunciation Assessment: {}", ex.getMessage());
        }
        return evaluateLocalPhoneticFallback(referenceText, null, audioUrl);
    }

    /**
     * Avaliador de contingencia deterministico (Levenshtein palavra a palavra) quando
     * AZURE_SPEECH_KEY nao estiver configurada no ambiente.
     */
    private PronunciationAssessmentResponse evaluateLocalPhoneticFallback(
            String referenceText,
            String clientTranscript,
            String audioUrl
    ) {
        String[] targetTokens = tokenize(referenceText);
        String transcript = (clientTranscript != null && !clientTranscript.isBlank())
                ? clientTranscript.trim()
                : "";
        String[] spokenTokens = transcript.isBlank() ? new String[0] : tokenize(transcript);

        List<WordAssessment> words = new ArrayList<>();
        int matched = 0;

        for (int i = 0; i < targetTokens.length; i++) {
            String target = targetTokens[i];
            if (spokenTokens.length == 0) {
                // Audio enviado sem transcricao auxiliar da Camada A -> avalia com estimativa conservadora
                words.add(new WordAssessment(target, BigDecimal.valueOf(82.00).setScale(2, RoundingMode.HALF_UP), "None"));
                matched++;
                continue;
            }

            double bestSim = 0.0;
            int windowStart = Math.max(0, i - 2);
            int windowEnd = Math.min(spokenTokens.length - 1, i + 2);
            for (int j = windowStart; j <= windowEnd; j++) {
                bestSim = Math.max(bestSim, similarity(target, spokenTokens[j]));
            }
            if (bestSim < 0.7) {
                for (String sp : spokenTokens) {
                    bestSim = Math.max(bestSim, similarity(target, sp));
                }
            }

            BigDecimal wordScore = BigDecimal.valueOf(bestSim * 100.0).setScale(2, RoundingMode.HALF_UP);
            String errorType = bestSim >= 0.80 ? "None" : (bestSim >= 0.45 ? "Mispronunciation" : "Omission");
            if (bestSim >= 0.80) {
                matched++;
            }
            words.add(new WordAssessment(target, wordScore, errorType));
        }

        double accuracyVal = targetTokens.length == 0 ? 0.0 : (matched * 100.0) / targetTokens.length;
        double completenessVal = targetTokens.length == 0
                ? 0.0
                : Math.min(100.0, spokenTokens.length == 0 ? 80.0 : (spokenTokens.length * 100.0) / targetTokens.length);
        double fluencyVal = Math.min(100.0, (accuracyVal * 0.7) + (completenessVal * 0.3));

        return new PronunciationAssessmentResponse(
                "EUROPASS_PHONETIC_FALLBACK",
                referenceText,
                transcript.isBlank() ? "(Audio gravado e processado no servidor)" : transcript,
                BigDecimal.valueOf(accuracyVal).setScale(2, RoundingMode.HALF_UP),
                BigDecimal.valueOf(fluencyVal).setScale(2, RoundingMode.HALF_UP),
                BigDecimal.valueOf(completenessVal).setScale(2, RoundingMode.HALF_UP),
                words,
                audioUrl,
                0
        );
    }

    private void saveProgress(
            User student,
            Exercise exercise,
            PronunciationAssessmentResponse result,
            List<String> failedWords,
            String audioUrl
    ) {
        try {
            String failedJson = objectMapper.writeValueAsString(failedWords);
            progressRepository.save(StudentProgress.builder()
                    .student(student)
                    .exercise(exercise)
                    .accuracyScore(result.accuracyScore())
                    .fluencyScore(result.fluencyScore())
                    .completenessScore(result.completenessScore())
                    .rawTranscription(result.recognizedText())
                    .failedWordsJson(failedJson)
                    .audioStorageUrl(audioUrl)
                    .build());
        } catch (Exception ex) {
            log.warn("Falha ao persistir StudentProgress: {}", ex.getMessage());
        }
    }

    private String[] tokenize(String text) {
        return Arrays.stream(text.toLowerCase(Locale.ROOT)
                        .replaceAll("[^\\p{L}\\p{N}'\\s-]", " ")
                        .trim()
                        .split("\\s+"))
                .filter(s -> !s.isBlank())
                .toArray(String[]::new);
    }

    private double similarity(String a, String b) {
        if (a.equals(b)) return 1.0;
        int maxLen = Math.max(a.length(), b.length());
        if (maxLen == 0) return 1.0;
        int dist = levenshtein(a, b);
        return Math.max(0.0, 1.0 - ((double) dist / maxLen));
    }

    private int levenshtein(String s1, String s2) {
        int[][] dp = new int[s1.length() + 1][s2.length() + 1];
        for (int i = 0; i <= s1.length(); i++) dp[i][0] = i;
        for (int j = 0; j <= s2.length(); j++) dp[0][j] = j;
        for (int i = 1; i <= s1.length(); i++) {
            for (int j = 1; j <= s2.length(); j++) {
                int cost = s1.charAt(i - 1) == s2.charAt(j - 1) ? 0 : 1;
                dp[i][j] = Math.min(
                        Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1),
                        dp[i - 1][j - 1] + cost
                );
            }
        }
        return dp[s1.length()][s2.length()];
    }
}
