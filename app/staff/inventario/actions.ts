"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";

async function assertStaffSession() {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }
}

export async function obtenerProductosAgotados() {
  await assertStaffSession();
  const venue = await getCurrentStaffVenue();
  return prisma.product.findMany({
    where: { venueId: venue.id, isAvailable: false },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
}

export async function cambiarDisponibilidadProducto(
  productId: string,
  isAvailable: boolean,
) {
  await assertStaffSession();
  const venue = await getCurrentStaffVenue();

  await prisma.product.updateMany({
    where: { id: productId, venueId: venue.id },
    data: { isAvailable },
  });

  revalidatePath("/staff/inventario");
}
