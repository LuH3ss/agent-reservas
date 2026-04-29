import { createGroq } from "@ai-sdk/groq";
import { convertToModelMessages, stepCountIs, streamText } from "ai";
import { ANFITRION_SYSTEM_PROMPT } from "@/lib/anfitrion-prompt";
import { createAnfitrionTools } from "@/lib/anfitrion-tools";
import { getActiveFlashPromo } from "@/lib/flash-promo";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

export async function POST(req: Request) {
  const groqApiKey = process.env.GROQ_API_KEY;
  if (!groqApiKey) {
    return new Response(
      JSON.stringify({ error: "Falta GROQ_API_KEY en el entorno." }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }

  const groq = createGroq({ apiKey: groqApiKey });
  const model = groq("llama-3.3-70b-versatile");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "JSON inválido." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const messages = (body as { messages?: unknown }).messages;
  const providedCustomerKey =
    (body as { customerKey?: unknown }).customerKey &&
    typeof (body as { customerKey?: unknown }).customerKey === "string"
      ? (body as { customerKey: string }).customerKey
      : null;
  const venueSlug =
    (body as { venueSlug?: unknown }).venueSlug &&
    typeof (body as { venueSlug?: unknown }).venueSlug === "string"
      ? (body as { venueSlug: string }).venueSlug
      : "bar-neon";

  if (!Array.isArray(messages)) {
    return new Response(
      JSON.stringify({ error: "Se requiere un array `messages`." }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const latestUserText = [...messages]
    .reverse()
    .find((m) => {
      if (!m || typeof m !== "object") return false;
      const role = (m as { role?: unknown }).role;
      return role === "user";
    });
  const latestUserTextContent =
    latestUserText &&
    typeof latestUserText === "object" &&
    Array.isArray((latestUserText as { parts?: unknown[] }).parts)
      ? (latestUserText as { parts: Array<{ type?: string; text?: string }> }).parts
          .filter((p) => p?.type === "text" && typeof p?.text === "string")
          .map((p) => p.text)
          .join(" ")
      : "";

  const venue = await prisma.venue.findUnique({ where: { slug: venueSlug } });
  if (!venue) {
    return new Response(
      JSON.stringify({ error: `No existe un venue con slug "${venueSlug}".` }),
      { status: 404, headers: { "Content-Type": "application/json" } },
    );
  }

  const local = await prisma.local.findFirst({
    where: { nombre: venue.name },
    select: { id: true },
  });
  if (!local) {
    return new Response(
      JSON.stringify({
        error: `No se encontró un Local para el venue "${venue.name}". Verificá el seed.`,
      }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }

  const tools = createAnfitrionTools(prisma, {
    venueId: venue.id,
    localId: local.id,
    maxCapacity: venue.maxCapacity,
    isAcceptingBookings: venue.isAcceptingBookings,
  });

  // Productos marcados como agotados por el staff (se inyectan en el prompt)
  const agotados = await prisma.product.findMany({
    where: { venueId: venue.id, isAvailable: false },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: { name: true, category: true },
  });
  const listaAgotados =
    agotados.length === 0
      ? "Ninguno."
      : agotados
          .map((p) => `${p.name} (${p.category === "BARRA" ? "Barra" : "Cocina"})`)
          .join(", ");

  // Instrucción de kill switch — si el local pausó reservas, el agente lo informa
  const instruccionEstado = venue.isAcceptingBookings
    ? ""
    : "\n\nIMPORTANTE — ESTADO DEL LOCAL: El local NO está tomando reservas en este momento. Si el cliente quiere reservar, informalo con amabilidad y sugerile que vuelva a intentarlo más tarde o que se comunique por WhatsApp. No uses `makeBooking` ni `checkAvailability`.";
  const flashPromo = getActiveFlashPromo(venue.id);
  const instruccionFlashPromo = flashPromo
    ? `\n\nPROMOCIÓN FLASH ACTIVA: "${flashPromo.title}". Mensaje a comunicar al cliente: ${flashPromo.body}`
    : "";
  void providedCustomerKey;
  void latestUserTextContent;
  const contextoMemoriaCliente =
    "CONTEXTO DE MEMORIA DEL CLIENTE (RAG): temporalmente deshabilitado en modo bajo costo.";

  const systemPrompt = [
    `Fecha actual de referencia: ${new Date().toISOString()}. Nunca propongas años pasados para una reserva.`,
    `Sos el anfitrion de ${venue.name}. Tu personalidad es: ${venue.promptVibe}.`,
    `Tenes prohibido ofrecer estos productos: ${listaAgotados}.`,
    `No aceptes reservas si superan los ${venue.maxCapacity} comensales.`,
    instruccionEstado,
    instruccionFlashPromo,
    contextoMemoriaCliente,
    "",
    ANFITRION_SYSTEM_PROMPT,
    "",
    "IMPORTANTE: Si un cliente pide algo agotado, disculpate y ofrecé alternativas de la misma categoría.",
  ]
    .filter(Boolean)
    .join("\n");

  const modelMessages = await convertToModelMessages(
    messages as Parameters<typeof convertToModelMessages>[0],
    { tools },
  );

  const result = streamText({
    model,
    system: systemPrompt,
    messages: modelMessages,
    tools,
    stopWhen: stepCountIs(12),
  });

  return result.toUIMessageStreamResponse();
}
