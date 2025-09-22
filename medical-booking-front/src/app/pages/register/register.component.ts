// src/app/pages/register/register.component.ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['./register.component.scss'],
  template: `
    <h2>Crear usuario (admin)</h2>

    <div *ngIf="msg" class="alert" [class.alert-error]="msgType==='error'" [class.alert-ok]="msgType==='ok'">
      {{ msg }}
    </div>

    <form (ngSubmit)="submit()" #f="ngForm" novalidate>
      <div class="row">
        <input name="name" [(ngModel)]="name" placeholder="Nombre" required autocomplete="name" />
        <select name="role" [(ngModel)]="role" required>
          <option value="patient">Paciente</option>
          <option value="doctor">Médico</option>
        </select>
      </div>

      <input type="email" name="email" [(ngModel)]="email" placeholder="Email" required autocomplete="email" />
      <input type="password" name="password" [(ngModel)]="password" placeholder="Contraseña (mín. 6)" required minlength="6" autocomplete="new-password" />

      <input *ngIf="role==='doctor'" name="specialty" [(ngModel)]="specialty" placeholder="Especialidad (opcional)" />

      <button type="submit" [disabled]="f.invalid || loading">
        {{ loading ? 'Creando…' : 'Crear usuario' }}
      </button>
    </form>
  `
})
export class RegisterComponent {
  private users = inject(UserService);

  name = '';
  email = '';
  password = '';
  role: 'doctor' | 'patient' = 'patient';
  specialty = '';

  loading = false;
  msg = '';
  msgType: 'ok' | 'error' | '' = '';

  submit() {
    this.msg = '';
    this.msgType = '';
    this.loading = true;

    const normalizedRole = (this.role || 'patient').toString().trim().toLowerCase() as 'doctor'|'patient';

    this.users.createUser({
      name: this.name.trim(),
      email: this.email.trim(),
      password: this.password,
      role: normalizedRole,
      specialty: normalizedRole === 'doctor' ? (this.specialty.trim() || undefined) : undefined
    })
    .subscribe({
      next: (res) => {
        this.loading = false;
        this.msg = `Usuario ${res.user?.email ?? this.email} creado correctamente.`;
        this.msgType = 'ok';
        // Reset opcional del formulario
        this.name = this.email = this.password = this.specialty = '';
        this.role = 'patient';
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        if (e.status === 403) {
          this.msg = 'No tienes permisos (requiere admin).';
        } else if (e.status === 409) {
          this.msg = e?.error?.error || 'El email ya está registrado.';
        } else if (e.status === 400) {
          this.msg =
            e?.error?.error ||
            e?.error?.fieldErrors?.email?.[0] ||
            e?.error?.fieldErrors?.password?.[0] ||
            e?.error?.fieldErrors?.role?.[0] ||
            'Datos inválidos.';
        } else {
          this.msg = e?.error?.error || 'No se pudo crear el usuario.';
        }
        this.msgType = 'error';
      }
    });
  }
}
