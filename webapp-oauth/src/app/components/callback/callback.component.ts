import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { filter, take } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-callback',
  standalone: true,
  imports: [
    MatCardModule,
    MatProgressSpinnerModule
  ],
  template: `
    <main class="callback">
      <mat-card appearance="outlined">
        <mat-card-content>
          @if (!errorMessage) {
            <mat-progress-spinner
              diameter="32"
              mode="indeterminate"
            />
          }

          <h2>Signing in</h2>

          @if (errorMessage) {
            <p class="error">{{ errorMessage }}</p>
          } @else {
            <p>Please wait while your login is being processed.</p>
          }
        </mat-card-content>
      </mat-card>
    </main>
  `,
  styles: `
    .callback {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
    }

    mat-card {
      width: min(420px, 100%);
    }

    mat-card-content {
      min-height: 180px;
      display: grid;
      place-items: center;
      gap: 12px;
      text-align: center;
      padding: 24px;
    }

    .error {
      color: var(--mat-sys-error);
    }
  `
})
export class CallbackComponent implements OnInit {

  errorMessage: string | null = null;

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;

    const error = params.get('error');
    const code = params.get('code');

    if (error) {
      this.handleError(
        params.get('error_description') ?? 'Login failed.'
      );
      return;
    }

    if (!code) {
      this.handleError('Authorization code not found.');
      return;
    }

    // The code-for-token exchange (loadDiscoveryDocumentAndTryLogin in AuthService) is still
    // in flight when this component loads — isAuthenticated isn't settled until isReady$ fires.
    this.authService.isReady$.pipe(filter(Boolean), take(1)).subscribe(() => {
      if (this.authService.isAuthenticated) {
        this.router.navigate(['/dashboard']);
      } else {
        this.handleError('Unable to complete login.');
      }
    });
  }

  private handleError(message: string): void {
    this.errorMessage = message;
    this.router.navigate(['/login']);
  }
}
