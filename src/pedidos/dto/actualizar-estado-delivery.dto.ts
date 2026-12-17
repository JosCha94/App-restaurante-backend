import { EstadoDelivery } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class ActualizarEstadoDeliveryDto {
  @IsEnum(EstadoDelivery, { message: 'estado de delivery no válido' })
  estadoDelivery!: EstadoDelivery;
}