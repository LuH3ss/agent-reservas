"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { EstadoReserva } from "@prisma/client";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { setActiveFlashPromo } from "@/lib/flash-promo";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";
import { SLOT_MS } from "@/src/modules/bookings/domain/availability-service";

export async function confirmarReserva(reservaId: string) {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();
  await prisma.booking.updateMany({
    where: { id: reservaId, venueId: venue.id },
    data: { estado: EstadoReserva.CONFIRMADA },
  });
  revalidatePath("/staff");
}

export async function cancelarReserva(reservaId: string) {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();
  await prisma.booking.updateMany({
    where: { id: reservaId, venueId: venue.id },
    data: { estado: EstadoReserva.CANCELADA },
  });
  revalidatePath("/staff");
}

export async function finalizarReserva(reservaId: string) {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();
  await prisma.booking.updateMany({
    where: { id: reservaId, venueId: venue.id },
    data: { estado: EstadoReserva.COMPLETADA },
  });
  revalidatePath("/staff");
}

export async function lanzarPromocionFlash(formData: FormData) {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();
  const title = String(formData.get("title") ?? "Promoción Flash").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!body) return;

  setActiveFlashPromo({
    venueId: venue.id,
    title,
    body,
    ttlMinutes: 45,
  });

  revalidatePath("/staff");
}

function overlap(a0: Date, a1: Date, b0: Date, b1: Date) {
  return a0 < b1 && b0 < a1;
}

export async function reubicarReservaConflictiva(formData: FormData) {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();
  const bookingId = String(formData.get("bookingId") ?? "").trim();
  if (!bookingId) return;

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, venueId: venue.id, estado: { notIn: ["CANCELADA", "COMPLETADA"] } },
    select: { id: true, localId: true, mesaId: true, fechaHora: true, pax: true, notas: true },
  });
  if (!booking) return;

  const slotStart = booking.fechaHora;
  const slotEnd = new Date(slotStart.getTime() + SLOT_MS);

  const [mesas, reservasSolapadas] = await Promise.all([
    prisma.mesa.findMany({
      where: { localId: booking.localId, activa: true, capacidad: { gte: booking.pax } },
      select: { id: true, capacidad: true, numero: true },
      orderBy: [{ capacidad: "asc" }, { numero: "asc" }],
    }),
    prisma.booking.findMany({
      where: {
        localId: booking.localId,
        estado: { notIn: ["CANCELADA", "COMPLETADA"] },
        id: { not: booking.id },
        fechaHora: {
          gte: new Date(slotStart.getTime() - SLOT_MS),
          lt: new Date(slotEnd.getTime() + SLOT_MS),
        },
      },
      select: { mesaId: true, fechaHora: true },
    }),
  ]);

  const ocupadas = new Set(
    reservasSolapadas
      .filter((r) => overlap(slotStart, slotEnd, r.fechaHora, new Date(r.fechaHora.getTime() + SLOT_MS)))
      .map((r) => r.mesaId),
  );

  const nuevaMesa = mesas.find((m) => m.id !== booking.mesaId && !ocupadas.has(m.id));
  if (!nuevaMesa) return;

  await prisma.booking.update({
    where: { id: booking.id },
    data: {
      mesaId: nuevaMesa.id,
      notas: booking.notas
        ? `${booking.notas}\n[auto-reubicación] Mesa ${nuevaMesa.numero}`
        : `[auto-reubicación] Mesa ${nuevaMesa.numero}`,
    },
  });

  revalidatePath("/staff");
}
