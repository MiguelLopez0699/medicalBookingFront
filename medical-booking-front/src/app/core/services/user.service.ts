// src/app/core/services/user.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models/auth.models';

export interface CreateUserDto {
  name: string;
  email: string;
  password: string;
  role: 'doctor' | 'patient';
  specialty?: string;
}

export interface CreateUserResponse {
  user: User;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private base = `${environment.apiUrl}/auth`;

  constructor(private http: HttpClient) {}

  createUser(payload: CreateUserDto): Observable<CreateUserResponse> {
    return this.http.post<CreateUserResponse>(`${this.base}/register`, payload);
  }
}
