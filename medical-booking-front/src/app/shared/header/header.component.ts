// src/app/shared/header/header.component.ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  styles: [`
    nav { display:flex; gap:1rem; align-items:center; padding:.75rem 1rem; border-bottom:1px solid #eee; }
    .brand { font-weight:600; margin-right:auto; }
    .link, button { text-decoration:none; padding:.4rem .6rem; border-radius:.5rem; }
    button { border:1px solid #ccc; background:#fff; cursor:pointer; }
  `],
  template: `
    <nav>
      <a class="brand" routerLink="/">Medical Booking</a>

      <!-- BLOQUE AUTENTICADO -->
      <ng-container *ngIf="user$ | async as u; else guest">
        <a class="link" routerLink="/bookings" routerLinkActive="active">Mis citas</a>
        <a class="link" routerLink="/bookings/new" routerLinkActive="active">Agendar</a>

        <!-- SOLO ADMIN VE ESTE LINK -->
        <a *ngIf="u.role === 'admin'"
           class="link"
           routerLink="/register"
           routerLinkActive="active">
          Crear usuario
        </a>

        <span class="link">Hola, {{ u.name }}</span>
        <button type="button" (click)="logout()">Salir</button>
      </ng-container>

      <!-- BLOQUE INVITADO (SOLO LOGIN) -->
      <ng-template #guest>
        <a class="link" routerLink="/login" routerLinkActive="active">Login</a>
        <!-- 👇 NO pongas aquí el link de Registro -->
      </ng-template>
    </nav>
  `
})
export class HeaderComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  user$ = this.auth.user$;

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
