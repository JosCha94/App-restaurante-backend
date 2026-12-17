import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsPositive } from 'class-validator';

export class AsignarPedidosDto {
  @IsArray()
  @ArrayMinSize(1)
  @Type(() => Number)
  @IsInt({ each: true })
  @IsPositive({ each: true })
  pedidoIds!: number[];
}