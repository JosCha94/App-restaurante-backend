import { CategoriaPlato } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

export class ConsultaPlatosDto {
  @IsOptional()
  @IsEnum(CategoriaPlato)
  categoria?: CategoriaPlato;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  mostrarEnHome?: boolean;
}