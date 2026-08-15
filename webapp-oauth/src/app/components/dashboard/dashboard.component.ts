import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Clipboard } from '@angular/cdk/clipboard';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatCardModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatToolbarModule,
    MatIconModule,
    MatMenuModule,
    MatChipsModule,
    MatTooltipModule,
    MatListModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  userInfo: any = null;
  apiResponse: any = null;
  loading = false;
  error: string | null = null;
  ready = false;
  loggingOut = false;
  private authSubscription?: Subscription;
  private readySubscription?: Subscription;

  constructor(
    private authService: AuthService,
    private router: Router,
    private http: HttpClient,
    private clipboard: Clipboard,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    // If the session disappears after load, return to the login screen.
    this.authSubscription = this.authService.isAuthenticated$.subscribe(isAuthenticated => {
      if (this.ready && !isAuthenticated) {
        this.router.navigate(['/login']);
      }
    });

    // Wait for the OAuth bootstrap before reading user claims.
    this.readySubscription = this.authService.isReady$.subscribe(isReady => {
      this.ready = isReady;

      if (!isReady) {
        return;
      }

      if (!this.authService.isAuthenticated) {
        this.router.navigate(['/login']);
        return;
      }

      this.userInfo = this.authService.userClaims;
    });
  }

  ngOnDestroy() {
    this.authSubscription?.unsubscribe();
    this.readySubscription?.unsubscribe();
  }

  logout() {
    // On a fast connection the redirect to Keycloak can fire before this state ever paints,
    // so hold it for a floor of 300ms — enough to read, not enough to feel like a delay.
    this.loggingOut = true;
    setTimeout(() => this.authService.logout(), 300);
  }

  // Lets the user grab the raw token to inspect it (e.g. paste into jwt.io).
  copyToken() {
    this.clipboard.copy(this.accessToken);
    this.snackBar.open('Access token copied', 'Close', { duration: 2000 });
  }

  testProtectedEndpoint() {
    if (!this.authService.isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }

    this.loading = true;
    this.error = null;
    this.apiResponse = null;

    const headers = new HttpHeaders({
      // The backend expects the Keycloak access token as a Bearer token.
      Authorization: `Bearer ${this.authService.accessToken}`
    });

    this.http.get(`${environment.api.baseUrl}${environment.api.endpoints.protected}`, { headers })
      .subscribe({
        next: response => {
          this.apiResponse = response;
          this.loading = false;
        },
        error: error => {
          this.error = error.error?.detail || `Error ${error.status}: ${error.message}`;
          this.loading = false;
        }
      });
  }

  get userName(): string {
    return this.authService.userName;
  }

  get userEmail(): string {
    return this.authService.userEmail;
  }

  get accessToken(): string {
    return this.authService.accessToken;
  }
}
