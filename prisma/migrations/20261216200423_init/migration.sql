-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('DNI', 'CE');

-- CreateEnum
CREATE TYPE "CategoriaPlato" AS ENUM ('Entradas', 'Fondos', 'Bebidas', 'Postres');

-- CreateEnum
CREATE TYPE "ModalidadPedido" AS ENUM ('local', 'delivery');

-- CreateEnum
CREATE TYPE "EstadoCuenta" AS ENUM ('en_curso', 'cerrado');

-- CreateEnum
CREATE TYPE "EstadoDelivery" AS ENUM ('listo_para_enviar', 'en_envio', 'enviado');

-- CreateEnum
CREATE TYPE "EstadoRonda" AS ENUM ('en_preparacion', 'listo_para_servir', 'servido');

-- CreateEnum
CREATE TYPE "SlugPagina" AS ENUM ('home', 'nosotros', 'locales', 'carta', 'header', 'footer');

-- CreateTable
CREATE TABLE "Role" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" SERIAL NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "tipoDocumento" "TipoDocumento" NOT NULL,
    "numeroDocumento" TEXT NOT NULL,
    "celular" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "rolId" INTEGER NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaginaContenido" (
    "id" SERIAL NOT NULL,
    "slug" "SlugPagina" NOT NULL,
    "titulo" TEXT NOT NULL,
    "contenido" JSONB NOT NULL,
    "actualizadoPorId" INTEGER,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaginaContenido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Plato" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "categoria" "CategoriaPlato" NOT NULL,
    "precioSoles" DECIMAL(10,2) NOT NULL,
    "descripcionCorta" TEXT NOT NULL,
    "descripcionCarta" TEXT NOT NULL,
    "ingredientes" JSONB NOT NULL,
    "porcion" TEXT NOT NULL,
    "alergenos" JSONB NOT NULL,
    "imagenUrl" TEXT NOT NULL,
    "disponible" BOOLEAN NOT NULL DEFAULT true,
    "mostrarEnHome" BOOLEAN NOT NULL DEFAULT false,
    "ordenHome" INTEGER,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Plato_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Local" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "enlaceMapa" TEXT NOT NULL,
    "horario" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "tieneSalon" BOOLEAN NOT NULL DEFAULT true,
    "tieneDelivery" BOOLEAN NOT NULL DEFAULT false,
    "galeriaFotos" JSONB NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Local_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" SERIAL NOT NULL,
    "codigoPedido" TEXT NOT NULL,
    "modalidad" "ModalidadPedido" NOT NULL,
    "estadoCuenta" "EstadoCuenta" NOT NULL DEFAULT 'en_curso',
    "clienteNombre" TEXT NOT NULL,
    "clienteNumDoc" TEXT NOT NULL,
    "localId" INTEGER,
    "camareroId" INTEGER,
    "deliveryUsuarioId" INTEGER,
    "estadoDelivery" "EstadoDelivery",
    "asignadoEn" TIMESTAMP(3),
    "notasCocina" TEXT,
    "totalSoles" DECIMAL(10,2) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RondaPedido" (
    "id" SERIAL NOT NULL,
    "pedidoId" INTEGER NOT NULL,
    "numeroRonda" INTEGER NOT NULL,
    "estado" "EstadoRonda" NOT NULL DEFAULT 'en_preparacion',
    "notasRonda" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RondaPedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoItem" (
    "id" SERIAL NOT NULL,
    "rondaId" INTEGER NOT NULL,
    "platoId" INTEGER NOT NULL,
    "nombrePlatoSnapshot" TEXT NOT NULL,
    "precioUnitarioSnapshot" DECIMAL(10,2) NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "subtotalSoles" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "PedidoItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoHistorialEstado" (
    "id" SERIAL NOT NULL,
    "pedidoId" INTEGER NOT NULL,
    "rondaId" INTEGER,
    "estadoAnterior" TEXT,
    "estadoNuevo" TEXT NOT NULL,
    "cambiadoPorId" INTEGER,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PedidoHistorialEstado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditoriaLog" (
    "id" SERIAL NOT NULL,
    "usuarioId" INTEGER,
    "accion" TEXT NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidadId" TEXT NOT NULL,
    "detalleResumen" TEXT NOT NULL,
    "datosAnteriores" JSONB,
    "datosNuevos" JSONB,
    "ipOrigen" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditoriaLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Role_codigo_key" ON "Role"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_numeroDocumento_key" ON "Usuario"("numeroDocumento");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_correo_key" ON "Usuario"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "PaginaContenido_slug_key" ON "PaginaContenido"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_codigoPedido_key" ON "Pedido"("codigoPedido");

-- CreateIndex
CREATE INDEX "Pedido_modalidad_idx" ON "Pedido"("modalidad");

-- CreateIndex
CREATE INDEX "Pedido_estadoCuenta_idx" ON "Pedido"("estadoCuenta");

-- CreateIndex
CREATE INDEX "Pedido_localId_idx" ON "Pedido"("localId");

-- CreateIndex
CREATE INDEX "Pedido_clienteNombre_idx" ON "Pedido"("clienteNombre");

-- CreateIndex
CREATE INDEX "Pedido_clienteNumDoc_idx" ON "Pedido"("clienteNumDoc");

-- CreateIndex
CREATE UNIQUE INDEX "RondaPedido_pedidoId_numeroRonda_key" ON "RondaPedido"("pedidoId", "numeroRonda");

-- CreateIndex
CREATE INDEX "PedidoHistorialEstado_pedidoId_idx" ON "PedidoHistorialEstado"("pedidoId");

-- CreateIndex
CREATE INDEX "AuditoriaLog_usuarioId_idx" ON "AuditoriaLog"("usuarioId");

-- CreateIndex
CREATE INDEX "AuditoriaLog_entidad_idx" ON "AuditoriaLog"("entidad");

-- CreateIndex
CREATE INDEX "AuditoriaLog_accion_idx" ON "AuditoriaLog"("accion");

-- CreateIndex
CREATE INDEX "AuditoriaLog_creadoEn_idx" ON "AuditoriaLog"("creadoEn");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_rolId_fkey" FOREIGN KEY ("rolId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaginaContenido" ADD CONSTRAINT "PaginaContenido_actualizadoPorId_fkey" FOREIGN KEY ("actualizadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_localId_fkey" FOREIGN KEY ("localId") REFERENCES "Local"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_camareroId_fkey" FOREIGN KEY ("camareroId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_deliveryUsuarioId_fkey" FOREIGN KEY ("deliveryUsuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RondaPedido" ADD CONSTRAINT "RondaPedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoItem" ADD CONSTRAINT "PedidoItem_rondaId_fkey" FOREIGN KEY ("rondaId") REFERENCES "RondaPedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoItem" ADD CONSTRAINT "PedidoItem_platoId_fkey" FOREIGN KEY ("platoId") REFERENCES "Plato"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoHistorialEstado" ADD CONSTRAINT "PedidoHistorialEstado_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoHistorialEstado" ADD CONSTRAINT "PedidoHistorialEstado_rondaId_fkey" FOREIGN KEY ("rondaId") REFERENCES "RondaPedido"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoHistorialEstado" ADD CONSTRAINT "PedidoHistorialEstado_cambiadoPorId_fkey" FOREIGN KEY ("cambiadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditoriaLog" ADD CONSTRAINT "AuditoriaLog_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
