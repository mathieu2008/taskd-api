import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module.js";
import { DomainErrorFilter } from "./common/domain-error.filter.js";
async function bootstrap() {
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
  app.setGlobalPrefix("api/v1");
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, forbidNonWhitelisted: true, transform: true,
  }));
  app.useGlobalFilters(new DomainErrorFilter());

  if (process.env.NODE_ENV !== "production") {
    const config = new DocumentBuilder()
      .setTitle("offer-service").setVersion("1.0").addBearerAuth().build();
    SwaggerModule.setup("api/docs", app, SwaggerModule.createDocument(app, config));
  }
  const port = process.env.PORT ?? 3013;
await app.listen(port);
console.log(`Service démarré sur http://localhost:${port}/api/docs`);
}
void bootstrap();