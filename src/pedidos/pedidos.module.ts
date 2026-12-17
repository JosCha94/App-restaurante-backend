import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PedidosController } from './pedidos.controller.js';
import { PedidosGateway } from './pedidos.gateway.js';
import { PedidosService } from './pedidos.service.js';

@Module({
  imports: [AuthModule],
  controllers: [PedidosController],
  providers: [PedidosService, PedidosGateway],
})
export class PedidosModule {}