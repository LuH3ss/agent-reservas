/**
 * Lógica de aplicación para crear una reserva.
 * Sin "use server" ni auth — apta para ser usada tanto por el Server Action del staff
 * como por el tool del agente IA (que corre en el Route Handler).
 */
import { EstadoReserva, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import {
  calcularDisponibilidad,
  type MesaCandidata,
  type ReservaExistente,
} from "../domain/availability-service";

// ---------------------------------------------------------------------------
// Esquema de validación compartido
// ---------------------------------------------------------------------------

export const BookTableSchema = z.object({
  venueId: z.string().min(1, "venueId requerido"),
  localId: z.string().min(1, "localId requerido"),
  fechaHora: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), {
      message: "fechaHora inválida; usá ISO 8601.",
    }),
  pax: z.number().int().positive("La cantidad de comensales debe ser mayor a 0"),
  nombreCliente: z.string().min(1, "nombreCliente requerido"),
  telefono: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  notas: z.string().optional(),
  /** Mesa preferida; si está disponible se asigna, de lo contrario la primera libre. */
  mesaIdPreferida: z.string().optional(),
});

export type BookTableInput = z.infer<typeof BookTableSchema>;

export type BookTableResult =
  | { ok: true; bookingId: string; mesaNumero: string }
  | { ok: false; error: string };

// ---------------------------------------------------------------------------
// Función de aplicación
// ---------------------------------------------------------------------------

export async function bookTable(
  prisma: PrismaClient,
  input: BookTableInput,
): Promise<BookTableResult> {
  const parsed = BookTableSchema.safeParse(input);
  if (!parsed.success) {
    const error = parsed.error.issues.map((i) => i.message).join("; ");
    return { ok: false, error };
  }

  const {
    venueId,
    localId,
    fechaHora,
    pax,
    nombreCliente,
    telefono,
    email,
    notas,
    mesaIdPreferida,
  } = parsed.data;

  const requestedStart = new Date(fechaHora);
  const now = new Date();
  if (requestedStart.getTime() <= now.getTime()) {
    return {
      ok: false,
      error:
        "La fecha/hora de la reserva ya pasó. Indicá un horario futuro en formato ISO 8601 (ej: 2026-05-01T21:30:00-03:00).",
    };
  }

  const dayStart = new Date(requestedStart);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  // --- Infraestructura: cargar datos para decisión de dominio ---
  const mesasElegibles: MesaCandidata[] = await prisma.mesa.findMany({
    where: { localId, activa: true, capacidad: { gte: pax } },
    select: { id: true, numero: true, capacidad: true },
    orderBy: { capacidad: "asc" },
  });

  const reservasDelDia: ReservaExistente[] = await prisma.booking.findMany({
    where: {
      mesaId: { in: mesasElegibles.map((m) => m.id) },
      estado: { not: EstadoReserva.CANCELADA },
      fechaHora: { gte: dayStart, lt: dayEnd },
    },
    select: { mesaId: true, fechaHora: true },
  });

  // --- Dominio: calcular disponibilidad ---
  const disponibilidad = calcularDisponibilidad(
    localId,
    pax,
    requestedStart,
    mesasElegibles,
    reservasDelDia,
  );

  if (!disponibilidad.ok) {
    return { ok: false, error: disponibilidad.error };
  }

  if (disponibilidad.mesasDisponibles.length === 0) {
    return {
      ok: false,
      error: disponibilidad.mensaje ?? "Sin mesas disponibles para ese horario.",
    };
  }

  const mesaElegida =
    (mesaIdPreferida
      ? disponibilidad.mesasDisponibles.find((m) => m.id === mesaIdPreferida)
      : undefined) ?? disponibilidad.mesasDisponibles[0];

  // --- Infraestructura: persistir ---
  const booking = await prisma.booking.create({
    data: {
      venueId,
      localId,
      mesaId: mesaElegida.id,
      fechaHora: requestedStart,
      pax,
      nombreCliente,
      telefono: telefono || null,
      email: email || null,
      notas: notas || null,
      estado: EstadoReserva.PENDIENTE,
    },
    select: { id: true, mesa: { select: { numero: true } } },
  });

  console.log(
    `[bookTable] Reserva creada — id: ${booking.id}, mesa: ${booking.mesa.numero}, cliente: ${nombreCliente}`,
  );

  return { ok: true, bookingId: booking.id, mesaNumero: booking.mesa.numero };
}
