import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { ShellComponent } from './shared/shell/shell.component';
import { LoginComponent } from './features/auth/login.component';
import { AulasComponent } from './features/aulas/aulas.component';
import { ExerciciosComponent } from './features/exercicios/exercicios.component';
import { AgendaComponent } from './features/agenda/agenda.component';
import { PerfilComponent } from './features/perfil/perfil.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'aulas', pathMatch: 'full' },
      { path: 'aulas', component: AulasComponent },
      { path: 'exercicios', component: ExerciciosComponent },
      { path: 'agenda', component: AgendaComponent },
      { path: 'perfil', component: PerfilComponent },
    ],
  },
  { path: '**', redirectTo: 'aulas' },
];
