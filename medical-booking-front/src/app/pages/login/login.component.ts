import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./login.component.scss'],
  template: `
    <h2>Iniciar sesión</h2>
    <form (ngSubmit)="doLogin()" #f="ngForm">
      <input [(ngModel)]="email" name="email" type="email" placeholder="Email" required />
      <input [(ngModel)]="password" name="password" type="password" placeholder="Contraseña" required />

      <button type="submit" [disabled]="f.invalid || loading">
        {{ loading ? 'Ingresando...' : 'Ingresar' }}
      </button>

      <div class="error" *ngIf="error">{{ error }}</div>
    </form>
  `
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = false;
  error = '';

  doLogin() {
    this.error = '';
    this.loading = true;

    this.auth.login({ email: this.email, password: this.password })
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: () => this.router.navigate(['/bookings']),
        error: (err) => {
          this.error = err?.error?.error || 'No se pudo iniciar sesión';
        }
      });
  }
}
