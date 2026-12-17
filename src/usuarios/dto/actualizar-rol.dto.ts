import { IsIn } from 'class-validator';
import { ROLES, type RolCodigo } from '../../common/constants/roles.js';

const ROLES_VALIDOS = Object.values(ROLES);

export class ActualizarRolDto {
  @IsIn(ROLES_VALIDOS, { message: 'rolCodigo no es válido' })
  rolCodigo!: RolCodigo;
}