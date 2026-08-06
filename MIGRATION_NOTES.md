# Jaeiro — Database Migration Notes

How the Jaeiro database schema is versioned and evolved. Read alongside [`IMPLEMENTATION_NOTES.md`](./IMPLEMENTATION_NOTES.md) and `docs/05-database-schema-erd.md`.

---

## 1. Why this exists

Until 2026-08, the project had **no migration history** — the schema was applied with `prisma db push`, which diffs the schema against the database and mutates it in place. That is fine for a throwaway dev database and unacceptable for production: there is no history, no review, no rollback, and no safe path to evolve a database that holds real user data.

The project now uses **`prisma migrate`** with a committed migration history under `prisma/migrations/`.

---

## 2. Migration history

| Migration | Date | Contents |
|---|---|---|
| `00000000000000_init` | 2026-08 | **Baseline.** The complete MVP schema as it existed when version control was introduced: 28 tables, 17 native enums, all indexes, unique constraints, and foreign keys. |

### About the baseline

The baseline was generated from the schema, not hand-written:

```bash
mkdir -p prisma/migrations/00000000000000_init
npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel prisma/schema.prisma \
  --script > prisma/migrations/00000000000000_init/migration.sql
```

Because a development database already existed with that exact schema, it was **baselined** rather than re-applied:

```bash
npx prisma migrate resolve --applied 00000000000000_init
```

This records the migration as already applied in `_prisma_migrations` without running the SQL. Any *new* database (CI, staging, production) will run the baseline SQL from scratch instead.

---

## 3. Day-to-day workflow

### Fresh machine / fresh database

```bash
docker compose up -d db
npm install
npm run setup      # prisma generate && prisma migrate deploy && seed
```

`setup` now runs **`migrate deploy`**, not `db push`.

### Changing the schema (development)

1. Edit `prisma/schema.prisma`.
2. Create and apply the migration:
   ```bash
   npm run db:migrate -- --name short_description_of_change
   ```
3. Review the generated SQL in `prisma/migrations/<timestamp>_<name>/migration.sql` **before committing it**. Prisma occasionally generates destructive statements (drop + recreate) where an in-place `ALTER` was intended.
4. Commit the schema change and the migration together, in the same commit.

### Deploying (staging / production)

```bash
npx prisma migrate deploy
```

This applies pending migrations only, never generates new ones, and never prompts. It is the only migration command that should ever run against production.

### Checking state

```bash
npm run db:migrate:status
```

---

## 4. Rules

1. **Never run `prisma db push` against a database that holds real data.** It is retained in `package.json` only for throwaway local experiments.
2. **Never edit a migration that has already been pushed.** It may already be applied elsewhere. Write a new migration instead.
3. **Always commit `schema.prisma` and its migration in the same commit.** A schema without its migration is a broken deploy.
4. **Review generated SQL for destructive operations** before committing — especially column renames, type changes, and anything Prisma flags as data loss.
5. **Additive-first for live tables.** Prefer: add nullable column → backfill → make required, over a single breaking change.

---

## 5. Known future migrations (planned, not yet written)

These are anticipated by `docs/05` and `IMPLEMENTATION_NOTES.md`. All are additive and safe:

| Change | Trigger |
|---|---|
| `search_vector tsvector` + GIN index on `vendors` / `reviews` | When Persian full-text search replaces the current `ILIKE` search |
| PostGIS `geography(Point,4326)` alongside `latitude`/`longitude` | When radius/"near me" search ships |
| `embedding vector(1536)` on `reviews`, `vendors`, `chatbot_prompts` (pgvector) | Phase 2 — the AI recommendation/chatbot work |
| `refresh_tokens` table | When revocable sessions replace the single long-lived JWT (`docs/12 D-12`) |

None of these require a rewrite of existing columns — the current schema was designed to accept them additively.
