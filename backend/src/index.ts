import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import { useExpressServer, getMetadataArgsStorage } from 'routing-controllers';
import { routingControllersToSpec } from 'routing-controllers-openapi';
import swaggerUi from 'swagger-ui-express';
import { authorizationChecker } from './middlewares/authChecker';
import { currentUserChecker } from './middlewares/currentUserChecker';
import { AuthController } from './controllers/AuthController';
import { OrganizationController } from './controllers/OrganizationController';
import { UserController } from './controllers/UserController';
import { MeterController } from './controllers/MeterController';
import { MeterReadingController } from './controllers/MeterReadingController';
import { ReportController } from './controllers/ReportController';
import { MeterAssignmentController } from './controllers/MeterAssignmentController';
import { SeedController } from './controllers/SeedController';

const app = express();

app.use(cors());

// Bonus: rate limiting on meter-readings endpoint
import rateLimit from 'express-rate-limit';
const meterReadingLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later' },
});
app.use('/meter-readings', meterReadingLimiter);

const routingControllersOptions = {
  controllers: [
    AuthController,
    OrganizationController,
    UserController,
    MeterController,
    MeterReadingController,
    ReportController,
    MeterAssignmentController,
    SeedController,
  ],
  authorizationChecker,
  currentUserChecker,
  defaultErrorHandler: false,
  middlewares: [],
};

useExpressServer(app, routingControllersOptions);

// Swagger / OpenAPI
const spec = routingControllersToSpec(getMetadataArgsStorage(), routingControllersOptions, {
  info: {
    title: 'Energy Monitoring API',
    version: '1.0.0',
    description: 'RESTful API for the energy monitoring platform',
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  security: [{ bearerAuth: [] }],
});

app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
app.get('/docs.json', (_req, res) => res.json(spec));

import { AppException } from './errors';

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof AppException) {
    return res.status(err.httpCode).json({ error: err.message, code: err.code });
  }
  const status = err.httpCode || err.status || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).json({ error: message });
});

const PORT = process.env.PORT || 4000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Backend running on port ${PORT}`);
  });
}

export default app;
