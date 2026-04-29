-- Baseline completo del esquema actual.
-- Esta migración reemplaza el arrastre histórico para nuevos entornos.

CREATE SCHEMA IF NOT EXISTS "public";

CREATE EXTENSION IF NOT EXISTS vector;

-- Enums
CREATE TYPE "EstadoReserva" AS ENUM ('PENDIENTE', 'CONFIRMADA', 'CANCELADA', 'COMPLETADA');
CREATE TYPE "CategoriaProducto" AS ENUM ('BARRA', 'COCINA');

-- Tables
CREATE TABLE "Venue" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "phone" TEXT,
  "direccion" TEXT,
  "maxCapacity" INTEGER NOT NULL DEFAULT 40,
  "tableCount" INTEGER NOT NULL DEFAULT 10,
  "aperturaHora" TEXT DEFAULT '18:00',
  "cierreHora" TEXT DEFAULT '02:00',
  "theme" TEXT NOT NULL DEFAULT 'NEON',
  "isAcceptingBookings" BOOLEAN NOT NULL DEFAULT true,
  "promptVibe" TEXT NOT NULL DEFAULT 'Sos un anfitrion elegante, cercano y resolutivo.',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Venue_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Local" (
  "id" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "vibe" TEXT NOT NULL,
  "direccion" TEXT,
  "telefono" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Local_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Mesa" (
  "id" TEXT NOT NULL,
  "localId" TEXT NOT NULL,
  "numero" TEXT NOT NULL,
  "capacidad" INTEGER NOT NULL,
  "activa" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Mesa_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Booking" (
  "id" TEXT NOT NULL,
  "venueId" TEXT NOT NULL,
  "localId" TEXT NOT NULL,
  "mesaId" TEXT NOT NULL,
  "fechaHora" TIMESTAMP(3) NOT NULL,
  "pax" INTEGER NOT NULL,
  "nombreCliente" TEXT NOT NULL,
  "telefono" TEXT,
  "email" TEXT,
  "estado" "EstadoReserva" NOT NULL DEFAULT 'PENDIENTE',
  "notas" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Inventario" (
  "id" TEXT NOT NULL,
  "localId" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "categoria" TEXT,
  "descripcion" TEXT,
  "stock" INTEGER NOT NULL DEFAULT 0,
  "activo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Inventario_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Product" (
  "id" TEXT NOT NULL,
  "venueId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" "CategoriaProducto" NOT NULL,
  "isAvailable" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerInsight" (
  "id" TEXT NOT NULL,
  "venueId" TEXT NOT NULL,
  "customerKey" TEXT NOT NULL,
  "insight" TEXT NOT NULL,
  "embedding" vector(768) NOT NULL,
  "source" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CustomerInsight_pkey" PRIMARY KEY ("id")
);

-- Indexes and unique constraints
CREATE UNIQUE INDEX "Venue_slug_key" ON "Venue"("slug");

CREATE INDEX "Mesa_localId_idx" ON "Mesa"("localId");
CREATE UNIQUE INDEX "Mesa_localId_numero_key" ON "Mesa"("localId", "numero");

CREATE INDEX "Booking_venueId_fechaHora_idx" ON "Booking"("venueId", "fechaHora");
CREATE INDEX "Booking_localId_fechaHora_idx" ON "Booking"("localId", "fechaHora");
CREATE INDEX "Booking_mesaId_fechaHora_idx" ON "Booking"("mesaId", "fechaHora");

CREATE INDEX "Inventario_localId_idx" ON "Inventario"("localId");
CREATE UNIQUE INDEX "Inventario_localId_nombre_key" ON "Inventario"("localId", "nombre");

CREATE UNIQUE INDEX "Product_venueId_name_key" ON "Product"("venueId", "name");
CREATE INDEX "Product_venueId_category_isAvailable_idx" ON "Product"("venueId", "category", "isAvailable");

CREATE INDEX "CustomerInsight_venueId_customerKey_idx" ON "CustomerInsight"("venueId", "customerKey");

-- Foreign keys
ALTER TABLE "Mesa"
  ADD CONSTRAINT "Mesa_localId_fkey"
  FOREIGN KEY ("localId")
  REFERENCES "Local"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_venueId_fkey"
  FOREIGN KEY ("venueId")
  REFERENCES "Venue"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_localId_fkey"
  FOREIGN KEY ("localId")
  REFERENCES "Local"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_mesaId_fkey"
  FOREIGN KEY ("mesaId")
  REFERENCES "Mesa"("id")
  ON DELETE RESTRICT
  ON UPDATE CASCADE;

ALTER TABLE "Inventario"
  ADD CONSTRAINT "Inventario_localId_fkey"
  FOREIGN KEY ("localId")
  REFERENCES "Local"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;

ALTER TABLE "Product"
  ADD CONSTRAINT "Product_venueId_fkey"
  FOREIGN KEY ("venueId")
  REFERENCES "Venue"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;

ALTER TABLE "CustomerInsight"
  ADD CONSTRAINT "CustomerInsight_venueId_fkey"
  FOREIGN KEY ("venueId")
  REFERENCES "Venue"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;
