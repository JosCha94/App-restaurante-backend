# API Restaurante (NestJS + Prisma + PostgreSQL)

Backend del sistema de restaurante con autenticación por roles, gestión de contenido, carta, locales, pedidos (salón y delivery), historial de estados y auditoría.

## Requisitos

- Node.js 22+
- PostgreSQL 14+
- npm

## Variables de entorno

Copie `.env.example` a `.env` y ajuste los valores:

| Variable       | Descripción                                      |
|----------------|--------------------------------------------------|
| `DATABASE_URL` | Cadena de conexión PostgreSQL                    |
| `JWT_SECRET`   | Secreto para firmar tokens JWT                   |
| `JWT_EXPIRES_IN` | Expiración del token (ej. `8h`)              |
| `PORT`         | Puerto HTTP (por defecto `3000`)                 |
| `CORS_ORIGIN`  | Orígenes permitidos, separados por coma          |

## Instalación y base de datos

```bash
npm install
npx prisma migrate dev --name init
npm run prisma:seed
```

Generar cliente Prisma (si cambia el esquema):

```bash
npm run prisma:generate
```

## Ejecución

```bash
# desarrollo
npm run start:dev

# producción
npm run build
npm run start:prod
```

## Usuarios iniciales (seed)

Contraseña por defecto para todos: `Admin123!`

| Documento   | Rol              | Correo                    |
|-------------|------------------|---------------------------|
| `45678901`  | ADMIN            | admin@restaurante.pe      |
| `12345678`  | GESTOR_CONTENIDO | contenido@restaurante.pe  |
| `87654321`  | CAMARERO         | camarero@restaurante.pe   |
| `33445566`  | COCINA           | cocina@restaurante.pe     |
| `CE123456789` | DELIVERY       | delivery@restaurante.pe   |

## Ejemplos de payloads

### Usuarios (ADMIN)

Además de crear usuarios y cambiar rol/estado, cada cuenta puede vincularse a una sede (`localId` → tabla `Local`).

- `POST /usuarios` — cuerpo opcional `localId` (obligatorio si `rolCodigo` es `CAMARERO` o `COCINA`)
- `PATCH /usuarios/:id/local` — `{ "localId": 1 }` o `{ "localId": null }` (camarero y cocina no pueden quedar sin sede)

### Pedidos en tiempo real (WebSocket)

Namespace Socket.IO: `/pedidos` (mismo host/puerto HTTP). Handshake: `auth.token` = JWT.

Salas: `admin`, `delivery`, `local:{id}`. Evento `pedido.actualizado` al crear, asignar, cambiar ronda o cerrar.

### Login

`POST /auth/login`

```json
{
  "numeroDocumento": "45678901",
  "password": "Admin123!"
}
```

### Crear pedido (público)

`POST /pedidos`

```json
{
  "clienteNombre": "Juan Pérez",
  "clienteNumDoc": "70123456",
  "modalidad": "local",
  "localId": 1,
  "items": [
    { "platoId": 1, "cantidad": 2 },
    { "platoId": 2, "cantidad": 1 }
  ]
}
```

Pedido delivery ( `localId` opcional ):

```json
{
  "clienteNombre": "María López",
  "clienteNumDoc": "70999888",
  "modalidad": "delivery",
  "items": [{ "platoId": 3, "cantidad": 1 }]
}
```

### Autoasignar pedidos (camarero / delivery)

`POST /pedidos/asignar`

```json
{
  "pedidoIds": [1, 2]
}
```

Cabecera: `Authorization: Bearer <accessToken>`

### Equipo (página Nosotros)

| Método   | Ruta          | Auth                         | Descripción              |
|----------|---------------|------------------------------|--------------------------|
| `GET`    | `/equipo`     | Público                      | Miembros activos         |
| `POST`   | `/equipo`     | ADMIN / GESTOR_CONTENIDO     | Crear miembro            |
| `PATCH`  | `/equipo/:id` | ADMIN / GESTOR_CONTENIDO     | Actualizar               |
| `DELETE` | `/equipo/:id` | ADMIN / GESTOR_CONTENIDO     | Desactivar (soft delete) |

```json
{
  "nombre": "María Fernanda Ríos",
  "cargo": "Chef ejecutiva",
  "descripcion": "Texto breve del perfil.",
  "fotoUrl": "/imagenes/mas.avif",
  "orden": 1
}
```

### Actualizar contenido de página

`PUT /contenido/home`

```json
{
  "titulo": "Inicio",
  "contenido": {
    "banner": { "titulo": "Bienvenidos" },
    "misionVision": { "mision": "...", "vision": "..." },
    "platosDestacados": { "tituloSeccion": "Destacados", "maximoItems": 6 }
  }
}
```

## Roles y permisos (resumen)

- **ADMIN**: acceso total, auditoría e historial de pedidos.
- **GESTOR_CONTENIDO**: páginas, platos y locales (sin pedidos ni usuarios).
- **CAMARERO**: pedidos `local`.
- **COCINA**: pedidos `local`; marca rondas como listo para servir.
- **DELIVERY**: pedidos `delivery`.

## Scripts útiles

| Comando              | Acción                    |
|----------------------|---------------------------|
| `npm run build`      | Compilar TypeScript       |
| `npm run prisma:migrate` | Migraciones Prisma    |
| `npm run prisma:seed`    | Datos iniciales       |