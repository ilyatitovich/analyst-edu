import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { assertEnvSafe } from './config/validate-env.js';

async function bootstrap() {
  assertEnvSafe();
  const app = await NestFactory.create(AppModule, {
    bodyParser: true,
  });
  app.enableShutdownHooks();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cookieParser());
  const webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:5173';
  app.enableCors({
    origin: webOrigin,
    credentials: true,
  });
  // Reject cross-site state-changing requests that omit a matching Origin.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    const origin = req.headers.origin;
    if (origin && origin !== webOrigin) {
      res.status(403).json({ message: 'Origin not allowed' });
      return;
    }
    next();
  });
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
