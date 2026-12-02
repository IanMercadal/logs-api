import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Configuración compartida entre el arranque real y las pruebas e2e. */
export function setupApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
