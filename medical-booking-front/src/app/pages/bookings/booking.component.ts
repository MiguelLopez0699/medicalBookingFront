import { Component, OnInit, Inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PLATFORM_ID } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';

import { BookingService } from '../../core/services/booking.service';
import { Booking } from '../../core/models/booking.models';

type BookingRow = Booking & { _id_str: string };

@Component({
  selector: 'app-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['./booking.component.scss'],
  template: `
    <div class="toolbar">
      <h2 style="margin:0;">Mis citas</h2>
      <div class="actions">
        <a class="btn" routerLink="/bookings/new">Nueva cita</a>
        <button class="btn" (click)="load()" [disabled]="loading">
          {{ loading ? 'Cargando…' : 'Refrescar' }}
        </button>
      </div>
    </div>

    <div *ngIf="error" class="error">{{ error }}</div>

    <ng-container *ngIf="!loading && items.length === 0 && !error">
      <div class="empty">No tienes citas todavía.</div>
    </ng-container>

    <ng-container *ngIf="items.length > 0">
      <table role="table" aria-label="Listado de citas">
        <thead>
          <tr>
            <th>Inicio</th>
            <th>Fin</th>
            <th>Estado</th>
            <th>Médico</th>
            <th>Paciente</th>
            <th>Motivo</th>
            <th *ngIf="canEdit" style="width:1%; white-space:nowrap;">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let a of items; trackBy: trackById">
            <!-- Inicio -->
            <td data-label="Inicio">
              <ng-container *ngIf="editingId !== a._id_str; else editStartTpl">
                {{ safeDate(a?.startTime) | date:'short' }}
              </ng-container>
              <ng-template #editStartTpl>
                <input type="datetime-local" [(ngModel)]="editStart" />
              </ng-template>
            </td>

            <!-- Fin -->
            <td data-label="Fin">
              <ng-container *ngIf="editingId !== a._id_str; else editEndTpl">
                {{ safeDate(a?.endTime) | date:'short' }}
              </ng-container>
              <ng-template #editEndTpl>
                <input type="datetime-local" [(ngModel)]="editEnd" />
              </ng-template>
            </td>

            <!-- Estado -->
            <td data-label="Estado">
              <span class="badge"
                    [class.scheduled]="a?.status==='scheduled'"
                    [class.completed]="a?.status==='completed'"
                    [class.cancelled]="a?.status==='cancelled'">
                {{ a?.status }}
              </span>
            </td>

            <!-- Médico / Paciente -->
            <td data-label="Médico">{{ a?.doctor?.name || '—' }}</td>
            <td data-label="Paciente">{{ a?.patient?.name || '—' }}</td>

            <!-- Motivo -->
            <td data-label="Motivo">
              <ng-container *ngIf="editingId !== a._id_str; else editReasonTpl">
                {{ a?.reason || '—' }}
              </ng-container>
              <ng-template #editReasonTpl>
                <input type="text" [(ngModel)]="editReason" placeholder="Motivo (opcional)" />
              </ng-template>
            </td>

            <!-- Acciones -->
            <td  *ngIf="canEdit" data-label="Acciones" style="white-space:nowrap;">
              <ng-container *ngIf="editingId === a._id_str; else viewActions">
                <button class="btn"
                        (click)="saveEdit(a._id_str)"
                        [disabled]="saving || !isEditValid()">
                  {{ saving ? 'Guardando…' : 'Guardar' }}
                </button>
                <button class="btn" (click)="cancelEdit()" [disabled]="saving">Cancelar</button>
              </ng-container>

              <ng-template #viewActions>
                <button class="btn"
                        (click)="startEdit(a)"
                        [disabled]="deletingId === a._id_str">
                  Editar
                </button>
                <button class="btn"
                        (click)="onDelete(a)"
                        [disabled]="deletingId === a._id_str">
                  {{ deletingId === a._id_str ? 'Eliminando…' : 'Eliminar' }}
                </button>
              </ng-template>
            </td>
          </tr>
        </tbody>
      </table>
    </ng-container>
  `
})
export class BookingComponent implements OnInit {
  canEdit = false;
  items: BookingRow[] = [];
  loading = false;
  saving = false;
  deletingId: string | null = null;
  error = '';

