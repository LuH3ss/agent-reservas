# REPRODUCIBILITY

Guía operativa para levantar `agente-reservas` en una base de datos limpia usando **solo baseline**.

## Objetivo

Evitar depender del historial viejo de migraciones y arrancar desde una fuente de verdad única:

- baseline SQL: `prisma/migrations/20260426_baseline/migration.sql`
- esquema Prisma: `prisma/schema.prisma`

## Prerrequisitos

- Node.js y npm instalados.
- Proyecto clonado y dependencias instaladas (`npm install`).
- Variables de entorno configuradas (`DATABASE_URL`, `DIRECT_URL`, etc.).
- Base PostgreSQL/Supabase vacía o ambiente nuevo.

## Verificar extensión vector en Supabase (antes de migrar)

La memoria semántica usa pgvector. Confirmá que esté habilitada:

1. Abrí el SQL Editor de Supabase.
2. Ejecutá:

```sql
SELECT extname
FROM pg_extension
WHERE extname = 'vector';
```

3. Si no devuelve filas, habilitala:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

4. Repetí el `SELECT` para confirmar.

## Levantar DB desde cero con baseline

### 1) Aplicar baseline SQL

Ejecutá el contenido de:

- `prisma/migrations/20260426_baseline/migration.sql`

Podés hacerlo desde Supabase SQL Editor o con `psql`/herramienta equivalente.

El baseline ya incluye:

- enums (`EstadoReserva`, `CategoriaProducto`)
- tablas actuales (`Venue`, `Local`, `Mesa`, `Booking`, `Inventario`, `Product`, `CustomerInsight`)
- constraints, índices y FKs
- `CREATE EXTENSION IF NOT EXISTS vector;`

### 2) Generar Prisma Client

```bash
npm run db:generate
```

### 3) (Opcional) Cargar datos de ejemplo

```bash
npm run db:seed
```

### 4) Ejecutar la app

```bash
npm run dev
```

## Validación mínima de infraestructura

- Prisma conecta sin errores (`npm run db:generate`).
- El chat responde.
- `CustomerInsight` existe y acepta columna `embedding vector`.
- Las consultas de RAG en `app/api/chat/route.ts` no arrojan errores SQL.

## Política de migraciones

- No usar `npx prisma db push`.
- Para nuevos cambios de esquema:
  - crear migración incremental con `npx prisma migrate dev` (o `npm run db:migrate`)
  - regenerar cliente con `npm run db:generate`

## Notas para nuevos entornos

Si un entorno tiene historial roto de migraciones, no intentar reconstruirlo desde migraciones antiguas.  
Usar esta guía + baseline para bootstrap limpio y consistente.
