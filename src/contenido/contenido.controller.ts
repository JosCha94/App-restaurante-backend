import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Put,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ROLES } from '../common/constants/roles.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UsuarioActual } from '../common/decorators/usuario-actual.decorator.js';
import type { UsuarioJwt } from '../auth/interfaces/usuario-jwt.interface.js';
import { obtenerIpOrigen } from '../common/utils/request-ip.util.js';
import { ContenidoService } from './contenido.service.js';
import { ActualizarContenidoDto } from './dto/actualizar-contenido.dto.js';

@Controller('contenido')
export class ContenidoController {
  constructor(private readonly contenidoService: ContenidoService) {}

  @Public()
  @Get(':slug')
  obtener(@Param('slug') slug: string) {
    if (!this.contenidoService.esSlugValido(slug)) {
      throw new NotFoundException('Slug de página no válido');
    }
    return this.contenidoService.obtenerPorSlug(slug);
  }

  @Put(':slug')
  @Roles(ROLES.ADMIN, ROLES.GESTOR_CONTENIDO)
  actualizar(
    @Param('slug') slug: string,
    @Body() dto: ActualizarContenidoDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    if (!this.contenidoService.esSlugValido(slug)) {
      throw new NotFoundException('Slug de página no válido');
    }
    return this.contenidoService.actualizar(
      slug,
      dto,
      usuario.id,
      obtenerIpOrigen(req),
    );
  }
}