export const environment = {
  production: false,

  // Keycloak OAuth Configuration - Development
  keycloak: {
    issuer: 'http://localhost:8080/realms/master',
    serverUrl: 'http://localhost:8080',
    realm: 'master',
    clientId: 'my-webapp-client',
    redirectUri: window.location.origin + '/callback',
    // Without this, Keycloak ends the SSO session but strands the user on its own
    // logout page instead of sending them back to the app.
    postLogoutRedirectUri: window.location.origin + '/login',
    responseType: 'code',
    scope: 'openid profile email',
    requireHttps: false,
    showDebugInformation: false
  },

  // API Configuration - Development
  api: {
    baseUrl: 'http://localhost:8000',
    endpoints: {
      protected: '/api/protected/',
      profile: '/api/profile/',
      health: '/api/health/',
      publicHealth: '/api/public/health/'
    }
  },

  // App Configuration
  app: {
    name: 'Keycloak Login Demo',
    version: '1.0.0',
    environment: 'development'
  }
};
