import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';
import * as swaggerDocument from './swagger.json';

/**
 * Swagger UI configuration options
 */
const swaggerOptions: swaggerUi.SwaggerUiOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'FakeBank Accounts API Documentation',
  customfavIcon: '/favicon.ico',
  explorer: true,
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    tryItOutEnabled: true,
    filter: true,
    docExpansion: 'none',
    tagsSorter: 'alpha',
    operationsSorter: 'alpha',
    defaultModelsExpandDepth: 1,
    defaultModelExpandDepth: 1,
    showExtensions: true,
    showCommonExtensions: true,
  },
};

/**
 * Configure Swagger UI for the Express application
 * @param app Express application instance
 * @param basePath Base path for the API documentation (default: /api/docs)
 */
export function configureSwagger(app: Express, basePath: string = '/api/docs'): void {
  // Serve Swagger UI
  app.use(basePath, swaggerUi.serve, swaggerUi.setup(swaggerDocument, swaggerOptions));

  // Serve raw OpenAPI spec
  app.get(`${basePath}/swagger.json`, (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerDocument);
  });

  // Redirect root docs path to Swagger UI
  app.get('/docs', (req, res) => {
    res.redirect(basePath);
  });

  // API documentation is available at the configured base path
}

/**
 * Get OpenAPI specification
 * @returns OpenAPI specification object
 */
export function getOpenApiSpec(): typeof swaggerDocument {
  return swaggerDocument;
}

/**
 * Update server URL in OpenAPI spec based on environment
 * @param serverUrl The server URL to set
 */
export function updateServerUrl(serverUrl: string): void {
  if (swaggerDocument.servers && swaggerDocument.servers.length > 0) {
    swaggerDocument.servers[0].url = serverUrl;
  }
}