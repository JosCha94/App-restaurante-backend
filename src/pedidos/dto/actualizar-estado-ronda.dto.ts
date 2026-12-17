import { EstadoRonda } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class ActualizarEstadoRondaDto {
  @IsEnum(EstadoRonda, { message: 'estado de ronda no válido' })
  estado!: EstadoRonda;
}