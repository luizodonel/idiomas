import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div class="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
        <div class="flex items-center gap-3 mb-6">
          <div class="w-10 h-10 rounded-lg bg-emerald-700 flex items-center justify-center">
            <svg class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3" />
            </svg>
          </div>
          <div>
            <h1 class="text-lg font-semibold text-slate-900 tracking-tight">EuroPass Idiomas</h1>
            <p class="text-xs text-slate-500">Preparacao linguistica pratica para a Europa</p>
          </div>
        </div>

        <div class="grid grid-cols-2 bg-slate-100 p-1 rounded-lg mb-6">
          <button
            type="button"
            (click)="mode.set('login'); error.set(null)"
            [class.bg-white]="mode() === 'login'"
            [class.text-slate-900]="mode() === 'login'"
            [class.shadow-sm]="mode() === 'login'"
            class="py-2 text-xs font-medium text-slate-500 rounded-md transition-all cursor-pointer">
            Entrar
          </button>
          <button
            type="button"
            (click)="mode.set('register'); error.set(null)"
            [class.bg-white]="mode() === 'register'"
            [class.text-slate-900]="mode() === 'register'"
            [class.shadow-sm]="mode() === 'register'"
            class="py-2 text-xs font-medium text-slate-500 rounded-md transition-all cursor-pointer">
            Criar Conta
          </button>
        </div>

        @if (error()) {
          <div class="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            {{ error() }}
          </div>
        }

        <form (ngSubmit)="submit()" class="space-y-4">
          @if (mode() === 'register') {
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Nome completo</label>
              <input
                type="text"
                [(ngModel)]="name"
                name="name"
                required
                placeholder="Ex: Mariana Silva"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700" />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Pais de destino</label>
                <select
                  [(ngModel)]="targetCountry"
                  name="targetCountry"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
                  <option value="PT">Portugal (PT)</option>
                  <option value="IE">Irlanda (IE)</option>
                  <option value="UK">Reino Unido (UK)</option>
                  <option value="DE">Alemanha (DE)</option>
                  <option value="NL">Holanda (NL)</option>
                  <option value="ES">Espanha (ES)</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Fuso horario</label>
                <select
                  [(ngModel)]="timezone"
                  name="timezone"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
                  <option value="America/Sao_Paulo">Brasilia (BRT)</option>
                  <option value="Europe/Lisbon">Lisboa (WET)</option>
                  <option value="Europe/London">Londres (GMT)</option>
                  <option value="Europe/Dublin">Dublin (GMT)</option>
                  <option value="Europe/Berlin">Berlim (CET)</option>
                </select>
              </div>
            </div>
          }

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">E-mail</label>
            <input
              type="email"
              [(ngModel)]="email"
              name="email"
              required
              placeholder="nome@exemplo.com"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700" />
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Senha</label>
            <input
              type="password"
              [(ngModel)]="password"
              name="password"
              required
              minlength="6"
              placeholder="Minimo 6 caracteres"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700" />
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50">
            {{ loading() ? 'Processando...' : (mode() === 'login' ? 'Acessar Plataforma' : 'Criar Conta de Aluno') }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  mode = signal<'login' | 'register'>('login');
  loading = signal(false);
  error = signal<string | null>(null);

  name = '';
  email = '';
  password = '';
  targetCountry = 'PT';
  timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';

  submit(): void {
    this.loading.set(true);
    this.error.set(null);

    const obs =
      this.mode() === 'login'
        ? this.auth.login(this.email, this.password)
        : this.auth.register({
            name: this.name,
            email: this.email,
            password: this.password,
            targetCountry: this.targetCountry,
            timezone: this.timezone,
          });

    obs.subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/aulas']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.detail || err?.error?.message || 'Nao foi possivel autenticar.');
      },
    });
  }
}
