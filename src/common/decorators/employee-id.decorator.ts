import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export const EmployeeId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const value = request.headers['x-employee-id'];
    return Array.isArray(value) ? value[0] : value || undefined;
  },
);
