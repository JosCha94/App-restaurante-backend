export const ROLES = {
  ADMIN: 'ADMIN',
  GESTOR_CONTENIDO: 'GESTOR_CONTENIDO',
  CAMARERO: 'CAMARERO',
  COCINA: 'COCINA',
  DELIVERY: 'DELIVERY',
} as const;

export type RolCodigo = (typeof ROLES)[keyof typeof ROLES];

export const TODOS_LOS_ROLES: RolCodigo[] = Object.values(ROLES);