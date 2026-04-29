/** Calendario del local: America/Argentina/Buenos_Aires (sin DST). */

/** Convierte "YYYY-MM-DD" → "DD/MM/AAAA" para mostrar en UI. */
export function ymdADdMmAaaa(ymd: string): string {
  const [y, m, d] = ymd.split("-");
  return `${d}/${m}/${y}`;
}

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

export function ymdHoyArgentina(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  const d = parts.find((p) => p.type === "day")!.value;
  return `${y}-${m}-${d}`;
}

/** Devuelve `YYYY-MM-DD` válido o `null`. */
export function parsearFechaQuery(raw: string | undefined): string | null {
  if (!raw) return null;
  const m = raw.trim().match(YMD);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) {
    return null;
  }
  return `${m[1]}-${m[2]}-${m[3]}`;
}

/**
 * 00:00 y fin (exclusivo) del día calendario en AR (UTC-3): 00:00 ART = 03:00 UTC.
 */
export function boundsDiaCalendarioART(ymd: string): {
  desde: Date;
  hastaExclusivo: Date;
} {
  const [y, mo, d] = ymd.split("-").map(Number);
  const desde = new Date(Date.UTC(y, mo - 1, d, 3, 0, 0, 0));
  const hastaExclusivo = new Date(Date.UTC(y, mo - 1, d + 1, 3, 0, 0, 0));
  return { desde, hastaExclusivo };
}
