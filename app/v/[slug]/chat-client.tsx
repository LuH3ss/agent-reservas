"use client";

import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { isTextUIPart, type UIMessage } from "ai";
import { FormEvent, useEffect, useRef, useState } from "react";

function getTextFromMessage(message: UIMessage): string {
  return message.parts.filter(isTextUIPart).map((p) => p.text).join("");
}

export function VenueChatClient({
  venueSlug,
  venueName,
  venueDescription,
}: {
  venueSlug: string;
  venueName: string;
  venueDescription?: string | null;
}) {
  const [input, setInput] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const { messages, setMessages, sendMessage, status, stop, error, clearError } =
    useChat();

  const busy = status === "submitted" || status === "streaming";
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const showThinkingRow =
    busy && !(lastAssistant && getTextFromMessage(lastAssistant).trim());

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showThinkingRow, busy]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    // Limpiar el input antes del send: el texto ya aparece en el diálogo
    // gracias al optimistic update de useChat; no debe quedar en el input también.
    setInput("");
    await sendMessage({ text: trimmed }, { body: { venueSlug } });
  }

  function handleClearChat() {
    if (!window.confirm("¿Querés borrar la conversación y empezar de cero?")) return;
    setIsResetting(true);
    setMessages([]);
    clearError();
    setInput("");
    messagesContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => setIsResetting(false), 250);
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Gradiente decorativo — usa variable de tema */}
      <div className="t-deco-bg pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 lg:flex-row lg:items-stretch lg:gap-12 lg:py-14">

        {/* ── Columna izquierda: nombre + descripción ── */}
        <header className="flex max-w-xl flex-col justify-center gap-6 lg:w-[42%] lg:shrink-0">
          <p
            className="font-[family-name:var(--font-space-grotesk)] text-xs font-semibold uppercase tracking-[0.35em]"
            style={{ color: "var(--t-primary)" }}
          >
            {venueSlug}
          </p>
          <h1
            className="font-[family-name:var(--font-space-grotesk)] text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl"
            style={{ color: "var(--t-fg)" }}
          >
            {venueName}
          </h1>
          <p
            className="text-lg leading-relaxed"
            style={{ color: "var(--t-fg-muted)" }}
          >
            {venueDescription ??
              "Hablá con nuestro Anfitrión IA para reservar mesa y consultar disponibilidad."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/login-staff"
              className="t-badge-secondary rounded-2xl border px-4 py-2 text-sm transition"
            >
              Acceso Staff
            </Link>
          </div>
        </header>

        {/* ── Chat panel ── */}
        <section className="flex h-[72vh] min-h-[520px] max-h-[820px] flex-1 flex-col lg:h-[min(760px,82vh)] lg:min-h-0">
          <div className="animate-theme-border t-surface t-border-primary t-glow flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border backdrop-blur-xl">

            {/* Toolbar del chat */}
            <div
              className="flex items-center justify-between px-5 py-4"
              style={{ borderBottom: "1px solid var(--t-border)" }}
            >
              <div>
                <h2
                  className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold tracking-tight"
                  style={{ color: "var(--t-fg)" }}
                >
                  Anfitrión IA
                </h2>
                <p className="text-xs" style={{ color: "var(--t-fg-muted)" }}>
                  Conectado al local en vivo
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearChat}
                disabled={(messages.length === 0 && !input.trim()) || isResetting}
                className="t-badge-secondary rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40"
              >
                Nuevo chat
              </button>
            </div>

            {/* Área de mensajes */}
            <div className="flex min-h-0 flex-1 flex-col">
              <div
                ref={messagesContainerRef}
                className="t-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6"
              >
                {messages.length === 0 ? (
                  <div
                    className="rounded-2xl border p-6 text-center"
                    style={{
                      borderColor: "var(--t-border)",
                      background: "var(--t-primary-dim)",
                    }}
                  >
                    <p
                      className="font-[family-name:var(--font-space-grotesk)] text-lg"
                      style={{ color: "var(--t-fg)" }}
                    >
                      ¿Para cuántas personas querés reservar?
                    </p>
                  </div>
                ) : null}

                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[min(100%,32rem)] rounded-2xl border px-4 py-3 sm:px-5 ${
                        m.role === "user" ? "t-user-bubble" : "t-bot-bubble"
                      }`}
                      style={{ color: m.role !== "user" ? "var(--t-fg)" : undefined }}
                    >
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                        {getTextFromMessage(m)}
                      </p>
                    </div>
                  </div>
                ))}

                {showThinkingRow ? (
                  <div className="text-sm" style={{ color: "var(--t-fg-muted)" }}>
                    El Anfitrión está pensando…
                  </div>
                ) : null}

                <div ref={endRef} />
              </div>

              {error ? (
                <div className="border-t border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                  {error.message}
                </div>
              ) : null}

              {/* Formulario de envío */}
              <form
                onSubmit={onSubmit}
                className="p-4 sm:p-5"
                style={{
                  borderTop: "1px solid var(--t-border)",
                  background: "rgba(0,0,0,0.15)",
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <textarea
                    rows={2}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void onSubmit(e);
                      }
                    }}
                    placeholder='Ej: "Sábado 22:30, 4 personas, interior"'
                    disabled={busy}
                    className="min-h-[52px] flex-1 resize-none rounded-2xl px-4 py-3 text-[15px]"
                    style={{
                      border: "1px solid var(--t-border)",
                      background: "var(--t-surface)",
                      color: "var(--t-fg)",
                    }}
                  />
                  <div className="flex gap-2">
                    {busy ? (
                      <button
                        type="button"
                        onClick={() => stop()}
                        className="rounded-2xl px-4 py-3 text-sm transition"
                        style={{
                          border: "1px solid var(--t-border)",
                          color: "var(--t-fg-muted)",
                        }}
                      >
                        Detener
                      </button>
                    ) : null}
                    <button
                      type="submit"
                      disabled={busy || !input.trim()}
                      className="t-btn-gradient rounded-2xl px-6 py-3 text-sm font-semibold text-white transition disabled:opacity-40"
                    >
                      Enviar
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
