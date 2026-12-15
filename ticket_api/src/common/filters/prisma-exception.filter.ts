import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message = 'Database error';

    if (exception.code === 'P2002') {
      statusCode = HttpStatus.CONFLICT;
      error = 'Conflict';
      message = 'Record already exists';
    } else if (exception.code === 'P2025') {
      statusCode = HttpStatus.NOT_FOUND;
      error = 'Not Found';
      message = 'Record not found';
    } else if (exception.code === 'P2003') {
      statusCode = HttpStatus.BAD_REQUEST;
      error = 'Bad Request';
      message = 'Referenced record does not exist or is in use';
    }

    response.status(statusCode).json({ statusCode, message, error });
  }
}