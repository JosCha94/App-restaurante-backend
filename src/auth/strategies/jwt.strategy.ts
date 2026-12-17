import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { JwtPayload, UsuarioJwt } from '../interfaces/usuario-jwt.interface.js';
import type { RolCodigo } from '../../common/constants/roles.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const secreto = configService.get<string>('JWT_SECRET');
    if (!secreto) {
      throw new Error('JWT_SECRET no está configurado');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secreto,
    });
  }

  async validate(payload: JwtPayload): Promise<UsuarioJwt> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: payload.sub },
      include: { rol: true },
    });
    if (!usuario?.activo) {
      throw new UnauthorizedException('Usuario inactivo o no encontrado');
    }
    return {
      id: usuario.id,
      rolCodigo: usuario.rol.codigo as RolCodigo,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      localId: usuario.localId,
    };
  }
}