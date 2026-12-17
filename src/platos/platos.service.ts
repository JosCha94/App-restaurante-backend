import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearPlatoDto } from './dto/crear-plato.dto.js';
import { ActualizarPlatoDto } from './dto/actualizar-plato.dto.js';
import { ConsultaPlatosDto } from './dto/consulta-platos.dto.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';

@Injectable()
export class PlatosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async listarPublico(query: ConsultaPlatosDto) {
    const where: Prisma.PlatoWhereInput = { disponible: true };
    if (query.categoria) {
      where.categoria = query.categoria;
    }
    if (query.mostrarEnHome === true) {
      where.mostrarEnHome = true;
    }

    return this.prisma.plato.findMany({
      where,
      orderBy: [
        { ordenHome: 'asc' },
        { nombre: 'asc' },
      ],
    });
  }

  async crear(dto: CrearPlatoDto, usuarioId: number, ipOrigen?: string) {
    const plato = await this.prisma.plato.create({
      data: {
        nombre: dto.nombre,
        categoria: dto.categoria,
        precioSoles: dto.precioSoles,
        descripcionCorta: dto.descripcionCorta,
        descripcionCarta: dto.descripcionCarta,
        ingredientes: dto.ingredientes,
        porcion: dto.porcion,
        alergenos: dto.alergenos,
        imagenUrl: dto.imagenUrl,
        disponible: dto.disponible ?? true,
        mostrarEnHome: dto.mostrarEnHome ?? false,
        ordenHome: dto.ordenHome ?? null,
      },
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'CREAR',
      entidad: 'Plato',
      entidadId: plato.id,
      detalleResumen: `Plato creado: ${plato.nombre}`,
      datosNuevos: plato as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return plato;
  }

  async actualizar(
    id: number,
    dto: ActualizarPlatoDto,
    usuarioId: number,
    ipOrigen?: string,
  ) {
    const anterior = await this.prisma.plato.findUnique({ where: { id } });
    if (!anterior) {
      throw new NotFoundException('Plato no encontrado');
    }

    const plato = await this.prisma.plato.update({
      where: { id },
      data: {
        ...dto,
        precioSoles: dto.precioSoles,
      },
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'ACTUALIZAR',
      entidad: 'Plato',
      entidadId: id,
      detalleResumen: `Plato actualizado: ${plato.nombre}`,
      datosAnteriores: anterior as unknown as Prisma.InputJsonValue,
      datosNuevos: plato as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return plato;
  }

  async eliminar(id: number, usuarioId: number, ipOrigen?: string) {
    const anterior = await this.prisma.plato.findUnique({ where: { id } });
    if (!anterior) {
      throw new NotFoundException('Plato no encontrado');
    }

    await this.prisma.plato.delete({ where: { id } });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'ELIMINAR',
      entidad: 'Plato',
      entidadId: id,
      detalleResumen: `Plato eliminado: ${anterior.nombre}`,
      datosAnteriores: anterior as unknown as Prisma.InputJsonValue,
      ipOrigen,
    });

    return { mensaje: 'Plato eliminado correctamente' };
  }
}