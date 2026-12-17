import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuditoriaModule } from './auditoria/auditoria.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { ContenidoModule } from './contenido/contenido.module.js';
import { PlatosModule } from './platos/platos.module.js';
import { LocalesModule } from './locales/locales.module.js';
import { EquipoModule } from './equipo/equipo.module.js';
import { PedidosModule } from './pedidos/pedidos.module.js';
import { ExcepcionHttpFiltro } from './common/filters/excepcion-http.filtro.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditoriaModule,
    AuthModule,
    UsuariosModule,
    ContenidoModule,
    PlatosModule,
    LocalesModule,
    EquipoModule,
    PedidosModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: ExcepcionHttpFiltro },
  ],
})
export class AppModule {}