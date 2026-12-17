import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

export interface RegistrarAuditoriaParams {
  usuarioId?: number | null;
  accion: string;
  entidad: string;
  entidadId: string | number;
  detalleResumen: string;
  datosAnteriores?: Prisma.InputJsonValue | null;
  datosNuevos?: Prisma.InputJsonValue | null;
  ipOrigen?: string | null;
}

@Injectable()
export class AuditoriaService {
  constructor(private readonly prisma: PrismaService) {}

  async registrar(
    params: RegistrarAuditoriaParams,
    tx?: Prisma.TransactionClient,
  ) {
    const cliente = tx ?? this.prisma;
    return cliente.auditoriaLog.create({
      data: {
        usuarioId: params.usuarioId ?? null,
        accion: params.accion,
        entidad: params.entidad,
        entidadId: String(params.entidadId),
        detalleResumen: params.detalleResumen,
        datosAnteriores: params.datosAnteriores ?? undefined,
        datosNuevos: params.datosNuevos ?? undefined,
        ipOrigen: params.ipOrigen ?? null,
      },
    });
  }

  async listar(filtros: {
    usuarioId?: number;
    entidad?: string;
    accion?: string;
    desde?: Date;
    hasta?: Date;
  }) {
    const where: Prisma.AuditoriaLogWhereInput = {};
    if (filtros.usuarioId) {
      where.usuarioId = filtros.usuarioId;
    }
    if (filtros.entidad) {
      where.entidad = filtros.entidad;
    }
    if (filtros.accion) {
      where.accion = filtros.accion;
    }
    if (filtros.desde || filtros.hasta) {
      where.creadoEn = {};
      if (filtros.desde) {
        where.creadoEn.gte = filtros.desde;
      }
      if (filtros.hasta) {
        where.creadoEn.lte = filtros.hasta;
      }
    }

    return this.prisma.auditoriaLog.findMany({
      where,
      orderBy: { creadoEn: 'desc' },
      include: {
        usuario: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
            correo: true,
          },
        },
      },
    });
  }
}