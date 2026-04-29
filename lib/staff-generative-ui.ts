import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";

const decisionSchema = z.object({
  reasoning: z
    .string()
    .min(1)
    .describe("Resumen ejecutivo corto para staff sobre estado operativo."),
  promo: z.object({
    shouldRender: z.boolean(),
    ctaLabel: z.string().min(1),
    message: z.string().min(1),
  }),
  inventoryAlert: z.object({
    shouldRender: z.boolean(),
    title: z.string().min(1),
    message: z.string().min(1),
  }),
});

export type StaffGenerativeDecision = z.infer<typeof decisionSchema>;

export async function generateStaffUIDecision(input: {
  venueName: string;
  occupancyPct4h: number;
  bookingsCount4h: number;
  maxCapacity: number;
  zeroStockItems: string[];
  conflictBookingName?: string;
}) {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const defaultDecision: StaffGenerativeDecision = {
    reasoning:
      input.occupancyPct4h < 40
        ? "La ocupación proyectada es baja en las próximas 4 horas. Conviene activar una acción de demanda inmediata."
        : "La ocupación proyectada es saludable. Mantené foco en operación y cumplimiento.",
    promo: {
      shouldRender: input.occupancyPct4h < 40,
      ctaLabel: "Lanzar Promoción Flash",
      message:
        "Promo flash activa por tiempo limitado: consulta disponibilidad ahora y accedé a un beneficio especial en tu reserva de hoy.",
    },
    inventoryAlert: {
      shouldRender: input.zeroStockItems.length > 0,
      title: "Conflicto de inventario detectado",
      message:
        input.zeroStockItems.length > 0
          ? `Items sin stock: ${input.zeroStockItems.join(", ")}.`
          : "No hay conflictos de inventario relevantes.",
    },
  };

  if (!apiKey) return defaultDecision;

  try {
    const google = createGoogleGenerativeAI({ apiKey });
    const model = google("gemini-flash-latest");
    const { object } = await generateObject({
      model,
      schema: decisionSchema,
      prompt: [
        "Sos un asistente operativo para un panel staff gastronómico.",
        "Respondé en español rioplatense con foco ejecutivo y accionable.",
        "",
        `Local: ${input.venueName}`,
        `Ocupación proyectada próximas 4h: ${input.occupancyPct4h}%`,
        `Reservas próximas 4h: ${input.bookingsCount4h}`,
        `Capacidad máxima: ${input.maxCapacity}`,
        `Items sin stock: ${input.zeroStockItems.length ? input.zeroStockItems.join(", ") : "ninguno"}`,
        `Reserva sugerida para reubicar: ${input.conflictBookingName ?? "sin candidata"}`,
        "",
        "Reglas de decisión:",
        "- Si ocupación < 40, promo.shouldRender debe ser true.",
        "- Si ocupación >= 40, promo.shouldRender debe ser false.",
        "- Si hay ítems sin stock, inventoryAlert.shouldRender debe ser true.",
        "- Si no hay ítems sin stock, inventoryAlert.shouldRender debe ser false.",
        "- Generá textos breves (1-2 oraciones por bloque).",
      ].join("\n"),
    });
    return object;
  } catch {
    return defaultDecision;
  }
}
