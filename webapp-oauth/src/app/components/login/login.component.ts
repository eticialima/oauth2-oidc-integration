import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatCardModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatListModule
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  environment = environment;
  ready = false;
  loggingIn = false;
  private authSubscription?: Subscription;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    // Wait for the initial OAuth check before deciding where to send the user.
    this.authSubscription = this.authService.isReady$.subscribe(isReady => {
      this.ready = isReady;
      if (isReady && this.authService.isAuthenticated) {
        this.router.navigate(['/dashboard']);
      }
    });
  }

  login() {
    // On a fast connection the redirect to Keycloak can fire before this state ever paints,
    // so hold it for a floor of 300ms — enough to read, not enough to feel like a delay.
    this.loggingIn = true;
    setTimeout(() => this.authService.login(), 300);
  }

  ngOnDestroy() {
    this.authSubscription?.unsubscribe();
  }
}
