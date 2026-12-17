import type { RolCodigo } from '../../common/constants/roles.js';

export interface UsuarioJwt {
  id: number;
  rolCodigo: RolCodigo;
  nombres: string;
  apellidos: string;
  /** Sede asignada (camarero, cocina, delivery); null si no aplica. */
  localId: number | null;
}

export interface JwtPayload {
  sub: number;
  rolCodigo: RolCodigo;
  nombres: string;
  apellidos: string;
}