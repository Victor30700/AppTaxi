import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import {
  ConflictDomainException,
  DomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../domain/exceptions/domain.exception';

interface HttpRequestLike {
  method?: string;
  url?: string;
}

interface HttpResponseLike {
  status(code: number): {
    json(body: unknown): void;
  };
}

/**
 * Filtro global único de excepciones HTTP:
 * traduce errores de dominio y HttpExceptions a respuestas limpias
 * y oculta los detalles internos ante fallos inesperados (500).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<HttpRequestLike>();
    const response = ctx.getResponse<HttpResponseLike>();
    const path = request?.url ?? '';
    const timestamp = new Date().toISOString();

    if (exception instanceof DomainException) {
      const statusCode = this.resolveDomainStatus(exception);
      response.status(statusCode).json({
        statusCode,
        code: exception.code,
        message: exception.message,
        timestamp,
        path,
      });
      return;
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const rawBody = exception.getResponse();

      if (typeof rawBody === 'string') {
        response.status(statusCode).json({
          statusCode,
          code: this.resolveHttpCode(statusCode),
          message: this.translateDefaultMessage(rawBody, statusCode),
          timestamp,
          path,
        });
        return;
      }

      const payload = rawBody as Record<string, unknown>;
      const rawMessage = payload.message ?? exception.message;
      const translatedMessage = Array.isArray(rawMessage)
        ? rawMessage.map((item) =>
            typeof item === 'string'
              ? this.translateDefaultMessage(item, statusCode)
              : item,
          )
        : typeof rawMessage === 'string'
          ? this.translateDefaultMessage(rawMessage, statusCode)
          : rawMessage;

      response.status(statusCode).json({
        statusCode,
        code:
          typeof payload.error === 'string'
            ? payload.error.toUpperCase().replace(/\s+/g, '_')
            : this.resolveHttpCode(statusCode),
        message: translatedMessage,
        timestamp,
        path,
      });
      return;
    }

    const method = request?.method ?? 'HTTP';
    this.logger.error(
      `[${method} ${path}] Error interno no controlado`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Ocurrió un error interno en el servidor.',
      timestamp,
      path,
    });
  }

  private resolveHttpCode(statusCode: number): string {
    switch (statusCode) {
      case HttpStatus.BAD_REQUEST:
        return 'BAD_REQUEST';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.PAYLOAD_TOO_LARGE:
        return 'PAYLOAD_TOO_LARGE';
      default:
        return 'HTTP_ERROR';
    }
  }

  private translateDefaultMessage(message: string, statusCode: number): string {
    const trimmed = message.trim();
    if (/^Validation failed \(uuid/i.test(trimmed)) {
      return 'El identificador proporcionado no es un UUID válido.';
    }
    if (/^File too large/i.test(trimmed) || statusCode === HttpStatus.PAYLOAD_TOO_LARGE) {
      return 'El archivo excede el tamaño máximo permitido de 5 MB.';
    }
    if (/^Unexpected field/i.test(trimmed)) {
      return 'El archivo debe enviarse en el campo "file".';
    }
    if (/^Cannot (GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\s+/i.test(trimmed)) {
      return 'La ruta solicitada no existe.';
    }
    if (trimmed === 'Forbidden resource' || trimmed === 'Forbidden') {
      return 'No tienes permisos para acceder a este recurso.';
    }
    if (trimmed === 'Unauthorized') {
      return 'No autorizado. Token faltante o inválido.';
    }
    if (trimmed === 'Bad Request') {
      return 'La solicitud contiene datos inválidos.';
    }
    return message;
  }

  private resolveDomainStatus(exception: DomainException): number {
    if (exception instanceof ValidationDomainException) {
      return HttpStatus.BAD_REQUEST;
    }
    if (exception instanceof UnauthorizedDomainException) {
      return HttpStatus.UNAUTHORIZED;
    }
    if (exception instanceof ForbiddenBranchScopeException) {
      return HttpStatus.FORBIDDEN;
    }
    if (exception instanceof EntityNotFoundException) {
      return HttpStatus.NOT_FOUND;
    }
    if (exception instanceof ConflictDomainException) {
      return HttpStatus.CONFLICT;
    }
    return HttpStatus.BAD_REQUEST;
  }
}
