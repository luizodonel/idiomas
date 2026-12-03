import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import {
  SpeechRecognitionService,
  SupportedSpeechLang,
} from '../../core/services/speech-recognition.service';
import { CourseModule, ExerciseItem, FlashcardItem } from '../../core/models/europass.models';
import { SpeechExerciseComponent } from '../speech/speech-exercise.component';

interface RoleplayBranch {
  label: string;
  keywords: string[];
  sampleAnswer: string;
  nextNodeId: string;
  feedback: string;
}

interface RoleplayNode {
  id: string;
  speakerText: string;
  hint?: string;
  isEnd?: boolean;
  branches: RoleplayBranch[];
}

interface RoleplayConfig {
  speechLang: SupportedSpeechLang;
  interlocutor: string;
  startNodeId: string;
  nodes: RoleplayNode[];
}

interface RegionalQuestion {
  id: string;
  variant: string;
  prompt: string;
  wrongPhrase: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface BureaucracyConfig {
  documentType: string;
  documentHeader: string;
  documentBody: string;
  questions: Array<{
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

@Component({
  selector: 'app-exercicios',
  standalone: true,
  imports: [CommonModule, FormsModule, SpeechExerciseComponent],
  template: `
    <div class="space-y-6">
      <div>
        <span class="text-xs font-medium uppercase tracking-wider text-slate-500">
          Laboratorio Pratico • EN & PT-PT
        </span>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight mt-0.5">
          Exercicios Interativos e Pronuncia
        </h1>
        <p class="text-sm text-slate-500 mt-1">
          Treine fala com avaliacao fonetica, dialogos europeus, regionalismos, documentos oficiais e revisao espacada SM-2.
        </p>
      </div>

      <!-- Abas de Mecanicas Pedagogicas -->
      <div class="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        @for (tab of tabs; track tab.key) {
          <button
            type="button"
            (click)="activeTab.set(tab.key)"
            class="px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
            [class.bg-emerald-700]="activeTab() === tab.key"
            [class.text-white]="activeTab() === tab.key"
            [class.border-emerald-700]="activeTab() === tab.key"
            [class.bg-white]="activeTab() !== tab.key"
            [class.text-slate-700]="activeTab() !== tab.key"
            [class.border-slate-200]="activeTab() !== tab.key">
            {{ tab.label }}
          </button>
        }
      </div>

      <!-- 1. PRONUNCIA (DUPLA CAMADA) -->
      @if (activeTab() === 'SPEECH') {
        <div class="grid lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
            <div class="p-4 bg-slate-50">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Treinos de Fala ({{ speechExercises().length }})
              </span>
            </div>
            @for (ex of speechExercises(); track ex.id) {
              <button
                type="button"
                (click)="selectedSpeech.set(ex)"
                class="w-full text-left p-4 hover:bg-slate-50 transition-colors cursor-pointer"
                [class.bg-emerald-50]="selectedSpeech()?.id === ex.id">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-medium text-slate-500">{{ ex.language }}</span>
                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-medium border"
                    [class.bg-emerald-50]="ex.completed"
                    [class.text-emerald-800]="ex.completed"
                    [class.border-emerald-200]="ex.completed"
                    [class.bg-white]="!ex.completed"
                    [class.text-slate-500]="!ex.completed"
                    [class.border-slate-200]="!ex.completed">
                    {{ ex.bestScore | number: '1.0-0' }}%
                  </span>
                </div>
                <p class="text-sm font-medium text-slate-900 mt-1">{{ ex.title }}</p>
                <p class="text-xs text-slate-500 mt-0.5 truncate">{{ ex.moduleTitle }}</p>
              </button>
            }
          </div>

          <div class="lg:col-span-8">
            @if (selectedSpeech(); as ex) {
              <app-speech-exercise
                [exerciseId]="ex.id"
                [title]="ex.title"
                [targetText]="ex.targetText || ''"
                [contextLabel]="parseMetaContext(ex)"
                [language]="parseMetaLang(ex)"
                (completed)="reloadAll()">
              </app-speech-exercise>
            }
          </div>
        </div>
      }

      <!-- 2. SIMULADOR DE DIALOGOS SITUACIONAIS (ROLE-PLAY GUIADO) -->
      @if (activeTab() === 'ROLEPLAY') {
        <div class="grid lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
            <div class="p-4 bg-slate-50">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Cenarios de Role-Play ({{ roleplayExercises().length }})
              </span>
            </div>
            @for (ex of roleplayExercises(); track ex.id) {
              <button
                type="button"
                (click)="selectRoleplay(ex)"
                class="w-full text-left p-4 hover:bg-slate-50 transition-colors cursor-pointer"
                [class.bg-emerald-50]="selectedRoleplay()?.id === ex.id">
                <span class="text-[11px] font-medium text-slate-500">{{ ex.language }}</span>
                <p class="text-sm font-medium text-slate-900 mt-1">{{ ex.title }}</p>
              </button>
            }
          </div>

          <div class="lg:col-span-8">
            @if (roleplayConfig(); as cfg) {
              @if (currentRoleplayNode(); as node) {
                <div class="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div class="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                      <span class="px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {{ cfg.interlocutor }}
                      </span>
                      <h2 class="text-base font-semibold text-slate-900 mt-2">
                        {{ selectedRoleplay()?.title }}
                      </h2>
                    </div>
                    <button
                      type="button"
                      (click)="playRoleplayVoice(node.speakerText, cfg.speechLang)"
                      class="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                      Ouvir Interlocutor
                    </button>
                  </div>

                  <div class="p-5 rounded-xl bg-slate-50 border border-slate-200">
                    <span class="text-[11px] font-medium uppercase tracking-wider text-slate-500 block mb-1">
                      Fala do interlocutor ({{ cfg.speechLang }})
                    </span>
                    <p class="text-base text-slate-900 leading-relaxed">{{ node.speakerText }}</p>
                    @if (node.hint) {
                      <p class="text-xs text-slate-500 mt-2">Dica: {{ node.hint }}</p>
                    }
                  </div>

                  @if (roleplayFeedback()) {
                    <div class="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                      {{ roleplayFeedback() }}
                    </div>
                  }

                  @if (!node.isEnd) {
                    <div class="space-y-3">
                      <div class="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          (click)="toggleRoleplayMic(cfg.speechLang)"
                          class="px-4 py-2 rounded-lg text-xs font-medium cursor-pointer"
                          [class.bg-emerald-700]="!roleplayListening()"
                          [class.text-white]="!roleplayListening()"
                          [class.bg-amber-50]="roleplayListening()"
                          [class.text-amber-800]="roleplayListening()"
                          [class.border]="roleplayListening()"
                          [class.border-amber-200]="roleplayListening()">
                          {{ roleplayListening() ? 'Parar Microfone e Validar' : 'Responder no Microfone' }}
                        </button>
                        <button
                          type="button"
                          (click)="validateRoleplayResponse()"
                          [disabled]="!roleplayResponseInput.trim()"
                          class="px-4 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer disabled:opacity-40">
                          Validar Resposta
                        </button>
                      </div>

                      <textarea
                        rows="2"
                        [(ngModel)]="roleplayResponseInput"
                        name="rpInput"
                        placeholder="Fale no microfone ou digite sua resposta para avancar na arvore de decisao..."
                        class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"></textarea>

                      <div class="space-y-1.5">
                        <span class="text-[11px] font-medium text-slate-500">Exemplos de caminhos aceitos:</span>
                        @for (b of node.branches; track b.label) {
                          <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                            <strong class="text-slate-800">{{ b.label }}:</strong> "{{ b.sampleAnswer }}"
                          </div>
                        }
                      </div>
                    </div>
                  } @else {
                    <div class="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                      <span class="text-xs font-semibold text-emerald-800">
                        Simulacao concluida com sucesso. Pontuacao registrada no seu painel.
                      </span>
                      <button
                        type="button"
                        (click)="selectRoleplay(selectedRoleplay()!)"
                        class="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium cursor-pointer">
                        Refazer Dialogo
                      </button>
                    </div>
                  }
                </div>
              }
            }
          </div>
        </div>
      }

      <!-- 3. FALSOS AMIGOS & REGIONALISMOS (PT-PT vs PT-BR / UK vs US) -->
      @if (activeTab() === 'REGIONAL') {
        <div class="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div class="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h2 class="text-base font-semibold text-slate-900">
                Falsos Amigos e Regionalismos Europeus
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">
                Identifique o uso adequado em Portugal (PT-PT) e no Reino Unido / Irlanda (UK).
              </p>
            </div>
            <button
              type="button"
              (click)="submitRegionalQuiz()"
              class="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer">
              Corrigir e Salvar Progresso
            </button>
          </div>

          @if (regionalScore() !== null) {
            <div class="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              Resultado salvo: {{ regionalScore() }}% de acerto nos regionalismos europeus.
            </div>
          }

          <div class="space-y-5">
            @for (q of regionalQuestions(); track q.id) {
              <div class="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2 py-0.5 rounded text-[11px] font-medium bg-white border border-slate-200 text-slate-600">
                    {{ q.variant }}
                  </span>
                  <span class="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded">
                    Evitar: {{ q.wrongPhrase }}
                  </span>
                </div>
                <p class="text-sm font-semibold text-slate-900">{{ q.prompt }}</p>
                <div class="space-y-2">
                  @for (opt of q.options; track $index) {
                    <label
                      class="flex items-center gap-3 p-3 rounded-lg border bg-white text-xs cursor-pointer transition-colors"
                      [class.border-emerald-500]="regionalAnswers[q.id] === $index"
                      [class.bg-emerald-50]="regionalSubmitted() && q.correctIndex === $index"
                      [class.border-slate-200]="regionalAnswers[q.id] !== $index">
                      <input
                        type="radio"
                        [name]="q.id"
                        [value]="$index"
                        [(ngModel)]="regionalAnswers[q.id]"
                        class="accent-emerald-700" />
                      <span class="text-slate-900">{{ opt }}</span>
                    </label>
                  }
                </div>
                @if (regionalSubmitted()) {
                  <p class="text-xs text-slate-600 pt-1">{{ q.explanation }}</p>
                }
              </div>
            }
          </div>
        </div>
      }

      <!-- 4. DECODIFICACAO DE DOCUMENTOS OFICIAIS -->
      @if (activeTab() === 'DOCUMENTS') {
        @if (bureaucracyConfig(); as doc) {
          <div class="grid lg:grid-cols-12 gap-6 items-start">
            <div class="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div class="pb-3 border-b border-slate-200">
                <span class="text-[11px] font-medium uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  {{ doc.documentType }}
                </span>
                <h2 class="text-sm font-semibold text-slate-900 mt-2">{{ doc.documentHeader }}</h2>
              </div>
              <pre class="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-4">{{ doc.documentBody }}</pre>
            </div>

            <div class="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div class="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 class="text-sm font-semibold text-slate-900">Caca aos Dados Contratuais</h3>
                <button
                  type="button"
                  (click)="submitDocumentQuiz()"
                  class="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer">
                  Validar Respostas
                </button>
              </div>

              @if (docScore() !== null) {
                <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  Leitura juridica validada: {{ docScore() }}% de precisao.
                </div>
              }

              @for (q of doc.questions; track q.id) {
                <div class="space-y-2 pb-4 border-b border-slate-100 last:border-0">
                  <p class="text-xs font-semibold text-slate-900">{{ q.question }}</p>
                  <div class="grid grid-cols-1 gap-1.5">
                    @for (opt of q.options; track $index) {
                      <label class="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 text-xs cursor-pointer hover:bg-slate-50">
                        <input
                          type="radio"
                          [name]="q.id"
                          [value]="$index"
                          [(ngModel)]="docAnswers[q.id]"
                          class="accent-emerald-700" />
                        <span class="text-slate-800">{{ opt }}</span>
                      </label>
                    }
                  </div>
                  @if (docSubmitted()) {
                    <p class="text-[11px] text-slate-600">{{ q.explanation }}</p>
                  }
                </div>
              }
            </div>
          </div>
        }
      }

      <!-- 5. DECK DE RECICLAGEM (SRS SM-2) -->
      @if (activeTab() === 'SRS') {
        <div class="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div class="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h2 class="text-base font-semibold text-slate-900">
                Deck de Reciclagem (Repeticao Espacada SM-2)
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">
                Palavras erradas nos exercicios de pronuncia entram automaticamente neste deck.
              </p>
            </div>
            <span class="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
              {{ flashcards().length }} card(s) no deck
            </span>
          </div>

          @if (activeFlashcard(); as card) {
            <div class="max-w-xl mx-auto border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-5">
              <div class="flex items-center justify-between text-[11px] text-slate-500">
                <span>Intervalo atual: {{ card.intervalDays }} dia(s)</span>
                <span>Fator SM-2: {{ card.easeFactor }} • Revisoes: {{ card.repetitionCount }}</span>
              </div>

              <div class="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
                <span class="text-[11px] uppercase tracking-wider text-slate-500">Termo / Expressao</span>
                <p class="text-xl font-semibold text-slate-900">{{ card.cardFront }}</p>
                @if (showCardBack()) {
                  <p class="text-sm text-slate-600 pt-3 border-t border-slate-200">
                    {{ card.cardBack }}
                  </p>
                }
              </div>

              @if (!showCardBack()) {
                <button
                  type="button"
                  (click)="showCardBack.set(true)"
                  class="w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer">
                  Mostrar Contexto e Explicacao
                </button>
              } @else {
                <div class="grid grid-cols-4 gap-2">
                  <button type="button" (click)="gradeFlashcard(card, 1)" class="py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium cursor-pointer">Errei</button>
                  <button type="button" (click)="gradeFlashcard(card, 3)" class="py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer">Dificil</button>
                  <button type="button" (click)="gradeFlashcard(card, 4)" class="py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium cursor-pointer">Bom</button>
                  <button type="button" (click)="gradeFlashcard(card, 5)" class="py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium cursor-pointer">Facil</button>
                </div>
              }
            </div>
          } @else {
            <p class="text-sm text-slate-500 text-center py-8">
              Nenhum card pendente de revisao hoje. Continue praticando pronuncia para expandir seu deck.
            </p>
          }
        </div>
      }
    </div>
  `,
})
export class ExerciciosComponent implements OnInit {
  private api = inject(ApiService);
  private speechService = inject(SpeechRecognitionService);

  tabs = [
    { key: 'SPEECH' as const, label: 'Pronuncia (Dupla Camada)' },
    { key: 'ROLEPLAY' as const, label: 'Simulador de Dialogos' },
    { key: 'REGIONAL' as const, label: 'Falsos Amigos e Regionalismos' },
    { key: 'DOCUMENTS' as const, label: 'Documentos Oficiais' },
    { key: 'SRS' as const, label: 'Deck SM-2' },
  ];

  activeTab = signal<'SPEECH' | 'ROLEPLAY' | 'REGIONAL' | 'DOCUMENTS' | 'SRS'>('SPEECH');

  modules = signal<CourseModule[]>([]);
  speechExercises = signal<ExerciseItem[]>([]);
  roleplayExercises = signal<ExerciseItem[]>([]);
  selectedSpeech = signal<ExerciseItem | null>(null);
  selectedRoleplay = signal<ExerciseItem | null>(null);

  // Roleplay state
  roleplayConfig = signal<RoleplayConfig | null>(null);
  currentRoleplayNode = signal<RoleplayNode | null>(null);
  roleplayResponseInput = '';
  roleplayListening = signal(false);
  roleplayFeedback = signal<string | null>(null);

  // Regional quiz state
  regionalExercise = signal<ExerciseItem | null>(null);
  regionalQuestions = signal<RegionalQuestion[]>([]);
  regionalAnswers: Record<string, number> = {};
  regionalSubmitted = signal(false);
  regionalScore = signal<number | null>(null);

  // Bureaucracy document state
  docExercise = signal<ExerciseItem | null>(null);
  bureaucracyConfig = signal<BureaucracyConfig | null>(null);
  docAnswers: Record<string, number> = {};
  docSubmitted = signal(false);
  docScore = signal<number | null>(null);

  // SRS Flashcards state
  flashcards = signal<FlashcardItem[]>([]);
  activeFlashcard = signal<FlashcardItem | null>(null);
  showCardBack = signal(false);

  ngOnInit(): void {
    this.reloadAll();
  }

  reloadAll(): void {
    this.api.getModules().subscribe({
      next: (mods) => {
        this.modules.set(mods);
        const allEx = mods.flatMap((m) => m.exercises);

        const speeches = allEx.filter((e) => e.type === 'SPEECH_PRONUNCIATION');
        this.speechExercises.set(speeches);
        if (!this.selectedSpeech() && speeches.length > 0) {
          this.selectedSpeech.set(speeches[0]);
        }

        const roleplays = allEx.filter((e) => e.type === 'ROLEPLAY_DECISION');
        this.roleplayExercises.set(roleplays);
        if (!this.selectedRoleplay() && roleplays.length > 0) {
          this.selectRoleplay(roleplays[0]);
        }

        const regional = allEx.find((e) => e.type === 'REGIONAL_VOCAB') || null;
        this.regionalExercise.set(regional);
        if (regional?.optionsJson) {
          try {
            const parsed = JSON.parse(regional.optionsJson);
            this.regionalQuestions.set(parsed.questions || []);
          } catch {}
        }

        const doc = allEx.find((e) => e.type === 'BUREAUCRACY_READING') || null;
        this.docExercise.set(doc);
        if (doc?.optionsJson) {
          try {
            this.bureaucracyConfig.set(JSON.parse(doc.optionsJson));
          } catch {}
        }
      },
    });

    this.api.getFlashcards(false).subscribe({
      next: (cards) => {
        this.flashcards.set(cards);
        const due = cards.find((c) => c.dueToday) || cards[0] || null;
        this.activeFlashcard.set(due);
        this.showCardBack.set(false);
      },
    });
  }

  parseMetaLang(ex: ExerciseItem): SupportedSpeechLang {
    try {
      const m = JSON.parse(ex.metadataJson || '{}');
      if (m.speechLang === 'pt-PT' || m.speechLang === 'en-US' || m.speechLang === 'en-GB') {
        return m.speechLang;
      }
    } catch {}
    return ex.language === 'PT_PT' ? 'pt-PT' : 'en-GB';
  }

  parseMetaContext(ex: ExerciseItem): string {
    try {
      const m = JSON.parse(ex.metadataJson || '{}');
      return m.context || ex.moduleTitle;
    } catch {
      return ex.moduleTitle;
    }
  }

  selectRoleplay(ex: ExerciseItem): void {
    this.selectedRoleplay.set(ex);
    this.roleplayFeedback.set(null);
    this.roleplayResponseInput = '';
    if (!ex.optionsJson) return;
    try {
      const cfg = JSON.parse(ex.optionsJson) as RoleplayConfig;
      this.roleplayConfig.set(cfg);
      const start = cfg.nodes.find((n) => n.id === cfg.startNodeId) || cfg.nodes[0] || null;
      this.currentRoleplayNode.set(start);
    } catch {}
  }

  playRoleplayVoice(text: string, lang: SupportedSpeechLang): void {
    this.speechService.speakPrompt(text, lang);
  }

  toggleRoleplayMic(lang: SupportedSpeechLang): void {
    if (this.roleplayListening()) {
      this.speechService.stopListening();
      this.roleplayListening.set(false);
      this.validateRoleplayResponse();
      return;
    }
    this.roleplayListening.set(true);
    this.speechService.listen(lang).subscribe({
      next: (u) => (this.roleplayResponseInput = u.transcript),
      error: () => this.roleplayListening.set(false),
      complete: () => this.roleplayListening.set(false),
    });
  }

  validateRoleplayResponse(): void {
    const cfg = this.roleplayConfig();
    const node = this.currentRoleplayNode();
    const answer = this.roleplayResponseInput.toLowerCase().trim();
    if (!cfg || !node || !answer) return;

    const matched = node.branches.find((b) =>
      b.keywords.some((kw) => answer.includes(kw.toLowerCase()))
    );

    if (!matched) {
      this.roleplayFeedback.set(
        'Resposta insuficiente para avancar. Inclua termos-chave da situacao e tente novamente.'
      );
      return;
    }

    this.roleplayFeedback.set(matched.feedback);
    const nextNode = cfg.nodes.find((n) => n.id === matched.nextNodeId) || null;
    this.currentRoleplayNode.set(nextNode);
    this.roleplayResponseInput = '';

    if (nextNode) {
      this.speechService.speakPrompt(nextNode.speakerText, cfg.speechLang);
      if (nextNode.isEnd && this.selectedRoleplay()) {
        this.api
          .submitExercise(this.selectedRoleplay()!.id, {
            accuracyScore: 100,
            rawTranscription: answer,
          })
          .subscribe(() => this.reloadAll());
      }
    }
  }

  submitRegionalQuiz(): void {
    const qs = this.regionalQuestions();
    if (qs.length === 0) return;
    let correct = 0;
    for (const q of qs) {
      if (this.regionalAnswers[q.id] === q.correctIndex) correct++;
    }
    const pct = Math.round((correct * 100) / qs.length);
    this.regionalScore.set(pct);
    this.regionalSubmitted.set(true);

    const ex = this.regionalExercise();
    if (ex) {
      this.api.submitExercise(ex.id, { accuracyScore: pct }).subscribe(() => this.reloadAll());
    }
  }

  submitDocumentQuiz(): void {
    const doc = this.bureaucracyConfig();
    if (!doc || doc.questions.length === 0) return;
    let correct = 0;
    for (const q of doc.questions) {
      if (this.docAnswers[q.id] === q.correctIndex) correct++;
    }
    const pct = Math.round((correct * 100) / doc.questions.length);
    this.docScore.set(pct);
    this.docSubmitted.set(true);

    const ex = this.docExercise();
    if (ex) {
      this.api.submitExercise(ex.id, { accuracyScore: pct }).subscribe(() => this.reloadAll());
    }
  }

  gradeFlashcard(card: FlashcardItem, quality: number): void {
    this.api.reviewFlashcard(card.id, quality).subscribe({
      next: () => {
        this.showCardBack.set(false);
        this.reloadAll();
      },
    });
  }
}
