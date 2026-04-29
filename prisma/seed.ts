import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const products = [
  { name: "Chocolate Caliente", category: "BARRA", isAvailable: true },
  { name: "Vino Malbec", category: "BARRA", isAvailable: true },
  { name: "Empanadas de Carne", category: "COCINA", isAvailable: true },
  { name: "Flan con Dulce de Leche", category: "COCINA", isAvailable: true },
] as const;

async function main() {
  await prisma.booking.deleteMany();
  await prisma.inventario.deleteMany();
  await prisma.mesa.deleteMany();
  await prisma.local.deleteMany();
  await prisma.product.deleteMany();
  await prisma.venue.deleteMany();

  const venue = await prisma.venue.create({
    data: {
      slug: "bar-neon",
      name: "Neon Pulse Resto",
      description: "Cocteleria de autor y cocina de producto en Palermo.",
      phone: "+54 11 0000-0000",
      maxCapacity: 40,
      tableCount: 5,
      promptVibe:
        "Sos un bar de jazz elegante en Palermo. Hablas con calidez, precision y buena onda.",
    },
  });

  const local = await prisma.local.create({
    data: {
      nombre: "Neon Pulse Resto",
      vibe: "Palermo",
      direccion: "Palermo, CABA",
      telefono: "+54 11 0000-0000",
      mesas: {
        create: [
          { numero: "Barra 1", capacidad: 2 },
          { numero: "Ventana 2", capacidad: 2 },
          { numero: "Salón 4", capacidad: 4 },
          { numero: "Mesa 6", capacidad: 6 },
          { numero: "Privado 8", capacidad: 8 },
        ],
      },
      inventario: {
        create: [
          {
            nombre: "Vino de la Casa",
            categoria: "Bebida",
            descripcion: "Blend de la casa, ideal para acompañar la noche.",
            stock: 10,
          },
          {
            nombre: "Empanadas de Cordero",
            categoria: "Tapeo",
            descripcion: "Carne de cordero con especias; hoy sin stock en trinchera.",
            stock: 0,
          },
        ],
      },
    },
    include: { mesas: true, inventario: true },
  });

  await prisma.product.createMany({
    data: products.map((p) => ({
      venueId: venue.id,
      name: p.name,
      category: p.category,
      isAvailable: p.isAvailable,
    })),
  });

  const totalProducts = await prisma.product.count();

  console.log("Seed OK — Local:", local.nombre, "| id:", local.id);
  console.log("Venue:", venue.name, "| slug:", venue.slug);
  console.log("Mesas:", local.mesas.length, "| Inventario ítems:", local.inventario.length);
  console.log("Productos staff:", totalProducts);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
