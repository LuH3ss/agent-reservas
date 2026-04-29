"use client";

import type { EstadoReserva } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cancelarReserva, confirmarReserva, finalizarReserva } from "./actions";

type Props = {
  reservaId: string;
  estado: EstadoReserva;
};

export function ReservaAcciones({ reservaId, estado }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const puedeConfirmar = estado === "PENDIENTE";
  const puedeCancelar =
    estado === "PENDIENTE" || estado === "CONFIRMADA";
  const puedeFinalizar = estado === "CONFIRMADA";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={!puedeConfirmar || isPending}
        onClick={() =>
          startTransition(async () => {
            await confirmarReserva(reservaId);
            router.refresh();
          })
        }
        className="rounded-xl border border-cyan-400/40 bg-cyan-950/50 px-3 py-1.5 text-xs font-semibold text-cyan-100 shadow-[0_0_12px_-4px_rgba(34,211,238,0.35)] transition hover:bg-cyan-900/60 disabled:cursor-not-allowed disabled:opacity-35"
      >
        Confirmar
      </button>
      <button
        type="button"
        disabled={!puedeCancelar || isPending}
        onClick={() =>
          startTransition(async () => {
            await cancelarReserva(reservaId);
            router.refresh();
          })
        }
        className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-100 shadow-[0_0_12px_-4px_rgba(244,63,94,0.3)] transition hover:bg-rose-900/55 disabled:cursor-not-allowed disabled:opacity-35"
      >
        Cancelar
      </button>
      <button
        type="button"
        disabled={!puedeFinalizar || isPending}
        onClick={() =>
          startTransition(async () => {
            await finalizarReserva(reservaId);
            router.refresh();
          })
        }
        className="rounded-xl border border-violet-400/40 bg-violet-950/40 px-3 py-1.5 text-xs font-semibold text-violet-100 shadow-[0_0_12px_-4px_rgba(139,92,246,0.35)] transition hover:bg-violet-900/55 disabled:cursor-not-allowed disabled:opacity-35"
      >
        Finalizar
      </button>
    </div>
  );
}
