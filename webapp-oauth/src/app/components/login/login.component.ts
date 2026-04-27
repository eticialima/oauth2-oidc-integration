import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  // Expose environment to template
  environment = environment;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    console.log('🔐 LoginComponent: Inicializando componente de login');
    console.log('🔍 LoginComponent: Verificando se usuário já está autenticado...');
    
    if (this.authService.isAuthenticated) {
      console.log('✅ LoginComponent: Usuário já autenticado, redirecionando para dashboard');
      this.router.navigate(['/dashboard']);
    } else {
      console.log('❌ LoginComponent: Usuário não autenticado, exibindo tela de login');
    }
  }

  login() {
    console.log('🔑 LoginComponent: Botão de login clicado');
    console.log('📞 LoginComponent: Chamando AuthService.login()');
    this.authService.login();
  }
}
