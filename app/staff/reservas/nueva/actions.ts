"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { ymdHoyArgentina } from "@/lib/fecha-dia-argentina";
import { bookTable } from "@/src/modules/bookings/application/book-table";

export type FormState =
  | null
  | { ok: false; error: string };

export async function crearReservaManual(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();

  // Localizar el local asociado al venue (convención 1:1 por nombre)
  const local = await prisma.local.findFirst({
    where: { nombre: venue.name },
    select: { id: true },
  });
  if (!local) {
    return { ok: false, error: "No se encontró el local. Verificá el seed de datos." };
  }

  // --- Parsear FormData ---
  const nombreCliente = String(formData.get("nombreCliente") ?? "").trim();
  const paxRaw = Number(formData.get("pax") ?? 0);
  const fechaHoraRaw = String(formData.get("fechaHora") ?? "").trim();
  const telefono = String(formData.get("telefono") ?? "").trim() || undefined;
  const email = String(formData.get("email") ?? "").trim() || undefined;
  const notas = String(formData.get("notas") ?? "").trim() || undefined;
  const mesaIdPreferida =
    String(formData.get("mesaIdPreferida") ?? "").trim() || undefined;

  // --- Validaciones de negocio ---
  if (!nombreCliente) {
    return { ok: false, error: "El nombre del cliente es requerido." };
  }
  if (!Number.isInteger(paxRaw) || paxRaw < 1) {
    return { ok: false, error: "La cantidad de personas debe ser un número mayor a 0." };
  }
  if (paxRaw > venue.maxCapacity) {
    return {
      ok: false,
      error: `El local tiene capacidad máxima de ${venue.maxCapacity} comensales. No se puede crear la reserva.`,
    };
  }
  if (!fechaHoraRaw) {
    return { ok: false, error: "La fecha y hora son requeridas." };
  }

  // El input datetime-local entrega "YYYY-MM-DDTHH:MM".
  // Interpretamos como hora Argentina (UTC-3, sin DST).
  const fechaHoraISO = `${fechaHoraRaw}:00.000-03:00`;
  if (Number.isNaN(new Date(fechaHoraISO).getTime())) {
    return { ok: false, error: "Formato de fecha/hora inválido." };
  }

  const result = await bookTable(prisma, {
    venueId: venue.id,
    localId: local.id,
    fechaHora: fechaHoraISO,
    pax: paxRaw,
    nombreCliente,
    telefono,
    email,
    notas,
    mesaIdPreferida,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/staff");
  const fechaParaListado = /^\d{4}-\d{2}-\d{2}$/.test(fechaHoraRaw.split("T")[0] ?? "")
    ? (fechaHoraRaw.split("T")[0] as string)
    : ymdHoyArgentina();
  redirect(`/staff?nueva=1&fecha=${encodeURIComponent(fechaParaListado)}`);
}
