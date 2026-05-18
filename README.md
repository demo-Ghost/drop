# drop_app monorepo — NestJS group-buying backend + Vendure

Two services that share the same Neon Postgres database, one schema each:

| App          | Path            | Port | DB schema | Role                                            |
| ------------ | --------------- | ---- | --------- | ----------------------------------------------- |
| **drop-app** | `apps/drop-app` | 3000 | `public`  | Group-buying campaigns, custom webhooks         |
| **Vendure**  | `apps/vendure`  | 3001 | `vendure` | Catalog, customers, orders, payments, Admin UI  |

drop-app uses **Knex + Objection.js**. Vendure uses **TypeORM** internally
(don't fight it — let it own its schema).

## Repo layout

```
drop_app/
├── package.json                # npm workspaces root
├── README.md
├── .gitignore
└── apps/
    ├── drop-app/               # NestJS service (this used to be the root)
    │   ├── src/
    │   ├── db/                 # Knex migrations + seeds
    │   ├── knexfile.ts
    │   └── package.json
    └── vendure/                # Vendure server + dashboard
        ├── src/
        │   ├── vendure-config.ts
        │   ├── index.ts
        │   ├── index-worker.ts
        │   └── plugins/
        ├── static/
        └── package.json
```

## 1. Install everything

From the repo root:

```powershell
npm install
```

The root [package.json](package.json) declares `apps/*` as npm workspaces.

## 2. Configure environment

Each app has its own `.env`. **Use the same `DATABASE_URL`** in both — only
the schema differs.

`apps/drop-app/.env` (already exists; based on
[apps/drop-app/.env.example](apps/drop-app/.env.example)):

```
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require"
```

`apps/vendure/.env`:

```
APP_ENV=dev
PORT=3001
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require"
DB_SCHEMA=vendure
COOKIE_SECRET=<long random string>
SUPERADMIN_USERNAME=superadmin
SUPERADMIN_PASSWORD=<change me>
```

> The `vendure` schema is auto-created by `npm run ensure-schema` (which
> runs as a `predev:server` hook). You can also create it manually:
> `CREATE SCHEMA IF NOT EXISTS vendure;`.

## 3. Run drop-app migrations

```powershell
npm run drop:migrate
```

Knex migrations live in
[apps/drop-app/db/migrations/](apps/drop-app/db/migrations/) and target the
`public` schema. The Vendure-takeover migration
([20260516000000_vendure_takes_catalog.ts](apps/drop-app/db/migrations/20260516000000_vendure_takes_catalog.ts))
drops the local `products` / `product_variants` tables and replaces the
`product_variant_id` FK columns with a `vendure_variant_id` text column on
both `campaigns` and `order_items`.

## 4. Start both services

In two terminals:

```powershell
# Terminal 1 — drop-app on http://localhost:3000
npm run drop:dev

# Terminal 2 — Vendure server + worker + dashboard on http://localhost:3001
npm run vendure:dev
```

Vendure URLs:

- Admin GraphQL: <http://localhost:3001/admin-api>
- Shop GraphQL: <http://localhost:3001/shop-api>
- Admin Dashboard: <http://localhost:3001/dashboard> (default
  `superadmin` / your `SUPERADMIN_PASSWORD`)
- GraphiQL: <http://localhost:3001/graphiql/admin>

## 5. Wire a campaign to a Vendure variant

1. In the **Vendure dashboard**: Catalog → Products → create one with at
   least one variant. Copy the **variant ID** (visible via GraphQL or in
   the URL).
2. Create a campaign in drop-app referencing that ID:

```powershell
curl -X POST http://localhost:3000/campaigns -H "Content-Type: application/json" `
  -d '{"vendure_variant_id":"<VENDURE_VARIANT_ID>","title":"Spring drop","min_quantity":10,"max_quantity":100,"starts_at":"2026-05-01T00:00:00Z","ends_at":"2026-12-31T00:00:00Z"}'
```

3. Create a user and join:

```powershell
curl -X POST http://localhost:3000/users -H "Content-Type: application/json" `
  -d '{"email":"alice@example.com"}'

