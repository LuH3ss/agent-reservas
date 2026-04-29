/** Duración estándar de una ocupación de mesa, en milisegundos (~2 h). */
export const SLOT_MS = 120 * 60 * 1000;

// ---------------------------------------------------------------------------
// Tipos de dominio
// ---------------------------------------------------------------------------

export type MesaCandidata = {
  id: string;
  numero: string;
  capacidad: number;
};

export type ReservaExistente = {
  mesaId: string;
  fechaHora: Date;
};

export type DisponibilidadOk = {
  ok: true;
  localId: string;
  partySize: number;
  fechaHora: string;
  slotFin: string;
  mesasDisponibles: MesaCandidata[];
  totalDisponibles: number;
  mensaje?: string;
};

export type DisponibilidadResult =
  | { ok: false; error: string }
  | DisponibilidadOk;

// ---------------------------------------------------------------------------
// Lógica pura (sin dependencias de infraestructura)
// ---------------------------------------------------------------------------

function rangesOverlap(a0: Date, a1: Date, b0: Date, b1: Date): boolean {
  return a0 < b1 && b0 < a1;
}

/**
 * Filtra las mesas candidatas eliminando las que solapan con alguna reserva existente.
 * Pura: no toca la base de datos.
 */
export function filtrarMesasDisponibles(
  mesas: MesaCandidata[],
  reservas: ReservaExistente[],
  requestedStart: Date,
): MesaCandidata[] {
  const requestedEnd = new Date(requestedStart.getTime() + SLOT_MS);
  const ocupadas = new Set<string>();

  for (const r of reservas) {
    const r1 = new Date(r.fechaHora.getTime() + SLOT_MS);
    if (rangesOverlap(requestedStart, requestedEnd, r.fechaHora, r1)) {
      ocupadas.add(r.mesaId);
    }
  }

  return mesas.filter((m) => !ocupadas.has(m.id));
}

/**
 * Construye el resultado de disponibilidad a partir de mesas elegibles y reservas del día.
 * Pura: recibe los datos ya cargados desde la capa de infraestructura.
 */
export function calcularDisponibilidad(
  localId: string,
  partySize: number,
  requestedStart: Date,
  mesasElegibles: MesaCandidata[],
  reservasDelDia: ReservaExistente[],
): DisponibilidadResult {
  const slotFin = new Date(requestedStart.getTime() + SLOT_MS).toISOString();

  if (mesasElegibles.length === 0) {
    return {
      ok: true,
      localId,
      partySize,
      fechaHora: requestedStart.toISOString(),
      slotFin,
      mesasDisponibles: [],
      totalDisponibles: 0,
      mensaje: "No hay mesas con capacidad suficiente para ese grupo en este local.",
    };
  }

  const mesasDisponibles = filtrarMesasDisponibles(
    mesasElegibles,
    reservasDelDia,
    requestedStart,
  );

  return {
    ok: true,
    localId,
    partySize,
    fechaHora: requestedStart.toISOString(),
    slotFin,
    mesasDisponibles,
    totalDisponibles: mesasDisponibles.length,
  };
}
