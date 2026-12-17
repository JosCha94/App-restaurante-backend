import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearLocalDto } from './dto/crear-local.dto.js';
import { ActualizarLocalDto } from './dto/actualizar-local.dto.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';

@Injectable()
export class LocalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  listarActivos() {
    return this.prisma.local.findMany({
      where: { activo: true },
      orderBy: { nombre: 'asc' },
    });
  }

  async crear(dto: CrearLocalDto, usuarioId: number, ipOrigen?: string) {
    const local = await this.prisma.local.create({
      data: {
        nombre: dto.nombre,
        direccion: dto.direccion,
        enlaceMapa: dto.enlaceMapa,
        horario: dto.horario,
        telefono: dto.telefono,
        tieneSalon: dto.tieneSalon ?? true,
        tieneDelivery: dto.tieneDelivery ?? false,
        galeriaFotos: dto.galeriaFotos,
        activo: dto.activo ?? true,
      },
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'CREAR',
      entidad: 'Local',
      entidadId: local.id,
      detalleResumen: `Local creado: ${local.nombre}`,
      datosNuevos: local as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return local;
  }

  async actualizar(
    id: number,
    dto: ActualizarLocalDto,
    usuarioId: number,
    ipOrigen?: string,
  ) {
    const anterior = await this.prisma.local.findUnique({ where: { id } });
    if (!anterior) {
      throw new NotFoundException('Local no encontrado');
    }

    const local = await this.prisma.local.update({
      where: { id },
      data: dto,
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'ACTUALIZAR',
      entidad: 'Local',
      entidadId: id,
      detalleResumen: `Local actualizado: ${local.nombre}`,
      datosAnteriores: anterior as unknown as Prisma.InputJsonValue,
      datosNuevos: local as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return local;
  }

  async eliminar(id: number, usuarioId: number, ipOrigen?: string) {
    const anterior = await this.prisma.local.findUnique({ where: { id } });
    if (!anterior) {
      throw new NotFoundException('Local no encontrado');
    }

    const local = await this.prisma.local.update({
      where: { id },
      data: { activo: false },
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'DESACTIVAR',
      entidad: 'Local',
      entidadId: id,
      detalleResumen: `Local desactivado: ${anterior.nombre}`,
      datosAnteriores: anterior as unknown as Prisma.InputJsonValue,
      datosNuevos: local as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return { mensaje: 'Local desactivado correctamente', local };
  }
}