curl -X POST http://localhost:3000/campaigns/<CAMPAIGN_ID>/join `
  -H "Content-Type: application/json" `
  -d '{"userId":"<USER_ID>","quantity":2}'
```

The transactional join flow (`SELECT … FOR UPDATE`, dedup-protected) lives in
[apps/drop-app/src/campaigns/campaigns.service.ts](apps/drop-app/src/campaigns/campaigns.service.ts).

## 6. Try the payment webhook endpoint

```powershell
curl -X POST http://localhost:3000/webhooks/payments `
  -H "Content-Type: application/json" `
  -d '{"provider":"stripe","provider_event_id":"evt_test_123","event_type":"payment_intent.succeeded","payload":{"amount":1999,"currency":"eur"}}'
```

Replay → `{"status":"duplicate", ...}`. Backed by
`UNIQUE(provider, provider_event_id)`.

## 7. Test the Neon connection

From `apps/drop-app/`:

```powershell
node -r dotenv/config -e "const k=require('knex')({client:'pg',connection:{connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false}}}); k.raw('select now() as now, current_database() as db').then(r=>{console.log(r.rows);return k.destroy()}).catch(e=>{console.error(e);process.exit(1)});"
```

## 8. Division of responsibility

| Concern                              | Owner                  |
| ------------------------------------ | ---------------------- |
| Catalog (products, variants, prices) | **Vendure**            |
| Inventory & stock movements          | **Vendure**            |
| Customer accounts & checkout         | **Vendure**            |
| Order lifecycle, shipping, refunds   | **Vendure**            |
| Payment provider integrations        | **Vendure**            |
| Admin UI for catalog/orders          | **Vendure dashboard**  |
| Group-buying campaigns               | **drop-app**           |
| Campaign participants & quotas       | **drop-app**           |
| Custom partner webhooks (idempotent) | **drop-app**           |

Cross-reference by **ID only**, never by foreign key — Vendure lives in its
own schema and migrates on its own cadence. drop-app stores
`vendure_variant_id` as `text` for that reason.

## 9. When a campaign succeeds → place a Vendure order (not yet implemented)

Intended flow:

1. drop-app detects `current_quantity >= min_quantity` past `ends_at`.
2. drop-app calls Vendure's Admin API for each participant: `addItemToOrder`
   → `transitionOrderToState` → `addPaymentToOrder`.
3. drop-app records the resulting Vendure order ID on the
   `campaign_participants` row.

Add a `VendureClient` service in drop-app (e.g. `graphql-request` against
`http://vendure:3001/admin-api` with a service-account token) when you wire
this up.

## 10. Production safety notes

- **Secrets**: never commit any `.env`. Use your platform's secret manager.
- **TLS**: pin Neon's CA in production. Update both
  [apps/drop-app/knexfile.ts](apps/drop-app/knexfile.ts) and
  [apps/vendure/src/vendure-config.ts](apps/vendure/src/vendure-config.ts).
- **Migrations**: drop-app uses Knex (`npm run drop:migrate`); Vendure uses
  TypeORM (`npm run vendure:migrate`). Run both as deploy steps.
- **Pooling**: use Neon's `-pooler` host. Vendure's worker holds its own
  connection — keep `DB_POOL_MAX` modest in both apps.
- **Schema isolation**: never let Vendure write to `public` or drop-app to
  `vendure`. The `DB_SCHEMA` setting + Knex's default `public` search_path
  keep them apart.
- **Auth boundary**: when you're ready, validate Vendure's customer JWT in
  drop-app and use the Vendure customer ID as a separate
  `vendure_customer_id` column on `users`.

---

### Simplified / not yet built

- No `VendureClient` in drop-app yet — campaigns just store the variant ID.
- No campaign-success → Vendure order placement flow.
- Webhook handler treats every payment event the same way.
- No auth, no rate limiting, no observability stack on drop-app.
- Custom drop-app admin UI for campaigns is planned but not built —
  Vendure's dashboard handles catalog/orders today.
