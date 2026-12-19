# Agente Reservas

Asistente de reservas para restaurantes. El cliente consulta disponibilidad y reserva una mesa conversando con el agente. El personal gestiona reservas, inventario y el estado del local.

Demo: [https://agent-reservas.vercel.app](https://agent-reservas.vercel.app)

Forma parte del portfolio de Lucas Hess: [https://fs-jr-portfolio.vercel.app](https://fs-jr-portfolio.vercel.app)

## Qué hace

- Experiencia pública para consultar disponibilidad y reservar una mesa.
- Panel de personal para reservas, inventario, estado del local y acciones operativas.
- Orquestación con herramientas (`checkAvailability`, `makeBooking`, consultas de inventario).
- Chat con Groq a través de Vercel AI SDK.

## Stack

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS
- **IA:** Vercel AI SDK 6, Groq (`openai/gpt-oss-120b`)
- **Datos:** PostgreSQL en Neon, Prisma ORM, esquema preparado para pgvector
- **Deploy:** Vercel
- **Testing:** Playwright, ESLint

## Funciones

- Asistente conversacional de reservas con tool calls
- Panel de personal con ocupación, próximas reservas y acciones según inventario
- Modelo de memoria semántica (`CustomerInsight`)
- Migración baseline para levantar la base desde cero

## Arquitectura

- `app/`: rutas y UI (`/v/[slug]`, `/staff`, `/api/chat`)
- `lib/`: prompt, herramientas de IA, Prisma
- `src/modules/`: reservas e inventario
- `prisma/`: esquema y migración baseline

## Demo online

- App pública: [https://agent-reservas.vercel.app/v/bar-neon](https://agent-reservas.vercel.app/v/bar-neon)
- Panel de personal: [https://agent-reservas.vercel.app/login-staff](https://agent-reservas.vercel.app/login-staff)

El local de ejemplo es `bar-neon` (Neon Pulse Resto).

## Uso local

1. Instalar dependencias:

```bash
npm install
```

2. Configurar `.env`:

```env
DATABASE_URL=...
DIRECT_URL=...
GROQ_API_KEY=...
STAFF_PASSWORD=...
DEFAULT_VENUE_SLUG=bar-neon
```

3. Generar Prisma Client y aplicar migraciones:

```bash
npm run db:generate
npx prisma migrate deploy
```

4. Cargar datos de ejemplo:

```bash
npm run db:seed
```

5. Correr la app:

```bash
npm run dev
```

6. Abrir:

- App pública: `http://localhost:3000`
- Personal: `http://localhost:3000/login-staff`

## Base de datos

- Fuente de verdad: `prisma/schema.prisma`
- Migración baseline: `prisma/migrations/20260426_baseline/migration.sql`
- Guía de reproducibilidad: `REPRODUCIBILITY.md`
- En el build de Vercel se ejecuta `prisma migrate deploy`

## Modo actual de IA

- Chat: Groq, modelo `openai/gpt-oss-120b`
- La recuperación RAG está desactivada en el modo de bajo costo

## Estado

Demo publicada. Los flujos principales de reserva y panel de personal están funcionando.
