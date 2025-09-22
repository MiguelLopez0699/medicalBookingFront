import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  Booking,
  CreateBookingRequest,
  UpdateStatusRequest
} from '../models/booking.models';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private base = `${environment.apiUrl}/bookings`;

  constructor(private http: HttpClient) {}

  list(): Observable<Booking[]> {
    return this.http.get<Booking[]>(this.base);
  }

  getById(id: string): Observable<Booking> {
    return this.http.get<Booking>(`${this.base}/${id}`);
  }

  create(payload: CreateBookingRequest): Observable<Booking> {
    return this.http.post<Booking>(this.base, payload);
  }

  updateStatus(id: string, payload: UpdateStatusRequest): Observable<Booking> {
    return this.http.patch<Booking>(`${this.base}/${id}/status`, payload);
  }

  update(id: string, payload: Partial<CreateBookingRequest>): Observable<Booking> {
    return this.http.patch<Booking>(`${this.base}/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
