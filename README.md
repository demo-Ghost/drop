# drop_app — NestJS + Knex + Objection (Neon-ready)

A clean custom NestJS backend foundation for a group-buying product. Uses
PostgreSQL via **Knex** (query builder + migrations) and **Objection.js** (ORM
on top of Knex). Designed to run against **Neon** in staging/production and a
local Dockerized Postgres in development. Vendure-ready (see end of README)!

## Project structure

```
drop_app/
├── docker-compose.yml          # Local Postgres for dev
├── knexfile.ts                 # Knex CLI config (migrations/seeds)
├── nest-cli.json
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── .env.example
├── db/
│   ├── migrations/             # *.ts migrations (UUID, FKs, checks, uniques)
│   └── seeds/
└── src/
    ├── main.ts
    ├── app.module.ts
    ├── config/configuration.ts
    ├── common/base.model.ts
    ├── database/
    │   ├── database.module.ts  # Initializes Knex + binds Objection.Model
    │   └── knex.token.ts
    ├── models/                 # Objection models for every table
    ├── users/
    ├── vendors/
    ├── products/
    ├── campaigns/              # Includes the FOR UPDATE join flow
    ├── orders/
    ├── payments/               # Idempotent payment_event recorder
    └── webhooks/               # POST /webhooks/payments (idempotent)
```

## 1. Install

```powershell
npm install
copy .env.example .env
```

## 2. Pick a database

### Local (recommended for dev)

```powershell
docker compose up -d
# DATABASE_URL in .env stays as the local one.
```

### Neon (staging/prod)

In `.env` set:

```
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require"
```

`sslmode=require` is mandatory for Neon. Our connection layer auto-enables TLS
when the URL is non-local or `sslmode=require` is present.

#### When `rejectUnauthorized: false` is acceptable

The default in [knexfile.ts](knexfile.ts) is
`ssl: { rejectUnauthorized: false }`. This still encrypts the wire traffic but
does not validate Neon's certificate chain. It is acceptable for:

- local development against a managed DB,
- ephemeral preview environments,
- bootstrap scripts where you cannot ship a CA bundle.

For hardened production you should pin Neon's CA and use
`ssl: { ca: fs.readFileSync('./certs/neon-ca.pem'), rejectUnauthorized: true }`
to defend against MITM. Update both [knexfile.ts](knexfile.ts) and
[src/database/database.module.ts](src/database/database.module.ts).

## 3. Migrate

```powershell
npm run migration:latest
npm run seed:run            # optional dev seed
```

Other migration commands:

```powershell
npm run migration:create -- create_some_table
npm run migration:rollback
npm run migration:status
```

## 4. Run

```powershell
npm run start:dev           # watch mode
npm run build; npm run start:prod
```

## 5. Test the Neon connection

A one-liner sanity check (after `npm install` and a valid `.env`):

```powershell
node -r dotenv/config -e "const k=require('knex')({client:'pg',connection:{connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false}}}); k.raw('select now() as now, current_database() as db').then(r=>{console.log(r.rows);return k.destroy()}).catch(e=>{console.error(e);process.exit(1)});"
```

You should see a row with the current timestamp and `neondb` (or `drop_app`).

## 6. Try the campaign join endpoint

Create a vendor, product, variant, then a campaign, then a user, then join.

```powershell
# 1) Vendor
curl -X POST http://localhost:3000/vendors -H "Content-Type: application/json" `
  -d '{"name":"Acme","slug":"acme-2"}'

# 2) Product (use the returned vendor id)
curl -X POST http://localhost:3000/products -H "Content-Type: application/json" `
  -d '{"vendor_id":"<VENDOR_ID>","name":"Widget","slug":"widget"}'

# 3) Variant
curl -X POST http://localhost:3000/products/variants -H "Content-Type: application/json" `
  -d '{"product_id":"<PRODUCT_ID>","sku":"WID-001","name":"Default","price_cents":1999,"currency":"EUR"}'

# 4) Campaign
curl -X POST http://localhost:3000/campaigns -H "Content-Type: application/json" `
  -d '{"product_variant_id":"<VARIANT_ID>","title":"Spring drop","min_quantity":10,"max_quantity":100,"starts_at":"2026-05-01T00:00:00Z","ends_at":"2026-12-31T00:00:00Z"}'

