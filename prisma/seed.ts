import {
  CategoriaPlato,
  PrismaClient,
  SlugPagina,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ROLES = [
  { codigo: 'ADMIN', nombre: 'Administrador' },
  { codigo: 'GESTOR_CONTENIDO', nombre: 'Gestor de contenido' },
  { codigo: 'CAMARERO', nombre: 'Camarero' },
  { codigo: 'COCINA', nombre: 'Cocina' },
  { codigo: 'DELIVERY', nombre: 'Repartidor delivery' },
] as const;

async function sembrarRoles() {
  for (const rol of ROLES) {
    await prisma.role.upsert({
      where: { codigo: rol.codigo },
      create: rol,
      update: { nombre: rol.nombre },
    });
  }
}

async function sembrarUsuarios() {
  const passwordHash = await bcrypt.hash('Admin123!', 10);
  const rolAdmin = await prisma.role.findUniqueOrThrow({
    where: { codigo: 'ADMIN' },
  });
  const rolGestor = await prisma.role.findUniqueOrThrow({
    where: { codigo: 'GESTOR_CONTENIDO' },
  });
  const rolCamarero = await prisma.role.findUniqueOrThrow({
    where: { codigo: 'CAMARERO' },
  });
  const rolCocina = await prisma.role.findUniqueOrThrow({
    where: { codigo: 'COCINA' },
  });
  const rolDelivery = await prisma.role.findUniqueOrThrow({
    where: { codigo: 'DELIVERY' },
  });

  const usuarios = [
    {
      nombres: 'Carlos',
      apellidos: 'Mendoza López',
      tipoDocumento: 'DNI' as const,
      numeroDocumento: '45678901',
      celular: '987654321',
      correo: 'admin@restaurante.pe',
      rolId: rolAdmin.id,
    },
    {
      nombres: 'María',
      apellidos: 'Torres Vega',
      tipoDocumento: 'DNI' as const,
      numeroDocumento: '12345678',
      celular: '912345678',
      correo: 'contenido@restaurante.pe',
      rolId: rolGestor.id,
    },
    {
      nombres: 'Luis',
      apellidos: 'Quispe Rojas',
      tipoDocumento: 'DNI' as const,
      numeroDocumento: '87654321',
      celular: '998877665',
      correo: 'camarero@restaurante.pe',
      rolId: rolCamarero.id,
    },
    {
      nombres: 'Rosa',
      apellidos: 'Huamán Paredes',
      tipoDocumento: 'DNI' as const,
      numeroDocumento: '33445566',
      celular: '955667788',
      correo: 'cocina@restaurante.pe',
      rolId: rolCocina.id,
    },
    {
      nombres: 'Ana',
      apellidos: 'Flores Díaz',
      tipoDocumento: 'CE' as const,
      numeroDocumento: 'CE123456789',
      celular: '911223344',
      correo: 'delivery@restaurante.pe',
      rolId: rolDelivery.id,
    },
  ];

  for (const u of usuarios) {
    await prisma.usuario.upsert({
      where: { numeroDocumento: u.numeroDocumento },
      create: { ...u, passwordHash, activo: true },
      update: {
        nombres: u.nombres,
        apellidos: u.apellidos,
        celular: u.celular,
        correo: u.correo,
        rolId: u.rolId,
        activo: true,
      },
    });
  }
}

async function sembrarPaginas() {
  const admin = await prisma.usuario.findUnique({
    where: { numeroDocumento: '45678901' },
  });

  const paginas: Array<{
    slug: SlugPagina;
    titulo: string;
    contenido: object;
  }> = [
    {
      slug: 'home',
      titulo: 'Inicio',
      contenido: {
        banner: {
          titulo: 'Sabores del Perú en tu mesa',
          subtitulo: 'Cocina criolla con ingredientes frescos',
          imagenUrl: 'https://plus.unsplash.com/premium_photo-1681841594224-ad729a249113?q=80&w=454&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
          ctaTexto: 'Ver carta',
          ctaEnlace: '/carta',
        },
        misionVision: {
          mision:
            'Brindar experiencias gastronómicas memorables con platos peruanos de autor.',
          vision: 'Ser el restaurante de referencia en Lima por calidad y calidez.',
        },
        platosDestacados: {
          tituloSeccion: 'Platos destacados',
          maximoItems: 6,
        },
      },
    },
    {
      slug: 'nosotros',
      titulo: 'Nosotros',
      contenido: {
        hero: {
          titulo: 'Nuestra historia',
          parrafo:
            'Sabor del Valle nació en un pequeño local de Barranco, donde la familia Ríos servía causas y ajíes de gallina con recetas heredadas de sus abuelos. El nombre honra el valle fértil que alimenta nuestras verduras y el valle urbano que nos acogió como vecinos.',
          imagenUrl: 'https://plus.unsplash.com/premium_photo-1681841594224-ad729a249113?q=80&w=454&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        },
        misionVision: {
          mision:
            'Preservar y reinventar recetas peruanas con productos locales de temporada.',
          vision:
            'Consolidarnos como cadena gastronómica sostenible a nivel nacional.',
          valores: ['Calidad', 'Hospitalidad', 'Sostenibilidad', 'Innovación'],
        },
      },
    },
    {
      slug: 'locales',
      titulo: 'Nuestros locales',
      contenido: {
        introduccion:
          'Visítanos en cualquiera de nuestras sedes o pide delivery donde estés.',
        notaHorarios: 'Horarios sujetos a feriados nacionales.',
      },
    },
    {
      slug: 'carta',
      titulo: 'Carta',
      contenido: {
        introduccion: 'Explora nuestra selección por categorías.',
        notaAlergenos:
          'Consulta con tu camarero si tienes alergias o intolerancias alimentarias.',
      },
    },
    {
      slug: 'header',
      titulo: 'Cabecera del sitio',
      contenido: {
        logoUrl: 'https://images.unsplash.com/photo-1575395311793-ad870d50fbd1?q=80&w=872&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        enlaces: [
          { texto: 'Inicio', ruta: '/' },
          { texto: 'Nosotros', ruta: '/nosotros' },
          { texto: 'Locales', ruta: '/locales' },
          { texto: 'Carta', ruta: '/carta' },
        ],
        botonPedido: { texto: 'Mi pedido', ruta: '/mi-pedido' },
      },
    },
    {
      slug: 'footer',
      titulo: 'Pie de página',
      contenido: {
        textoLegal: '© 2025 Restaurante Demo. Todos los derechos reservados.',
        redes: [
          { red: 'facebook', url: 'https://facebook.com/restaurante' },
          { red: 'instagram', url: 'https://instagram.com/restaurante' },
        ],
        contacto: {
          correo: 'contacto@restaurante.pe',
          telefono: '01 234 5678',
        },
      },
    },
  ];

  for (const pagina of paginas) {
    await prisma.paginaContenido.upsert({
      where: { slug: pagina.slug },
      create: {
        ...pagina,
        actualizadoPorId: admin?.id,
      },
      update: {
        titulo: pagina.titulo,
        contenido: pagina.contenido,
        actualizadoPorId: admin?.id,
      },
    });
  }
}

async function sembrarLocales() {
  const locales = [
    {
      nombre: 'Sede Miraflores',
      direccion: 'Av. Larco 123, Miraflores, Lima',
      enlaceMapa: 'https://maps.google.com/?q=Miraflores+Lima',
      horario: 'Lun-Dom 12:00 - 23:00',
      telefono: '01 445 7788',
      tieneSalon: true,
      tieneDelivery: true,
      galeriaFotos: 'https://plus.unsplash.com/premium_photo-1661883237884-263e8de8869b?q=80&w=889&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
      activo: true,
    },
    {
      nombre: 'Sede San Isidro',
      direccion: 'Calle Las Begonias 456, San Isidro, Lima',
      enlaceMapa: 'https://maps.google.com/?q=San+Isidro+Lima',
      horario: 'Lun-Sáb 11:30 - 22:30',
      telefono: '01 222 3344',
      tieneSalon: true,
      tieneDelivery: false,
      galeriaFotos: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
      activo: true,
    },
  ];

  for (const local of locales) {
    const existente = await prisma.local.findFirst({
      where: { nombre: local.nombre },
    });
    if (existente) {
      await prisma.local.update({
        where: { id: existente.id },
        data: local,
      });
    } else {
      await prisma.local.create({ data: local });
    }
  }
}

async function vincularUsuariosLocales() {
  const sedeMiraflores = await prisma.local.findFirst({
    where: { nombre: 'Sede Miraflores' },
  });
  if (!sedeMiraflores) {
    return;
  }
  await prisma.usuario.updateMany({
    where: { numeroDocumento: { in: ['87654321', '33445566'] } },
    data: { localId: sedeMiraflores.id },
  });
}

async function sembrarEquipo() {
  const miembros = [
    {
      nombre: 'María Fernanda Ríos',
      cargo: 'Chef ejecutiva',
      descripcion:
        'Con más de 15 años en cocina peruana contemporánea, lidera el menú de temporada y la formación del equipo.',
      fotoUrl: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
      orden: 1,
      activo: true,
    },
    {
      nombre: 'Carlos Mendieta',
      cargo: 'Chef de partida — fondos',
      descripcion:
        'Especialista en saltados y guisos criollos; cuida el fuego y el balance de sabores en cada plato.',
      fotoUrl: 'https://images.unsplash.com/photo-1562788869-4ed32648eb72?q=80&w=872&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
      orden: 2,
      activo: true,
    },
    {
      nombre: 'Lucía Vargas',
      cargo: 'Pastelera',
      descripcion:
        'Creadora de postres que reinterpretan clásicos limeños con técnicas actuales y presentación cuidada.',
      fotoUrl: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
      orden: 3,
      activo: true,
    },
    {
      nombre: 'Andrés Polo',
      cargo: 'Sommelier y bar',
      descripcion:
        'Arma maridajes con piscos y vinos peruanos, y supervisa la carta de bebidas y cócteles sin alcohol.',
      fotoUrl: 'https://images.unsplash.com/photo-1562788869-4ed32648eb72?q=80&w=872&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
      orden: 4,
      activo: true,
    },
  ];

  for (const miembro of miembros) {
    const existente = await prisma.equipo.findFirst({
      where: { nombre: miembro.nombre },
    });
    if (existente) {
      await prisma.equipo.update({
        where: { id: existente.id },
        data: miembro,
      });
    } else {
      await prisma.equipo.create({ data: miembro });
    }
  }
}

async function sembrarPlatos() {
  const platos = [
    {
      nombre: 'Causa limeña',
      categoria: CategoriaPlato.Entradas,
      precioSoles: 18.5,
      descripcionCorta: 'Capas de papa amarilla y relleno de pollo',
      descripcionCarta:
        'Causa tradicional con aceitunas, huevo y ají amarillo.',
      ingredientes: ['papa amarilla', 'pollo', 'limón', 'ají amarillo'],
      porcion: '1 porción',
      alergenos: ['huevo'],
      imagenUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSwTw8MbaQeFyyvLUTfZIcDRLVli0RFF9s4iuAte-rHFq-CqGUNMtN0vIDhRt6Kb2_2-ocyLJt5dz3L-l0rFbMswDx8vdOqM-drEy2PTg&s=10',
      disponible: true,
      mostrarEnHome: true,
      ordenHome: 1,
    },
    {
      nombre: 'Lomo saltado',
      categoria: CategoriaPlato.Fondos,
      precioSoles: 32.0,
      descripcionCorta: 'Clásico peruano con papas fritas',
      descripcionCarta: 'Lomo de res salteado con cebolla, tomate y papas.',
      ingredientes: ['lomo de res', 'cebolla', 'tomate', 'papa'],
      porcion: '450 g',
      alergenos: ['gluten'],
      imagenUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSgGa7AA1S-lcBSrOlIY-lxknPy6qJ8hdTAIMcR4kqTyJtmyF_Tkd08IvEzs3qvh_h0BtHXvITZoYmnbLcUd-YfFqKWghsZVhxambW0tg&s=10',
      disponible: true,
      mostrarEnHome: true,
      ordenHome: 2,
    },
    {
      nombre: 'Ají de gallina',
      categoria: CategoriaPlato.Fondos,
      precioSoles: 28.0,
      descripcionCorta: 'Crema de ají amarillo con pollo deshilachado',
      descripcionCarta: 'Servido con arroz blanco, huevo y aceitunas.',
      ingredientes: ['pollo', 'ají amarillo', 'leche', 'pan'],
      porcion: '400 g',
      alergenos: ['lácteos', 'gluten', 'huevo'],
      imagenUrl: 'https://sabordelobueno.com/wp-content/uploads/2020/11/receta-aji-de-gallina-750x499.jpg',
      disponible: true,
      mostrarEnHome: true,
      ordenHome: 3,
    },
    {
      nombre: 'Chicha morada',
      categoria: CategoriaPlato.Bebidas,
      precioSoles: 8.0,
      descripcionCorta: 'Bebida tradicional de maíz morado',
      descripcionCarta: 'Refrescante, sin alcohol, con especias.',
      ingredientes: ['maíz morado', 'piña', 'canela', 'clavo'],
      porcion: '500 ml',
      alergenos: [],
      imagenUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSinJADJjf1SXYlT50kGdj6MIqPUX99FBM0nxABVEjiBfYFAe_SlluFN66c8E9u2JMvxbczOa9nxFcmiPOr4S44DnUUSL5m2gJ7wHtNyW4&s=10',
      disponible: true,
      mostrarEnHome: false,
      ordenHome: null,
    },
    {
      nombre: 'Suspiro limeño',
      categoria: CategoriaPlato.Postres,
      precioSoles: 14.0,
      descripcionCorta: 'Dulce tradicional de manjar blanco',
      descripcionCarta: 'Merengue italiano sobre manjar de leche.',
      ingredientes: ['leche condensada', 'huevo', 'vino oporto'],
      porcion: '1 porción',
      alergenos: ['lácteos', 'huevo'],
      imagenUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTi-Wq7TIOQpCtloJ5rGh--XquuYI3m4NkEJX5ToWlAcatg5Ccv_IAGYvp8XEJ-YK20EvQBHg2-evMhk34IkMBw65Imkt40TJPX2DOIuGM&s=10',
      disponible: true,
      mostrarEnHome: true,
      ordenHome: 4,
    },
  ];

  for (const plato of platos) {
    const existente = await prisma.plato.findFirst({
      where: { nombre: plato.nombre },
    });
    if (existente) {
      await prisma.plato.update({
        where: { id: existente.id },
        data: plato,
      });
    } else {
      await prisma.plato.create({ data: plato });
    }
  }
}

async function main() {
  console.log('Sembrando roles...');
  await sembrarRoles();
  console.log('Sembrando usuarios...');
  await sembrarUsuarios();
  console.log('Sembrando páginas de contenido...');
  await sembrarPaginas();
  console.log('Sembrando locales...');
  await sembrarLocales();
  console.log('Vinculando sedes a usuarios...');
  await vincularUsuariosLocales();
  console.log('Sembrando equipo...');
  await sembrarEquipo();
  console.log('Sembrando platos...');
  await sembrarPlatos();
  console.log('Seed completado.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });