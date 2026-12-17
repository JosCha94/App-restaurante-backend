import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class ExcepcionHttpFiltro implements ExceptionFilter {
  private readonly logger = new Logger(ExcepcionHttpFiltro.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let mensaje: string | string[] =
      'Ocurrió un error interno en el servidor';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const cuerpo = exception.getResponse();
      if (typeof cuerpo === 'string') {
        mensaje = cuerpo;
      } else if (typeof cuerpo === 'object' && cuerpo !== null) {
        const obj = cuerpo as { message?: string | string[]; error?: string };
        mensaje = obj.message ?? obj.error ?? mensaje;
      }
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    }

    response.status(status).json({
      estado: status,
      mensaje,
      marcaTiempo: new Date().toISOString(),
    });
  }
}