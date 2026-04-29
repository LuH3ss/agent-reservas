"use client";

import { useActionState, useState } from "react";
import { ymdADdMmAaaa } from "@/lib/fecha-dia-argentina";
import { crearReservaManual, type FormState } from "./actions";

type Mesa = { id: string; numero: string; capacidad: number };

function fieldClass(base = "") {
  return `w-full rounded-xl border border-white/15 bg-zinc-950/80 px-3 py-2.5 text-sm text-zinc-100 outline-none ring-cyan-400/30 transition placeholder:text-zinc-600 focus:border-cyan-400/55 focus:ring-2 ${base}`;
}

function LabelText({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-medium text-zinc-300">{children}</span>;
}

// Devuelve "YYYY-MM-DD" de hoy (sin hora) para el min del date picker
function hoyYmd() {
  return new Date().toISOString().slice(0, 10);
}

type Props = {
  mesas: Mesa[];
  maxCapacity: number;
};

const initialState: FormState = null;

export function NuevaReservaForm({ mesas, maxCapacity }: Props) {
  const [state, formAction, isPending] = useActionState(
    crearReservaManual,
    initialState,
  );

  // Fecha y hora como estados separados para controlar el campo oculto
  const [fecha, setFecha] = useState(""); // YYYY-MM-DD
  const [hora, setHora] = useState("20:00"); // HH:MM

  // Valor que recibe el Server Action: "YYYY-MM-DDTHH:MM"
  const fechaHoraValue = fecha && hora ? `${fecha}T${hora}` : "";

  return (
    <form action={formAction} className="space-y-5">
      {/* Campo oculto que combina fecha + hora para el Server Action */}
      <input type="hidden" name="fechaHora" value={fechaHoraValue} />

      {/* Error banner */}
      {state && !state.ok && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-500/45 bg-rose-950/45 px-4 py-3 text-sm text-rose-200 shadow-[0_0_16px_-4px_rgba(244,63,94,0.3)]"
        >
          <span className="mt-0.5 shrink-0 text-rose-400">⚠</span>
          <span>{state.error}</span>
        </div>
      )}

      {/* Row 1: Nombre + Pax */}
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <label className="block space-y-2">
          <LabelText>Nombre del cliente *</LabelText>
          <input
            name="nombreCliente"
            type="text"
            required
            autoComplete="off"
            placeholder="Ej: María González"
            className={fieldClass()}
          />
        </label>
        <label className="block space-y-2">
          <LabelText>Personas *</LabelText>
          <input
            name="pax"
            type="number"
            required
            min={1}
            max={maxCapacity}
            defaultValue={2}
            className={fieldClass("tabular-nums")}
          />
        </label>
      </div>

      {/* Row 2: Fecha + Hora — separados para forzar formato dd/mm/aaaa */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Fecha */}
        <div className="space-y-2">
          <LabelText>Fecha *</LabelText>
          <div className="flex items-center gap-2">
            {/* Etiqueta legible dd/mm/aaaa */}
            <span className="min-w-[110px] rounded-xl border border-white/15 bg-zinc-950/80 px-3 py-2.5 text-sm tabular-nums text-zinc-100">
              {fecha ? ymdADdMmAaaa(fecha) : <span className="text-zinc-600">dd/mm/aaaa</span>}
            </span>
            {/* Picker nativo oculto detrás del ícono de calendario */}
            <input
              type="date"
              min={hoyYmd()}
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              required
              title="Elegir fecha"
              aria-label="Elegir fecha"
              className="h-9 w-9 cursor-pointer rounded-xl border border-white/15 bg-zinc-950/80 p-1 text-transparent [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 [&::-webkit-calendar-picker-indicator]:invert"
            />
          </div>
        </div>

        {/* Hora */}
        <label className="space-y-2">
          <LabelText>Hora *</LabelText>
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            required
            className={fieldClass("tabular-nums [color-scheme:dark]")}
          />
        </label>
      </div>
      <p className="mt-[-12px] text-xs text-zinc-500">
        Horario Argentina (UTC-3). Ej: 15/04/2026 a las 22:00.
      </p>

      {/* Row 3: Mesa preferida */}
      {mesas.length > 0 && (
        <label className="block space-y-2">
          <LabelText>Mesa preferida</LabelText>
          <select name="mesaIdPreferida" className={fieldClass()}>
            <option value="">— Asignar automáticamente —</option>
            {mesas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.numero} (cap. {m.capacidad})
              </option>
            ))}
          </select>
          <p className="text-xs text-zinc-500">
            Si la mesa está ocupada se asignará la siguiente disponible.
          </p>
        </label>
      )}

      {/* Row 4: Teléfono + Email */}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2">
          <LabelText>Teléfono</LabelText>
          <input
            name="telefono"
            type="tel"
            autoComplete="off"
            placeholder="+54 11 ..."
            className={fieldClass()}
          />
        </label>
        <label className="block space-y-2">
          <LabelText>Email</LabelText>
          <input
            name="email"
            type="email"
            autoComplete="off"
            placeholder="cliente@ejemplo.com"
            className={fieldClass()}
          />
        </label>
      </div>

      {/* Row 5: Notas */}
      <label className="block space-y-2">
        <LabelText>Notas / pedidos especiales</LabelText>
        <textarea
          name="notas"
          rows={3}
          placeholder="Alergias, ocasiones especiales, preferencia de ubicación..."
          className={fieldClass()}
        />
      </label>

      {/* Submit */}
      <div className="flex items-center gap-4 pt-1">
        <button
          type="submit"
          disabled={isPending || !fechaHoraValue}
          className="rounded-2xl bg-gradient-to-r from-cyan-500 via-violet-500 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_28px_-6px_rgba(139,92,246,0.55)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Creando reserva…" : "Crear reserva"}
        </button>
        <a
          href="/staff"
          className="text-sm text-zinc-400 underline underline-offset-4 transition hover:text-zinc-200"
        >
          Cancelar
        </a>
      </div>
    </form>
  );
}
