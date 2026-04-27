import { Injectable } from '@angular/core';
import { OAuthService, AuthConfig } from 'angular-oauth2-oidc';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$: Observable<boolean> = this.isAuthenticatedSubject.asObservable();

  private authConfig: AuthConfig = {
    issuer: environment.keycloak.issuer,
    redirectUri: environment.keycloak.redirectUri,
    clientId: environment.keycloak.clientId,
    responseType: environment.keycloak.responseType,
    scope: environment.keycloak.scope,
    showDebugInformation: environment.keycloak.showDebugInformation,
    requireHttps: environment.keycloak.requireHttps
  };

  constructor(
    private oauthService: OAuthService,
    private router: Router
  ) {
    console.log('🔧 AuthService: Inicializando serviço de autenticação');
    this.configureOAuth();
  }

  private configureOAuth() {
    console.log('⚙️ AuthService: Configurando OAuth com:', {
      issuer: this.authConfig.issuer,
      clientId: this.authConfig.clientId,
      redirectUri: this.authConfig.redirectUri,
      scope: this.authConfig.scope
    });
    
    this.oauthService.configure(this.authConfig);
    
    console.log('🔍 AuthService: Carregando discovery document e tentando login...');
    this.oauthService.loadDiscoveryDocumentAndTryLogin().then((result) => {
      console.log('📄 AuthService: Discovery document carregado, resultado:', result);
      
      if (this.oauthService.hasValidAccessToken()) {
        console.log('✅ AuthService: Token válido encontrado!');
        console.log('🎫 Token:', this.oauthService.getAccessToken().substring(0, 50) + '...');
        console.log('👤 Claims do usuário:', this.oauthService.getIdentityClaims());
        this.isAuthenticatedSubject.next(true);
      } else {
        console.log('❌ AuthService: Nenhum token válido encontrado');
        this.isAuthenticatedSubject.next(false);
      }
    }).catch(error => {
      console.error('🚨 AuthService: Erro ao carregar discovery document:', error);
      this.isAuthenticatedSubject.next(false);
    });

    // Listen for token events
    this.oauthService.events.subscribe(event => {
      console.log('🔔 OAuth Event:', event.type, event);
      
      switch(event.type) {
        case 'discovery_document_loaded':
          console.log('📋 Discovery document carregado com sucesso');
          break;
        case 'token_received':
          console.log('🎉 Token recebido com sucesso!');
          console.log('🎫 Novo token:', this.oauthService.getAccessToken().substring(0, 50) + '...');
          this.isAuthenticatedSubject.next(true);
          break;
        case 'token_expires':
          console.log('⏰ Token expirado');
          break;
        case 'logout':
          console.log('👋 Logout realizado');
          this.isAuthenticatedSubject.next(false);
          break;
        case 'token_error':
          console.error('🚨 Erro no token:', event);
          break;
        case 'code_error':
          console.error('🚨 Erro no código de autorização:', event);
          break;
        case 'discovery_document_load_error':
          console.error('🚨 Erro ao carregar discovery document:', event);
          break;
        case 'jwks_load_error':
          console.error('🚨 Erro ao carregar JWKS:', event);
          break;
        case 'invalid_nonce_in_state':
          console.error('🚨 Nonce inválido no state:', event);
          break;
        case 'token_refresh_error':
          console.error('🚨 Erro ao renovar token:', event);
          break;
        default:
          console.log('ℹ️ Evento OAuth:', event.type, event);
      }
    });
  }

  login() {
    console.log('🚀 AuthService: Iniciando fluxo de login (Authorization Code Flow)');
    console.log('🌐 Redirecionando para:', this.authConfig.issuer);
    this.oauthService.initCodeFlow();
  }

  logout() {
    console.log('🚪 AuthService: Iniciando logout');
    this.oauthService.logOut();
    this.isAuthenticatedSubject.next(false);
    console.log('🔄 AuthService: Redirecionando para página de login');
    this.router.navigate(['/login']);
  }

  get isAuthenticated(): boolean {
    return this.oauthService.hasValidAccessToken();
  }

  get accessToken(): string {
    return this.oauthService.getAccessToken();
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
