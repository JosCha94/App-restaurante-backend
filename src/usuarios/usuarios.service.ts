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
import { ActualizarLocalUsuarioDto } from './dto/actualizar-local.dto.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { ROLES, type RolCodigo } from '../common/constants/roles.js';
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

    await this.validarLocalParaRol(dto.rolCodigo, dto.localId ?? null);
    if (dto.localId !== undefined) {
      await this.asegurarLocalActivo(dto.localId);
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
          localId: dto.localId ?? null,
        },
        include: this.includeUsuario(),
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
      include: this.includeUsuario(),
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

    await this.validarLocalParaRol(dto.rolCodigo, usuario.localId);

    const actualizado = await this.prisma.usuario.update({
      where: { id },
      data: { rolId: rol.id },
      include: this.includeUsuario(),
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
      include: this.includeUsuario(),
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

  async actualizarLocal(
    id: number,
    dto: ActualizarLocalUsuarioDto,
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

    await this.validarLocalParaRol(
      usuario.rol.codigo as RolCodigo,
      dto.localId,
    );
    if (dto.localId !== null) {
      await this.asegurarLocalActivo(dto.localId);
    }

    const actualizado = await this.prisma.usuario.update({
      where: { id },
      data: { localId: dto.localId },
      include: this.includeUsuario(),
    });

    const { passwordHash: _, ...sinPassword } = actualizado;
    await this.auditoria.registrar({
      usuarioId: adminId,
      accion: 'ACTUALIZAR_LOCAL',
      entidad: 'Usuario',
      entidadId: id,
      detalleResumen: `Sede del usuario actualizada`,
      datosAnteriores: { localId: usuario.localId },
      datosNuevos: { localId: dto.localId },
      ipOrigen,
    });

    return sinPassword;
  }

  private includeUsuario() {
    return {
      rol: { select: { id: true, codigo: true, nombre: true } },
      local: { select: { id: true, nombre: true } },
    } as const;
  }

  private async asegurarLocalActivo(localId: number) {
    const local = await this.prisma.local.findFirst({
      where: { id: localId, activo: true },
    });
    if (!local) {
      throw new BadRequestException('localId no existe o la sede está inactiva');
    }
  }

  private validarLocalParaRol(
    rolCodigo: RolCodigo,
    localId: number | null | undefined,
  ) {
    if (
      (rolCodigo === ROLES.CAMARERO ||
        rolCodigo === ROLES.COCINA ||
        rolCodigo === ROLES.DELIVERY) &&
      (localId === null || localId === undefined)
    ) {
      throw new BadRequestException(
        `Los usuarios con rol ${rolCodigo} deben tener una sede asignada`,
      );
    }
  }
}