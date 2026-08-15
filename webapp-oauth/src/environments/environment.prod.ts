export const environment = {
  production: true,
  
  // Keycloak OAuth Configuration - Production
  keycloak: {
    issuer: 'https://your-keycloak-server.com/realms/production-realm',
    serverUrl: 'https://your-keycloak-server.com',
    realm: 'production-realm',
    clientId: 'production-webapp-client',
    redirectUri: window.location.origin,
    postLogoutRedirectUri: window.location.origin + '/login',
    responseType: 'code',
    scope: 'openid profile email',
    requireHttps: true, // Always true in production
    showDebugInformation: false
  },
  
  // API Configuration - Production
  api: {
    baseUrl: 'https://your-api-server.com',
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
    environment: 'production'
  }
};
