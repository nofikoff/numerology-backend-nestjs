import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';

interface ValidationError {
  message: string | string[];
  error: string;
  statusCode: number;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: Record<string, string[]> | null = null;

    if (exception instanceof BadRequestException) {
      status = HttpStatus.UNPROCESSABLE_ENTITY;
      const exceptionResponse = exception.getResponse() as ValidationError;

      if (Array.isArray(exceptionResponse.message)) {
        message = 'Validation failed';
        errors = this.formatValidationErrors(exceptionResponse.message);
      } else {
        message =
          typeof exceptionResponse === 'string'
            ? exceptionResponse
            : exceptionResponse.message?.toString() || 'Bad request';
      }
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resp = exceptionResponse as Record<string, unknown>;
        message = (resp.message as string) || exception.message;
        if (resp.errors) {
          errors = resp.errors as Record<string, string[]>;
        }
      } else {
        message = exceptionResponse as string;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    const responseBody: Record<string, unknown> = {
      success: false,
      message,
    };

    if (errors) {
      responseBody.errors = errors;
    }

    response.status(status).json(responseBody);
  }

  private formatValidationErrors(messages: string[]): Record<string, string[]> {
    const errors: Record<string, string[]> = {};

    for (const msg of messages) {
      // class-validator messages format: "property should be..."
      const match = msg.match(/^(\w+)\s/);
      const field = match ? match[1] : 'general';

      if (!errors[field]) {
        errors[field] = [];
      }
      errors[field].push(msg);
    }

    return errors;
  }
}
