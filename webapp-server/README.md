# Django Resource Server

Simple Django API that validates Keycloak access tokens.

## What it starts

- Django API on `http://localhost:8000`
- PostgreSQL on `localhost:5434`

## Before you start

- Keycloak must already be running on `http://localhost:8080`
- The Keycloak realm and client must match the values in `.env`

Default local values:

- Realm: `master`
- Client ID: `my-webapp-client`
- Audience: `account`
- Public Keycloak URL: `http://localhost:8080`
- Internal Keycloak URL from Docker: `http://keycloak:8080`

## Start

```bash
cp env_example .env
docker compose up --build -d
```

## Useful endpoints

- Public health: `GET /api/public/health/`
- Protected test: `GET /api/protected/`
- User profile: `GET /api/profile/`

Base URL:

- `http://localhost:8000`

## Test with a bearer token

Use an access token from Keycloak:

```bash
curl http://localhost:8000/api/protected/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Stop

```bash
docker compose down
```

## Reset data

```bash
docker compose down -v
```

This removes the local PostgreSQL volume.
