"use client";

import { useOptimistic, useTransition } from "react";
import { toggleAcceptingBookings } from "./toggle-booking-status";

type Props = { isAcceptingBookings: boolean };

export function BookingStatusToggle({ isAcceptingBookings }: Props) {
  const [optimistic, setOptimistic] = useOptimistic(isAcceptingBookings);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    const next = !optimistic;
    startTransition(async () => {
      setOptimistic(next);
      await toggleAcceptingBookings(next);
    });
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-zinc-100">
          Recepción de reservas
        </p>
        <p className="mt-0.5 text-xs text-zinc-500">
          {optimistic
            ? "El local está activo — el Agente IA acepta nuevas reservas."
            : "Local pausado — el Agente IA informa que no hay turnos disponibles."}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {/* Switch visual */}
        <button
          type="button"
          role="switch"
          aria-checked={optimistic}
          disabled={isPending}
          onClick={handleToggle}
          className={[
            "relative inline-flex h-7 w-14 items-center rounded-full border transition-all duration-200",
            optimistic
              ? "border-emerald-400/60 bg-emerald-900/45 shadow-[0_0_16px_-4px_rgba(52,211,153,0.55)]"
              : "border-rose-500/50 bg-rose-950/45 shadow-[0_0_16px_-6px_rgba(244,63,94,0.45)]",
            "disabled:cursor-not-allowed disabled:opacity-55",
          ].join(" ")}
        >
          <span
            className={[
              "inline-block h-5 w-5 transform rounded-full border transition-transform duration-200",
              optimistic
                ? "translate-x-7 border-emerald-300/70 bg-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.8)]"
                : "translate-x-1 border-rose-300/70 bg-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.8)]",
            ].join(" ")}
          />
          <span className="sr-only">
            {optimistic ? "Pausar reservas" : "Activar reservas"}
          </span>
        </button>

        {/* Badge de estado */}
        <span
          className={[
            "rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest",
            optimistic
              ? "border-emerald-400/40 bg-emerald-950/40 text-emerald-300"
              : "border-rose-500/40 bg-rose-950/40 text-rose-300",
          ].join(" ")}
        >
          {optimistic ? "Activo" : "Pausado"}
        </span>
      </div>
    </div>
  );
}
