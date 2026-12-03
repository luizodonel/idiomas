import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <!-- Sidebar Fixa Minimalista (Exatamente 4 links diretos: Aulas, Exercicios, Agenda, Perfil) -->
      <aside class="hidden md:flex md:w-64 bg-white border-r border-slate-200 flex-col shrink-0">
        <div class="h-16 px-6 flex items-center gap-3 border-b border-slate-200">
          <div class="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918" />
            </svg>
          </div>
          <div class="leading-tight">
            <span class="text-sm font-semibold text-slate-900 tracking-tight block">EuroPass Idiomas</span>
            <span class="text-[11px] text-slate-500 block">Preparacao Europeia</span>
          </div>
        </div>

        <nav class="flex-1 p-4 space-y-1">
          <a
            routerLink="/aulas"
            routerLinkActive="bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-transparent transition-colors">
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
            </svg>
            <span>Aulas</span>
          </a>

          <a
            routerLink="/exercicios"
            routerLinkActive="bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-transparent transition-colors">
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
            </svg>
            <span>Exercícios</span>
          </a>

          <a
            routerLink="/agenda"
            routerLinkActive="bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-transparent transition-colors">
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
            <span>Agenda</span>
          </a>

          <a
            routerLink="/perfil"
            routerLinkActive="bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-transparent transition-colors">
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            <span>Perfil</span>
          </a>
        </nav>

        @if (auth.currentUser(); as u) {
          <div class="p-4 border-t border-slate-200 bg-slate-50/70">
            <p class="text-xs font-semibold text-slate-900 truncate">{{ u.name }}</p>
            <p class="text-[11px] text-slate-500 truncate mt-0.5">{{ u.timezone }}</p>
            <div class="mt-2.5 flex items-center justify-between">
              <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                Destino: {{ u.targetCountry }}
              </span>
              <button
                type="button"
                (click)="auth.logout()"
                class="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer">
                Sair
              </button>
            </div>
          </div>
        }
      </aside>

      <!-- Header Mobile -->
      <header class="md:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between sticky top-0 z-30">
        <div class="flex items-center gap-2">
          <div class="w-7 h-7 rounded-md bg-emerald-700 flex items-center justify-center">
            <svg class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3" />
            </svg>
          </div>
          <span class="text-sm font-semibold text-slate-900">EuroPass Idiomas</span>
        </div>
        <button
          type="button"
          (click)="mobileOpen.set(!mobileOpen())"
          class="p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Abrir navegacao">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
      </header>

      @if (mobileOpen()) {
        <nav class="md:hidden bg-white border-b border-slate-200 px-4 py-2 space-y-1">
          <a routerLink="/aulas" (click)="mobileOpen.set(false)" routerLinkActive="bg-emerald-50 text-emerald-800 font-semibold" class="block px-3 py-2 rounded-lg text-sm text-slate-700">Aulas</a>
          <a routerLink="/exercicios" (click)="mobileOpen.set(false)" routerLinkActive="bg-emerald-50 text-emerald-800 font-semibold" class="block px-3 py-2 rounded-lg text-sm text-slate-700">Exercícios</a>
          <a routerLink="/agenda" (click)="mobileOpen.set(false)" routerLinkActive="bg-emerald-50 text-emerald-800 font-semibold" class="block px-3 py-2 rounded-lg text-sm text-slate-700">Agenda</a>
          <a routerLink="/perfil" (click)="mobileOpen.set(false)" routerLinkActive="bg-emerald-50 text-emerald-800 font-semibold" class="block px-3 py-2 rounded-lg text-sm text-slate-700">Perfil</a>
        </nav>
      }

      <!-- Area Principal -->
      <main class="flex-1 min-w-0">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `,
})
export class ShellComponent {
  auth = inject(AuthService);
  mobileOpen = signal(false);
}
