import type { RolCodigo } from '../../common/constants/roles.js';

export interface UsuarioJwt {
  id: number;
  rolCodigo: RolCodigo;
  nombres: string;
  apellidos: string;
}

export interface JwtPayload {
  sub: number;
  rolCodigo: RolCodigo;
  nombres: string;
  apellidos: string;
}