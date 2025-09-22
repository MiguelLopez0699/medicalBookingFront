import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { BookingService } from '../../core/services/booking.service';
import { AuthService } from '../../core/services/auth.service';
import { UserService, LiteUser } from '../../core/services/listUser.service';

@Component({
  selector: 'app-booking-new',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./booking-new.component.scss'],
  template: `
    <h2>Agendar nueva cita</h2>

    <div *ngIf="error" class="alert alert-error">{{ error }}</div>

    <form (ngSubmit)="submit()" #f="ngForm" novalidate>
      <!-- Doctor -->
      <label>
        Médico
        <select name="doctorId" [(ngModel)]="doctorId" required>
          <option value="" disabled [selected]="!doctorId">Seleccione un médico</option>
          <option *ngFor="let d of doctors" [value]="d._id">
            {{ d.name }} — {{ d.specialty || 'General' }} ({{ d.email }})
          </option>
        </select>
      </label>

      <!-- Paciente (solo para admin/doctor). Si es paciente, se oculta y se usa su propio id -->
      <label *ngIf="showPatientSelect">
        Paciente
        <select name="patientId" [(ngModel)]="patientId" required>
          <option value="" disabled [selected]="!patientId">Seleccione un paciente</option>
          <option *ngFor="let p of patients" [value]="p._id">
            {{ p.name }} ({{ p.email }})
          </option>
        </select>
      </label>

      <div class="row">
        <label>
          Inicio
          <input type="datetime-local" name="startTime" [(ngModel)]="startTime" required />
        </label>
        <label>
          Fin
          <input type="datetime-local" name="endTime" [(ngModel)]="endTime" required />
        </label>
      </div>

      <label>
        Motivo (opcional)
        <textarea name="reason" [(ngModel)]="reason" rows="3"></textarea>
      </label>

      <button type="submit" [disabled]="loading || !doctorId || !startTime || !endTime || (showPatientSelect && !patientId)">
        {{ loading ? 'Guardando…' : 'Crear cita' }}
      </button>
    </form>
  `
})
export class BookingNewComponent implements OnInit {
  private booking = inject(BookingService);
  private users = inject(UserService);
  private auth = inject(AuthService);
  private router = inject(Router);

  doctors: LiteUser[] = [];
  patients: LiteUser[] = [];

  doctorId = '';
  patientId = '';
  startTime = '';
  endTime = '';
  reason = '';

  loading = false;
  error = '';

  role: 'admin'|'doctor'|'patient' | null = null;
  showPatientSelect = false;

  ngOnInit(): void {
    const u = this.auth.currentUser();
    this.role = (u?.role as any) ?? null;

    this.users.listByRole('doctor').subscribe({
      next: (list) => this.doctors = list,
      error: () => this.error = 'No se pudieron cargar los médicos.'
    });

    if (this.role === 'patient') {
      this.showPatientSelect = false;
      const selfId = (u as any)?.id || (u as any)?._id;
      this.patientId = selfId || '';
    } else {
      this.showPatientSelect = true;
      this.users.listByRole('patient').subscribe({
        next: (list) => this.patients = list,
        error: () => this.error = 'No se pudieron cargar los pacientes.'
      });
    }
  }

  submit() {
    this.error = '';
    this.loading = true;

    const toIso = (v: string) => (v ? new Date(v).toISOString() : v);

    const payload: any = {
      doctorId: this.doctorId,
      startTime: toIso(this.startTime),
      endTime: toIso(this.endTime),
    };
    if (this.role !== 'patient') {
      payload.patientId = this.patientId; 
    }

    if (this.reason.trim()) payload.reason = this.reason.trim();

    this.booking.create(payload).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/bookings']);
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        if (e.status === 409) {
          this.error = e?.error?.error || 'El médico ya tiene una cita en ese horario.';
        } else if (e.status === 400) {
          this.error = e?.error?.error || 'Datos inválidos. Revisa los campos.';
        } else if (e.status === 401) {
          this.error = 'Tu sesión expiró. Inicia sesión e inténtalo de nuevo.';
        } else if (e.status === 403) {
          this.error = 'No tienes permisos para crear esta cita.';
        } else {
          this.error = 'No se pudo crear la cita. Intenta de nuevo.';
        }
      }
    });
  }
}
