"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";

/**
 * Activa o pausa la recepción de reservas (kill switch).
 * Es una mutación independiente del formulario de configuración general.
 */
export async function toggleAcceptingBookings(nextValue: boolean) {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();

  await prisma.venue.update({
    where: { id: venue.id },
    data: { isAcceptingBookings: nextValue },
  });

  revalidatePath("/staff/configuracion");
  revalidatePath("/staff");
  // También revalida el layout del chat público para que el agente tome el cambio
  revalidatePath(`/v/${venue.slug}`, "layout");
}
