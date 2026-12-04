import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import {
  SpeechRecognitionService,
  SupportedSpeechLang,
} from '../../core/services/speech-recognition.service';
import {
  CourseModule,
  ExerciseItem,
  FlashcardItem,
  StudentSummary,
} from '../../core/models/europass.models';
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
        <!-- Painel do Professor: Cadastrar Nova Frase (Global ou Personalizada para Aluno Especifico) -->
        @if (auth.isTeacher()) {
          <div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span class="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Painel do Professor
                </span>
                <h2 class="text-sm font-semibold text-slate-900 mt-1.5">
                  Cadastro de Frases de Pronuncia (Global ou Personalizada)
                </h2>
                <p class="text-xs text-slate-500">
                  Adicione frases para todos os alunos ou direcione exclusivamente para um aluno em aula personalizada.
                </p>
              </div>
              <button
                type="button"
                (click)="toggleNewPhraseForm()"
                class="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition-colors cursor-pointer shrink-0">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                {{ showNewPhraseForm() ? 'Fechar Formulario' : 'Nova Frase' }}
              </button>
            </div>

            @if (teacherNotice()) {
              <div
                class="p-3 rounded-lg border text-xs font-medium flex items-center justify-between"
                [class.bg-emerald-50]="teacherNotice()?.type === 'ok'"
                [class.text-emerald-800]="teacherNotice()?.type === 'ok'"
                [class.border-emerald-200]="teacherNotice()?.type === 'ok'"
                [class.bg-amber-50]="teacherNotice()?.type === 'warn'"
                [class.text-amber-800]="teacherNotice()?.type === 'warn'"
                [class.border-amber-200]="teacherNotice()?.type === 'warn'">
                <span>{{ teacherNotice()?.text }}</span>
                <button type="button" (click)="teacherNotice.set(null)" class="font-semibold cursor-pointer">Fechar</button>
              </div>
            }

            @if (showNewPhraseForm()) {
              <form (ngSubmit)="saveNewSpeechPhrase()" class="pt-4 border-t border-slate-200 space-y-4">
                <div class="grid sm:grid-cols-2 gap-4">
                  <!-- Escopo: Todos os alunos vs Aluno especifico -->
                  <div>
                    <label class="block text-xs font-medium text-slate-700 mb-1.5">Destinatario da frase</label>
                    <div class="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        (click)="newPhrase.scope = 'ALL'; newPhrase.targetStudentId = ''"
                        class="py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
                        [class.bg-emerald-700]="newPhrase.scope === 'ALL'"
                        [class.text-white]="newPhrase.scope === 'ALL'"
                        [class.border-emerald-700]="newPhrase.scope === 'ALL'"
                        [class.bg-white]="newPhrase.scope !== 'ALL'"
                        [class.text-slate-700]="newPhrase.scope !== 'ALL'"
                        [class.border-slate-200]="newPhrase.scope !== 'ALL'">
                        Todos os alunos
                      </button>
                      <button
                        type="button"
                        (click)="newPhrase.scope = 'STUDENT'"
                        class="py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
                        [class.bg-emerald-700]="newPhrase.scope === 'STUDENT'"
                        [class.text-white]="newPhrase.scope === 'STUDENT'"
                        [class.border-emerald-700]="newPhrase.scope === 'STUDENT'"
                        [class.bg-white]="newPhrase.scope !== 'STUDENT'"
                        [class.text-slate-700]="newPhrase.scope !== 'STUDENT'"
                        [class.border-slate-200]="newPhrase.scope !== 'STUDENT'">
                        Aluno especifico
                      </button>
                    </div>
                  </div>

                  @if (newPhrase.scope === 'STUDENT') {
                    <div>
                      <label class="block text-xs font-medium text-slate-700 mb-1.5">Selecionar aluno *</label>
                      <select
                        [(ngModel)]="newPhrase.targetStudentId"
                        name="npStudent"
                        required
                        class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
                        <option value="">Selecione um aluno...</option>
                        @for (st of teacherStudents(); track st.id) {
                          <option [value]="st.id">
                            {{ st.name }} ({{ st.email }} • {{ st.targetCountry }})
                          </option>
                        }
                      </select>
                    </div>
                  } @else {
                    <div>
                      <label class="block text-xs font-medium text-slate-700 mb-1.5">Idioma da pronuncia</label>
                      <select
                        [(ngModel)]="newPhrase.speechLang"
                        name="npLangGlobal"
                        class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
                        <option value="en-GB">Ingles Britanico (en-GB)</option>
                        <option value="en-US">Ingles Americano (en-US)</option>
                        <option value="pt-PT">Portugues Europeu (pt-PT)</option>
                      </select>
                    </div>
                  }
                </div>

                <div class="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label class="block text-xs font-medium text-slate-700 mb-1">Modulo / Trilha *</label>
                    <select
                      [(ngModel)]="newPhrase.moduleId"
                      name="npMod"
                      required
                      class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
                      @for (m of modules(); track m.id) {
                        <option [value]="m.id">{{ m.title }} ({{ m.language }})</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label class="block text-xs font-medium text-slate-700 mb-1">Titulo do exercicio *</label>
                    <input
                      type="text"
                      [(ngModel)]="newPhrase.title"
                      name="npTitle"
                      required
                      placeholder="Ex: Perguntas na entrevista em Dublin"
                      class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700" />
                  </div>

                  @if (newPhrase.scope === 'STUDENT') {
                    <div>
                      <label class="block text-xs font-medium text-slate-700 mb-1">Idioma da pronuncia</label>
                      <select
                        [(ngModel)]="newPhrase.speechLang"
                        name="npLangStudent"
                        class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
                        <option value="en-GB">Ingles Britanico (en-GB)</option>
                        <option value="en-US">Ingles Americano (en-US)</option>
                        <option value="pt-PT">Portugues Europeu (pt-PT)</option>
                      </select>
                    </div>
                  } @else {
                    <div>
                      <label class="block text-xs font-medium text-slate-700 mb-1">Contexto situacional</label>
                      <input
                        type="text"
                        [(ngModel)]="newPhrase.context"
                        name="npCtxGlobal"
                        placeholder="Ex: Aeroporto / Escritorio / Banco"
                        class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700" />
                    </div>
                  }
                </div>

                @if (newPhrase.scope === 'STUDENT') {
                  <div>
                    <label class="block text-xs font-medium text-slate-700 mb-1">Contexto da aula personalizada</label>
                    <input
                      type="text"
                      [(ngModel)]="newPhrase.context"
                      name="npCtxStudent"
                      placeholder="Ex: Preparacao especifica para entrevista tecnica na proxima semana"
                      class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700" />
                  </div>
                }

                <div>
                  <label class="block text-xs font-medium text-slate-700 mb-1">Frase alvo para o aluno pronunciar *</label>
                  <textarea
                    rows="2"
                    [(ngModel)]="newPhrase.targetText"
                    name="npTarget"
                    required
                    placeholder="Digite a frase completa em Ingles ou Portugues Europeu que o aluno devera falar..."
                    class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"></textarea>
                </div>

                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    (click)="showNewPhraseForm.set(false)"
                    class="px-4 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    [disabled]="savingPhrase()"
                    class="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer disabled:opacity-50">
                    {{ savingPhrase() ? 'Salvando...' : 'Publicar Frase' }}
                  </button>
                </div>
              </form>
            }
          </div>
        }

        <div class="grid lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
            <div class="p-4 bg-slate-50 flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Treinos de Fala ({{ speechExercises().length }})
              </span>
            </div>
            @for (ex of speechExercises(); track ex.id) {
              <div
                (click)="selectedSpeech.set(ex)"
                class="w-full text-left p-4 hover:bg-slate-50 transition-colors cursor-pointer"
                [class.bg-emerald-50]="selectedSpeech()?.id === ex.id">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-[11px] font-medium text-slate-500">{{ ex.language }}</span>
                    @if (ex.personalized) {
                      <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {{ auth.isTeacher() ? ('Aluno: ' + ex.targetStudentName) : 'Personalizado para voce' }}
                      </span>
                    } @else if (auth.isTeacher()) {
                      <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                        Todos os alunos
                      </span>
                    }
                  </div>
                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-medium border shrink-0"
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
                <div class="flex items-center justify-between gap-2 mt-0.5">
                  <p class="text-xs text-slate-500 truncate">{{ ex.moduleTitle }}</p>
                  @if (auth.isTeacher()) {
                    <button
                      type="button"
                      (click)="deleteSpeechPhrase(ex, $event)"
                      class="text-[11px] font-medium text-slate-400 hover:text-amber-800 cursor-pointer shrink-0">
                      Excluir
                    </button>
                  }
                </div>
              </div>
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
  auth = inject(AuthService);

  tabs = [
    { key: 'SPEECH' as const, label: 'Pronuncia (Dupla Camada)' },
    { key: 'ROLEPLAY' as const, label: 'Simulador de Dialogos' },
    { key: 'REGIONAL' as const, label: 'Falsos Amigos e Regionalismos' },
    { key: 'DOCUMENTS' as const, label: 'Documentos Oficiais' },
    { key: 'SRS' as const, label: 'Deck SM-2' },
  ];

  activeTab = signal<'SPEECH' | 'ROLEPLAY' | 'REGIONAL' | 'DOCUMENTS' | 'SRS'>('SPEECH');

  // Cadastro de frases pelo professor
  showNewPhraseForm = signal(false);
  savingPhrase = signal(false);
  teacherStudents = signal<StudentSummary[]>([]);
  teacherNotice = signal<{ type: 'ok' | 'warn'; text: string } | null>(null);
  newPhrase = {
    scope: 'ALL' as 'ALL' | 'STUDENT',
    targetStudentId: '',
    moduleId: '',
    title: '',
    targetText: '',
    speechLang: 'en-GB',
    context: '',
  };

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
    if (this.auth.isTeacher()) {
      this.api.getTeacherStudents().subscribe({
        next: (list) => this.teacherStudents.set(list),
      });
    }
  }

  toggleNewPhraseForm(): void {
    this.teacherNotice.set(null);
    const next = !this.showNewPhraseForm();
    this.showNewPhraseForm.set(next);
    if (next && !this.newPhrase.moduleId && this.modules().length > 0) {
      this.newPhrase.moduleId = this.modules()[0].id;
    }
  }

  saveNewSpeechPhrase(): void {
    if (!this.newPhrase.moduleId || !this.newPhrase.title.trim() || !this.newPhrase.targetText.trim()) {
      this.teacherNotice.set({ type: 'warn', text: 'Preencha modulo, titulo e frase alvo.' });
      return;
    }
    if (this.newPhrase.scope === 'STUDENT' && !this.newPhrase.targetStudentId) {
      this.teacherNotice.set({ type: 'warn', text: 'Selecione o aluno para a aula personalizada.' });
      return;
    }

    this.savingPhrase.set(true);
    this.teacherNotice.set(null);

    this.api
      .createTeacherSpeechExercise({
        moduleId: this.newPhrase.moduleId,
        title: this.newPhrase.title.trim(),
        targetText: this.newPhrase.targetText.trim(),
        speechLang: this.newPhrase.speechLang,
        context: this.newPhrase.context.trim() || undefined,
        targetStudentId:
          this.newPhrase.scope === 'STUDENT' ? this.newPhrase.targetStudentId : null,
      })
      .subscribe({
        next: () => {
          this.savingPhrase.set(false);
          const destino =
            this.newPhrase.scope === 'STUDENT'
              ? 'o aluno selecionado (aula personalizada)'
              : 'todos os alunos';
          this.teacherNotice.set({
            type: 'ok',
            text: `Frase publicada com sucesso para ${destino}.`,
          });
          this.newPhrase.title = '';
          this.newPhrase.targetText = '';
          this.newPhrase.context = '';
          this.showNewPhraseForm.set(false);
          this.reloadAll();
        },
        error: (err) => {
          this.savingPhrase.set(false);
          this.teacherNotice.set({
            type: 'warn',
            text: err?.error?.detail || 'Nao foi possivel publicar a frase.',
          });
        },
      });
  }

  deleteSpeechPhrase(ex: ExerciseItem, event: Event): void {
    event.stopPropagation();
    if (!window.confirm(`Remover a frase "${ex.title}"?`)) return;
    this.api.deleteTeacherExercise(ex.id).subscribe({
      next: () => {
        if (this.selectedSpeech()?.id === ex.id) {
          this.selectedSpeech.set(null);
        }
        this.teacherNotice.set({ type: 'ok', text: 'Frase removida com sucesso.' });
        this.reloadAll();
      },
      error: (err) => {
        this.teacherNotice.set({
          type: 'warn',
          text: err?.error?.detail || 'Erro ao remover frase.',
        });
      },
    });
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
