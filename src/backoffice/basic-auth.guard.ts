import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';

const hash = (text: string) => createHash('sha256').update(text).digest();

@Injectable()
export class BasicAuthGuard implements CanActivate {
  private readonly expected: Buffer;

  constructor(config: ConfigService) {
    const user = config.get<string>('BACKOFFICE_USER');
    const password = config.get<string>('BACKOFFICE_PASSWORD');
    // Sin credenciales la API no arranca: mejor eso que un BackOffice abierto.
    if (!user || !password) {
      throw new Error('Faltan BACKOFFICE_USER o BACKOFFICE_PASSWORD en .env');
    }
    this.expected = hash(`${user}:${password}`);
  }

  canActivate(ctx: ExecutionContext): boolean {
    const http = ctx.switchToHttp();
    const header = http.getRequest<Request>().header('authorization') ?? '';
    const [scheme, encoded = ''] = header.split(' ');
    const received = hash(Buffer.from(encoded, 'base64').toString('utf8'));

    if (
      scheme.toLowerCase() === 'basic' &&
      timingSafeEqual(received, this.expected)
    ) {
      return true;
    }
    // Hace que el navegador pida usuario y contraseña
    http
      .getResponse<Response>()
      .setHeader(
        'WWW-Authenticate',
        'Basic realm="Logs BackOffice", charset="UTF-8"',
      );
    throw new UnauthorizedException();
  }
}
