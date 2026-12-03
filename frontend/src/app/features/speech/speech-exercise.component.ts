import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  SpeechEvaluationResult,
  SpeechRecognitionService,
  SupportedSpeechLang,
} from '../../core/services/speech-recognition.service';
import { ApiService } from '../../core/services/api.service';
import { PronunciationAssessmentResponse } from '../../core/models/europass.models';

@Component({
  selector: 'app-speech-exercise',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './speech-exercise.component.html',
})
export class SpeechExerciseComponent implements OnChanges, OnDestroy {
  private speechService = inject(SpeechRecognitionService);
  private api = inject(ApiService);

  @Input({ required: true }) exerciseId!: string;
  @Input({ required: true }) title!: string;
  @Input({ required: true }) targetText!: string;
  @Input() contextLabel = 'Situacao pratica na Europa';
  @Input() language: SupportedSpeechLang = 'en-GB';
  @Output() completed = new EventEmitter<number>();

  // Estrategia: Camada A (Web Speech API) ou Camada B (Gravacao Audio -> Azure Speech / S3)
  strategy = signal<'LAYER_A' | 'LAYER_B'>('LAYER_A');
  selectedLang = signal<SupportedSpeechLang>('en-GB');

  isListening = signal(false);
  isSubmitting = signal(false);
  transcript = signal('');
  statusMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  // Resultados
  layerAResult = signal<SpeechEvaluationResult | null>(null);
  layerBResult = signal<PronunciationAssessmentResponse | null>(null);

  private speechSub: Subscription | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: BlobPart[] = [];
  private activeStream: MediaStream | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['language'] && this.language) {
      this.selectedLang.set(this.language);
    }
    if (changes['targetText'] || changes['exerciseId']) {
      this.resetState();
    }
  }

  ngOnDestroy(): void {
    this.stopAllCapture();
  }

  get webSpeechSupported(): boolean {
    return this.speechService.isWebSpeechSupported();
  }

  playNativePrompt(): void {
    this.speechService.speakPrompt(this.targetText, this.selectedLang());
  }

  setStrategy(mode: 'LAYER_A' | 'LAYER_B'): void {
    this.stopAllCapture();
    this.strategy.set(mode);
    this.errorMessage.set(null);
    this.statusMessage.set(null);
  }

  toggleCapture(): void {
    if (this.isListening()) {
      this.stopCaptureAndEvaluate();
    } else {
      this.startCapture();
    }
  }

  private startCapture(): void {
    this.errorMessage.set(null);
    this.statusMessage.set(null);
    this.transcript.set('');
    this.layerBResult.set(null);

    if (this.strategy() === 'LAYER_A') {
      this.startLayerAWebSpeech();
    } else {
      this.startLayerBMediaRecorder();
    }
  }

  private startLayerAWebSpeech(): void {
    this.isListening.set(true);
    this.speechSub = this.speechService.listen(this.selectedLang()).subscribe({
      next: (update) => {
        this.transcript.set(update.transcript);
        const evaluation = this.speechService.evaluateTranscript(this.targetText, update.transcript);
        this.layerAResult.set(evaluation);
      },
      error: (err) => {
        this.isListening.set(false);
        this.errorMessage.set(err?.message || 'Erro ao acessar microfone via Web Speech API.');
      },
      complete: () => {
        this.isListening.set(false);
      },
    });
  }

  private async startLayerBMediaRecorder(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.activeStream = stream;
      this.recordedChunks = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      this.mediaRecorder = new MediaRecorder(stream, { mimeType });
      this.mediaRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          this.recordedChunks.push(ev.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: mimeType });
        this.releaseStream();
        this.uploadAudioForPhoneticAssessment(blob);
      };

      // Captura transcricao auxiliar em paralelo se disponivel no navegador
      if (this.webSpeechSupported) {
        this.speechSub = this.speechService.listen(this.selectedLang()).subscribe({
          next: (u) => this.transcript.set(u.transcript),
          error: () => {},
        });
      }

      this.mediaRecorder.start();
      this.isListening.set(true);
    } catch {
      this.errorMessage.set(
        'Permissao de microfone negada ou dispositivo indisponivel para gravacao de audio.'
      );
    }
  }

  private stopCaptureAndEvaluate(): void {
    if (this.strategy() === 'LAYER_A') {
      this.speechService.stopListening();
      this.speechSub?.unsubscribe();
      this.speechSub = null;
      this.isListening.set(false);

      const spoken = this.transcript().trim();
      if (spoken.length > 0) {
        const evalResult = this.speechService.evaluateTranscript(this.targetText, spoken);
        this.layerAResult.set(evalResult);
        this.persistLayerAAttempt(evalResult, spoken);
      }
    } else {
      this.speechService.stopListening();
      this.speechSub?.unsubscribe();
      this.speechSub = null;
      this.isListening.set(false);

      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.stop();
      }
    }
  }

  private persistLayerAAttempt(result: SpeechEvaluationResult, spoken: string): void {
    this.isSubmitting.set(true);
    this.api
      .submitExercise(this.exerciseId, {
        accuracyScore: result.accuracyScore,
        fluencyScore: result.accuracyScore,
        completenessScore: result.accuracyScore,
        rawTranscription: spoken,
        failedWords: result.failedWords,
      })
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          const recycled = result.failedWords.length;
          this.statusMessage.set(
            recycled > 0
              ? `Avaliacao salva (${result.accuracyScore}%). ${recycled} palavra(s) critica(s) enviada(s) ao Deck de Reciclagem.`
              : `Excelente precisao (${result.accuracyScore}%). Progresso registrado no seu painel.`
          );
          this.completed.emit(result.accuracyScore);
        },
        error: () => {
          this.isSubmitting.set(false);
        },
      });
  }

  private uploadAudioForPhoneticAssessment(blob: Blob): void {
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.api
      .assessSpeechAudio(
        blob,
        this.targetText,
        this.selectedLang(),
        this.exerciseId,
        this.transcript()
      )
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          this.layerBResult.set(res);
          this.statusMessage.set(
            res.addedFlashcardsCount > 0
              ? `Avaliacao fonetica concluida (${res.accuracyScore}%). ${res.addedFlashcardsCount} palavra(s) adicionada(s) ao Deck de Reciclagem SM-2.`
              : `Avaliacao fonetica concluida (${res.accuracyScore}%).`
          );
          this.completed.emit(res.accuracyScore);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(
            err?.error?.detail || 'Nao foi possivel processar a avaliacao fonetica no servidor.'
          );
        },
      });
  }

  resetState(): void {
    this.stopAllCapture();
    this.transcript.set('');
    this.statusMessage.set(null);
    this.errorMessage.set(null);
    this.layerBResult.set(null);
    this.layerAResult.set(this.speechService.evaluateTranscript(this.targetText || '', ''));
  }

  private stopAllCapture(): void {
    this.speechService.stopListening();
    this.speechSub?.unsubscribe();
    this.speechSub = null;
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // noop
      }
    }
    this.releaseStream();
    this.isListening.set(false);
  }

  private releaseStream(): void {
    if (this.activeStream) {
      this.activeStream.getTracks().forEach((t) => t.stop());
      this.activeStream = null;
    }
  }
}