# 5) User
curl -X POST http://localhost:3000/users -H "Content-Type: application/json" `
  -d '{"email":"alice@example.com"}'

# 6) Join
curl -X POST http://localhost:3000/campaigns/<CAMPAIGN_ID>/join `
  -H "Content-Type: application/json" `
  -d '{"userId":"<USER_ID>","quantity":2}'
```

Joining the same campaign twice as the same user → `409 Conflict` (enforced
both in code and by the `UNIQUE(campaign_id, user_id)` constraint).

## 7. Try the payment webhook endpoint

```powershell
curl -X POST http://localhost:3000/webhooks/payments `
  -H "Content-Type: application/json" `
  -d '{"provider":"stripe","provider_event_id":"evt_test_123","event_type":"payment_intent.succeeded","payload":{"amount":1999,"currency":"eur"}}'
```

Replay the exact same request → response `{"status":"duplicate", ...}`. The
`UNIQUE(provider, provider_event_id)` constraint guarantees we never insert
twice, even under a race.

## 8. Production safety notes

- **Secrets**: never commit `.env`. Use your platform's secret manager
  (Doppler, Vercel/Render/Fly secrets, AWS SSM).
- **TLS**: pin Neon's CA in production (see "When `rejectUnauthorized: false`
  is acceptable" above).
- **Migrations**: run `npm run migration:latest` as a deploy step before the
  app starts. Wrap in CI to fail the deploy if a migration fails.
- **Pool sizing**: Neon's serverless pooler has connection limits. Keep
  `DB_POOL_MAX` modest (5–20). Use Neon's PgBouncer endpoint for serverless.
- **Idempotency**: every external write (webhook, payment mutation) goes
  through a unique key. Never bypass that.
- **Transactions**: long-running work inside `transaction(...)` will hold row
  locks. Keep the campaign join handler short.
- **Validation**: `ValidationPipe` rejects unknown fields (`forbidNonWhitelisted`).
- **Observability**: add request logging (e.g. `pino-http`) and DB query
  logging in non-prod only.
- **Auth**: this scaffold has no auth. Add a guard before exposing it.

## 9. Coexisting with Vendure later

This backend is intentionally a **companion service** rather than a Vendure
replacement. When you bolt Vendure on:

| Concern                              | Owner            |
| ------------------------------------ | ---------------- |
| Catalog (products, variants, prices) | **Vendure**      |
| Inventory & stock movements          | **Vendure**      |
| Customer accounts & checkout         | **Vendure**      |
| Order lifecycle, shipping, refunds   | **Vendure**      |
| Payment provider integrations        | **Vendure**      |
| Group-buying campaigns               | **drop_app**     |
| Campaign participants & quotas       | **drop_app**     |
| Group-deal trigger logic & webhooks  | **drop_app**     |
| Audit/idempotency for campaign ops   | **drop_app**     |

Recommended integration shape:

1. **Don't duplicate the catalog.** Drop the local `products` /
   `product_variants` tables once Vendure exists, or keep them as a thin
   reference table that stores only `vendure_variant_id` plus a denormalized
   snapshot for performance. Campaigns should reference Vendure variant IDs.
2. **Don't duplicate orders.** When a campaign succeeds, drop_app calls
   Vendure's Admin API (or emits an event Vendure consumes) to place the
   real order. drop_app keeps the *campaign participant → order id* mapping.
3. **Webhooks stay here.** This service can keep being the idempotent intake
   for partner webhooks (Stripe, shipping providers) and forward normalized
   events into Vendure via its plugin system or a queue.
4. **Auth boundary.** Use Vendure's customer JWT to authenticate users on
   campaign endpoints — drop_app validates the token, then uses the Vendure
   customer ID as `user_id`.
5. **Shared DB vs separate DB.** Keep them on **separate schemas** (or
   separate databases) to avoid migration collisions. Cross-reference by ID,
   not by foreign key.

That keeps drop_app focused on the one thing Vendure doesn't do well
out-of-the-box: real-time, transactional group-buying coordination.

---

### Simplified parts (call-outs)

- The webhook handler treats every payment event the same way; a real
  implementation would dispatch by `event_type` and update the related order.
- `OrdersService` only lists; no checkout/charge flow yet.
- No auth, no rate limiting, no observability stack.
- The local `products`/`variants` tables will be replaced by Vendure references.
