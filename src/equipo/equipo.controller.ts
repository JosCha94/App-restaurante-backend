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
import { ActualizarEquipoDto } from './dto/actualizar-equipo.dto.js';
import { CrearEquipoDto } from './dto/crear-equipo.dto.js';
import { EquipoService } from './equipo.service.js';

@Controller('equipo')
export class EquipoController {
  constructor(private readonly equipoService: EquipoService) {}

  @Public()
  @Get()
  listar() {
    return this.equipoService.listarActivos();
  }

  @Post()
  @Roles(ROLES.ADMIN, ROLES.GESTOR_CONTENIDO)
  crear(
    @Body() dto: CrearEquipoDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.equipoService.crear(dto, usuario.id, obtenerIpOrigen(req));
  }

  @Patch(':id')
  @Roles(ROLES.ADMIN, ROLES.GESTOR_CONTENIDO)
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarEquipoDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.equipoService.actualizar(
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
    return this.equipoService.eliminar(id, usuario.id, obtenerIpOrigen(req));
  }
}