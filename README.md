# Agente Reservas

AI-powered reservation assistant for restaurants, built with Next.js 16, Prisma, PostgreSQL (Supabase), and Vercel AI SDK.

## What This Project Does

- Public conversational experience for customers to check availability and book a table.
- Staff dashboard to manage reservations, inventory, venue status, and operational actions.
- Tool-based AI orchestration for safe actions (`checkAvailability`, `makeBooking`, inventory checks).
- Cost-optimized model setup (current chat provider: Groq).

## Why This Is Interesting (Recruiter View)

- End-to-end product thinking: customer UX, staff operations, and business workflows.
- Production-style architecture: App Router, domain modules, data modeling, and server actions.
- Strong AI integration beyond chat: tool calling, guardrails, and operational automation.
- Real-world constraints handled: quota changes, migration consistency, and fallback strategy.

## Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS
- **AI:** Vercel AI SDK 6, Groq provider (`@ai-sdk/groq`)
- **Data:** PostgreSQL (Supabase), Prisma ORM, pgvector-ready schema
- **Testing:** Playwright (E2E), ESLint

## Core Features

- Conversational booking assistant with structured tool calls
- Staff panel with:
  - occupancy overview,
  - upcoming reservations,
  - inventory-aware operational actions
- Semantic-memory data model (`CustomerInsight`) for RAG-ready personalization
- Migration baseline and reproducibility workflow for clean environment setup

## Architecture (High Level)

- `app/`: Next.js routes and UI (`/v/[slug]`, `/staff`, `/api/chat`)
- `lib/`: AI prompt/tools, Prisma client, reusable infrastructure
- `src/modules/`: domain/application logic (bookings, inventory)
- `prisma/`: schema + baseline migration

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Configure `.env` (minimum):

```env
DATABASE_URL=...
DIRECT_URL=...
GROQ_API_KEY=...
STAFF_PASSWORD=...
DEFAULT_VENUE_SLUG=bar-neon
```

3. Generate Prisma Client:

```bash
npm run db:generate
```

4. Run locally:

```bash
npm run dev
```

5. Open:

- Public app: `http://localhost:3000`
- Staff: `http://localhost:3000/staff`

## Database & Migration Notes

- Source of truth: `prisma/schema.prisma`
- Baseline migration: `prisma/migrations/20260426_baseline/migration.sql`
- Reproducibility guide: `REPRODUCIBILITY.md`
- Team rule: use migrations (`prisma migrate dev`), avoid `db push`

## Current AI Runtime Mode

- Chat completion: Groq model (`llama-3.3-70b-versatile`)
- RAG retrieval is temporarily disabled in low-cost mode to remove dependency on paid embedding quotas.

## Project Status

Prototype / pre-production.  
Main flows are functional and evolving with iterative hardening.
