import type { EstadoReserva } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  boundsDiaCalendarioART,
  parsearFechaQuery,
  ymdHoyArgentina,
} from "@/lib/fecha-dia-argentina";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";
import { FiltroFechaReservas } from "./filtro-fecha-reservas";
import { StaffGenerativeOpsPanel } from "./generative-ops-panel";
import { ReservaAcciones } from "./reserva-acciones";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Staff · Reservas",
  description: "Panel de reservas recientes — Neón Sur",
};

// Formato explícito dd/mm/aaaa hh:mm — estándar latinoamericano.
const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Argentina/Buenos_Aires",
});

// Sólo hora
const hourFormatter = new Intl.DateTimeFormat("es-AR", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Argentina/Buenos_Aires",
});

const hourOnlyFormatter = new Intl.DateTimeFormat("es-AR", {
  hour: "2-digit",
  hour12: false,
  timeZone: "America/Argentina/Buenos_Aires",
});

function EstadoBadge({ estado }: { estado: EstadoReserva }) {
  const styles: Record<EstadoReserva, { label: string; className: string }> = {
    PENDIENTE: {
      label: "Pendiente",
      className:
        "border-amber-400/45 bg-amber-950/50 text-amber-200 shadow-[0_0_12px_-4px_rgba(251,191,36,0.45)]",
    },
    CONFIRMADA: {
      label: "Confirmada",
      className:
        "border-cyan-400/45 bg-cyan-950/40 text-cyan-100 shadow-[0_0_12px_-4px_rgba(34,211,238,0.4)]",
    },
    CANCELADA: {
      label: "Cancelada",
      className:
        "border-rose-500/45 bg-rose-950/45 text-rose-200 shadow-[0_0_12px_-4px_rgba(244,63,94,0.35)]",
    },
    COMPLETADA: {
      label: "Completada",
      className:
        "border-violet-400/40 bg-violet-950/40 text-violet-100 shadow-[0_0_12px_-4px_rgba(139,92,246,0.35)]",
    },
  };
  const s = styles[estado];
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${s.className}`}
    >
      {s.label}
    </span>
  );
}

type PageProps = {
  searchParams?: Promise<{ fecha?: string; nueva?: string }>;
};

export default async function StaffPage({ searchParams }: PageProps) {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const hoyArgentina = ymdHoyArgentina();
  const venue = await getCurrentStaffVenue();

  const sp: { fecha?: string; nueva?: string } = await (searchParams ??
    Promise.resolve({} as { fecha?: string; nueva?: string }));
  const reservaRecienCreada = sp.nueva === "1";
  const fechaFiltro = parsearFechaQuery(sp.fecha) ?? hoyArgentina;
  const { desde, hastaExclusivo } = boundsDiaCalendarioART(fechaFiltro);
  const { desde: desdeHoy, hastaExclusivo: hastaHoy } =
    boundsDiaCalendarioART(hoyArgentina);

  // Correr queries en paralelo para mejor performance
  const now = new Date();
  const next4h = new Date(now.getTime() + 4 * 60 * 60 * 1000);

  const [reservas, statsHoy, proximas, reservasProximas4h, stockCero, conflictoInventario] =
    await Promise.all([
    // Tabla filtrada (por fecha seleccionada)
    prisma.booking.findMany({
      where: {
        venueId: venue.id,
        fechaHora: { gte: desde, lt: hastaExclusivo },
      },
      orderBy: { fechaHora: "asc" },
      take: 200,
    }),

    // Estadísticas de HOY (ignorar filtro de fecha del usuario)
    prisma.booking.aggregate({
      where: {
        venueId: venue.id,
        fechaHora: { gte: desdeHoy, lt: hastaHoy },
        estado: { notIn: ["CANCELADA", "COMPLETADA"] },
      },
      _sum: { pax: true },
      _count: true,
    }),

    // Próximas 3 reservas a partir de ahora
    prisma.booking.findMany({
      where: {
        venueId: venue.id,
        fechaHora: { gte: new Date() },
        estado: { notIn: ["CANCELADA", "COMPLETADA"] },
      },
      orderBy: { fechaHora: "asc" },
      take: 3,
      select: {
        id: true,
        nombreCliente: true,
        fechaHora: true,
        pax: true,
        estado: true,
      },
    }),

    prisma.booking.findMany({
      where: {
        venueId: venue.id,
        fechaHora: { gte: now, lt: next4h },
        estado: { notIn: ["CANCELADA", "COMPLETADA"] },
      },
      select: { id: true, nombreCliente: true, fechaHora: true, pax: true },
    }),

    prisma.inventario.findMany({
      where: { local: { nombre: venue.name }, stock: { lte: 0 }, activo: true },
      select: { nombre: true },
      take: 8,
    }),

    prisma.booking.findFirst({
      where: {
        venueId: venue.id,
        fechaHora: { gte: now, lt: next4h },
        estado: { notIn: ["CANCELADA", "COMPLETADA"] },
      },
      orderBy: { fechaHora: "asc" },
      select: { id: true, nombreCliente: true },
    }),
  ]);

  const comensalesHoy = statsHoy._sum.pax ?? 0;
  const reservasActivasHoy = statsHoy._count;
  const pctOcupacion = Math.min(
    100,
    venue.maxCapacity > 0
      ? Math.round((comensalesHoy / venue.maxCapacity) * 100)
      : 0,
  );
  const pax4h = reservasProximas4h.reduce((acc, r) => acc + r.pax, 0);
  const pctOcupacion4h = Math.min(
    100,
    venue.maxCapacity > 0 ? Math.round((pax4h / venue.maxCapacity) * 100) : 0,
  );
  const heatmapBuckets = Array.from({ length: 4 }, (_, idx) => {
    const bucketHour = new Date(now.getTime() + idx * 60 * 60 * 1000);
    const bucketEnd = new Date(bucketHour.getTime() + 60 * 60 * 1000);
    const pax = reservasProximas4h
      .filter((r) => r.fechaHora >= bucketHour && r.fechaHora < bucketEnd)
      .reduce((acc, r) => acc + r.pax, 0);
    const occupancyPct =
      venue.maxCapacity > 0 ? Math.min(100, Math.round((pax / venue.maxCapacity) * 100)) : 0;
    return { hour: `${hourOnlyFormatter.format(bucketHour)}h`, pax, occupancyPct };
  });

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="t-deco-bg pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:48px_48px]"
        aria-hidden
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        {/* ── Header ── */}
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="t-text-primary font-[family-name:var(--font-space-grotesk)] text-xs font-semibold uppercase tracking-[0.35em]">
              {venue.name} · Staff
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tracking-tight sm:text-4xl" style={{ color: "var(--t-fg)" }}>
              Reservas{" "}
              <span className="t-text-primary">recientes</span>
            </h1>
            <p className="mt-2 max-w-lg text-sm text-zinc-400">
              Por defecto se muestra el día de hoy (Argentina). Elegí otra fecha
              para filtrar. Local:{" "}
              <code className="rounded bg-white/5 px-1.5 py-0.5 text-xs text-zinc-300">
                {venue.name}
              </code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/staff/reservas/nueva"
              className="inline-flex w-fit items-center justify-center rounded-2xl border border-fuchsia-400/40 bg-fuchsia-950/30 px-4 py-2.5 text-sm font-semibold text-fuchsia-100 transition hover:border-fuchsia-300/60 hover:bg-fuchsia-900/45 hover:text-white"
            >
              + Nueva reserva
            </Link>
            <Link
              href="/staff/inventario"
              className="inline-flex w-fit items-center justify-center rounded-2xl border border-violet-400/35 bg-violet-950/25 px-4 py-2.5 text-sm font-medium text-violet-100 transition hover:border-violet-300/55 hover:bg-violet-900/40 hover:text-white"
            >
              Inventario
            </Link>
            <Link
              href="/staff/configuracion"
              className="inline-flex w-fit items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-950/25 px-4 py-2.5 text-sm font-medium text-cyan-100 transition hover:border-cyan-300/55 hover:bg-cyan-900/40 hover:text-white"
            >
              Configuración
            </Link>
            <Link
              href="/"
              className="inline-flex w-fit items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-cyan-500/35 hover:bg-cyan-950/30 hover:text-white"
            >
              Inicio
            </Link>
          </div>
        </header>

        {/* ── Banner de reserva reciente ── */}
        {reservaRecienCreada && (
          <div
            role="status"
            className="mb-5 flex items-center gap-3 rounded-2xl border border-cyan-400/40 bg-cyan-950/40 px-5 py-3 text-sm text-cyan-100 shadow-[0_0_20px_-6px_rgba(34,211,238,0.35)]"
          >
            <span className="text-cyan-400">✓</span>
            <span>
              Reserva creada correctamente. Aparece en el listado a
              continuación.
            </span>
          </div>
        )}

        {/* ── Kill switch — alerta cuando el local está pausado ── */}
        {!venue.isAcceptingBookings && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-3 rounded-2xl border border-rose-500/45 bg-rose-950/40 px-5 py-3 text-sm text-rose-100 shadow-[0_0_20px_-6px_rgba(244,63,94,0.35)]"
          >
            <span className="text-rose-400">⏸</span>
            <span>
              El local está{" "}
              <strong className="text-rose-200">pausado</strong> — el Agente IA
              informa que no se aceptan reservas. Activalo en{" "}
              <Link
                href="/staff/configuracion"
                className="underline underline-offset-2"
              >
                Configuración
              </Link>
              .
            </span>
          </div>
        )}

        {/* ── Dashboard de ocupación — Estado Actual ── */}
        <StaffGenerativeOpsPanel
          venueId={venue.id}
          venueName={venue.name}
          occupancyPct4h={pctOcupacion4h}
          maxCapacity={venue.maxCapacity}
          heatmap={heatmapBuckets}
          zeroStockItems={stockCero.map((s) => s.nombre)}
          conflictBooking={conflictoInventario ?? undefined}
        />

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          {/* Card 1: Comensales hoy */}
          <div className="t-surface t-border-primary flex flex-col justify-between rounded-2xl border px-5 py-4 shadow-[0_0_30px_-10px_var(--t-primary-glow)] backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Comensales hoy
            </p>
            <div>
              <p className="mt-3 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tabular-nums" style={{ color: "var(--t-fg)" }}>
                {comensalesHoy}
                <span className="ml-1 text-base font-normal t-text-muted">
                  / {venue.maxCapacity}
                </span>
              </p>
              {/* Barra de progreso */}
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full" style={{ background: "rgba(128,128,128,0.18)" }}>
                <div
                  className="t-btn-gradient h-full rounded-full transition-all"
                  style={{ width: `${pctOcupacion}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs tabular-nums text-zinc-500">
                {pctOcupacion}% de capacidad ocupada
              </p>
            </div>
          </div>

          {/* Card 2: Reservas activas */}
          <div className="t-surface flex flex-col justify-between rounded-2xl border px-5 py-4 backdrop-blur-sm" style={{ borderColor: "var(--t-secondary-border)" }}>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Reservas activas hoy
            </p>
            <div>
              <p className="mt-3 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tabular-nums" style={{ color: "var(--t-fg)" }}>
                {reservasActivasHoy}
              </p>
              <p className="mt-1.5 text-xs text-zinc-500">
                {reservasActivasHoy === 0
                  ? "Sin reservas activas para hoy"
                  : reservasActivasHoy === 1
                    ? "reserva pendiente o confirmada"
                    : "reservas pendientes o confirmadas"}
              </p>
            </div>
          </div>

          {/* Card 3: Estado del local */}
          <div
            className={[
              "flex flex-col justify-between rounded-2xl border px-5 py-4 backdrop-blur-sm",
              venue.isAcceptingBookings
                ? "border-emerald-400/25 bg-zinc-950/70 shadow-[0_0_30px_-10px_rgba(52,211,153,0.2)]"
                : "border-rose-500/35 bg-rose-950/20 shadow-[0_0_30px_-10px_rgba(244,63,94,0.2)]",
            ].join(" ")}
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Estado del local
            </p>
            <div>
              <p
                className={[
                  "mt-3 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold",
                  venue.isAcceptingBookings
                    ? "text-emerald-300"
                    : "text-rose-300",
                ].join(" ")}
              >
                {venue.isAcceptingBookings ? "Activo" : "Pausado"}
              </p>
              <p className="mt-1.5 text-xs text-zinc-500">
                {venue.isAcceptingBookings
                  ? "El Agente IA acepta nuevas reservas"
                  : "El Agente IA no acepta nuevas reservas"}
              </p>
              <Link
                href="/staff/configuracion"
                className="mt-3 inline-block text-xs text-zinc-400 underline underline-offset-2 transition hover:text-zinc-200"
              >
                {venue.isAcceptingBookings ? "Pausar →" : "Activar →"}
              </Link>
            </div>
          </div>
        </section>

        {/* ── Próximas 3 reservas ── */}
        {proximas.length > 0 && (
          <section className="mb-6 rounded-2xl border border-white/10 bg-zinc-950/60 backdrop-blur-sm">
            <div className="border-b border-white/10 px-5 py-3">
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-sm font-semibold text-white">
                Próximas llegadas
              </h2>
            </div>
            <ul className="divide-y divide-white/5">
              {proximas.map((r, i) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-4 px-5 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-xs font-bold text-zinc-400">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-zinc-100">
                        {r.nombreCliente}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {r.pax} persona{r.pax !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums text-sm font-semibold text-cyan-300">
                      {hourFormatter.format(r.fechaHora)}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {new Intl.DateTimeFormat("es-AR", {
                        day: "2-digit",
                        month: "2-digit",
                        timeZone: "America/Argentina/Buenos_Aires",
                      }).format(r.fechaHora)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Tabla de reservas filtradas ── */}
        <section className="animate-theme-border t-surface t-border-primary t-glow rounded-3xl border backdrop-blur-xl">
          <div className="border-b border-white/10 px-5 py-4 sm:px-6">
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
              Listado
            </h2>
            <p className="text-xs text-zinc-500">
              {reservas.length === 0
                ? "Sin reservas para este día"
                : `${reservas.length} reserva${reservas.length === 1 ? "" : "s"} ese día`}
            </p>
          </div>

          <div className="border-b border-white/10 px-5 py-4 sm:px-6">
            <FiltroFechaReservas
              fechaValue={fechaFiltro}
              hoyValue={hoyArgentina}
            />
          </div>

          {reservas.length === 0 ? (
            <div className="px-5 py-16 text-center sm:px-6">
              <p className="text-zinc-400">
                No hay reservas para el día seleccionado (
                {dateFormatter.format(desde)}). Probá otra fecha o revisá que
                haya turnos cargados.
              </p>
            </div>
          ) : (
            <div className="neon-scrollbar overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-zinc-500">
                    <th className="px-5 py-3 font-medium sm:px-6">Nombre</th>
                    <th className="px-5 py-3 font-medium sm:px-6">Fecha</th>
                    <th className="px-5 py-3 font-medium sm:px-6">Personas</th>
                    <th className="px-5 py-3 font-medium sm:px-6">Estado</th>
                    <th className="px-5 py-3 font-medium sm:px-6">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {reservas.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-white/5 transition hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-4 font-medium text-zinc-100 sm:px-6">
                        {r.nombreCliente}
                      </td>
                      <td className="px-5 py-4 tabular-nums text-zinc-300 sm:px-6">
                        {dateFormatter.format(r.fechaHora)}
                      </td>
                      <td className="px-5 py-4 tabular-nums text-zinc-300 sm:px-6">
                        {r.pax}
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <EstadoBadge estado={r.estado} />
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <ReservaAcciones reservaId={r.id} estado={r.estado} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
