import { SetMetadata } from '@nestjs/common';
import type { RolCodigo } from '../constants/roles.js';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: RolCodigo[]) => SetMetadata(ROLES_KEY, roles);