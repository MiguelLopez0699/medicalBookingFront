import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment'; // <- corrige ruta
import {
  AuthResponse,
  LoginRequest,
  RegisterPatientRequest,
  RefreshResponse,
  User
} from '../models/auth.models';

const ACCESS_KEY = 'accessToken';
const REFRESH_KEY = 'refreshToken';
const USER_KEY   = 'sessionUser';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private base = `${environment.apiUrl}/auth`;

  private _user$ = new BehaviorSubject<User | null>(null);
  user$ = this._user$.asObservable();

  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    this._user$.next(this.loadUser());
  }

  private memory = new Map<string, string>();
  private get storage(): Storage {
    if (this.isBrowser) return window.localStorage;
    return {
      get length() { return 0; },
      clear: () => this.memory.clear(),
      getItem: (k: string) => this.memory.get(k) ?? null,
      key: (_i: number) => null,
      removeItem: (k: string) => { this.memory.delete(k); },
      setItem: (k: string, v: string) => { this.memory.set(k, v); }
    } as Storage;
  }

  registerPatient(payload: RegisterPatientRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/register`, payload)
      .pipe(tap(res => this.persistSession(res)));
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/login`, payload)
      .pipe(tap(res => this.persistSession(res)));
  }

  refreshAccessToken(): Observable<RefreshResponse> {
    const refreshToken = this.storage.getItem(REFRESH_KEY);
    return this.http.post<RefreshResponse>(`${this.base}/refresh`, { refreshToken })
      .pipe(tap(res => {
        if (res?.accessToken) this.storage.setItem(ACCESS_KEY, res.accessToken);
      }));
  }

  logout(): void {
    this.storage.removeItem(ACCESS_KEY);
    this.storage.removeItem(REFRESH_KEY);
    this.storage.removeItem(USER_KEY);
    this._user$.next(null);
  }

  get accessToken(): string | null {
    return this.storage.getItem(ACCESS_KEY);
  }

  get refreshToken(): string | null {
    return this.storage.getItem(REFRESH_KEY);
  }

  isLoggedIn(): boolean {
    return !!this.accessToken;
  }

  currentUser(): User | null {
    return this._user$.value;
  }

  hasRole(...roles: Array<User['role']>): boolean {
    const u = this._user$.value;
    return !!u && roles.includes(u.role);
  }

  private persistSession(res: AuthResponse) {
    this.storage.setItem(ACCESS_KEY, res.tokens.accessToken);
    if (res.tokens.refreshToken) this.storage.setItem(REFRESH_KEY, res.tokens.refreshToken);
    this.storage.setItem(USER_KEY, JSON.stringify(res.user));
    this._user$.next(res.user);
  }

  private loadUser(): User | null {
    try {
      const raw = this.storage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }
}
