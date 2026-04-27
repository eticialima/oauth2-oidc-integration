import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="callback-container">
      <h2>🔄 Processando Login...</h2>
      <div class="loading">
        <div class="spinner"></div>
        <p>Aguarde enquanto processamos seu login...</p>
      </div>
      
      <div class="debug-info" *ngIf="debugInfo">
        <h3>🐛 Debug Info:</h3>
        <pre>{{ debugInfo | json }}</pre>
      </div>
      
      <div class="error-info" *ngIf="errorInfo">
        <h3>❌ Erro:</h3>
        <pre>{{ errorInfo | json }}</pre>
      </div>
    </div>
  `,
  styles: [`
    .callback-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 2rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }
    
    .loading {
      text-align: center;
      margin: 2rem 0;
    }
    
    .spinner {
      border: 4px solid rgba(255,255,255,0.3);
      border-radius: 50%;
      border-top: 4px solid white;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
      margin: 0 auto 1rem;
    }
    
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    
    .debug-info, .error-info {
      background: rgba(0,0,0,0.2);
      padding: 1rem;
      border-radius: 8px;
      margin-top: 1rem;
      max-width: 600px;
      width: 100%;
    }
    
    pre {
      white-space: pre-wrap;
      word-break: break-word;
    }
  `]
})
export class CallbackComponent implements OnInit {
  debugInfo: any = null;
  errorInfo: any = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    console.log('🔄 CallbackComponent: Inicializando componente de callback');
    
    // Capture URL parameters
    this.route.queryParams.subscribe(params => {
      console.log('📋 CallbackComponent: Query params recebidos:', params);
      this.debugInfo = {
        queryParams: params,
        url: window.location.href,
        timestamp: new Date().toISOString()
      };
      
      // Check for error parameters
      if (params['error']) {
        console.error('❌ CallbackComponent: Erro nos parâmetros:', params);
        this.errorInfo = {
          error: params['error'],
          error_description: params['error_description'],
          state: params['state']
        };
        
        // Redirect to login after showing error
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 5000);
        return;
      }
      
      // Check for authorization code
      if (params['code']) {
        console.log('✅ CallbackComponent: Código de autorização recebido:', params['code'].substring(0, 20) + '...');
        
        // Wait a bit for OAuth service to process the token
        setTimeout(() => {
          if (this.authService.isAuthenticated) {
            console.log('🎉 CallbackComponent: Usuário autenticado com sucesso!');
            this.router.navigate(['/dashboard']);
          } else {
            console.error('❌ CallbackComponent: Falha na autenticação após receber código');
            this.errorInfo = {
              message: 'Falha na autenticação após receber código de autorização',
              code: params['code'].substring(0, 20) + '...',
              state: params['state']
            };
            
            setTimeout(() => {
              this.router.navigate(['/login']);
            }, 3000);
          }
        }, 2000);
      } else {
        console.warn('⚠️ CallbackComponent: Nenhum código de autorização encontrado');
        this.errorInfo = {
          message: 'Nenhum código de autorização encontrado nos parâmetros da URL',
          params: params
        };
        
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 3000);
      }
    });
  }
}
