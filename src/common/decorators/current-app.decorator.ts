import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AppRequest } from '../app-request';

export const CurrentApp = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string =>
    ctx.switchToHttp().getRequest<AppRequest>().sourceApp,
);
