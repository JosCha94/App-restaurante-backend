import { Controller, Get, Query } from '@nestjs/common';
import { ROLES } from '../common/constants/roles.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { AuditoriaService } from './auditoria.service.js';
import { ConsultaAuditoriaDto } from './dto/consulta-auditoria.dto.js';

@Controller('auditoria')
@Roles(ROLES.ADMIN)
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  listar(@Query() query: ConsultaAuditoriaDto) {
    return this.auditoriaService.listar({
      usuarioId: query.usuarioId,
      entidad: query.entidad,
      accion: query.accion,
      desde: query.desde ? new Date(query.desde) : undefined,
      hasta: query.hasta ? new Date(query.hasta) : undefined,
    });
  }
}