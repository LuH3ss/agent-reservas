"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";

const VALID_THEMES = ["NEON", "PARRILLA", "CAFE"] as const;
type VenueTheme = (typeof VALID_THEMES)[number];

export async function actualizarConfiguracionVenue(formData: FormData) {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const promptVibe = String(formData.get("promptVibe") ?? "").trim();
  const maxCapacity = Number(formData.get("maxCapacity") ?? 0);
  const tableCount = Number(formData.get("tableCount") ?? 0);
  const description = String(formData.get("description") ?? "").trim();
  const direccion = String(formData.get("direccion") ?? "").trim();
  const aperturaHora = String(formData.get("aperturaHora") ?? "").trim();
  const cierreHora = String(formData.get("cierreHora") ?? "").trim();
  const rawTheme = String(formData.get("theme") ?? "NEON")
    .trim()
    .toUpperCase();
  const theme: VenueTheme = (VALID_THEMES as readonly string[]).includes(
    rawTheme,
  )
    ? (rawTheme as VenueTheme)
    : "NEON";

  // Si el nombre cambió, sincronizar el Local asociado (lookup por nombre en route.ts)
  const newName = name || venue.name;
  if (newName !== venue.name) {
    await prisma.local.updateMany({
      where: { nombre: venue.name },
      data: { nombre: newName },
    });
  }

  await prisma.venue.update({
    where: { id: venue.id },
    data: {
      name: newName,
      phone: phone || null,
      description: description || null,
      direccion: direccion || null,
      aperturaHora: aperturaHora || null,
      cierreHora: cierreHora || null,
      promptVibe:
        promptVibe || "Sos un anfitrion elegante, cercano y resolutivo.",
      maxCapacity: Number.isFinite(maxCapacity) ? Math.max(1, maxCapacity) : 40,
      tableCount: Number.isFinite(tableCount) ? Math.max(1, tableCount) : 10,
      theme,
    },
  });

  // Revalidar toda la app (el tema y el nombre afectan todas las rutas)
  revalidatePath("/", "layout");
  revalidatePath("/staff/configuracion");
  revalidatePath("/staff");
  revalidatePath(`/v/${venue.slug}`, "layout");
}
