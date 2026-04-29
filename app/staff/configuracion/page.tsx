import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { hasValidStaffSession } from "@/lib/staff-auth";
import { VenueConfigForm } from "@/src/modules/venue/components/venue-config-form";

export const dynamic = "force-dynamic";

export default async function StaffConfiguracionPage() {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="t-deco-bg pointer-events-none absolute inset-0" aria-hidden />
      <section className="relative z-10 mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="t-text-primary font-[family-name:var(--font-space-grotesk)] text-xs font-semibold uppercase tracking-[0.35em]">
              Staff · Configuracion
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold" style={{ color: "var(--t-fg)" }}>
              {venue.name}
            </h1>
          </div>
          <div className="flex gap-2">
            <Link
              href="/staff"
              className="rounded-2xl border border-cyan-400/30 bg-cyan-950/25 px-4 py-2 text-sm text-cyan-100"
            >
              Reservas
            </Link>
            <Link
              href="/staff/inventario"
              className="rounded-2xl border border-violet-400/30 bg-violet-950/25 px-4 py-2 text-sm text-violet-100"
            >
              Inventario
            </Link>
          </div>
        </header>

        <VenueConfigForm venue={venue} />
      </section>
    </main>
  );
}
