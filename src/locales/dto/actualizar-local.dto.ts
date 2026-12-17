import { PartialType } from '@nestjs/mapped-types';
import { CrearLocalDto } from './crear-local.dto.js';

export class ActualizarLocalDto extends PartialType(CrearLocalDto) {}