# Django Keycloak Resource Server

Este é um servidor Django configurado para atuar como Resource Server, validando tokens JWT emitidos pelo Keycloak. O projeto inclui integração completa com Docker, PostgreSQL, CORS e autenticação OAuth2/OIDC.

## 🚀 Características

- **Autenticação Keycloak**: Validação de tokens JWT do Keycloak
- **Docker**: Containerização completa com Docker Compose
- **PostgreSQL**: Banco de dados robusto em container
- **CORS**: Configurado para frontend Angular
- **Cache**: Cache de chaves públicas do Keycloak
- **Logs**: Sistema de logging configurado
- **API REST**: Endpoints protegidos e públicos de exemplo

## 📋 Pré-requisitos

- Docker e Docker Compose
- Keycloak rodando (padrão: http://localhost:8080)
- Cliente configurado no Keycloak

## 🛠️ Configuração

### 1. Configurar Variáveis de Ambiente

Copie o arquivo de exemplo e configure as variáveis:

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas configurações:

```env
# Django Settings
DEBUG=1
SECRET_KEY=your-secret-key-here-change-in-production

# Database
DB_ENGINE=django.db.backends.postgresql
DB_HOST=db
DB_NAME=webapp_db
DB_USER=webapp_user
DB_PASS=webapp_pass

# Keycloak Settings
KEYCLOAK_SERVER_URL=http://localhost:8080
KEYCLOAK_REALM=master
KEYCLOAK_CLIENT_ID=webapp-client

# CORS Settings
CORS_ALLOWED_ORIGINS=http://localhost:4200,http://127.0.0.1:4200
```

### 2. Configurar Cliente no Keycloak

1. Acesse o Keycloak Admin Console
2. Vá para o realm desejado (ex: `master`)
3. Crie um novo cliente:
   - **Client ID**: `webapp-client` (ou o valor definido em `KEYCLOAK_CLIENT_ID`)
   - **Client Protocol**: `openid-connect`
   - **Access Type**: `public` (para SPAs) ou `confidential`
   - **Valid Redirect URIs**: `http://localhost:4200/*`
   - **Web Origins**: `http://localhost:4200`

### 3. Executar com Docker

```bash
# Construir e iniciar os containers
docker-compose up --build

# Ou em background
docker-compose up -d --build
```

### 4. Executar Migrações (se necessário)

```bash
# Se os containers já estiverem rodando
docker-compose exec web python manage.py migrate

# Criar superusuário (opcional)
docker-compose exec web python manage.py createsuperuser
```

## 🔗 Endpoints da API

### Públicos (sem autenticação)

- `GET /api/public/health/` - Health check público

### Protegidos (requer token Keycloak)

- `GET /api/protected/` - Recurso protegido de exemplo
- `GET /api/profile/` - Perfil do usuário autenticado
- `PATCH /api/profile/` - Atualizar perfil do usuário
- `GET /api/health/` - Health check autenticado

## 🔐 Como Usar a Autenticação

### 1. Obter Token do Keycloak

Faça login no Keycloak e obtenha o Access Token. Exemplo com curl:

```bash
curl -X POST http://localhost:8080/realms/master/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=password" \
  -d "client_id=webapp-client" \
  -d "username=seu-usuario" \
  -d "password=sua-senha"
```

### 2. Usar Token nas Requisições

Inclua o token no header `Authorization`:

```bash
curl -X GET http://localhost:8000/api/protected/ \
  -H "Authorization: Bearer SEU_ACCESS_TOKEN_AQUI"
```

### 3. Exemplo de Resposta

```json
{
  "message": "This is a protected resource!",
  "user": {
    "username": "usuario",
    "email": "usuario@example.com",
    "first_name": "Nome",
    "last_name": "Sobrenome",
    "is_staff": false,
    "is_active": true,
    "date_joined": "2025-01-01T12:52:46Z"
  },
  "auth_info": {
    "authentication_method": "Keycloak JWT",
    "token_type": "Bearer"
  }
}
```

## 🏗️ Arquitetura

### Fluxo de Autenticação

1. **Frontend** obtém Access Token do Keycloak
2. **Frontend** envia requisições com token no header `Authorization: Bearer <token>`
3. **Django** valida o token usando as chaves públicas do Keycloak
4. **Django** cria/atualiza usuário baseado nas claims do token
5. **Django** processa a requisição e retorna a resposta

### Componentes Principais

- **`api/authentication.py`**: Backend de autenticação customizado
- **`api/views.py`**: Views de exemplo protegidas e públicas
- **`webapp_server/settings.py`**: Configurações do Django e Keycloak
- **`docker-compose.yml`**: Orquestração dos containers
- **`Dockerfile`**: Imagem do Django

## 🔧 Desenvolvimento

### Executar Localmente (sem Docker)

```bash
# Instalar dependências
pip install -r requirements.txt

# Configurar variáveis de ambiente
export DEBUG=1
export SECRET_KEY=your-secret-key
export DB_ENGINE=django.db.backends.sqlite3
export KEYCLOAK_SERVER_URL=http://localhost:8080
export KEYCLOAK_REALM=master
export KEYCLOAK_CLIENT_ID=webapp-client

# Executar migrações
python manage.py migrate

# Iniciar servidor
python manage.py runserver
```

### Logs

Os logs são configurados para mostrar informações de autenticação:

```bash
# Ver logs dos containers
docker-compose logs -f web

# Ver logs específicos de autenticação
docker-compose logs -f web | grep "api"
```

## 🛡️ Segurança

### Validações Implementadas

- ✅ **Verificação de Assinatura**: Usando chaves públicas do Keycloak
- ✅ **Verificação de Emissor (`iss`)**: Confirma origem do token
- ✅ **Verificação de Audiência (`aud`)**: Confirma destinatário
- ✅ **Verificação de Expiração (`exp`)**: Token não expirado
- ✅ **Cache de Chaves**: Evita requisições desnecessárias ao Keycloak

### Boas Práticas

- Use HTTPS em produção
- Configure `ALLOWED_HOSTS` adequadamente
- Use `SECRET_KEY` forte em produção
- Configure CORS restritivamente
- Monitore logs de autenticação

## 🐛 Troubleshooting

### Erro: "Public key not found"

- Verifique se o Keycloak está rodando
- Confirme a URL do JWKS endpoint
- Verifique conectividade de rede

### Erro: "Invalid audience"

- Confirme o `client_id` no Keycloak
- Verifique a variável `KEYCLOAK_CLIENT_ID`

### Erro: "Invalid issuer"

- Confirme a URL do Keycloak
- Verifique as variáveis `KEYCLOAK_SERVER_URL` e `KEYCLOAK_REALM`

### Erro de Conexão com Banco

- Verifique se o container PostgreSQL está rodando
- Confirme as credenciais do banco
- Aguarde o banco estar pronto (healthcheck)

## 📚 Referências

- [Django REST Framework](https://www.django-rest-framework.org/)
- [Keycloak Documentation](https://www.keycloak.org/documentation)
- [JWT.io](https://jwt.io/)
- [OAuth 2.0 RFC](https://tools.ietf.org/html/rfc6749)
- [OpenID Connect](https://openid.net/connect/)
