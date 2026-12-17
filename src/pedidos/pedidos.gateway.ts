import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service.js';
import { ROLES, type RolCodigo } from '../common/constants/roles.js';
import type { JwtPayload } from '../auth/interfaces/usuario-jwt.interface.js';
import {
  EVENTO_PEDIDO_ACTUALIZADO,
  SALA_ADMIN,
  SALA_DELIVERY,
  salaLocal,
  type PedidoCambioPayload,
} from './pedidos-eventos.js';

const ROLES_SOCKET: RolCodigo[] = [
  ROLES.ADMIN,
  ROLES.CAMARERO,
  ROLES.COCINA,
  ROLES.DELIVERY,
];

@WebSocketGateway({
  namespace: '/pedidos',
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()) ?? true,
    credentials: true,
  },
})
export class PedidosGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(PedidosGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const usuario = await this.autenticarSocket(client);
      if (!ROLES_SOCKET.includes(usuario.rolCodigo)) {
        client.disconnect(true);
        return;
      }

      client.data.usuario = usuario;
      if (usuario.rolCodigo === ROLES.ADMIN) {
        await client.join(SALA_ADMIN);
      } else if (usuario.rolCodigo === ROLES.DELIVERY) {
        await client.join(SALA_DELIVERY);
      } else if (usuario.localId != null) {
        await client.join(salaLocal(usuario.localId));
      }
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Socket desconectado: ${client.id}`);
  }

  notificarCambio(payload: PedidoCambioPayload) {
    if (!this.server) {
      return;
    }
    this.server.to(SALA_ADMIN).emit(EVENTO_PEDIDO_ACTUALIZADO, payload);
    if (payload.modalidad === 'delivery') {
      this.server.to(SALA_DELIVERY).emit(EVENTO_PEDIDO_ACTUALIZADO, payload);
    }
    if (payload.localId != null) {
      this.server
        .to(salaLocal(payload.localId))
        .emit(EVENTO_PEDIDO_ACTUALIZADO, payload);
    }
  }

  private async autenticarSocket(client: Socket) {
    const crudo =
      (typeof client.handshake.auth?.token === 'string'
        ? client.handshake.auth.token
        : undefined) ??
      (typeof client.handshake.headers.authorization === 'string'
        ? client.handshake.headers.authorization.replace(/^Bearer\s+/i, '')
        : undefined);
    if (!crudo) {
      throw new Error('Sin token');
    }

    const payload = await this.jwtService.verifyAsync<JwtPayload>(crudo);
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: payload.sub },
      include: { rol: true },
    });
    if (!usuario?.activo) {
      throw new Error('Usuario inactivo');
    }

    return {
      id: usuario.id,
      rolCodigo: usuario.rol.codigo as RolCodigo,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      localId: usuario.localId,
    };
  }
}