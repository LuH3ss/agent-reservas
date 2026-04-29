"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cambiarDisponibilidadProducto } from "./actions";

type Props = {
  productId: string;
  isAvailable: boolean;
};

export function ProductSwitch({ productId, isAvailable }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isAvailable}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await cambiarDisponibilidadProducto(productId, !isAvailable);
          router.refresh();
        })
      }
      className={`group relative inline-flex h-7 w-14 items-center rounded-full border transition ${
        isAvailable
          ? "border-cyan-400/60 bg-cyan-900/45 shadow-[0_0_16px_-4px_rgba(34,211,238,0.55)]"
          : "border-rose-500/50 bg-rose-950/45 shadow-[0_0_16px_-6px_rgba(244,63,94,0.45)]"
      } disabled:cursor-not-allowed disabled:opacity-55`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full border transition ${
          isAvailable
            ? "translate-x-7 border-cyan-300/70 bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.8)]"
            : "translate-x-1 border-rose-300/70 bg-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.8)]"
        }`}
      />
      <span className="sr-only">
        {isAvailable ? "Marcar sin stock" : "Marcar disponible"}
      </span>
    </button>
  );
}
