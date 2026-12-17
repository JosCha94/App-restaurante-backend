import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ROLES } from '../common/constants/roles.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UsuarioActual } from '../common/decorators/usuario-actual.decorator.js';
import type { UsuarioJwt } from '../auth/interfaces/usuario-jwt.interface.js';
import { obtenerIpOrigen } from '../common/utils/request-ip.util.js';
import { CrearUsuarioDto } from './dto/crear-usuario.dto.js';
import { ActualizarRolDto } from './dto/actualizar-rol.dto.js';
import { ActualizarEstadoDto } from './dto/actualizar-estado.dto.js';
import { ActualizarLocalUsuarioDto } from './dto/actualizar-local.dto.js';
import { UsuariosService } from './usuarios.service.js';

@Controller('usuarios')
@Roles(ROLES.ADMIN)
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post()
  crear(
    @Body() dto: CrearUsuarioDto,
    @UsuarioActual() admin: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.usuariosService.crear(dto, admin.id, obtenerIpOrigen(req));
  }

  @Get()
  listar() {
    return this.usuariosService.listar();
  }

  @Patch(':id/rol')
  actualizarRol(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarRolDto,
    @UsuarioActual() admin: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.usuariosService.actualizarRol(
      id,
      dto,
      admin.id,
      obtenerIpOrigen(req),
    );
  }

  @Patch(':id/estado')
  actualizarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarEstadoDto,
    @UsuarioActual() admin: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.usuariosService.actualizarEstado(
      id,
      dto,
      admin.id,
      obtenerIpOrigen(req),
    );
  }

  @Patch(':id/local')
  actualizarLocal(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarLocalUsuarioDto,
    @UsuarioActual() admin: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.usuariosService.actualizarLocal(
      id,
      dto,
      admin.id,
      obtenerIpOrigen(req),
    );
  }
}