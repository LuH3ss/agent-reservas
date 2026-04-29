"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { ymdADdMmAaaa } from "@/lib/fecha-dia-argentina";

type Props = {
  fechaValue: string;
  hoyValue: string;
};

export function FiltroFechaReservas({ fechaValue, hoyValue }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <label
        htmlFor="filtro-fecha-reservas"
        className="font-[family-name:var(--font-space-grotesk)] text-sm font-medium text-zinc-300"
      >
        Ver reservas del día
      </label>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          {/* Etiqueta legible en dd/mm/aaaa */}
          <span className="min-w-[110px] rounded-xl border border-cyan-500/35 bg-zinc-950/90 px-3 py-2 text-sm tabular-nums text-zinc-100 shadow-[0_0_16px_-6px_rgba(34,211,238,0.25)]">
            {ymdADdMmAaaa(fechaValue)}
          </span>
          {/* Picker nativo — ícono de calendario para cambiar fecha */}
          <input
            id="filtro-fecha-reservas"
            type="date"
            value={fechaValue}
            disabled={isPending}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) return;
              startTransition(() => {
                router.replace(`${pathname}?fecha=${encodeURIComponent(v)}`);
              });
            }}
            title="Cambiar fecha"
            className="h-9 w-9 cursor-pointer rounded-xl border border-cyan-500/35 bg-zinc-950/90 p-1 text-transparent shadow-[0_0_16px_-6px_rgba(34,211,238,0.25)] focus:outline-none focus:ring-2 focus:ring-cyan-500/25 disabled:opacity-50 [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-70 [&::-webkit-calendar-picker-indicator]:invert"
            aria-label="Cambiar fecha"
          />
        </div>
        <button
          type="button"
          disabled={isPending || fechaValue === hoyValue}
          onClick={() =>
            startTransition(() => {
              router.replace(`${pathname}?fecha=${encodeURIComponent(hoyValue)}`);
            })
          }
          className="rounded-xl border border-violet-400/35 bg-violet-950/35 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-violet-100 transition hover:bg-violet-900/45 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Ver Hoy
        </button>
        {isPending ? (
          <span className="text-xs text-zinc-500">Actualizando…</span>
        ) : null}
      </div>
    </div>
  );
}
