"use client";

import { useState } from "react";
import type { Venue } from "@prisma/client";
import { actualizarConfiguracionVenue } from "@/app/staff/configuracion/actions";
import { BookingStatusToggle } from "@/app/staff/configuracion/booking-status-toggle";

// ── Temas disponibles (sincronizado con globals.css) ────────────────────────
export const VENUE_THEMES = [
  {
    id: "NEON",
    name: "Neon",
    description: "Nocturno y futurista",
    palette: ["#030712", "#22d3ee", "#8b5cf6", "#d946ef", "#e8e8f0"],
    accent: "#22d3ee",
  },
  {
    id: "PARRILLA",
    name: "Parrilla",
    description: "Rústico y cálido",
    palette: ["#1c1109", "#f59e0b", "#ea580c", "#dc2626", "#f5e8d0"],
    accent: "#f59e0b",
  },
  {
    id: "CAFE",
    name: "Café",
    description: "Minimalista y claro",
    palette: ["#faf6f0", "#92400e", "#a16207", "#78350f", "#1c1917"],
    accent: "#92400e",
  },
] as const;

type ThemeId = (typeof VENUE_THEMES)[number]["id"];

// ── Helpers de UI ────────────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="mb-4 font-[family-name:var(--font-space-grotesk)] text-[11px] font-bold uppercase tracking-[0.25em]"
      style={{ color: "var(--t-primary, #22d3ee)" }}
    >
      {children}
    </p>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-sm" style={{ color: "var(--t-fg, #e8e8f0)", opacity: 0.75 }}>
      {children}
    </span>
  );
}

const inputClass =
  "w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0";

function ThemedInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`${inputClass} ${props.className ?? ""}`}
      style={{
        borderColor: "var(--t-border, rgba(255,255,255,0.15))",
        background: "rgba(0,0,0,0.35)",
        color: "var(--t-fg, #e8e8f0)",
        ...props.style,
      }}
    />
  );
}

function ThemedTextarea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  return (
    <textarea
      {...props}
      className={`${inputClass} ${props.className ?? ""}`}
      style={{
        borderColor: "var(--t-border, rgba(255,255,255,0.15))",
        background: "rgba(0,0,0,0.35)",
        color: "var(--t-fg, #e8e8f0)",
        ...props.style,
      }}
    />
  );
}

// ── Componente principal ─────────────────────────────────────────────────────

type Props = { venue: Venue };

