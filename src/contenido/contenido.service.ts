import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, SlugPagina } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActualizarContenidoDto } from './dto/actualizar-contenido.dto.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';

const SLUGS_VALIDOS: SlugPagina[] = [
  'home',
  'nosotros',
  'locales',
  'carta',
  'header',
  'footer',
];

@Injectable()
export class ContenidoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  esSlugValido(slug: string): slug is SlugPagina {
    return SLUGS_VALIDOS.includes(slug as SlugPagina);
  }

  async obtenerPorSlug(slug: SlugPagina) {
    const pagina = await this.prisma.paginaContenido.findUnique({
      where: { slug },
    });
    if (!pagina) {
      throw new NotFoundException('Página de contenido no encontrada');
    }
    return pagina;
  }

  async actualizar(
    slug: SlugPagina,
    dto: ActualizarContenidoDto,
    usuarioId: number,
    ipOrigen?: string,
  ) {
    const anterior = await this.obtenerPorSlug(slug);
    const actualizado = await this.prisma.paginaContenido.update({
      where: { slug },
      data: {
        titulo: dto.titulo,
        contenido: dto.contenido as Prisma.InputJsonValue,
        actualizadoPorId: usuarioId,
      },
    });

    await this.auditoria.registrar({
      usuarioId,
      accion: 'ACTUALIZAR',
      entidad: 'PaginaContenido',
      entidadId: slug,
      detalleResumen: `Contenido actualizado para la página "${slug}"`,
      datosAnteriores: {
        titulo: anterior.titulo,
        contenido: anterior.contenido,
      },
      datosNuevos: {
        titulo: dto.titulo,
        contenido: dto.contenido,
      } as Prisma.InputJsonValue,
      ipOrigen,
    });

    return actualizado;
  }
}