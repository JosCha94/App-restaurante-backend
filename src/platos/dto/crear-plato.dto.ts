import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CategoriaPlato } from '@prisma/client';

export class CrearPlatoDto {
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @IsEnum(CategoriaPlato)
  categoria!: CategoriaPlato;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  precioSoles!: number;

  @IsString()
  @IsNotEmpty()
  descripcionCorta!: string;

  @IsString()
  @IsNotEmpty()
  descripcionCarta!: string;

  @IsArray()
  ingredientes!: string[];

  @IsString()
  @IsNotEmpty()
  porcion!: string;

  @IsArray()
  alergenos!: string[];

  @IsString()
  @IsNotEmpty()
  imagenUrl!: string;

  @IsOptional()
  @IsBoolean()
  disponible?: boolean;

  @IsOptional()
  @IsBoolean()
  mostrarEnHome?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  ordenHome?: number | null;
}