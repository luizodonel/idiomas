import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-2xl space-y-6">
      <div>
        <span class="text-xs font-medium uppercase tracking-wider text-slate-500">
          Configuracoes de Conta
        </span>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight mt-0.5">
          Perfil e Fuso Horario
        </h1>
        <p class="text-sm text-slate-500 mt-1">
          O fuso horario configurado aqui converte automaticamente todos os horarios da sua agenda.
        </p>
      </div>

      @if (message()) {
        <div class="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
          {{ message() }}
        </div>
      }

      @if (error()) {
        <div class="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
          {{ error() }}
        </div>
      }

      <form (ngSubmit)="save()" class="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1">Nome completo</label>
          <input
            type="text"
            [(ngModel)]="name"
            name="pName"
            required
            class="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700" />
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Pais de destino na Europa</label>
            <select
              [(ngModel)]="targetCountry"
              name="pCountry"
              class="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
              <option value="PT">Portugal (PT)</option>
              <option value="IE">Irlanda (IE)</option>
              <option value="UK">Reino Unido (UK)</option>
              <option value="DE">Alemanha (DE)</option>
              <option value="NL">Holanda (NL)</option>
              <option value="ES">Espanha (ES)</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Fuso horario (ZoneId)</label>
            <select
              [(ngModel)]="timezone"
              name="pTz"
              class="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
              <option value="America/Sao_Paulo">America/Sao_Paulo (BRT)</option>
              <option value="Europe/Lisbon">Europe/Lisbon (WET)</option>
              <option value="Europe/London">Europe/London (GMT)</option>
              <option value="Europe/Dublin">Europe/Dublin (GMT)</option>
              <option value="Europe/Berlin">Europe/Berlin (CET)</option>
            </select>
          </div>
        </div>

        @if (auth.currentUser(); as u) {
          <div class="pt-4 border-t border-slate-200 grid grid-cols-3 gap-4 text-xs">
            <div>
              <span class="text-slate-500 block">E-mail</span>
              <span class="font-medium text-slate-900">{{ u.email }}</span>
            </div>
            <div>
              <span class="text-slate-500 block">Perfil</span>
              <span class="font-medium text-slate-900">{{ u.role }}</span>
            </div>
            <div>
              <span class="text-slate-500 block">Creditos disponiveis</span>
              <span class="font-medium text-emerald-800">{{ u.lessonCredits }} aula(s)</span>
            </div>
          </div>
        }

        <div class="pt-2 flex items-center justify-between">
          <button
            type="button"
            (click)="auth.logout()"
            class="px-4 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
            Encerrar Sessao
          </button>

          <button
            type="submit"
            [disabled]="saving()"
            class="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer disabled:opacity-50">
            {{ saving() ? 'Salvando...' : 'Salvar Alteracoes' }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class PerfilComponent implements OnInit {
  auth = inject(AuthService);

  name = '';
  targetCountry = 'PT';
  timezone = 'America/Sao_Paulo';
  saving = signal(false);
  message = signal<string | null>(null);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const u = this.auth.currentUser();
    if (u) {
      this.name = u.name;
      this.targetCountry = u.targetCountry;
      this.timezone = u.timezone;
    }
    this.auth.refreshProfile().subscribe({
      next: (fresh) => {
        this.name = fresh.name;
        this.targetCountry = fresh.targetCountry;
        this.timezone = fresh.timezone;
      },
    });
  }

  save(): void {
    this.saving.set(true);
    this.message.set(null);
    this.error.set(null);

    this.auth
      .updateProfile({
        name: this.name,
        targetCountry: this.targetCountry,
        timezone: this.timezone,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.message.set('Perfil e fuso horario atualizados com sucesso.');
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err?.error?.detail || 'Erro ao atualizar perfil.');
        },
      });
  }
}
