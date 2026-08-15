import { Injectable } from '@angular/core';
import { OAuthService, AuthConfig } from 'angular-oauth2-oidc';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  private isReadySubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$: Observable<boolean> = this.isAuthenticatedSubject.asObservable();
  public isReady$: Observable<boolean> = this.isReadySubject.asObservable();

  private authConfig: AuthConfig = {
    issuer: environment.keycloak.issuer,
    redirectUri: environment.keycloak.redirectUri,
    postLogoutRedirectUri: environment.keycloak.postLogoutRedirectUri,
    clientId: environment.keycloak.clientId,
    responseType: environment.keycloak.responseType,
    scope: environment.keycloak.scope,
    showDebugInformation: environment.keycloak.showDebugInformation,
    requireHttps: environment.keycloak.requireHttps
  };

  constructor(private oauthService: OAuthService) {
    this.configureOAuth();
  }

  private configureOAuth() {
    this.oauthService.configure(this.authConfig);
    this.oauthService.setupAutomaticSilentRefresh();

    this.oauthService.loadDiscoveryDocumentAndTryLogin().then(() => {
      this.isAuthenticatedSubject.next(this.oauthService.hasValidAccessToken());
      this.isReadySubject.next(true);
    }).catch(() => {
      this.isAuthenticatedSubject.next(false);
      this.isReadySubject.next(true);
    });

    this.oauthService.events.subscribe(event => {
      switch (event.type) {
        case 'token_received':
          this.isAuthenticatedSubject.next(true);
          break;
        case 'token_expires':
        case 'session_terminated':
        case 'session_error':
        case 'token_error':
        case 'token_refresh_error':
        case 'logout':
          this.isAuthenticatedSubject.next(false);
          break;
        default:
          break;
      }
    });
  }

  login() {
    this.oauthService.initCodeFlow();
  }

  logout() {
    // logOut() redirects the whole page to Keycloak's end-session endpoint, which then
    // comes back to postLogoutRedirectUri — no router.navigate needed here.
    this.oauthService.logOut();
    this.isAuthenticatedSubject.next(false);
  }

  get isAuthenticated(): boolean {
    return this.oauthService.hasValidAccessToken();
  }

  get isReady(): boolean {
    return this.isReadySubject.value;
  }

  get accessToken(): string {
    return this.oauthService.hasValidAccessToken() ? this.oauthService.getAccessToken() : '';
  }

  get userClaims(): any {
    return this.oauthService.getIdentityClaims();
  }

  get userName(): string {
    const claims = this.userClaims;
    return claims ? claims['preferred_username'] || claims['name'] || 'Unknown' : 'Unknown';
  }

  get userEmail(): string {
    const claims = this.userClaims;
    return claims ? claims['email'] || 'No email' : 'No email';
  }
}
