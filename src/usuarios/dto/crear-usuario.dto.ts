import {
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { TipoDocumento } from '@prisma/client';
import { ROLES, type RolCodigo } from '../../common/constants/roles.js';

const ROLES_VALIDOS = Object.values(ROLES);

export class CrearUsuarioDto {
  @IsString()
  @IsNotEmpty()
  nombres!: string;

  @IsString()
  @IsNotEmpty()
  apellidos!: string;

  @IsEnum(TipoDocumento)
  tipoDocumento!: TipoDocumento;

  @IsString()
  @IsNotEmpty()
  numeroDocumento!: string;

  @IsString()
  @IsNotEmpty()
  celular!: string;

  @IsEmail({}, { message: 'correo debe ser un email válido' })
  correo!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsIn(ROLES_VALIDOS, {
    message: `rolCodigo debe ser uno de: ${ROLES_VALIDOS.join(', ')}`,
  })
  rolCodigo!: RolCodigo;

  @IsOptional()
  @IsInt()
  @Min(1)
  localId?: number;
}