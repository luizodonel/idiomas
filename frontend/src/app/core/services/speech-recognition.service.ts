import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type SupportedSpeechLang = 'en-GB' | 'en-US' | 'pt-PT';

export interface WordComparisonToken {
  word: string;
  normalized: string;
  status: 'correct' | 'error' | 'unspoken';
  spokenWord?: string;
  similarity: number;
}

export interface SpeechEvaluationResult {
  accuracyScore: number;
  totalWords: number;
  errorCount: number;
  tokens: WordComparisonToken[];
  failedWords: string[];
}

export interface SpeechRecognitionUpdate {
  transcript: string;
  isFinal: boolean;
}

@Injectable({ providedIn: 'root' })
export class SpeechRecognitionService {
  private activeRecognition: any = null;

  isWebSpeechSupported(): boolean {
    const win = window as any;
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }

  /**
   * Camada A (Nativa / Zero Custo): captura continua via Web Speech API
   * com suporte a en-GB, en-US e pt-PT.
   */
  listen(lang: SupportedSpeechLang): Observable<SpeechRecognitionUpdate> {
    return new Observable<SpeechRecognitionUpdate>((subscriber) => {
      const win = window as any;
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (!SpeechRec) {
        subscriber.error(
          new Error('Seu navegador nao suporta Web Speech API. Utilize o modo de gravacao de audio (Camada B).')
        );
        return;
      }

      const recognition = new SpeechRec();
      recognition.lang = lang;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let finalTranscript = '';

      recognition.onresult = (event: any) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += piece + ' ';
          } else {
            interim += piece;
          }
        }
        const combined = (finalTranscript + interim).trim();
        subscriber.next({
          transcript: combined,
          isFinal: interim.length === 0,
        });
      };

      recognition.onerror = (event: any) => {
        if (event.error === 'no-speech' || event.error === 'aborted') {
          subscriber.complete();
          return;
        }
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          const isInsecure = typeof window !== 'undefined' && !window.isSecureContext;
          subscriber.error(
            new Error(
              isInsecure
                ? 'O navegador bloqueia o microfone em conexoes HTTP. Acesse via HTTPS ou http://localhost:4200 para utilizar o reconhecimento de voz.'
                : 'Permissao de microfone negada no navegador. Libere o acesso ao microfone no icone da barra de endereco e tente novamente.'
            )
          );
          return;
        }
        subscriber.error(new Error(`Erro no reconhecimento de voz: ${event.error}`));
      };

      recognition.onend = () => {
        this.activeRecognition = null;
        subscriber.complete();
      };

      this.activeRecognition = recognition;
      recognition.start();

      return () => {
        try {
          recognition.stop();
        } catch {
          // noop
        }
        this.activeRecognition = null;
      };
    });
  }

  stopListening(): void {
    if (this.activeRecognition) {
      try {
        this.activeRecognition.stop();
      } catch {
        // noop
      }
      this.activeRecognition = null;
    }
  }

  /**
   * Sintese de voz nativa para audio do interlocutor europeu (en-GB / pt-PT).
   */
  speakPrompt(text: string, lang: SupportedSpeechLang): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.94;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase())
      || voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    if (match) {
      utterance.voice = match;
    }
    window.speechSynthesis.speak(utterance);
  }

  /**
   * Comparador palavra a palavra usando Distancia de Levenshtein.
   * Formula obrigatoria: ((total_palavras - erros) / total_palavras) * 100
   */
  evaluateTranscript(targetText: string, spokenTranscript: string): SpeechEvaluationResult {
    const rawTargetWords = targetText
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0);

    const spokenNormalized = this.tokenize(spokenTranscript);
    const tokens: WordComparisonToken[] = [];
    const failedWords: string[] = [];
    let errorCount = 0;

    for (let i = 0; i < rawTargetWords.length; i++) {
      const displayWord = rawTargetWords[i];
      const targetNorm = this.normalizeWord(displayWord);

      if (spokenNormalized.length === 0) {
        tokens.push({
          word: displayWord,
          normalized: targetNorm,
          status: 'unspoken',
          similarity: 0,
        });
        errorCount++;
        continue;
      }

      // Janela local +/- 2 posicoes para tolerar hesitacoes sem perder alinhamento sequencial
      let bestSim = 0;
      let bestSpoken: string | undefined;
      const start = Math.max(0, i - 2);
      const end = Math.min(spokenNormalized.length - 1, i + 2);

      for (let j = start; j <= end; j++) {
        const sim = this.wordSimilarity(targetNorm, spokenNormalized[j]);
        if (sim > bestSim) {
          bestSim = sim;
          bestSpoken = spokenNormalized[j];
        }
      }

      if (bestSim < 0.78) {
        for (const candidate of spokenNormalized) {
          const sim = this.wordSimilarity(targetNorm, candidate);
          if (sim > bestSim) {
            bestSim = sim;
            bestSpoken = candidate;
          }
        }
      }

      if (bestSim >= 0.78) {
        tokens.push({
          word: displayWord,
          normalized: targetNorm,
          status: 'correct',
          spokenWord: bestSpoken,
          similarity: bestSim,
        });
      } else if (i >= spokenNormalized.length && bestSim < 0.35) {
        tokens.push({
          word: displayWord,
          normalized: targetNorm,
          status: 'unspoken',
          similarity: bestSim,
        });
        errorCount++;
        failedWords.push(displayWord.replace(/[^a-zA-ZÀ-ÿ'-]/g, ''));
      } else {
        tokens.push({
          word: displayWord,
          normalized: targetNorm,
          status: 'error',
          spokenWord: bestSpoken,
          similarity: bestSim,
        });
        errorCount++;
        failedWords.push(displayWord.replace(/[^a-zA-ZÀ-ÿ'-]/g, ''));
      }
    }

    const totalWords = rawTargetWords.length;
    const accuracyScore =
      totalWords === 0
        ? 0
        : Math.max(0, Math.round(((totalWords - errorCount) / totalWords) * 100));

    return {
      accuracyScore,
      totalWords,
      errorCount,
      tokens,
      failedWords: failedWords.filter((w) => w.length >= 3),
    };
  }

  computeLevenshteinDistance(a: string, b: string): number {
    const m = a.length;
    const n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  private wordSimilarity(a: string, b: string): number {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    const dist = this.computeLevenshteinDistance(a, b);
    return Math.max(0, 1 - dist / maxLen);
  }

  private tokenize(text: string): string[] {
    return text
      .split(/\s+/)
      .map((w) => this.normalizeWord(w))
      .filter((w) => w.length > 0);
  }

  private normalizeWord(word: string): string {
    return word
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9'-]/g, '')
      .trim();
  }
}
