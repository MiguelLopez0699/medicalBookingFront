import { Injectable } from '@angular/core';
import {
  HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpErrorResponse
} from '@angular/common/http';
import { Observable, BehaviorSubject, catchError, filter, finalize, switchMap, take, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  private refresh$ = new BehaviorSubject<boolean>(false);

  constructor(private auth: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const isApi = req.url.startsWith(environment.apiUrl);
    const token = this.auth.accessToken;

    const authReq = (isApi && token)
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` }})
      : req;

    return next.handle(authReq).pipe(
      catchError((err: HttpErrorResponse) => {
        if (isApi && err.status === 401 && this.auth.refreshToken) {
          return this.handle401(authReq, next);
        }
        return throwError(() => err);
      })
    );
  }

  private handle401(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
      this.refresh$.next(false);

      return this.auth.refreshAccessToken().pipe(
        switchMap(() => {
          this.refresh$.next(true);
          const newToken = this.auth.accessToken;
          const retried = newToken
            ? req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` }})
            : req;
          return next.handle(retried);
        }),
        catchError(e => {
          this.auth.logout();
          return throwError(() => e);
        }),
        finalize(() => {
          this.isRefreshing = false;
        })
      );
    } else {
      return this.refresh$.pipe(
        filter(done => done === true),
        take(1),
        switchMap(() => {
          const newToken = this.auth.accessToken;
          const retried = newToken
            ? req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` }})
            : req;
          return next.handle(retried);
        })
      );
    }
  }
}
