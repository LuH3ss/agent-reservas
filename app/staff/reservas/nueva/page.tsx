import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";
import { NuevaReservaForm } from "./nueva-reserva-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nueva Reserva · Staff",
  description: "Carga manual de una reserva desde el panel de staff.",
};

export default async function NuevaReservaPage() {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const venue = await getCurrentStaffVenue();
  const local = await prisma.local.findFirst({
    where: { nombre: venue.name },
    select: { id: true },
  });

  const mesas = local
    ? await prisma.mesa.findMany({
        where: { localId: local.id, activa: true },
        select: { id: true, numero: true, capacidad: true },
        orderBy: { capacidad: "asc" },
      })
    : [];

  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* Fondo decorativo */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,rgba(34,211,238,0.1),transparent_50%),radial-gradient(ellipse_80%_50%_at_100%_40%,rgba(139,92,246,0.12),transparent_45%),radial-gradient(ellipse_60%_40%_at_0%_85%,rgba(236,72,153,0.07),transparent_40%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.055] [background-image:linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:48px_48px]"
        aria-hidden
      />

      <section className="relative z-10 mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Header */}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-[family-name:var(--font-space-grotesk)] text-xs font-semibold uppercase tracking-[0.35em] text-cyan-400/90">
              Staff · Nueva Reserva
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tracking-tight text-white">
              Carga{" "}
              <span className="bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent">
                manual
              </span>
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Completá los datos para registrar una reserva directamente.{" "}
              <span className="font-medium text-zinc-300">{venue.name}</span>{" "}
              · capacidad máx.{" "}
              <span className="font-medium text-zinc-300">{venue.maxCapacity}</span> personas.
            </p>
          </div>

          <div className="flex gap-2">
            <Link
              href="/staff"
              className="inline-flex items-center rounded-2xl border border-cyan-400/30 bg-cyan-950/25 px-4 py-2 text-sm text-cyan-100 transition hover:border-cyan-300/50 hover:bg-cyan-900/35"
            >
              ← Volver a reservas
            </Link>
          </div>
        </header>

        {/* Formulario */}
        <div className="animate-neon-border rounded-3xl border border-cyan-400/35 bg-zinc-950/75 p-6 shadow-[0_0_50px_-12px_rgba(34,211,238,0.3)] backdrop-blur-xl sm:p-8">
          {!local ? (
            <p className="rounded-xl border border-amber-400/40 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
              No se encontró un local activo. Verificá que el seed esté ejecutado.
            </p>
          ) : (
            <NuevaReservaForm mesas={mesas} maxCapacity={venue.maxCapacity} />
          )}
        </div>
      </section>
    </main>
  );
}
