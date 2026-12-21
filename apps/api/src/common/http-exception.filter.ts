import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class SafeHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(SafeHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (status >= 500) {
        this.logger.error('Server HTTP exception', exception.stack);
        response.status(status).json({
          statusCode: status,
          message: 'An unexpected server error occurred. Please try again later.',
        });
        return;
      }

      if (typeof exceptionResponse === 'string') {
        response.status(status).json({
          statusCode: status,
          message: exceptionResponse,
        });
        return;
      }

      const body = exceptionResponse as Record<string, unknown>;
      response.status(status).json({
        statusCode: status,
        message: body.message ?? 'Request validation failed',
        error: body.error,
      });
      return;
    }

    this.logger.error(
      'Unhandled non-HTTP exception',
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'An unexpected server error occurred. Please try again later.',
    });
  }
}
