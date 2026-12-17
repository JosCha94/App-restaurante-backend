import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ROLES } from '../common/constants/roles.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UsuarioActual } from '../common/decorators/usuario-actual.decorator.js';
import type { UsuarioJwt } from '../auth/interfaces/usuario-jwt.interface.js';
import { obtenerIpOrigen } from '../common/utils/request-ip.util.js';
import { CrearPlatoDto } from './dto/crear-plato.dto.js';
import { ActualizarPlatoDto } from './dto/actualizar-plato.dto.js';
import { ConsultaPlatosDto } from './dto/consulta-platos.dto.js';
import { PlatosService } from './platos.service.js';

@Controller('platos')
export class PlatosController {
  constructor(private readonly platosService: PlatosService) {}

  @Public()
  @Get()
  listar(@Query() query: ConsultaPlatosDto) {
    return this.platosService.listarPublico(query);
  }

  @Post()
  @Roles(ROLES.ADMIN, ROLES.GESTOR_CONTENIDO)
  crear(
    @Body() dto: CrearPlatoDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.platosService.crear(dto, usuario.id, obtenerIpOrigen(req));
  }

  @Patch(':id')
  @Roles(ROLES.ADMIN, ROLES.GESTOR_CONTENIDO)
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarPlatoDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.platosService.actualizar(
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
    return this.platosService.eliminar(id, usuario.id, obtenerIpOrigen(req));
  }
}