import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  userInfo: any = null;
  apiResponse: any = null;
  loading = false;
  error: string | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit() {
    console.log('🏠 DashboardComponent: Inicializando dashboard');
    console.log('🔍 DashboardComponent: Verificando autenticação...');
    
    if (!this.authService.isAuthenticated) {
      console.log('❌ DashboardComponent: Usuário não autenticado, redirecionando para login');
      this.router.navigate(['/login']);
      return;
    }
    
    console.log('✅ DashboardComponent: Usuário autenticado!');
    this.userInfo = this.authService.userClaims;
    console.log('👤 DashboardComponent: Dados do usuário carregados:', this.userInfo);
  }

  logout() {
    console.log('🚪 DashboardComponent: Botão de logout clicado');
    console.log('📞 DashboardComponent: Chamando AuthService.logout()');
    this.authService.logout();
  }

  testProtectedEndpoint() {
    console.log('🧪 DashboardComponent: Testando endpoint protegido');
    console.log('🎯 DashboardComponent: URL da API:', `${environment.api.baseUrl}${environment.api.endpoints.protected}`);
    
    this.loading = true;
    this.error = null;
    this.apiResponse = null;

    const token = this.authService.accessToken;
    console.log('🎫 DashboardComponent: Token para autenticação:', token ? token.substring(0, 50) + '...' : 'NENHUM TOKEN');
    
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    console.log('📦 DashboardComponent: Headers da requisição:', headers.keys());

    this.http.get(`${environment.api.baseUrl}${environment.api.endpoints.protected}`, { headers })
      .subscribe({
        next: (response) => {
          console.log('✅ DashboardComponent: API respondeu com sucesso:', response);
          this.apiResponse = response;
          this.loading = false;
        },
        error: (error) => {
          console.error('🚨 DashboardComponent: Erro na API:', error);
          console.error('🚨 Status:', error.status);
          console.error('🚨 Mensagem:', error.message);
          console.error('🚨 Detalhes:', error.error);
          this.error = error.error?.detail || `Erro ${error.status}: ${error.message}`;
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
