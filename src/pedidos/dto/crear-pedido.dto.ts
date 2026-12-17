import { ModalidadPedido } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ItemPedidoDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  platoId!: number;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  cantidad!: number;
}

export class CrearPedidoDto {
  @IsString()
  @IsNotEmpty()
  clienteNombre!: string;

  @IsString()
  @IsNotEmpty()
  clienteNumDoc!: string;

  @IsEnum(ModalidadPedido)
  modalidad!: ModalidadPedido;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  localId?: number;

  @IsArray()
  @ArrayMinSize(1, { message: 'Debe incluir al menos un ítem' })
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  items!: ItemPedidoDto[];
}