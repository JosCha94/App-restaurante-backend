import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ROLES } from '../common/constants/roles.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UsuarioActual } from '../common/decorators/usuario-actual.decorator.js';
import type { UsuarioJwt } from '../auth/interfaces/usuario-jwt.interface.js';
import { obtenerIpOrigen } from '../common/utils/request-ip.util.js';
import { CrearLocalDto } from './dto/crear-local.dto.js';
import { ActualizarLocalDto } from './dto/actualizar-local.dto.js';
import { LocalesService } from './locales.service.js';

@Controller('locales')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Public()
  @Get()
  listar() {
    return this.localesService.listarActivos();
  }

  @Post()
  @Roles(ROLES.ADMIN, ROLES.GESTOR_CONTENIDO)
  crear(
    @Body() dto: CrearLocalDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.localesService.crear(dto, usuario.id, obtenerIpOrigen(req));
  }

  @Patch(':id')
  @Roles(ROLES.ADMIN, ROLES.GESTOR_CONTENIDO)
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarLocalDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.localesService.actualizar(
      id,
      dto,
      usuario.id,
      obtenerIpOrigen(req),
    );
  }

  @Delete(':id')
  @Roles(ROLES.ADMIN, ROLES.GESTOR_CONTENIDO)
  eliminar(
    @Param('id', ParseIntPipe) id: number,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.localesService.eliminar(id, usuario.id, obtenerIpOrigen(req));
  }
}