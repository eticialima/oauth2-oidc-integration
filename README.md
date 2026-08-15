# OAuth2 OIDC Integration

Simple local example of OAuth2 and OpenID Connect with:

- Keycloak as the identity provider
- Django as the protected API
- Angular as the frontend client

## Project folders

- `keycloak/`: Keycloak and PostgreSQL for authentication
- `webapp-server/`: Django API and PostgreSQL
- `webapp-oauth/`: Angular frontend

## Quick start
## Preview

### Frontend sign-in

![Frontend sign-in](doc/preview2.png)

### Keycloak login

![Keycloak login](doc/preview3.png)

### Authenticated dashboard

![Authenticated dashboard](doc/preview4.png)

### 1. Start Keycloak

```bash
cd keycloak
cp env_example .env
docker compose up -d
```

Open `http://localhost:8080` and login with the admin user from `.env`.

Create:

- Realm: `master`
- Client: `my-webapp-client`
- Redirect URI: `http://localhost:4200/callback`
- Web Origin: `http://localhost:4200`
- Keep the Keycloak service running. The Django container reaches it through the shared Docker network as `http://keycloak:8080`.

### 2. Start Django

```bash
cd webapp-server
cp env_example .env
docker compose up --build -d
```

Public API health check:

- `http://localhost:8000/api/public/health/`

### 3. Start Angular

```bash
cd webapp-oauth
npm install
npm start
```

Open `http://localhost:4200`.
 