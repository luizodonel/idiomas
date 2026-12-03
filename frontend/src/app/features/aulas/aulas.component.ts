import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { Booking, PassportReadyDashboard, PostLessonTask } from '../../core/models/europass.models';

@Component({
  selector: 'app-aulas',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="space-y-8">
      <!-- Cabecalho -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span class="text-xs font-medium uppercase tracking-wider text-slate-500">
            Painel Operacional • EuroPass Idiomas
          </span>
          <h1 class="text-2xl font-semibold text-slate-900 tracking-tight mt-0.5">
            Aulas e Prontidao Europeia
          </h1>
          <p class="text-sm text-slate-500 mt-1">
            Acompanhe sua prontidao pratica para embarque e gerencie suas aulas individuais de 50 minutos.
          </p>
        </div>

        <a
          routerLink="/agenda"
          class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Agendar Nova Aula (50 min)
        </a>
      </div>

      @if (feedback()) {
        <div
          class="p-3.5 rounded-lg border text-xs font-medium flex items-center justify-between"
          [class.bg-emerald-50]="feedback()?.type === 'ok'"
          [class.text-emerald-800]="feedback()?.type === 'ok'"
          [class.border-emerald-200]="feedback()?.type === 'ok'"
          [class.bg-amber-50]="feedback()?.type === 'warn'"
          [class.text-amber-800]="feedback()?.type === 'warn'"
          [class.border-amber-200]="feedback()?.type === 'warn'">
          <span>{{ feedback()?.text }}</span>
          <button type="button" (click)="feedback.set(null)" class="ml-4 font-semibold cursor-pointer">Fechar</button>
        </div>
      }

      <!-- KPIs Rapidos -->
      @if (dashboard(); as dash) {
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white border border-slate-200 rounded-xl p-5">
            <span class="text-xs font-medium text-slate-500">Indice Passport Ready</span>
            <p class="text-2xl font-semibold text-slate-900 mt-1">{{ dash.overallReadinessPercent }}%</p>
            <div class="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
              <div class="h-full bg-emerald-700" [style.width.%]="dash.overallReadinessPercent"></div>
            </div>
          </div>

          <div class="bg-white border border-slate-200 rounded-xl p-5">
            <span class="text-xs font-medium text-slate-500">Creditos de Aula (50m)</span>
            <p class="text-2xl font-semibold text-slate-900 mt-1">{{ dash.remainingCredits }}</p>
            <p class="text-[11px] text-slate-500 mt-1">Aulas individuais disponiveis</p>
          </div>

          <div class="bg-white border border-slate-200 rounded-xl p-5">
            <span class="text-xs font-medium text-slate-500">Flashcards SM-2 Hoje</span>
            <p class="text-2xl font-semibold text-slate-900 mt-1">{{ dash.dueFlashcardsCount }}</p>
            <a routerLink="/exercicios" class="text-[11px] font-medium text-emerald-700 hover:underline mt-1 inline-block">
              Revisar deck de reciclagem
            </a>
          </div>

          <div class="bg-white border border-slate-200 rounded-xl p-5">
            <span class="text-xs font-medium text-slate-500">Tarefas Pos-Aula Pendentes</span>
            <p class="text-2xl font-semibold text-slate-900 mt-1">{{ dash.pendingTasksCount }}</p>
            <p class="text-[11px] text-slate-500 mt-1">Atividades praticas da professora</p>
          </div>
        </div>

        <!-- Dashboard Passport Ready (Competencias Praticas de Sobrevivencia) -->
        <section class="bg-white border border-slate-200 rounded-xl p-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 mb-5">
            <div>
              <h2 class="text-base font-semibold text-slate-900">
                Prontidao Operacional (Passport Ready)
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">
                Progresso baseado em competencias reais de sobrevivencia na Europa.
              </p>
            </div>
            <span class="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
              {{ dash.completedExercisesCount }} de {{ dash.totalExercisesCount }} exercicios concluidos
            </span>
          </div>

          <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (comp of dash.competencies; track comp.track) {
              <div class="p-4 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                  <h3 class="text-sm font-semibold text-slate-900">{{ comp.label }}</h3>
                  <span
                    class="px-2 py-0.5 rounded text-[11px] font-medium border shrink-0"
                    [class.bg-emerald-50]="comp.scorePercent >= 80"
                    [class.text-emerald-800]="comp.scorePercent >= 80"
                    [class.border-emerald-200]="comp.scorePercent >= 80"
                    [class.bg-amber-50]="comp.scorePercent < 80"
                    [class.text-amber-800]="comp.scorePercent < 80"
                    [class.border-amber-200]="comp.scorePercent < 80">
                    {{ comp.scorePercent }}%
                  </span>
                </div>
                <p class="text-xs text-slate-500 leading-relaxed">{{ comp.description }}</p>
                <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div class="h-full bg-emerald-700 transition-all" [style.width.%]="comp.scorePercent"></div>
                </div>
                <div class="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{{ comp.statusLabel }}</span>
                  <span>{{ comp.completedExercises }}/{{ comp.totalExercises }}</span>
                </div>
              </div>
            }
          </div>
        </section>
      }

      <!-- Sala de Video WebRTC (Jitsi Meet Embarcado - Trafego Desacoplado da VPS) -->
      @if (activeMeetingUrl(); as safeUrl) {
        <section class="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div>
              <span class="text-xs font-medium text-emerald-800">Sala ao Vivo Conectada (WebRTC P2P)</span>
              <h2 class="text-sm font-semibold text-slate-900">Aula Individual de 50 Minutos</h2>
            </div>
            <div class="flex items-center gap-2">
              @if (activeMeetingRawUrl()) {
                <a
                  [href]="activeMeetingRawUrl()"
                  target="_blank"
                  rel="noopener"
                  class="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  Abrir em nova aba
                </a>
              }
              <button
                type="button"
                (click)="closeMeeting()"
                class="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer">
                Encerrar Visualizacao
              </button>
            </div>
          </div>
          <div class="aspect-video w-full bg-slate-900">
            <iframe
              [src]="safeUrl"
              allow="camera; microphone; fullscreen; display-capture; autoplay"
              class="w-full h-full border-0">
            </iframe>
          </div>
        </section>
      }

      <!-- Lista de Aulas Agendadas (Com Gatilho de Microlearning Obrigatorio) -->
      <section class="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h2 class="text-base font-semibold text-slate-900">Minhas Aulas Individuais</h2>
            <p class="text-xs text-slate-500 mt-0.5">
              O link da sala e liberado apos a conclusao do aquecimento obrigatorio de 5 minutos.
            </p>
          </div>
          <button
            type="button"
            (click)="loadAll()"
            class="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
            Atualizar
          </button>
        </div>

        @if (bookings().length === 0) {
          <div class="py-10 text-center space-y-3">
            <p class="text-sm text-slate-600">Voce ainda nao possui aulas agendadas.</p>
            <a
              routerLink="/agenda"
              class="inline-flex items-center px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium">
              Ver horarios disponiveis na Agenda
            </a>
          </div>
        } @else {
          <div class="space-y-4">
            @for (b of bookings(); track b.id) {
              <div class="border border-slate-200 rounded-xl p-5 bg-white space-y-4">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span
                        class="px-2.5 py-0.5 rounded-md text-xs font-medium border"
                        [class.bg-emerald-50]="b.status === 'CONFIRMED'"
                        [class.text-emerald-800]="b.status === 'CONFIRMED'"
                        [class.border-emerald-200]="b.status === 'CONFIRMED'"
                        [class.bg-amber-50]="b.status === 'CANCELLED'"
                        [class.text-amber-800]="b.status === 'CANCELLED'"
                        [class.border-amber-200]="b.status === 'CANCELLED'">
                        {{ b.status }}
                      </span>
                      <span class="text-xs text-slate-500">
                        50 minutos • Fuso: {{ b.timezone }}
                      </span>
                    </div>
                    <h3 class="text-sm font-semibold text-slate-900">
                      {{ formatLocalDateTime(b.startTimeLocal) }} — {{ formatLocalTime(b.endTimeLocal) }}
                    </h3>
                    <p class="text-xs text-slate-500">
                      Professora: {{ b.teacherName }} • Aluno: {{ b.studentName }}
                    </p>
                  </div>

                  @if (b.status === 'CONFIRMED') {
                    <div class="flex flex-wrap items-center gap-2">
                      @if (b.isPreLessonCompleted && b.meetingLink) {
                        <button
                          type="button"
                          (click)="openMeeting(b.meetingLink!)"
                          class="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer">
                          Entrar na Aula
                        </button>
                      } @else {
                        <button
                          type="button"
                          (click)="openWarmupModal(b)"
                          class="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer">
                          Concluir Aquecimento (5 min) para Desbloquear
                        </button>
                        <button
                          type="button"
                          disabled
                          class="px-3.5 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-400 text-xs font-medium cursor-not-allowed">
                          Entrar na Aula (Bloqueado)
                        </button>
                      }

                      @if (b.canCancel) {
                        <button
                          type="button"
                          (click)="cancelBooking(b)"
                          class="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer">
                          Cancelar
                        </button>
                      } @else {
                        <span class="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                          Prazo de cancelamento (24h) encerrado
                        </span>
                      }
                    </div>
                  }
                </div>

                <!-- Tarefas Praticas Pos-Aula -->
                @if (b.postLessonTasks.length > 0) {
                  <div class="pt-4 border-t border-slate-200 space-y-2">
                    <span class="text-xs font-semibold text-slate-700 block">
                      Tarefas praticas pos-aula ({{ b.postLessonTasks.length }})
                    </span>
                    @for (t of b.postLessonTasks; track t.id) {
                      <div class="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <div>
                          <p class="text-xs font-medium text-slate-900" [class.line-through]="t.completed">
                            {{ t.title }}
                          </p>
                          @if (t.description) {
                            <p class="text-[11px] text-slate-500 mt-0.5">{{ t.description }}</p>
                          }
                        </div>
                        @if (t.completed) {
                          <span class="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                            Validada
                          </span>
                        } @else {
                          <button
                            type="button"
                            (click)="completeTask(t)"
                            class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer">
                            Validar Tarefa
                          </button>
                        }
                      </div>
                    }
                  </div>
                }

                <!-- Painel da Professora: Registrar 3 Tarefas Praticas Pos-Aula -->
                @if (auth.isTeacher() && b.status === 'CONFIRMED') {
                  <div class="pt-4 border-t border-slate-200">
                    @if (taskFormBookingId() !== b.id) {
                      <button
                        type="button"
                        (click)="openTeacherTaskForm(b.id)"
                        class="text-xs font-medium text-emerald-700 hover:underline cursor-pointer">
                        Registrar 3 tarefas praticas pos-aula para este aluno
                      </button>
                    } @else {
                      <div class="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                        <span class="text-xs font-semibold text-slate-900 block">
                          Registrar 3 tarefas praticas pos-aula
                        </span>
                        @for (item of teacherTasksDraft; track $index) {
                          <div class="grid sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              [(ngModel)]="item.title"
                              [name]="'tTitle' + $index"
                              [placeholder]="'Tarefa ' + ($index + 1) + ' (titulo)'"
                              class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900" />
                            <input
                              type="text"
                              [(ngModel)]="item.description"
                              [name]="'tDesc' + $index"
                              placeholder="Orientacao pratica (opcional)"
                              class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900" />
                          </div>
                        }
                        <div class="flex items-center gap-2">
                          <button
                            type="button"
                            (click)="submitTeacherTasks(b.id)"
                            class="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer">
                            Salvar Tarefas
                          </button>
                          <button
                            type="button"
                            (click)="taskFormBookingId.set(null)"
                            class="px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-600 cursor-pointer">
                            Cancelar
                          </button>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      </section>

      <!-- Modal de Microlearning Pre-Aula Obrigatorio (5 min) -->
      @if (warmupBooking(); as wb) {
        <div class="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div class="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-5">
            <div class="pb-3 border-b border-slate-200">
              <span class="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                Microlearning Obrigatorio (5 min)
              </span>
              <h3 class="text-lg font-semibold text-slate-900 mt-2">
                Aquecimento de Vocabulario Pre-Aula
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">
                Revise e confirme os 3 termos essenciais do dia para liberar o link da sua aula ao vivo.
              </p>
            </div>

            <div class="space-y-3">
              @for (item of warmupItems; track $index) {
                <label class="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    [(ngModel)]="item.checked"
                    [name]="'warm' + $index"
                    class="mt-0.5 w-4 h-4 accent-emerald-700 rounded" />
                  <div>
                    <p class="text-sm font-semibold text-slate-900">{{ item.term }}</p>
                    <p class="text-xs text-slate-500 mt-0.5">{{ item.meaning }}</p>
                  </div>
                </label>
              }
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="warmupBooking.set(null)"
                class="px-4 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Fechar
              </button>
              <button
                type="button"
                (click)="confirmWarmupCompletion(wb)"
                [disabled]="!allWarmupChecked()"
                class="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer disabled:opacity-40">
                Desbloquear Link da Aula
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AulasComponent implements OnInit {
  private api = inject(ApiService);
  private sanitizer = inject(DomSanitizer);
  auth = inject(AuthService);

  dashboard = signal<PassportReadyDashboard | null>(null);
  bookings = signal<Booking[]>([]);
  feedback = signal<{ type: 'ok' | 'warn'; text: string } | null>(null);

  activeMeetingUrl = signal<SafeResourceUrl | null>(null);
  activeMeetingRawUrl = signal<string | null>(null);

  warmupBooking = signal<Booking | null>(null);
  warmupItems = [
    {
      term: 'Tenancy Agreement / Contrato de Arrendamento',
      meaning: 'Documento formal de locacao residencial com clausulas de deposito (caucao) e aviso previo.',
      checked: false,
    },
    {
      term: 'Proof of Address / Comprovativo de Morada',
      meaning: 'Exigido por bancos europeus e orgaos publicos (NIF, PPS, NINO) para abertura de conta.',
      checked: false,
    },
    {
      term: 'Payslip / Recibo de Vencimento',
      meaning: 'Demonstrativo mensal de rendimento bruto, descontos fiscais e valor liquido.',
      checked: false,
    },
  ];

  taskFormBookingId = signal<string | null>(null);
  teacherTasksDraft = [
    { title: '', description: '' },
    { title: '', description: '' },
    { title: '', description: '' },
  ];

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.api.getPassportReadyDashboard().subscribe({
      next: (d) => this.dashboard.set(d),
    });
    this.api.getMyBookings().subscribe({
      next: (list) => this.bookings.set(list),
    });
  }

  openWarmupModal(booking: Booking): void {
    this.warmupItems.forEach((i) => (i.checked = false));
    this.warmupBooking.set(booking);
  }

  allWarmupChecked(): boolean {
    return this.warmupItems.every((i) => i.checked);
  }

  confirmWarmupCompletion(booking: Booking): void {
    this.api.completePreLesson(booking.id).subscribe({
      next: () => {
        this.warmupBooking.set(null);
        this.feedback.set({
          type: 'ok',
          text: 'Aquecimento concluido. O botao Entrar na Aula esta desbloqueado.',
        });
        this.loadAll();
      },
      error: (err) => {
        this.feedback.set({
          type: 'warn',
          text: err?.error?.detail || 'Nao foi possivel concluir o aquecimento.',
        });
      },
    });
  }

  openMeeting(rawUrl: string): void {
    this.activeMeetingRawUrl.set(rawUrl);
    this.activeMeetingUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl));
  }

  closeMeeting(): void {
    this.activeMeetingUrl.set(null);
    this.activeMeetingRawUrl.set(null);
  }

  cancelBooking(booking: Booking): void {
    if (!window.confirm('Confirmar cancelamento desta aula e estorno do credito?')) return;
    this.api.cancelBooking(booking.id).subscribe({
      next: () => {
        this.feedback.set({
          type: 'ok',
          text: 'Agendamento cancelado com sucesso. Seu credito de aula foi estornado.',
        });
        this.auth.refreshProfile().subscribe();
        this.loadAll();
      },
      error: (err) => {
        this.feedback.set({
          type: 'warn',
          text: err?.error?.detail || 'Nao foi possivel cancelar a aula.',
        });
      },
    });
  }

  completeTask(task: PostLessonTask): void {
    this.api.completePostLessonTask(task.id).subscribe({
      next: () => {
        this.feedback.set({ type: 'ok', text: 'Tarefa pratica validada com sucesso.' });
        this.loadAll();
      },
    });
  }

  openTeacherTaskForm(bookingId: string): void {
    this.teacherTasksDraft = [
      { title: '', description: '' },
      { title: '', description: '' },
      { title: '', description: '' },
    ];
    this.taskFormBookingId.set(bookingId);
  }

  submitTeacherTasks(bookingId: string): void {
    const valid = this.teacherTasksDraft.filter((t) => t.title.trim().length > 0);
    if (valid.length === 0) return;
    this.api.registerPostLessonTasks(bookingId, valid).subscribe({
      next: () => {
        this.taskFormBookingId.set(null);
        this.feedback.set({ type: 'ok', text: 'Tarefas praticas pos-aula enviadas ao aluno.' });
        this.loadAll();
      },
    });
  }

  formatLocalDateTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  formatLocalTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
}
