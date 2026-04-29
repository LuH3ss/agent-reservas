# AGENTS

## Objetivo del proyecto

Aplicacion de reservas con Next.js App Router y un asistente IA (Gemini) para consultar disponibilidad y concretar reservas en tiempo real.

## Stack tecnico

- Next.js 16 + React 19 + TypeScript
- Prisma ORM + PostgreSQL (Supabase)
- Vercel AI SDK + `@ai-sdk/google`
- Tailwind CSS v4
- Playwright (E2E)

## Reglas de estilo

- Usar TypeScript estricto y evitar `any` salvo casos justificados.
- Priorizar Server Components; usar Client Components solo cuando haya interactividad real.
- En React, evitar optimizaciones manuales prematuras (`useMemo`, `useCallback`) si no hay evidencia de impacto.
- Mantener componentes pequenos y con responsabilidades claras.
- Toda logica de negocio de reservas debe vivir en `src/modules/**`, no en componentes UI.
- Validar entradas con Zod en boundaries (actions, route handlers y formularios criticos).
- Para acceso a DB usar el cliente centralizado de `lib/prisma.ts`.
- En rutas API, retornar errores consistentes y mensajes accionables para el frontend.
- Nombres:
  - Componentes: `PascalCase`
  - Funciones/variables: `camelCase`
  - Archivos TS/TSX: `kebab-case` o nombre de ruta de Next cuando aplique.

## Convenciones App Router

- Rutas publicas por venue en `app/v/[slug]`.
- Endpoint de chat IA en `app/api/chat/route.ts`.
- Acceso staff en `app/login-staff` y `app/staff`.
- Logica de borde/red centralizada en `proxy.ts` (estandar Next.js 16).

## Estructura de base de datos (Prisma)

Fuente de verdad: `prisma/schema.prisma`.

### Modelos principales

- `Venue`: sede publica (slug, nombre, capacidad, horario, tema, flags de reservas).
- `Local`: representacion operativa del local (nombre, vibe, direccion).
- `Mesa`: mesas fisicas por local (`localId`, `numero`, `capacidad`, `activa`).
- `Booking`: reserva principal (venue, local, mesa, fechaHora, pax, estado, cliente).
- `Inventario`: stock por local (0 = agotado, no recomendar en IA).
- `Product`: catalogo simplificado por venue para tablero staff.

### Enums

- `EstadoReserva`: `PENDIENTE`, `CONFIRMADA`, `CANCELADA`, `COMPLETADA`.
- `CategoriaProducto`: `BARRA`, `COCINA`.

### Relaciones clave

- `Venue` 1:N `Booking`
- `Venue` 1:N `Product`
- `Local` 1:N `Mesa`
- `Local` 1:N `Booking`
- `Local` 1:N `Inventario`
- `Mesa` 1:N `Booking`

### Indices y unicidad relevantes

- `Venue.slug` unico.
- `Mesa`: unico por (`localId`, `numero`).
- `Inventario`: unico por (`localId`, `nombre`).
- `Product`: unico por (`venueId`, `name`).
- `Booking` indexado por combinaciones de fecha y entidad (`venueId`, `localId`, `mesaId`).

## Variables de entorno esperadas

- `DATABASE_URL`
- `DIRECT_URL`
- `GOOGLE_GENERATIVE_AI_API_KEY`
- `STAFF_PASSWORD`
- `DEFAULT_VENUE_SLUG`

## Comandos habituales

- `npm run dev`
- `npm run lint`
- `npm run db:migrate`
- `npm run db:seed`
- `npm run test:e2e`

## Politica de migraciones (obligatoria)

- Queda prohibido usar `npx prisma db push` en este proyecto (incluyendo CI/CD y tareas manuales).
- Flujo permitido para cambios de esquema: `npx prisma migrate dev` (o `npm run db:migrate`) y luego `npm run db:generate`.
- Motivo: preservar historial de migraciones, integridad entre entornos y trazabilidad del esquema.

## Protocolo de arranque por sesion (infraestructura)

- Al inicio de cada nueva sesion, tomar como referencia primaria `REPRODUCIBILITY.md`.
- Asumir baseline activo en `prisma/migrations/20260426_baseline/migration.sql` como punto de arranque para entornos limpios.
- No re-analizar todo el historial de migraciones salvo que el usuario lo pida explicitamente.
- Antes de ejecutar cambios que dependan de memoria semantica, verificar extension `vector` activa en Supabase segun el procedimiento de `REPRODUCIBILITY.md`.
- Si hay discrepancias entre entorno y baseline, documentarlas y proponer correccion incremental (sin usar `db push`).
<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
