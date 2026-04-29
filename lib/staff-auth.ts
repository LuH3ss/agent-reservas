import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const STAFF_SESSION_COOKIE = "staff_session";

function getStaffPasswordFromEnv(): string {
  const password = process.env.STAFF_PASSWORD;
  if (!password) {
    throw new Error("Falta STAFF_PASSWORD en el entorno.");
  }
  return password;
}

function buildSessionToken(password: string): string {
  return createHash("sha256").update(`staff:${password}`).digest("hex");
}

export function getExpectedStaffSessionToken(): string {
  return buildSessionToken(getStaffPasswordFromEnv());
}

export function isStaffPasswordValid(input: string): boolean {
  const expected = Buffer.from(getStaffPasswordFromEnv());
  const received = Buffer.from(input ?? "");
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}

export async function hasValidStaffSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_SESSION_COOKIE)?.value;
  if (!token) return false;

  const expected = Buffer.from(getExpectedStaffSessionToken());
  const received = Buffer.from(token);
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}
