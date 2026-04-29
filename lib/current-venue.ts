import { prisma } from "@/lib/prisma";

export const DEFAULT_VENUE_SLUG = process.env.DEFAULT_VENUE_SLUG ?? "bar-neon";

export async function getVenueBySlug(slug: string) {
  return prisma.venue.findUnique({ where: { slug } });
}

export async function getCurrentStaffVenue() {
  const venue = await getVenueBySlug(DEFAULT_VENUE_SLUG);
  if (!venue) {
    throw new Error(
      `No existe un venue con slug "${DEFAULT_VENUE_SLUG}". Configuralo en DEFAULT_VENUE_SLUG o cargalo en seed.`,
    );
  }
  return venue;
}
