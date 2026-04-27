export const environment = {
  production: false,

  // Keycloak OAuth Configuration - Development
  keycloak: {
    issuer: 'http://localhost:8080/realms/my-test-realm',
    serverUrl: 'http://localhost:8080',
    realm: 'my-test-realm',
    clientId: 'my-webapp-client',
    redirectUri: window.location.origin + '/callback',
    responseType: 'code',
    scope: 'openid profile email',
    requireHttps: false, // Only for development
    showDebugInformation: true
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
    name: 'Keycloak OAuth Demo',
    version: '1.0.0',
    environment: 'development'
  }
};
