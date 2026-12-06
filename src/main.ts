import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { SESSION_COOKIE } from './auth/session-cookie';
import { configureApp } from './common/configure-app';
import type { Env } from './config/env';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: 'http://localhost:3002',
    credentials: true,
  });

  app.setGlobalPrefix('api/v1');
  // ... le reste ne change pas
}
  configureApp(app);
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  // Swagger is never exposed in production (security rule).
  if (config.get('NODE_ENV') !== 'production') {
    const document = new DocumentBuilder()
      .setTitle('identity-service')
      .setVersion('1.0')
      .addCookieAuth(SESSION_COOKIE)
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, document));
  }
  
   const port = process.env.PORT ?? 3001;
await app.listen(port);
console.log(`Service démarré sur http://localhost:${port}/api/docs`);
}

void bootstrap();