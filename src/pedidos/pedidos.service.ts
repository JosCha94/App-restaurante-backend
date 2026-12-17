import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EstadoCuenta,
  EstadoDelivery,
  EstadoRonda,
  ModalidadPedido,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearPedidoDto, ItemPedidoDto } from './dto/crear-pedido.dto.js';
import { ConsultaPedidosDto } from './dto/consulta-pedidos.dto.js';
import { AsignarPedidosDto } from './dto/asignar-pedidos.dto.js';
import { NuevaRondaDto } from './dto/nueva-ronda.dto.js';
import { ActualizarEstadoRondaDto } from './dto/actualizar-estado-ronda.dto.js';
import { ActualizarEstadoDeliveryDto } from './dto/actualizar-estado-delivery.dto.js';
import { AuditoriaService } from '../auditoria/auditoria.service.js';
import type { UsuarioJwt } from '../auth/interfaces/usuario-jwt.interface.js';
import { ROLES, type RolCodigo } from '../common/constants/roles.js';
import { PedidosGateway } from './pedidos.gateway.js';
import { generarCodigoPedido } from './utils/codigo-pedido.util.js';
import { Decimal } from '@prisma/client/runtime/library';

const TRANSICIONES_RONDA: Record<EstadoRonda, EstadoRonda[]> = {
  [EstadoRonda.nuevo]: [EstadoRonda.en_preparacion],
  [EstadoRonda.en_preparacion]: [EstadoRonda.listo_para_servir],
  [EstadoRonda.listo_para_servir]: [EstadoRonda.servido],
  [EstadoRonda.servido]: [],
};

const TRANSICIONES_DELIVERY: Record<EstadoDelivery, EstadoDelivery[]> = {
  [EstadoDelivery.listo_para_enviar]: [EstadoDelivery.en_envio],
  [EstadoDelivery.en_envio]: [EstadoDelivery.enviado],
  [EstadoDelivery.enviado]: [],
};