export function VenueConfigForm({ venue }: Props) {
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(
    (venue.theme as ThemeId) ?? "NEON",
  );

  const themeAttr = selectedTheme.toLowerCase();

  return (
    // data-theme permite vista previa en tiempo real del tema seleccionado
    <div data-theme={themeAttr}>
      <form
        action={actualizarConfiguracionVenue}
        className="animate-theme-border space-y-8 rounded-3xl border p-6 backdrop-blur-xl"
        style={{
          borderColor: "var(--t-primary-border)",
          background: "var(--t-surface)",
          boxShadow: "0 0 50px -12px var(--t-primary-glow)",
        }}
      >
        <input type="hidden" name="theme" value={selectedTheme} />

        {/* ════════════════════════════════════════
            SECCIÓN 1 — Identidad
        ════════════════════════════════════════ */}
        <section>
          <SectionTitle>Identidad</SectionTitle>
          <div className="space-y-4">
            {/* Nombre (editable) y Slug (read-only) */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <FieldLabel>Nombre del local</FieldLabel>
                <ThemedInput
                  name="name"
                  defaultValue={venue.name}
                  required
                  placeholder="Nombre visible para los comensales"
                />
              </label>
              <div className="space-y-1.5">
                <FieldLabel>
                  Slug público{" "}
                  <span
                    className="ml-1 rounded px-1 py-0.5 text-[10px] uppercase tracking-wider"
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      color: "var(--t-fg-muted, #71717a)",
                    }}
                  >
                    solo lectura
                  </span>
                </FieldLabel>
                <div
                  className="flex items-center gap-1 rounded-xl border px-3 py-2.5 text-sm font-mono"
                  style={{
                    borderColor: "var(--t-border, rgba(255,255,255,0.08))",
                    background: "rgba(0,0,0,0.15)",
                    color: "var(--t-fg-muted, #71717a)",
                  }}
                >
                  /v/{venue.slug}
                </div>
              </div>
            </div>

            <label className="block space-y-1.5">
              <FieldLabel>Descripción del local</FieldLabel>
              <ThemedTextarea
                name="description"
                rows={2}
                defaultValue={venue.description ?? ""}
                placeholder="Breve descripción para los comensales…"
              />
            </label>

            <label className="block space-y-1.5">
              <FieldLabel>WhatsApp de contacto</FieldLabel>
              <ThemedInput
                name="phone"
                defaultValue={venue.phone ?? ""}
                placeholder="+54 11 ..."
              />
            </label>
          </div>
        </section>

        <hr style={{ borderColor: "var(--t-border, rgba(255,255,255,0.08))" }} />

        {/* ════════════════════════════════════════
            SECCIÓN 2 — Operación
        ════════════════════════════════════════ */}
        <section>
          <SectionTitle>Operación</SectionTitle>
          <div className="space-y-4">
            {/* Kill switch — acción independiente del form save */}
            <BookingStatusToggle
              isAcceptingBookings={venue.isAcceptingBookings}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <FieldLabel>Capacidad máxima (personas)</FieldLabel>
                <ThemedInput
                  name="maxCapacity"
                  type="number"
                  min={1}
                  defaultValue={venue.maxCapacity}
                />
              </label>
              <label className="block space-y-1.5">
                <FieldLabel>Número de mesas</FieldLabel>
                <ThemedInput
                  name="tableCount"
                  type="number"
                  min={1}
                  defaultValue={venue.tableCount}
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <FieldLabel>Dirección física</FieldLabel>
              <ThemedInput
                name="direccion"
                defaultValue={venue.direccion ?? ""}
                placeholder="Thames 1234, Palermo, CABA"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <FieldLabel>Hora de apertura</FieldLabel>
                <ThemedInput
                  name="aperturaHora"
                  type="time"
                  defaultValue={venue.aperturaHora ?? "18:00"}
                  className="tabular-nums [color-scheme:dark]"
                />
              </label>
              <label className="block space-y-1.5">
                <FieldLabel>Hora de cierre</FieldLabel>
                <ThemedInput
                  name="cierreHora"
                  type="time"
                  defaultValue={venue.cierreHora ?? "02:00"}
                  className="tabular-nums [color-scheme:dark]"
                />
              </label>
            </div>
          </div>
        </section>

        <hr style={{ borderColor: "var(--t-border, rgba(255,255,255,0.08))" }} />

        {/* ════════════════════════════════════════
            SECCIÓN 3 — Anfitrión IA
        ════════════════════════════════════════ */}
        <section>
          <SectionTitle>Anfitrión IA</SectionTitle>
          <label className="block space-y-1.5">
            <FieldLabel>Estilo y personalidad</FieldLabel>
            <ThemedTextarea
              name="promptVibe"
              rows={4}
              defaultValue={venue.promptVibe}
              placeholder="Sos un anfitrion elegante, cercano y resolutivo."
              style={{
                borderColor: "var(--t-secondary-border, rgba(139,92,246,0.35))",
                boxShadow:
                  "0 0 20px -8px var(--t-secondary-glow, rgba(139,92,246,0.3))",
              }}
            />
            <p
              className="text-xs"
              style={{ color: "var(--t-fg-muted, #71717a)" }}
            >
              Define el tono del Agente. Se inyecta al inicio del prompt del
              sistema.
            </p>
          </label>
        </section>

        <hr style={{ borderColor: "var(--t-border, rgba(255,255,255,0.08))" }} />

        {/* ════════════════════════════════════════
            SECCIÓN 4 — Estética
        ════════════════════════════════════════ */}
        <section>
          <SectionTitle>Estética del chat público</SectionTitle>
          <p
            className="mb-4 text-xs"
            style={{ color: "var(--t-fg-muted, #71717a)" }}
          >
            Seleccioná un tema — el formulario aplica la vista previa en tiempo
            real.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            {VENUE_THEMES.map((t) => {
              const active = selectedTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTheme(t.id)}
                  className="relative flex flex-col gap-3 rounded-2xl border p-4 text-left transition-all"
                  style={{
                    borderColor: active
                      ? t.accent
                      : "var(--t-border, rgba(255,255,255,0.10))",
                    background: active
                      ? `${t.accent}18`
                      : "rgba(0,0,0,0.2)",
                    boxShadow: active
                      ? `0 0 20px -6px ${t.accent}55`
                      : "none",
                  }}
                >
                  {/* Paleta */}
                  <div className="flex gap-1.5">
                    {t.palette.map((color) => (
                      <span
                        key={color}
                        className="h-5 w-5 rounded-full border border-white/10"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>

                  {/* Info */}
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: "var(--t-fg, #e8e8f0)" }}
                    >
                      {t.name}
                    </p>
                    <p
                      className="text-xs"
                      style={{ color: "var(--t-fg-muted, #71717a)" }}
                    >
                      {t.description}
                    </p>
                  </div>

                  {/* Check */}
                  {active && (
                    <span
                      className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold"
                      style={{
                        borderColor: t.accent,
                        color: t.accent,
                        backgroundColor: `${t.accent}22`,
                      }}
                    >
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* ── Botón de guardado ── */}
        <div className="pt-2">
          <button
            type="submit"
            className="t-btn-gradient rounded-2xl px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
          >
            Guardar configuración
          </button>
          <p
            className="mt-2 text-xs"
            style={{ color: "var(--t-fg-muted, #71717a)" }}
          >
            El tema activo se aplica al chat público en tiempo real.
          </p>
        </div>
      </form>
    </div>
  );
}
