import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../../common/decorators/roles.decorator.js';
import type { RolCodigo } from '../../common/constants/roles.js';
import type { UsuarioJwt } from '../interfaces/usuario-jwt.interface.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const rolesRequeridos = this.reflector.getAllAndOverride<RolCodigo[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!rolesRequeridos?.length) {
      return true;
    }
    const { user } = context.switchToHttp().getRequest<{ user?: UsuarioJwt }>();
    if (!user) {
      return false;
    }
    if (!rolesRequeridos.includes(user.rolCodigo)) {
      throw new ForbiddenException(
        'No tiene permisos para acceder a este recurso',
      );
    }
    return true;
  }
}