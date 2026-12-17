import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CrearLocalDto {
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @IsString()
  @IsNotEmpty()
  direccion!: string;

  @IsString()
  @IsNotEmpty()
  enlaceMapa!: string;

  @IsString()
  @IsNotEmpty()
  horario!: string;

  @IsString()
  @IsNotEmpty()
  telefono!: string;

  @IsOptional()
  @IsBoolean()
  tieneSalon?: boolean;

  @IsOptional()
  @IsBoolean()
  tieneDelivery?: boolean;

  @IsArray()
  galeriaFotos!: string[];

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}