  editingId: string | null = null;
  editStart = ''; 
  editEnd = '';   
  editReason = '';

  constructor(
    private appt: BookingService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object,
    private auth: AuthService, 
  ) {
    this.auth.user$.subscribe(u => {
    this.canEdit = !!u && (u.role === 'doctor' || u.role === 'admin');
    this.cdr.markForCheck();
  });
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) this.load();
  }

  load() {
    this.loading = true;
    this.error = '';
    this.appt.list().subscribe({
      next: (res) => {
        const arr: any[] = Array.isArray(res)
          ? res
          : (res && (res as any).items) ? (res as any).items : [];

        this.items = arr.map((it, idx) => ({
          ...(it as Booking),
          _id_str: String(it?._id ?? it?.id ?? idx)
        }));

        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.error = e?.error?.error || 'No se pudieron cargar las citas.';
        this.cdr.markForCheck();
      }
    });
  }

  startEdit(a: BookingRow) {
    this.error = '';
    if (!a._id_str) return;
    this.editingId = a._id_str;
    this.editStart = this.toLocalInput(a.startTime);
    this.editEnd   = this.toLocalInput(a.endTime);
    this.editReason = a.reason || '';
  }

  cancelEdit() {
    this.editingId = null;
    this.editStart = '';
    this.editEnd   = '';
    this.editReason = '';
  }

  isEditValid(): boolean {
    if (!this.editStart || !this.editEnd) return false;
    const s = new Date(this.editStart);
    const e = new Date(this.editEnd);
    return e > s; 
  }

  saveEdit(id: string | null) {
    if (!id || !this.isEditValid()) return;
    this.saving = true;
    this.error = '';

    const payload: Partial<{ startTime: string; endTime: string; reason: string }> = {
      startTime: this.toISO(this.editStart),
      endTime:   this.toISO(this.editEnd),
      reason: this.editReason?.trim() || undefined
    };

    this.appt.update(id, payload).subscribe({
      next: () => {
        this.saving = false;
        this.cancelEdit();
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.saving = false;
        if (e.status === 409) {
          this.error = e?.error?.error || 'El médico ya tiene una cita en ese horario.';
        } else if (e.status === 400) {
          this.error = e?.error?.error || 'Datos inválidos. Revisa los campos.';
        } else if (e.status === 403) {
          this.error = 'No tienes permisos para editar esta cita.';
        } else {
          this.error = 'No se pudo actualizar la cita.';
        }
        this.cdr.markForCheck();
      }
    });
  }

  onDelete(a: BookingRow) {
    const id = a._id_str;
    if (!id) return;
    if (!confirm('¿Eliminar esta cita? Esta acción es permanente.')) return;

    this.error = '';
    this.deletingId = id;

    this.appt.remove(id).subscribe({
      next: () => {
        this.deletingId = null;
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.deletingId = null;
        if (e.status === 403) {
          this.error = 'No tienes permisos para eliminar esta cita.';
        } else if (e.status === 404) {
          this.error = 'La cita no existe o ya fue eliminada.';
        } else {
          this.error = 'No se pudo eliminar la cita.';
        }
        this.cdr.markForCheck();
      }
    });
  }

  safeDate(val: string | Date | undefined | null): Date | null {
    if (!val) return null;
    const d = val instanceof Date ? val : new Date(val);
    return isNaN(d.getTime()) ? null : d;
  }

  private toLocalInput(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    const mi = pad(d.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
  }

  private toISO(localValue: string): string {
    return new Date(localValue).toISOString();
  }

  trackById(_i: number, item: BookingRow) {
    return item._id_str;
  }
}
