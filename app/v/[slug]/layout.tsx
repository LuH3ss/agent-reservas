import type { ReactNode } from "react";
import { getVenueBySlug } from "@/lib/current-venue";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

export default async function VenueLayout({ children, params }: LayoutProps) {
  const { slug } = await params;
  const venue = await getVenueBySlug(slug);

  // Mapea el valor del campo a la clase CSS (lowercase)
  const themeAttr = (venue?.theme ?? "NEON").toLowerCase();

  return <div data-theme={themeAttr}>{children}</div>;
}
