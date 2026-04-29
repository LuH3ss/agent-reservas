import { prisma } from "@/lib/prisma";

type InsightRow = {
  insight: string;
  customerKey: string;
  score: number;
};

const EMAIL_REGEX = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_REGEX = /(?:\+?\d[\d\s\-()]{7,}\d)/;

function normalizeCustomerKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, "");
}

function sanitizeCustomerKeyForSql(raw: string): string {
  // Evita inyección en interpolación; permitimos caracteres típicos de email/teléfono/id.
  return raw.replace(/[^a-z0-9@._+\-]/gi, "").slice(0, 120);
}

function escapeSqlLiteral(raw: string): string {
  return raw.replace(/'/g, "''");
}

export function extractCustomerKeyFromText(text: string): string | null {
  const email = text.match(EMAIL_REGEX)?.[0];
  if (email) return normalizeCustomerKey(email);

  const phone = text.match(PHONE_REGEX)?.[0];
  if (!phone) return null;
  const onlyDigits = phone.replace(/[^\d+]/g, "");
  return onlyDigits.length >= 8 ? normalizeCustomerKey(onlyDigits) : null;
}

export async function getEmbeddingVector(input: {
  apiKey: string;
  text: string;
}): Promise<number[] | null> {
  if (!input.text.trim()) return null;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(input.apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text: input.text.slice(0, 2000) }] },
      }),
    },
  );

  if (!response.ok) return null;

  const data = (await response.json()) as {
    embedding?: { values?: number[] };
  };
  const values = data.embedding?.values;
  if (!values || values.length === 0) return null;

  const sanitized = values.filter((v) => Number.isFinite(v));
  return sanitized.length > 0 ? sanitized : null;
}

export async function searchCustomerInsights(input: {
  venueId: string;
  customerKey?: string | null;
  queryText: string;
  apiKey: string;
}): Promise<InsightRow[]> {
  const embedding = await getEmbeddingVector({
    apiKey: input.apiKey,
    text: input.queryText,
  });
  if (!embedding) return [];

  const vectorLiteral = `[${embedding.map((v) => Number(v).toFixed(8)).join(",")}]`;
  const vectorSql = `'${escapeSqlLiteral(vectorLiteral)}'::vector`;
  const whereCustomer =
    input.customerKey && input.customerKey.length > 0
      ? `AND "customerKey" = '${escapeSqlLiteral(sanitizeCustomerKeyForSql(input.customerKey))}'`
      : "";

  const sql = `
    SELECT
      "insight",
      "customerKey",
      1 - ("embedding" <=> ${vectorSql}) AS "score"
    FROM "CustomerInsight"
    WHERE "venueId" = $1
      ${whereCustomer}
    ORDER BY "embedding" <=> ${vectorSql}
    LIMIT 4
  `;

  const rows = await prisma.$queryRawUnsafe<InsightRow[]>(sql, input.venueId);
  return rows.filter((r) => typeof r.insight === "string" && r.insight.length > 0);
}
