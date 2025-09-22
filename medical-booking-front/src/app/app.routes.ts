import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    canMatch: [guestGuard],
    loadComponent: () =>
      import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'bookings',
    canMatch: [authGuard],
    loadComponent: () =>
      import('./pages/bookings/booking.component').then(m => m.BookingComponent)
  },
  {
    path: 'bookings/new',
    canMatch: [authGuard],
    loadComponent: () => import('./pages/booking-new/booking-new.component')
      .then(m => m.BookingNewComponent)
  },
  {
    path: 'register',
    canMatch: [authGuard, adminGuard],
    loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent)
  },
  { path: '**', redirectTo: 'login' }
];
