import { ModalidadPedido } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';

export class ConsultaPedidosDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsEnum(ModalidadPedido)
  modalidad?: ModalidadPedido;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  localId?: number;
}