@Injectable()
export class PedidosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
    private readonly pedidosGateway: PedidosGateway,
  ) {}

  async crear(dto: CrearPedidoDto) {
    if (dto.modalidad === ModalidadPedido.local && !dto.localId) {
      throw new BadRequestException('localId es obligatorio para pedidos en local');
    }

    if (dto.localId) {
      const local = await this.prisma.local.findFirst({
        where: { id: dto.localId, activo: true },
      });
      if (!local) {
        throw new BadRequestException('El local indicado no existe o está inactivo');
      }
    }

    const pedido = await this.prisma.$transaction(async (tx) => {
      const { itemsData, total } = await this.construirItemsDesdePlatos(
        tx,
        dto.items,
      );

      const pedido = await tx.pedido.create({
        data: {
          codigoPedido: generarCodigoPedido(),
          modalidad: dto.modalidad,
          clienteNombre: dto.clienteNombre.trim(),
          clienteNumDoc: dto.clienteNumDoc.trim(),
          localId: dto.localId ?? null,
          estadoDelivery:
            dto.modalidad === ModalidadPedido.delivery
              ? EstadoDelivery.listo_para_enviar
              : null,
          totalSoles: total,
          rondas: {
            create: {
              numeroRonda: 1,
              estado: EstadoRonda.nuevo,
              items: { create: itemsData },
            },
          },
        },
        include: {
          rondas: { include: { items: true } },
          local: true,
        },
      });

      await tx.pedidoHistorialEstado.create({
        data: {
          pedidoId: pedido.id,
          rondaId: pedido.rondas[0]?.id,
          estadoAnterior: null,
          estadoNuevo: EstadoRonda.nuevo,
          cambiadoPorId: null,
        },
      });

      return pedido;
    });

    this.emitirCambio('pedido.creado', pedido);
    return pedido;
  }

  async listar(query: ConsultaPedidosDto, usuario: UsuarioJwt) {
    const where: Prisma.PedidoWhereInput = {};

    if (
      usuario.rolCodigo === ROLES.CAMARERO ||
      usuario.rolCodigo === ROLES.COCINA
    ) {
      where.modalidad = ModalidadPedido.local;
    } else if (usuario.rolCodigo === ROLES.DELIVERY) {
      where.modalidad = ModalidadPedido.delivery;
    }

    if (query.modalidad) {
      if (
        ((usuario.rolCodigo === ROLES.CAMARERO ||
          usuario.rolCodigo === ROLES.COCINA) &&
          query.modalidad !== ModalidadPedido.local) ||
        (usuario.rolCodigo === ROLES.DELIVERY &&
          query.modalidad !== ModalidadPedido.delivery)
      ) {
        throw new ForbiddenException('No puede filtrar por esa modalidad');
      }
      where.modalidad = query.modalidad;
    }

    this.aplicarFiltroSedeListado(query.localId, usuario, where);

    if (query.q?.trim()) {
      const termino = query.q.trim();
      const posibleId = Number(termino);
      const or: Prisma.PedidoWhereInput[] = [
        { codigoPedido: { contains: termino, mode: 'insensitive' } },
        { clienteNombre: { contains: termino, mode: 'insensitive' } },
        { clienteNumDoc: { contains: termino, mode: 'insensitive' } },
      ];
      if (!Number.isNaN(posibleId)) {
        or.push({ id: posibleId });
      }
      where.OR = or;
    }

    return this.prisma.pedido.findMany({
      where,
      orderBy: { creadoEn: 'desc' },
      include: {
        local: true,
        camarero: {
          select: { id: true, nombres: true, apellidos: true },
        },
        deliveryUsuario: {
          select: { id: true, nombres: true, apellidos: true },
        },
        rondas: {
          orderBy: { numeroRonda: 'asc' },
          include: { items: true },
        },
      },
    });
  }

  async asignar(
    dto: AsignarPedidosDto,
    usuario: UsuarioJwt,
    ipOrigen?: string,
  ) {
    if (
      usuario.rolCodigo !== ROLES.CAMARERO &&
      usuario.rolCodigo !== ROLES.DELIVERY &&
      usuario.rolCodigo !== ROLES.ADMIN
    ) {
      throw new ForbiddenException('No puede asignarse pedidos');
    }

    const asignados = await this.prisma.$transaction(async (tx) => {
      const resultados = [];
      for (const pedidoId of dto.pedidoIds) {
        const pedido = await tx.pedido.findUnique({ where: { id: pedidoId } });
        if (!pedido) {
          throw new NotFoundException(`Pedido ${pedidoId} no encontrado`);
        }
        this.asegurarPedidoDeSuSede(pedido, usuario);
        if (pedido.estadoCuenta !== EstadoCuenta.en_curso) {
          throw new BadRequestException(
            `El pedido ${pedido.codigoPedido} no está en curso`,
          );
        }

        if (usuario.rolCodigo === ROLES.CAMARERO) {
          if (pedido.modalidad !== ModalidadPedido.local) {
            throw new ForbiddenException(
              'Un camarero solo puede asignarse pedidos en local',
            );
          }
          if (pedido.camareroId && pedido.camareroId !== usuario.id) {
            throw new ConflictException(
              `El pedido ${pedido.codigoPedido} ya está asignado a otro camarero`,
            );
          }
          if (!pedido.camareroId) {
            const actualizado = await tx.pedido.update({
              where: { id: pedidoId },
              data: {
                camareroId: usuario.id,
                asignadoEn: new Date(),
              },
            });
            resultados.push(actualizado);
          } else {
            resultados.push(pedido);
          }
        } else if (usuario.rolCodigo === ROLES.DELIVERY) {
          if (pedido.modalidad !== ModalidadPedido.delivery) {
            throw new ForbiddenException(
              'Un repartidor solo puede asignarse pedidos delivery',
            );
          }
          if (
            pedido.deliveryUsuarioId &&
            pedido.deliveryUsuarioId !== usuario.id
          ) {
            throw new ConflictException(
              `El pedido ${pedido.codigoPedido} ya está asignado a otro repartidor`,
            );
          }
          if (!pedido.deliveryUsuarioId) {
            const actualizado = await tx.pedido.update({
              where: { id: pedidoId },
              data: {
                deliveryUsuarioId: usuario.id,
                asignadoEn: new Date(),
              },
            });
            resultados.push(actualizado);
          } else {
            resultados.push(pedido);
          }
        } else {
          throw new ForbiddenException(
            'Solo CAMARERO o DELIVERY pueden autoasignarse pedidos',
          );
        }
      }

      await this.auditoria.registrar(
        {
          usuarioId: usuario.id,
          accion: 'ASIGNAR_PEDIDOS',
          entidad: 'Pedido',
          entidadId: dto.pedidoIds.join(','),
          detalleResumen: `Pedidos asignados: ${dto.pedidoIds.join(', ')}`,
          datosNuevos: { pedidoIds: dto.pedidoIds },
          ipOrigen,
        },
        tx,
      );

      return resultados;
    });

    for (const p of asignados) {
      this.emitirCambio('pedido.asignado', p);
    }
    return asignados;
  }

  async agregarRonda(
    pedidoId: number,
    dto: NuevaRondaDto,
    usuario: UsuarioJwt,
    ipOrigen?: string,
  ) {
    const pedido = await this.prisma.pedido.findUnique({
      where: { id: pedidoId },
      include: { rondas: true },
    });
    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }
    this.asegurarPedidoDeSuSede(pedido, usuario);
    if (pedido.modalidad !== ModalidadPedido.local) {
      throw new BadRequestException(
        'Los pedidos delivery solo admiten una ronda',
      );
    }
    if (pedido.estadoCuenta !== EstadoCuenta.en_curso) {
      throw new BadRequestException('El pedido ya está cerrado');
    }
    if (
      usuario.rolCodigo === ROLES.CAMARERO &&
      pedido.camareroId !== usuario.id
    ) {
      throw new ForbiddenException('El pedido no está asignado a usted');
    }

    const siguienteNumero =
      Math.max(...pedido.rondas.map((r) => r.numeroRonda), 0) + 1;

    const rondaCreada = await this.prisma.$transaction(async (tx) => {
      const { itemsData, total: totalRonda } =
        await this.construirItemsDesdePlatos(tx, dto.items);

      const ronda = await tx.rondaPedido.create({
        data: {
          pedidoId,
          numeroRonda: siguienteNumero,
          estado: EstadoRonda.nuevo,
          notasRonda: dto.notasRonda ?? null,
          items: { create: itemsData },
        },
        include: { items: true },
      });

      const nuevoTotal = new Decimal(pedido.totalSoles).add(totalRonda);
      await tx.pedido.update({
        where: { id: pedidoId },
        data: { totalSoles: nuevoTotal },
      });

      await tx.pedidoHistorialEstado.create({
        data: {
          pedidoId,
          rondaId: ronda.id,
          estadoAnterior: null,
          estadoNuevo: `ronda_${siguienteNumero}:${EstadoRonda.nuevo}`,
          cambiadoPorId: usuario.id,
        },
      });

      await this.auditoria.registrar(
        {
          usuarioId: usuario.id,
          accion: 'NUEVA_RONDA',
          entidad: 'Pedido',
          entidadId: pedidoId,
          detalleResumen: `Ronda ${siguienteNumero} agregada al pedido ${pedido.codigoPedido}`,
          datosNuevos: { rondaId: ronda.id, numeroRonda: siguienteNumero },
          ipOrigen,
        },
        tx,
      );

      return ronda;
    });

    this.emitirCambio('ronda.creada', pedido);
    return rondaCreada;
  }

  async actualizarEstadoRonda(
    rondaId: number,
    dto: ActualizarEstadoRondaDto,
    usuario: UsuarioJwt,
    ipOrigen?: string,
  ) {
    const ronda = await this.prisma.rondaPedido.findUnique({
      where: { id: rondaId },
      include: { pedido: true },
    });
    if (!ronda) {
      throw new NotFoundException('Ronda no encontrada');
    }
    this.asegurarPedidoDeSuSede(ronda.pedido, usuario);
    if (ronda.pedido.modalidad !== ModalidadPedido.local) {
      throw new BadRequestException('Estado de ronda aplica solo a pedidos local');
    }
    if (usuario.rolCodigo === ROLES.CAMARERO) {
      if (ronda.pedido.camareroId !== usuario.id) {
        throw new ForbiddenException('El pedido no está asignado a usted');
      }
      if (dto.estado !== EstadoRonda.servido) {
        throw new ForbiddenException(
          'El camarero solo puede marcar rondas como servidas',
        );
      }
    }
    if (usuario.rolCodigo === ROLES.COCINA) {
      if (
        dto.estado !== EstadoRonda.en_preparacion &&
        dto.estado !== EstadoRonda.listo_para_servir
      ) {
        throw new ForbiddenException(
          'Cocina solo puede iniciar preparación o marcar listo para servir',
        );
      }
    }

    const permitidos = TRANSICIONES_RONDA[ronda.estado];
    if (!permitidos.includes(dto.estado)) {
      throw new BadRequestException(
        `Transición no permitida de ${ronda.estado} a ${dto.estado}`,
      );
    }

    const actualizada = await this.prisma.rondaPedido.update({
      where: { id: rondaId },
      data: { estado: dto.estado },
    });

    await this.prisma.pedidoHistorialEstado.create({
      data: {
        pedidoId: ronda.pedidoId,
        rondaId,
        estadoAnterior: ronda.estado,
        estadoNuevo: dto.estado,
        cambiadoPorId: usuario.id,
      },
    });

    await this.auditoria.registrar({
      usuarioId: usuario.id,
      accion: 'CAMBIO_ESTADO_RONDA',
      entidad: 'RondaPedido',
      entidadId: rondaId,
      detalleResumen: `Ronda ${ronda.numeroRonda} del pedido ${ronda.pedido.codigoPedido}: ${ronda.estado} -> ${dto.estado}`,
      datosAnteriores: { estado: ronda.estado },
      datosNuevos: { estado: dto.estado },
      ipOrigen,
    });

    this.emitirCambio('ronda.actualizada', ronda.pedido);
    return actualizada;
  }

  async actualizarEstadoDelivery(
    pedidoId: number,
    dto: ActualizarEstadoDeliveryDto,
    usuario: UsuarioJwt,
    ipOrigen?: string,
  ) {
    const pedido = await this.prisma.pedido.findUnique({
      where: { id: pedidoId },
    });
    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }
    this.asegurarPedidoDeSuSede(pedido, usuario);
    if (pedido.modalidad !== ModalidadPedido.delivery) {
      throw new BadRequestException('El pedido no es de modalidad delivery');
    }
    if (!pedido.estadoDelivery) {
      throw new BadRequestException('El pedido no tiene estado de delivery');
    }
    if (
      usuario.rolCodigo === ROLES.DELIVERY &&
      pedido.deliveryUsuarioId !== usuario.id
    ) {
      throw new ForbiddenException('El pedido no está asignado a usted');
    }

    const permitidos = TRANSICIONES_DELIVERY[pedido.estadoDelivery];
    if (!permitidos.includes(dto.estadoDelivery)) {
      throw new BadRequestException(
        `Transición no permitida de ${pedido.estadoDelivery} a ${dto.estadoDelivery}`,
      );
    }

    const estadoAnterior = pedido.estadoDelivery;
    const cerrarCuenta = dto.estadoDelivery === EstadoDelivery.enviado;

    const actualizado = await this.prisma.pedido.update({
      where: { id: pedidoId },
      data: {
        estadoDelivery: dto.estadoDelivery,
        estadoCuenta: cerrarCuenta ? EstadoCuenta.cerrado : pedido.estadoCuenta,
      },
    });

    await this.prisma.pedidoHistorialEstado.create({
      data: {
        pedidoId,
        estadoAnterior,
        estadoNuevo: dto.estadoDelivery,
        cambiadoPorId: usuario.id,
      },
    });

    await this.auditoria.registrar({
      usuarioId: usuario.id,
      accion: 'CAMBIO_ESTADO_DELIVERY',
      entidad: 'Pedido',
      entidadId: pedidoId,
      detalleResumen: `Delivery ${pedido.codigoPedido}: ${estadoAnterior} -> ${dto.estadoDelivery}`,
      datosAnteriores: { estadoDelivery: estadoAnterior },
      datosNuevos: {
        estadoDelivery: dto.estadoDelivery,
        estadoCuenta: actualizado.estadoCuenta,
      },
      ipOrigen,
    });

    this.emitirCambio('delivery.actualizado', actualizado);
    return actualizado;
  }

  async cerrarCuenta(
    pedidoId: number,
    usuario: UsuarioJwt,
    ipOrigen?: string,
  ) {
    const pedido = await this.prisma.pedido.findUnique({
      where: { id: pedidoId },
    });
    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }
    this.asegurarPedidoDeSuSede(pedido, usuario);
    if (pedido.modalidad !== ModalidadPedido.local) {
      throw new BadRequestException(
        'Solo pedidos en local pueden cerrarse desde esta acción',
      );
    }
    if (
      usuario.rolCodigo === ROLES.CAMARERO &&
      pedido.camareroId !== usuario.id
    ) {
      throw new ForbiddenException('El pedido no está asignado a usted');
    }
    if (pedido.estadoCuenta === EstadoCuenta.cerrado) {
      throw new BadRequestException('La cuenta ya está cerrada');
    }

    const actualizado = await this.prisma.pedido.update({
      where: { id: pedidoId },
      data: { estadoCuenta: EstadoCuenta.cerrado },
    });

    await this.prisma.pedidoHistorialEstado.create({
      data: {
        pedidoId,
        estadoAnterior: pedido.estadoCuenta,
        estadoNuevo: EstadoCuenta.cerrado,
        cambiadoPorId: usuario.id,
      },
    });

    await this.auditoria.registrar({
      usuarioId: usuario.id,
      accion: 'CERRAR_CUENTA',
      entidad: 'Pedido',
      entidadId: pedidoId,
      detalleResumen: `Cuenta cerrada para pedido ${pedido.codigoPedido}`,
      datosAnteriores: { estadoCuenta: pedido.estadoCuenta },
      datosNuevos: { estadoCuenta: EstadoCuenta.cerrado },
      ipOrigen,
    });

    this.emitirCambio('cuenta.cerrada', actualizado);
    return actualizado;
  }

  async obtenerHistorial(pedidoId: number) {
    const pedido = await this.prisma.pedido.findUnique({
      where: { id: pedidoId },
    });
    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }

    return this.prisma.pedidoHistorialEstado.findMany({
      where: { pedidoId },
      orderBy: { creadoEn: 'asc' },
      include: {
        cambiadoPor: {
          select: { id: true, nombres: true, apellidos: true },
        },
        ronda: {
          select: { id: true, numeroRonda: true },
        },
      },
    });
  }

  private emitirCambio(
    tipo: string,
    pedido: { id: number; modalidad: ModalidadPedido; localId: number | null },
  ) {
    this.pedidosGateway.notificarCambio({
      tipo,
      pedidoId: pedido.id,
      modalidad: pedido.modalidad,
      localId: pedido.localId,
    });
  }

  private readonly rolesRestringidosPorSede: RolCodigo[] = [
    ROLES.CAMARERO,
    ROLES.COCINA,
    ROLES.DELIVERY,
  ];

  private usuarioRestringidoPorSede(usuario: UsuarioJwt): boolean {
    return this.rolesRestringidosPorSede.includes(usuario.rolCodigo);
  }

  private sedeOperativaUsuario(usuario: UsuarioJwt): number {
    if (usuario.localId == null) {
      throw new ForbiddenException(
        'Su usuario no tiene una sede asignada. Contacte al administrador.',
      );
    }
    return usuario.localId;
  }

  private aplicarFiltroSedeListado(
    localIdConsulta: number | undefined,
    usuario: UsuarioJwt,
    where: Prisma.PedidoWhereInput,
  ) {
    if (this.usuarioRestringidoPorSede(usuario)) {
      const sede = this.sedeOperativaUsuario(usuario);
      if (localIdConsulta !== undefined && localIdConsulta !== sede) {
        throw new ForbiddenException(
          'No puede consultar pedidos de otra sede',
        );
      }
      where.localId = sede;
      return;
    }
    if (localIdConsulta !== undefined) {
      where.localId = localIdConsulta;
    }
  }

  private asegurarPedidoDeSuSede(
    pedido: { localId: number | null },
    usuario: UsuarioJwt,
  ) {
    if (!this.usuarioRestringidoPorSede(usuario)) {
      return;
    }
    const sede = this.sedeOperativaUsuario(usuario);
    if (pedido.localId !== sede) {
      throw new ForbiddenException('El pedido pertenece a otra sede');
    }
  }

  private async construirItemsDesdePlatos(
    tx: Prisma.TransactionClient,
    items: ItemPedidoDto[],
  ) {
    let total = new Decimal(0);
    const itemsData: Prisma.PedidoItemCreateWithoutRondaInput[] = [];

    for (const item of items) {
      const plato = await tx.plato.findFirst({
        where: { id: item.platoId, disponible: true },
      });
      if (!plato) {
        throw new BadRequestException(
          `Plato ${item.platoId} no disponible o no existe`,
        );
      }
      const precio = new Decimal(plato.precioSoles);
      const subtotal = precio.mul(item.cantidad);
      total = total.add(subtotal);
      itemsData.push({
        plato: { connect: { id: plato.id } },
        nombrePlatoSnapshot: plato.nombre,
        precioUnitarioSnapshot: precio,
        cantidad: item.cantidad,
        subtotalSoles: subtotal,
      });
    }

    return { itemsData, total };
  }
}