import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Next.js 16 usa `proxy.ts` para lógica de borde/red.
 * Actualmente no aplicamos reglas de red, pero dejamos el punto explícito.
 */
export function proxy(_request: NextRequest) {
  void _request;
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
