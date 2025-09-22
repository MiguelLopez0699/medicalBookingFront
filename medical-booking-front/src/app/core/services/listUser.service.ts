import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LiteUser {
  _id: string;
  name: string;
  email: string;
  role: 'doctor'|'patient';
  specialty?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private base = `${environment.apiUrl}/users`;
  constructor(private http: HttpClient) {}

  listByRole(role: 'doctor'|'patient'): Observable<LiteUser[]> {
    const params = new HttpParams().set('role', role);
    return this.http.get<{items: LiteUser[]}>(this.base, { params }).pipe(
      map(r => r.items ?? [])
    );
  }
}
