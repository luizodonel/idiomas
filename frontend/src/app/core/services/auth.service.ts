import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { AuthResponse, UserProfile } from '../models/europass.models';

const TOKEN_KEY = 'europass_jwt_token';
const USER_KEY = 'europass_user_profile';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private _user = signal<UserProfile | null>(this.loadStoredUser());
  readonly currentUser = this._user.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this._user() && this.getToken()));
  readonly isTeacher = computed(() => {
    const r = this._user()?.role;
    return r === 'TEACHER' || r === 'ADMIN';
  });

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, password }).pipe(
      tap((res) => this.persistSession(res))
    );
  }

  register(payload: {
    name: string;
    email: string;
    password: string;
    targetCountry: string;
    timezone: string;
  }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/register', payload).pipe(
      tap((res) => this.persistSession(res))
    );
  }

  refreshProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>('/api/profile').pipe(
      tap((profile) => {
        this._user.set(profile);
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
      })
    );
  }

  updateProfile(payload: {
    name: string;
    targetCountry: string;
    timezone: string;
  }): Observable<UserProfile> {
    return this.http.put<UserProfile>('/api/profile', payload).pipe(
      tap((profile) => {
        this._user.set(profile);
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
      })
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._user.set(null);
    this.router.navigate(['/login']);
  }

  private persistSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    this._user.set(res.user);
  }

  private loadStoredUser(): UserProfile | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  }
}
