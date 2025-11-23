import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import * as process from 'process';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true
    })
  );

  const origin = process.env.CORS_ORIGIN || 'http://localhost:3000';
  app.enableCors({
    origin,
    credentials: true
  });

  const port = process.env.PORT || 4000;
  await app.listen(port);
}
bootstrap();
