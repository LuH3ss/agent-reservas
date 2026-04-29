import type { CategoriaProducto, Product } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentStaffVenue } from "@/lib/current-venue";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";
import { ProductSwitch } from "./product-switch";

export const dynamic = "force-dynamic";

const categoryLabels: Record<CategoriaProducto, string> = {
  BARRA: "Barra",
  COCINA: "Cocina",
};

function ProductRow({ product }: { product: Product }) {
  const agotado = !product.isAvailable;

  return (
    <li
      className={`flex items-center justify-between rounded-2xl border px-4 py-3 transition ${
        agotado
          ? "border-rose-500/35 bg-rose-950/25 opacity-65"
          : "border-cyan-500/25 bg-zinc-900/70"
      }`}
    >
      <div className="space-y-1">
        <p className="font-medium text-zinc-100">{product.name}</p>
        {agotado ? (
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.55)]">
            SIN STOCK
          </p>
        ) : (
          <p className="text-xs text-cyan-200/85">Disponible</p>
        )}
      </div>
      <ProductSwitch productId={product.id} isAvailable={product.isAvailable} />
    </li>
  );
}

export default async function InventarioPage() {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }
  const venue = await getCurrentStaffVenue();

  const products = await prisma.product.findMany({
    where: { venueId: venue.id },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const groups: Record<CategoriaProducto, Product[]> = {
    BARRA: [],
    COCINA: [],
  };

  for (const product of products) {
    groups[product.category].push(product);
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="t-deco-bg pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:48px_48px]"
        aria-hidden
      />

      <section className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="t-text-primary font-[family-name:var(--font-space-grotesk)] text-xs font-semibold uppercase tracking-[0.35em]">
              {venue.name} · Staff
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tracking-tight sm:text-4xl" style={{ color: "var(--t-fg)" }}>
              Inventario en vivo
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Activá o pausá productos por categoría. Los agotados se reflejan
              en el Anfitrión IA. Local activo: {venue.name}.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/staff/configuracion"
              className="inline-flex items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-950/25 px-4 py-2.5 text-sm font-medium text-cyan-100 transition hover:border-cyan-300/55 hover:bg-cyan-900/40 hover:text-white"
            >
              Configuracion
            </Link>
            <Link
              href="/staff"
              className="inline-flex items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-cyan-500/35 hover:bg-cyan-950/30 hover:text-white"
            >
              Ver reservas
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-2xl border border-violet-400/35 bg-violet-950/25 px-4 py-2.5 text-sm font-medium text-violet-100 transition hover:border-violet-300/55 hover:bg-violet-900/40 hover:text-white"
            >
              Volver al inicio
            </Link>
          </div>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {(["BARRA", "COCINA"] as const).map((category) => (
            <section
              key={category}
              className="animate-theme-border t-surface t-border-primary t-glow rounded-3xl border p-5 backdrop-blur-xl"
            >
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold" style={{ color: "var(--t-fg)" }}>
                {categoryLabels[category]}
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                {groups[category].length} producto
                {groups[category].length === 1 ? "" : "s"}
              </p>
              {groups[category].length === 0 ? (
                <p className="mt-5 rounded-2xl border border-dashed border-white/15 px-4 py-6 text-center text-sm text-zinc-500">
                  Sin productos cargados.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {groups[category].map((product) => (
                    <ProductRow key={product.id} product={product} />
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </section>
    </main>
  );
}
