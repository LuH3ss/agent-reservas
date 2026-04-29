import { revalidatePath } from "next/cache";
import { tool } from "ai";
import { EstadoReserva, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { calcularDisponibilidad } from "@/src/modules/bookings/domain/availability-service";
import { bookTable } from "@/src/modules/bookings/application/book-table";
import {
  evaluarStock,
  evaluarProducto,
} from "@/src/modules/inventory/domain/stock-service";

/** Contexto de venue/local inyectado al crear las tools — el modelo no necesita conocer estos IDs. */
export type AnfitrionToolsCtx = {
  venueId: string;
  localId: string;
  maxCapacity: number;
  /** Kill switch: si es false, el agente debe informar que el local no acepta reservas. */
  isAcceptingBookings: boolean;
};

const CLOSED_MSG =
  "El local no está tomando reservas en este momento. Podés contactarnos para más información.";

function escapeSqlLiteral(raw: string): string {
  return raw.replace(/'/g, "''");
}

export function createAnfitrionTools(prisma: PrismaClient, ctx: AnfitrionToolsCtx) {
  const { venueId, localId, maxCapacity, isAcceptingBookings } = ctx;

  return {
    // -------------------------------------------------------------------------
    // Inventario
    // -------------------------------------------------------------------------

    getInventory: tool({
      description:
        "Obtiene el inventario disponible del local: ítems con stock > 0, activos y no marcados como agotados por el staff. Usalo para recomendar comida o bebida.",
      inputSchema: z.object({}),
      execute: async () => {
        // Obtener productos del catálogo marcados como no disponibles por el staff
        const agotadosCatalogo = await prisma.product.findMany({
          where: { venueId, isAvailable: false },
          select: { name: true },
        });
        const nombresAgotados = agotadosCatalogo.map((p) =>
          p.name.toLowerCase(),
        );

        const items = await prisma.inventario.findMany({
          where: { localId, stock: { gt: 0 }, activo: true },
          orderBy: { nombre: "asc" },
          select: {
            id: true,
            nombre: true,
            categoria: true,
            descripcion: true,
            stock: true,
          },
        });

        // Excluir ítems cuyo nombre coincida con un producto agotado en el catálogo
        const itemsFiltrados = items.filter(
          (item) =>
            !nombresAgotados.some(
              (n) =>
                item.nombre.toLowerCase().includes(n) ||
                n.includes(item.nombre.toLowerCase()),
            ),
        );

        console.log(
          `[getInventory] localId=${localId} → ${itemsFiltrados.length}/${items.length} ítems disponibles (${agotadosCatalogo.length} agotados en catálogo)`,
        );
        return { localId, items: itemsFiltrados, count: itemsFiltrados.length };
      },
    }),

    checkProductAvailability: tool({
      description:
        "Verifica si un producto específico está disponible para venta, consultando tanto el inventario del local (stock) como el catálogo del venue (isAvailable). Usalo antes de confirmar un pedido cuando el cliente menciona un ítem concreto.",
      inputSchema: z.object({
        nombre: z
          .string()
          .describe("Nombre exacto o parcial del producto a verificar"),
      }),
      execute: async ({ nombre }) => {
        const nombreLower = nombre.toLowerCase();

        const itemsLocal = await prisma.inventario.findMany({
          where: { localId },
          select: { nombre: true, stock: true, activo: true },
        });
        const matchLocal = itemsLocal.find((i) =>
          i.nombre.toLowerCase().includes(nombreLower),
        );

        const productos = await prisma.product.findMany({
          where: { venueId },
          select: { name: true, isAvailable: true },
        });
        const matchProducto = productos.find((p) =>
          p.name.toLowerCase().includes(nombreLower),
        );

        const stockResult = matchLocal ? evaluarStock(matchLocal) : null;
        const productoResult = matchProducto
          ? evaluarProducto(matchProducto)
          : null;

        const disponible =
          (stockResult?.disponible ?? true) &&
          (productoResult?.disponible ?? true);

        console.log(
          `[checkProductAvailability] "${nombre}" → stock=${stockResult?.disponible ?? "sin dato"}, catálogo=${productoResult?.disponible ?? "sin dato"}`,
        );

        return {
          nombre,
          disponible,
          stockLocal: stockResult,
          catalogoVenue: productoResult,
          mensaje: disponible
            ? `"${nombre}" está disponible.`
            : `"${nombre}" no está disponible en este momento.`,
        };
      },
    }),

    // -------------------------------------------------------------------------
    // Disponibilidad de mesas
    // -------------------------------------------------------------------------

    checkAvailability: tool({
      description:
        "Verifica mesas disponibles para un turno. Llamalo antes de ofrecer una reserva.",
      inputSchema: z.object({
        partySize: z.coerce
          .number()
          .int()
          .positive()
          .describe("Cantidad de comensales"),
        fechaHora: z
          .string()
          .describe(
            "Inicio del turno en ISO 8601 (ej. 2026-04-15T20:00:00.000Z)",
          ),
      }),
      execute: async ({ partySize, fechaHora }) => {
        // Kill switch — verificar antes de cualquier query
        if (!isAcceptingBookings) {
          console.log("[checkAvailability] Local pausado — isAcceptingBookings=false");
          return { ok: false, error: CLOSED_MSG };
        }

        if (partySize > maxCapacity) {
          return {
            ok: false,
            error: `El local tiene capacidad máxima de ${maxCapacity} personas. La solicitud de ${partySize} supera ese límite.`,
          };
        }

        const requestedStart = new Date(fechaHora);
        if (Number.isNaN(requestedStart.getTime())) {
          return { ok: false, error: "fechaHora inválida; usá ISO 8601." };
        }
        if (requestedStart.getTime() <= Date.now()) {
          return {
            ok: false,
            error:
              "La fecha/hora consultada ya pasó. Pedí una fecha futura en formato ISO 8601 (ej: 2026-05-01T21:30:00-03:00).",
          };
        }

        const dayStart = new Date(requestedStart);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dayStart);
        dayEnd.setDate(dayEnd.getDate() + 1);

        const mesasElegibles = await prisma.mesa.findMany({
          where: { localId, activa: true, capacidad: { gte: partySize } },
          select: { id: true, numero: true, capacidad: true },
          orderBy: { capacidad: "asc" },
        });

        const reservasDelDia = await prisma.booking.findMany({
          where: {
            mesaId: { in: mesasElegibles.map((m) => m.id) },
            estado: { not: EstadoReserva.CANCELADA },
            fechaHora: { gte: dayStart, lt: dayEnd },
          },
          select: { mesaId: true, fechaHora: true },
        });

        const resultado = calcularDisponibilidad(
          localId,
          partySize,
          requestedStart,
          mesasElegibles,
          reservasDelDia,
        );

        console.log(
          `[checkAvailability] ${partySize} pax @ ${fechaHora} → ${resultado.ok ? resultado.totalDisponibles + " mesas libres" : resultado.error}`,
        );

        return resultado;
      },
    }),

    // -------------------------------------------------------------------------
    // Creación de reserva
    // -------------------------------------------------------------------------

    makeBooking: tool({
      description:
        "Crea una reserva en nombre del cliente. Llamá a checkAvailability primero. Solo usá este tool cuando el cliente haya dado nombre completo, cantidad de personas y fecha/hora.",
      inputSchema: z.object({
        nombreCliente: z.string().describe("Nombre completo del cliente"),
        pax: z.coerce
          .number()
          .int()
          .positive()
          .describe("Cantidad de comensales"),
        fechaHora: z
          .string()
          .describe(
            "Fecha y hora del turno en ISO 8601 (ej. 2026-04-15T20:00:00.000Z)",
          ),
        telefono: z
          .union([z.string(), z.number()])
          .transform((v) => String(v))
          .optional()
          .describe("Teléfono de contacto del cliente (opcional)"),
        email: z.string().optional().describe("Email del cliente (opcional)"),
        notas: z
          .string()
          .optional()
          .describe("Pedidos especiales o aclaraciones (opcional)"),
      }),
      execute: async ({
        nombreCliente,
        pax,
        fechaHora,
        telefono,
        email,
        notas,
      }) => {
        // Kill switch — verificar antes de persistir
        if (!isAcceptingBookings) {
          console.log("[makeBooking] Bloqueado — isAcceptingBookings=false");
          return { ok: false, error: CLOSED_MSG };
        }

        console.log(
          `[makeBooking] Intentando reserva — cliente: ${nombreCliente}, pax: ${pax}, fechaHora: ${fechaHora}`,
        );

        const result = await bookTable(prisma, {
          venueId,
          localId,
          fechaHora,
          pax,
          nombreCliente,
          telefono,
          email,
          notas,
        });

        if (result.ok) {
          revalidatePath("/staff");
          console.log(
            `[makeBooking] OK — bookingId: ${result.bookingId}, mesa: ${result.mesaNumero}`,
          );
        } else {
          console.warn(`[makeBooking] Error — ${result.error}`);
        }

        return result;
      },
    }),

    // -------------------------------------------------------------------------
    // Memoria del cliente (RAG write path)
    // -------------------------------------------------------------------------

    saveCustomerPreference: tool({
      description:
        "Guarda una preferencia/restricción del cliente en memoria semántica para futuras conversaciones. Usala cuando el cliente comparta gustos, alergias, preferencias de mesa o contexto estable útil a futuro.",
      inputSchema: z.object({
        customerKey: z
          .string()
          .min(1)
          .describe(
            "Identificador del cliente (email, teléfono normalizado o ID estable).",
          ),
        insight: z
          .string()
          .min(3)
          .max(400)
          .describe(
            "Preferencia/restricción en lenguaje natural. Ej: 'prefiere vino tinto y mesa lejos del aire'.",
          ),
      }),
      execute: async ({ customerKey, insight }) => {
        const googleApiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
        if (!googleApiKey) {
          return {
            ok: false,
            error: "Falta GOOGLE_GENERATIVE_AI_API_KEY para generar embeddings text-embedding-004.",
          };
        }

        const normalizedKey = customerKey.trim().toLowerCase();
        const insightText = insight.trim();
        if (!insightText) return { ok: false, error: "Insight vacío." };

        const embeddingResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(googleApiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: { parts: [{ text: insightText.slice(0, 2000) }] },
            }),
          },
        );

        if (!embeddingResp.ok) {
          const details = await embeddingResp.text();
          return {
            ok: false,
            error: `No se pudo generar embedding (text-embedding-004). ${details.slice(0, 200)}`,
          };
        }

        const embeddingJson = (await embeddingResp.json()) as {
          embedding?: { values?: number[] };
        };
        const embedding = embeddingJson.embedding?.values?.filter((v) =>
          Number.isFinite(v),
        );
        if (!embedding || embedding.length === 0) {
          return { ok: false, error: "Embedding inválido o vacío." };
        }

        const vectorLiteral = `[${embedding.map((v) => Number(v).toFixed(8)).join(",")}]`;
        const sql = `
          INSERT INTO "CustomerInsight" (
            "id",
            "venueId",
            "customerKey",
            "insight",
            "embedding",
            "source",
            "createdAt",
            "updatedAt"
          )
          VALUES (
            gen_random_uuid()::text,
            $1,
            $2,
            $3,
            '${escapeSqlLiteral(vectorLiteral)}'::vector,
            'chat-tool:text-embedding-004',
            NOW(),
            NOW()
          )
        `;

        await prisma.$executeRawUnsafe(sql, venueId, normalizedKey, insightText);
        return { ok: true, customerKey: normalizedKey, insight: insightText };
      },
    }),

    // -------------------------------------------------------------------------
    // Clima (mock)
    // -------------------------------------------------------------------------

    getWeather: tool({
      description:
        "Clima actual (mock para desarrollo). Usalo cuando el tono o las sugerencias dependan del frío o el calor.",
      inputSchema: z.object({
        ciudad: z
          .string()
          .optional()
          .describe("Ciudad opcional; el mock devuelve datos fijos de prueba"),
      }),
      execute: async () => {
        return {
          temperaturaC: 10,
          unidad: "celsius",
          descripcion:
            "Mock: día fresco en Buenos Aires (ideal para testear cortesía caliente).",
          humedad: 65,
        };
      },
    }),
  };
}
