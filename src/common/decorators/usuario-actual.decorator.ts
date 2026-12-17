import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UsuarioJwt } from '../../auth/interfaces/usuario-jwt.interface.js';

export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UsuarioJwt => {
    const request = ctx.switchToHttp().getRequest<{ user: UsuarioJwt }>();
    return request.user;
  },
);