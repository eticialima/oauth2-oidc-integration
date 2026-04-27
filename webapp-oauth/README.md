# OAuth2/OIDC Integration: Angular + Django + Keycloak

Sistema completo de autenticação OAuth2/OIDC integrando Angular (frontend), Django (backend) e Keycloak (authorization server).

## 🏗️ Arquitetura

```
┌─────────────┐     OAuth2/OIDC     ┌──────────────┐
│   Angular   │ ←─────────────────→ │   Keycloak   │
│  (Client)   │                     │ (Auth Server)│
└─────────────┘                     └──────────────┘
       │                                     ↑
       │ API calls with JWT                  │
       │                                     │
       ↓                JWT validation       │
┌─────────────┐ ─────────────────────────────┘
│   Django    │
│(Resource Server)│
└─────────────┘
```

## 🚀 Fluxo de Autenticação

### 1. **Login no Angular**
- Usuário clica "Entrar com Keycloak"
- Angular redireciona para Keycloak: `http://localhost:8080/realms/my-test-realm/protocol/openid-connect/auth`

### 2. **Autenticação no Keycloak**
- Usuário digita credenciais no Keycloak
- Keycloak valida e autentica o usuário

### 3. **Callback para Angular**
- Keycloak redireciona: `http://localhost:4200/callback?code=ABC123`
- Angular troca authorization code por tokens JWT

### 4. **Chamadas API Protegidas**
- Angular envia token JWT no header: `Authorization: Bearer eyJhbGci...`
- Django valida token usando chaves públicas do Keycloak
- Django cria/atualiza usuário automaticamente

## 📋 Pré-requisitos

- **Node.js**: 20.14.0+ (recomendado usar nvm)
- **Angular CLI**: 18.2.12+
- **Docker & Docker Compose**: Para Keycloak e Django
- **Python**: 3.11+ (para desenvolvimento Django)

## 🛠️ Configuração do Ambiente

### 1. **Keycloak Setup**


For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
