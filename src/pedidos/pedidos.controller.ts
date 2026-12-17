import {
  Body,
  Controller,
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
import { PedidosService } from './pedidos.service.js';
import { CrearPedidoDto } from './dto/crear-pedido.dto.js';
import { ConsultaPedidosDto } from './dto/consulta-pedidos.dto.js';
import { AsignarPedidosDto } from './dto/asignar-pedidos.dto.js';
import { NuevaRondaDto } from './dto/nueva-ronda.dto.js';
import { ActualizarEstadoRondaDto } from './dto/actualizar-estado-ronda.dto.js';
import { ActualizarEstadoDeliveryDto } from './dto/actualizar-estado-delivery.dto.js';

@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Public()
  @Post()
  crear(@Body() dto: CrearPedidoDto) {
    return this.pedidosService.crear(dto);
  }

  @Get()
  @Roles(ROLES.ADMIN, ROLES.CAMARERO, ROLES.COCINA, ROLES.DELIVERY)
  listar(
    @Query() query: ConsultaPedidosDto,
    @UsuarioActual() usuario: UsuarioJwt,
  ) {
    return this.pedidosService.listar(query, usuario);
  }

  @Post('asignar')
  @Roles(ROLES.CAMARERO, ROLES.DELIVERY)
  asignar(
    @Body() dto: AsignarPedidosDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.pedidosService.asignar(dto, usuario, obtenerIpOrigen(req));
  }

  @Post(':id/rondas')
  @Roles(ROLES.CAMARERO, ROLES.ADMIN)
  nuevaRonda(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: NuevaRondaDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.pedidosService.agregarRonda(
      id,
      dto,
      usuario,
      obtenerIpOrigen(req),
    );
  }

  @Patch('rondas/:rondaId/estado')
  @Roles(ROLES.CAMARERO, ROLES.COCINA, ROLES.ADMIN)
  actualizarEstadoRonda(
    @Param('rondaId', ParseIntPipe) rondaId: number,
    @Body() dto: ActualizarEstadoRondaDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.pedidosService.actualizarEstadoRonda(
      rondaId,
      dto,
      usuario,
      obtenerIpOrigen(req),
    );
  }

  @Patch(':id/estado-delivery')
  @Roles(ROLES.DELIVERY, ROLES.ADMIN)
  actualizarEstadoDelivery(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarEstadoDeliveryDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.pedidosService.actualizarEstadoDelivery(
      id,
      dto,
      usuario,
      obtenerIpOrigen(req),
    );
  }

  @Patch(':id/cerrar')
  @Roles(ROLES.CAMARERO, ROLES.ADMIN)
  cerrar(
    @Param('id', ParseIntPipe) id: number,
    @UsuarioActual() usuario: UsuarioJwt,
    @Req() req: Request,
  ) {
    return this.pedidosService.cerrarCuenta(id, usuario, obtenerIpOrigen(req));
  }

  @Get(':id/historial')
  @Roles(ROLES.ADMIN)
  historial(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.obtenerHistorial(id);
  }
}