import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import { ActualizarEquipoDto } from './dto/actualizar-equipo.dto.js';
import { CrearEquipoDto } from './dto/crear-equipo.dto.js';

@Injectable()
export class EquipoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  listarActivos() {
    return this.prisma.equipo.findMany({
      where: { activo: true },
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
    });
  }

  async crear(dto: CrearEquipoDto, usuarioId: number, ipOrigen?: string) {
    const miembro = await this.prisma.equipo.create({
      data: {
        nombre: dto.nombre,
        cargo: dto.cargo,
        descripcion: dto.descripcion,
        fotoUrl: dto.fotoUrl,
        orden: dto.orden ?? 0,
        activo: dto.activo ?? true,
      },
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'CREAR',
      entidad: 'Equipo',
      entidadId: miembro.id,
      detalleResumen: `Miembro de equipo creado: ${miembro.nombre}`,
      datosNuevos: miembro as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return miembro;
  }

  async actualizar(
    id: number,
    dto: ActualizarEquipoDto,
    usuarioId: number,
    ipOrigen?: string,
  ) {
    const anterior = await this.prisma.equipo.findUnique({ where: { id } });
    if (!anterior) {
      throw new NotFoundException('Miembro del equipo no encontrado');
    }

    const miembro = await this.prisma.equipo.update({
      where: { id },
      data: dto,
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'ACTUALIZAR',
      entidad: 'Equipo',
      entidadId: id,
      detalleResumen: `Miembro de equipo actualizado: ${miembro.nombre}`,
      datosAnteriores: anterior as unknown as Prisma.InputJsonValue,
      datosNuevos: miembro as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return miembro;
  }

  async eliminar(id: number, usuarioId: number, ipOrigen?: string) {
    const anterior = await this.prisma.equipo.findUnique({ where: { id } });
    if (!anterior) {
      throw new NotFoundException('Miembro del equipo no encontrado');
    }

    const miembro = await this.prisma.equipo.update({
      where: { id },
      data: { activo: false },
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'DESACTIVAR',
      entidad: 'Equipo',
      entidadId: id,
      detalleResumen: `Miembro de equipo desactivado: ${anterior.nombre}`,
      datosAnteriores: anterior as unknown as Prisma.InputJsonValue,
      datosNuevos: miembro as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return { mensaje: 'Miembro del equipo desactivado correctamente', equipo: miembro };
  }
}