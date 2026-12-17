import type { ModalidadPedido } from '@prisma/client';

export const EVENTO_PEDIDO_ACTUALIZADO = 'pedido.actualizado';

export type PedidoCambioPayload = {
  tipo: string;
  pedidoId: number;
  modalidad: ModalidadPedido;
  localId: number | null;
};

export function salaLocal(localId: number): string {
  return `local:${localId}`;
}

export const SALA_ADMIN = 'admin';
export const SALA_DELIVERY = 'delivery';
