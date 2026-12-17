import { Module } from '@nestjs/common';
import { EquipoController } from './equipo.controller.js';
import { EquipoService } from './equipo.service.js';

@Module({
  controllers: [EquipoController],
  providers: [EquipoService],
})
export class EquipoModule {}