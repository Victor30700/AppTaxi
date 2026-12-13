import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

@Injectable()
export class WorkerApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expectedKey = process.env.OCR_WORKER_API_KEY?.trim();
    if (!expectedKey) {
      throw new UnauthorizedException(
        'La clave OCR_WORKER_API_KEY no está configurada en el servidor.',
      );
    }

    const req = context.switchToHttp().getRequest<Request>();
    const headerValue = req.headers['x-worker-api-key'];
    const providedKey = Array.isArray(headerValue)
      ? headerValue[0]?.trim()
      : headerValue?.trim();

    if (!providedKey) {
      throw new UnauthorizedException(
        'Falta el encabezado X-Worker-Api-Key.',
      );
    }

    const expectedBuf = Buffer.from(expectedKey, 'utf8');
    const providedBuf = Buffer.from(providedKey, 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !timingSafeEqual(expectedBuf, providedBuf)
    ) {
      throw new UnauthorizedException('API Key de worker inválida.');
    }

    return true;
  }
}
