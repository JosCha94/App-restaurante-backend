import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearUsuarioDto } from './dto/crear-usuario.dto.js';
import { ActualizarRolDto } from './dto/actualizar-rol.dto.js';
import { ActualizarEstadoDto } from './dto/actualizar-estado.dto.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import {
  normalizarNumeroDocumento,
  validarFormatoNumeroDocumento,
} from '../common/validators/documento.validator.js';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async crear(
    dto: CrearUsuarioDto,
    adminId: number,
    ipOrigen?: string,
  ) {
    const numeroDocumento = normalizarNumeroDocumento(
      dto.tipoDocumento,
      dto.numeroDocumento,
    );
    if (!validarFormatoNumeroDocumento(dto.tipoDocumento, numeroDocumento)) {
      throw new BadRequestException(
        'numeroDocumento no cumple el formato para el tipo de documento indicado',
      );
    }

    const rol = await this.prisma.role.findUnique({
      where: { codigo: dto.rolCodigo },
    });
    if (!rol) {
      throw new BadRequestException('rolCodigo no existe');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      const usuario = await this.prisma.usuario.create({
        data: {
          nombres: dto.nombres,
          apellidos: dto.apellidos,
          tipoDocumento: dto.tipoDocumento,
          numeroDocumento,
          celular: dto.celular,
          correo: dto.correo.toLowerCase(),
          passwordHash,
          rolId: rol.id,
        },
        include: { rol: true },
      });

      const { passwordHash: _, ...sinPassword } = usuario;
      await this.auditoria.registrar({
        usuarioId: adminId,
        accion: 'CREAR',
        entidad: 'Usuario',
        entidadId: usuario.id,
        detalleResumen: `Usuario creado: ${usuario.nombres} ${usuario.apellidos}`,
        datosNuevos: sinPassword as object,
        ipOrigen,
      });

      return sinPassword;
    } catch (e: unknown) {
      if (
        e &&
        typeof e === 'object' &&
        'code' in e &&
        (e as { code: string }).code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya existe un usuario con ese documento o correo',
        );
      }
      throw e;
    }
  }

  async listar() {
    const usuarios = await this.prisma.usuario.findMany({
      orderBy: { id: 'asc' },
      include: {
        rol: { select: { id: true, codigo: true, nombre: true } },
      },
    });
    return usuarios.map(({ passwordHash: _, ...u }) => u);
  }

  async actualizarRol(
    id: number,
    dto: ActualizarRolDto,
    adminId: number,
    ipOrigen?: string,
  ) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      include: { rol: true },
    });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const rol = await this.prisma.role.findUnique({
      where: { codigo: dto.rolCodigo },
    });
    if (!rol) {
      throw new BadRequestException('rolCodigo no existe');
    }

    const actualizado = await this.prisma.usuario.update({
      where: { id },
      data: { rolId: rol.id },
      include: { rol: true },
    });

    const { passwordHash: _, ...sinPassword } = actualizado;
    await this.auditoria.registrar({
      usuarioId: adminId,
      accion: 'ACTUALIZAR_ROL',
      entidad: 'Usuario',
      entidadId: id,
      detalleResumen: `Rol cambiado de ${usuario.rol.codigo} a ${dto.rolCodigo}`,
      datosAnteriores: { rolCodigo: usuario.rol.codigo },
      datosNuevos: { rolCodigo: dto.rolCodigo },
      ipOrigen,
    });

    return sinPassword;
  }

  async actualizarEstado(
    id: number,
    dto: ActualizarEstadoDto,
    adminId: number,
    ipOrigen?: string,
  ) {
    const usuario = await this.prisma.usuario.findUnique({ where: { id } });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const actualizado = await this.prisma.usuario.update({
      where: { id },
      data: { activo: dto.activo },
      include: { rol: true },
    });

    const { passwordHash: _, ...sinPassword } = actualizado;
    await this.auditoria.registrar({
      usuarioId: adminId,
      accion: 'ACTUALIZAR_ESTADO',
      entidad: 'Usuario',
      entidadId: id,
      detalleResumen: `Usuario ${dto.activo ? 'activado' : 'desactivado'}`,
      datosAnteriores: { activo: usuario.activo },
      datosNuevos: { activo: dto.activo },
      ipOrigen,
    });

    return sinPassword;
  }
}