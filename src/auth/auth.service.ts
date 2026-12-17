import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { Usuario, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import type { JwtPayload } from './interfaces/usuario-jwt.interface.js';
import {
  normalizarNumeroDocumento,
  validarFormatoNumeroDocumento,
} from '../common/validators/documento.validator.js';
import type { RolCodigo } from '../common/constants/roles.js';

type UsuarioConRol = Usuario & { rol: Role };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const numeroIngresado = dto.numeroDocumento.trim();
    const esDni = /^\d{8}$/.test(numeroIngresado);
    const esCe = /^[A-Z0-9]{9,12}$/.test(numeroIngresado.toUpperCase());
    if (!esDni && !esCe) {
      throw new BadRequestException(
        'numeroDocumento inválido: DNI debe tener 8 dígitos; CE entre 9 y 12 caracteres alfanuméricos',
      );
    }

    const usuario = await this.buscarPorDocumento(numeroIngresado);
    if (!usuario) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (
      !validarFormatoNumeroDocumento(
        usuario.tipoDocumento,
        usuario.numeroDocumento,
      )
    ) {
      throw new BadRequestException(
        'El número de documento registrado no cumple el formato válido',
      );
    }

    if (!usuario.activo) {
      throw new UnauthorizedException('Usuario desactivado');
    }

    const passwordValida = await bcrypt.compare(
      dto.password,
      usuario.passwordHash,
    );
    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const rolCodigo = usuario.rol.codigo as RolCodigo;
    const payload: JwtPayload = {
      sub: usuario.id,
      rolCodigo,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      usuario: {
        id: usuario.id,
        rolCodigo,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        localId: usuario.localId,
      },
    };
  }

  private async buscarPorDocumento(
    numeroDocumento: string,
  ): Promise<UsuarioConRol | null> {
    const limpio = numeroDocumento.trim();
    let usuario = await this.prisma.usuario.findUnique({
      where: { numeroDocumento: limpio },
      include: { rol: true },
    });
    if (!usuario) {
      usuario = await this.prisma.usuario.findUnique({
        where: { numeroDocumento: limpio.toUpperCase() },
        include: { rol: true },
      });
    }
    return usuario;
  }
}