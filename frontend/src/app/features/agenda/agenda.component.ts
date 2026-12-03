import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { LessonSlot } from '../../core/models/europass.models';

interface SlotDayGroup {
  dateKey: string;
  label: string;
  slots: LessonSlot[];
}

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span class="text-xs font-medium uppercase tracking-wider text-slate-500">
            Engine de Slots • 50m aula + 10m intervalo
          </span>
          <h1 class="text-2xl font-semibold text-slate-900 tracking-tight mt-0.5">
            Agenda de Aulas Individuais
          </h1>
          <p class="text-sm text-slate-500 mt-1">
            Horarios armazenados em UTC e convertidos automaticamente para o seu fuso horario.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <select
            [ngModel]="selectedTimezone()"
            (ngModelChange)="changeTimezone($event)"
            class="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-700">
            <option value="America/Sao_Paulo">America/Sao_Paulo (BRT)</option>
            <option value="Europe/Lisbon">Europe/Lisbon (WET)</option>
            <option value="Europe/London">Europe/London (GMT)</option>
            <option value="Europe/Dublin">Europe/Dublin (GMT)</option>
            <option value="Europe/Berlin">Europe/Berlin (CET)</option>
          </select>

          <button
            type="button"
            (click)="loadSlots()"
            class="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
            Atualizar
          </button>
        </div>
      </div>

      @if (notice()) {
        <div
          class="p-3.5 rounded-lg border text-xs font-medium flex items-center justify-between"
          [class.bg-emerald-50]="notice()?.type === 'ok'"
          [class.text-emerald-800]="notice()?.type === 'ok'"
          [class.border-emerald-200]="notice()?.type === 'ok'"
          [class.bg-amber-50]="notice()?.type === 'warn'"
          [class.text-amber-800]="notice()?.type === 'warn'"
          [class.border-amber-200]="notice()?.type === 'warn'">
          <span>{{ notice()?.text }}</span>
          <button type="button" (click)="notice.set(null)" class="font-semibold cursor-pointer">Fechar</button>
        </div>
      }

      <!-- Painel da Professora: Criacao de Grade Semanal em Lote (50m + 10m) -->
      @if (auth.isTeacher()) {
        <section class="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div class="pb-3 border-b border-slate-200">
            <span class="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              Painel da Professora
            </span>
            <h2 class="text-base font-semibold text-slate-900 mt-1.5">
              Gerar Grade Semanal Automatica (Blocos de 50m + 10m buffer)
            </h2>
          </div>

          <form (ngSubmit)="generateBulkSlots()" class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Data inicial</label>
              <input
                type="date"
                [(ngModel)]="bulkForm.startDate"
                name="bStart"
                required
                class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Data final</label>
              <input
                type="date"
                [(ngModel)]="bulkForm.endDate"
                name="bEnd"
                required
                class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Inicio diario</label>
              <input
                type="time"
                [(ngModel)]="bulkForm.dailyStartTime"
                name="bTimeStart"
                required
                class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Fim diario</label>
              <input
                type="time"
                [(ngModel)]="bulkForm.dailyEndTime"
                name="bTimeEnd"
                required
                class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900" />
            </div>

            <div class="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-2">
              @for (day of weekDays; track day.key) {
                <button
                  type="button"
                  (click)="toggleWeekDay(day.key)"
                  class="px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer"
                  [class.bg-emerald-700]="bulkDays.has(day.key)"
                  [class.text-white]="bulkDays.has(day.key)"
                  [class.border-emerald-700]="bulkDays.has(day.key)"
                  [class.bg-white]="!bulkDays.has(day.key)"
                  [class.text-slate-600]="!bulkDays.has(day.key)"
                  [class.border-slate-200]="!bulkDays.has(day.key)">
                  {{ day.label }}
                </button>
              }
            </div>

            <div class="flex justify-end items-end">
              <button
                type="submit"
                [disabled]="savingBulk()"
                class="w-full px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer disabled:opacity-50">
                {{ savingBulk() ? 'Gerando...' : 'Gerar Slots em Lote' }}
              </button>
            </div>
          </form>
        </section>
      }

      <!-- Calendario Semanal de Slots Disponiveis -->
      <section class="space-y-4">
        @if (loading()) {
          <div class="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Carregando horarios disponiveis...
          </div>
        } @else if (groupedSlots().length === 0) {
          <div class="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Nenhum horario disponivel encontrado para os proximos 14 dias.
          </div>
        } @else {
          @for (group of groupedSlots(); track group.dateKey) {
            <div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div class="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 class="text-sm font-semibold text-slate-900 capitalize">{{ group.label }}</h3>
                <span class="text-xs text-slate-500">{{ group.slots.length }} horario(s)</span>
              </div>

              <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                @for (slot of group.slots; track slot.id) {
                  <div class="p-4 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3">
                    <div>
                      <p class="text-sm font-semibold text-slate-900">
                        {{ formatTime(slot.startTimeLocal) }} — {{ formatTime(slot.endTimeLocal) }}
                      </p>
                      <p class="text-[11px] text-slate-500 mt-0.5">
                        {{ slot.teacherName }} • {{ slot.activeDurationMinutes }}m aula
                      </p>
                    </div>

                    @if (!auth.isTeacher()) {
                      <button
                        type="button"
                        (click)="reserveSlot(slot)"
                        [disabled]="bookingSlotId() === slot.id"
                        class="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer disabled:opacity-50 shrink-0">
                        {{ bookingSlotId() === slot.id ? 'Reservando...' : 'Reservar' }}
                      </button>
                    } @else {
                      <span class="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {{ slot.status }}
                      </span>
                    }
                  </div>
                }
              </div>
            </div>
          }
        }
      </section>
    </div>
  `,
})
export class AgendaComponent implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);

  slots = signal<LessonSlot[]>([]);
  loading = signal(true);
  savingBulk = signal(false);
  bookingSlotId = signal<string | null>(null);
  notice = signal<{ type: 'ok' | 'warn'; text: string } | null>(null);
  selectedTimezone = signal<string>(this.auth.currentUser()?.timezone || 'America/Sao_Paulo');

  weekDays = [
    { key: 'MONDAY', label: 'Seg' },
    { key: 'TUESDAY', label: 'Ter' },
    { key: 'WEDNESDAY', label: 'Qua' },
    { key: 'THURSDAY', label: 'Qui' },
    { key: 'FRIDAY', label: 'Sex' },
    { key: 'SATURDAY', label: 'Sab' },
  ];

  bulkDays = new Set<string>(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']);
  bulkForm = {
    startDate: this.isoDateOffset(2),
    endDate: this.isoDateOffset(9),
    dailyStartTime: '09:00',
    dailyEndTime: '18:00',
  };

  groupedSlots = computed<SlotDayGroup[]>(() => {
    const map = new Map<string, SlotDayGroup>();
    for (const s of this.slots()) {
      const dateKey = s.startTimeLocal.slice(0, 10);
      if (!map.has(dateKey)) {
        const dt = new Date(s.startTimeLocal);
        const label = dt.toLocaleDateString('pt-BR', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
        });
        map.set(dateKey, { dateKey, label, slots: [] });
      }
      map.get(dateKey)!.slots.push(s);
    }
    return Array.from(map.values());
  });

  ngOnInit(): void {
    this.loadSlots();
  }

  changeTimezone(tz: string): void {
    this.selectedTimezone.set(tz);
    this.loadSlots();
  }

  loadSlots(): void {
    this.loading.set(true);
    const req$ = this.auth.isTeacher()
      ? this.api.getTeacherSlots()
      : this.api.getAvailableSlots(this.selectedTimezone());

    req$.subscribe({
      next: (list) => {
        this.slots.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  reserveSlot(slot: LessonSlot): void {
    this.bookingSlotId.set(slot.id);
    this.notice.set(null);

    this.api.createBooking(slot.id).subscribe({
      next: () => {
        this.bookingSlotId.set(null);
        this.notice.set({
          type: 'ok',
          text: 'Aula de 50 minutos reservada com sucesso. Conclua o aquecimento de 5 min em Aulas para liberar o link Jitsi.',
        });
        this.auth.refreshProfile().subscribe();
        this.loadSlots();
      },
      error: (err) => {
        this.bookingSlotId.set(null);
        this.notice.set({
          type: 'warn',
          text: err?.error?.detail || 'Nao foi possivel reservar este horario.',
        });
        this.loadSlots();
      },
    });
  }

  toggleWeekDay(key: string): void {
    if (this.bulkDays.has(key)) {
      this.bulkDays.delete(key);
    } else {
      this.bulkDays.add(key);
    }
  }

  generateBulkSlots(): void {
    if (this.bulkDays.size === 0) return;
    this.savingBulk.set(true);
    this.api
      .createTeacherBulkSlots({
        ...this.bulkForm,
        daysOfWeek: Array.from(this.bulkDays),
        timezone: this.selectedTimezone(),
      })
      .subscribe({
        next: (created) => {
          this.savingBulk.set(false);
          this.notice.set({
            type: 'ok',
            text: `${created.length} horario(s) criado(s) com sucesso (50m aula + 10m intervalo).`,
          });
          this.loadSlots();
        },
        error: (err) => {
          this.savingBulk.set(false);
          this.notice.set({
            type: 'warn',
            text: err?.error?.detail || 'Erro ao gerar grade de horarios.',
          });
        },
      });
  }

  formatTime(isoOffset: string): string {
    return isoOffset.length >= 16 ? isoOffset.slice(11, 16) : isoOffset;
  }

  private isoDateOffset(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }
}
