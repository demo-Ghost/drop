# SmartSupply — AI-Assisted Product Matching

A NestJS module/service for B2B ordering apps. Takes messy merchant input
("κόκα κουτάκι", "COCA COLA 24X330"), extracts structured attributes,
searches supplier catalogs, scores candidates, and lets a human confirm.

**Philosophy**: AI helps interpret messy text. Postgres is the source of truth.
Every uncertain match is human-confirmed.

## Architecture

```
HTTP request
  └─ ProductExtractionService ── AiProductParserProvider (mock | openai | …)
       └─ ProductSearchService ── Meilisearch (or Postgres ILIKE fallback)
            └─ ProductMatchingService ── confidence scoring, identical|equivalent|substitute
                 └─ ProductNormalizationService ── accept / reject suggestions, write canonical links
```

Tables: `suppliers`, `merchants`, `supplier_products`, `merchant_products`,
`canonical_products`, `product_match_suggestions`, `confirmed_product_matches`,
`uploaded_documents`, `product_parsed_rows`. All in schema `smartsupply`
(set via `DB_SCHEMA`).

## Setup

```powershell
# 1. Start Meilisearch
cd apps/smartsupply
docker compose up -d meilisearch

# 2. Configure env (uses same Neon DB as the rest of the monorepo)
copy .env.example .env
# edit DATABASE_URL — same string you used for drop-app

# 3. Install (root, npm workspaces)
cd ../..
npm install

# 4. Migrate + seed
npm --workspace apps/smartsupply run migration:latest
npm --workspace apps/smartsupply run seed:run
npm --workspace apps/smartsupply run search:reindex

# 5. Run
npm run smartsupply:dev   # http://localhost:3002
```

## REST API

```
POST   /product-extraction/raw                       { rawName }
POST   /product-search/supplier-products             { query, filters?, limit? }
POST   /product-search/canonical-products            { query, filters?, limit? }
POST   /product-matching/raw                         { rawInput, merchantId? }
POST   /product-matching/merchant-product/:id/supplier-suggestions
POST   /product-matching/supplier-product/:id/canonical-suggestions
GET    /admin/product-match-suggestions?status=pending&minConfidence=0.75
PATCH  /admin/product-match-suggestions/:id/accept   { userId? }
PATCH  /admin/product-match-suggestions/:id/reject
POST   /uploads/mock                                 { type, rows: [...] }
GET    /uploads/:id/parsed-rows
POST   /uploads/:id/generate-suggestions
```

### Quick test

```powershell
curl -X POST http://localhost:3002/product-matching/raw `
  -H "Content-Type: application/json" `
  -d '{"rawInput":"COCA COLA 24X330"}'
```

## Confidence model

| Range | Behavior |
|---|---|
| ≥ 0.95 | Auto-match allowed (still recorded as a suggestion for audit) |
| 0.75 – 0.95 | Needs human review |
| < 0.75 | Low confidence; suggestion not persisted (unless `identical`) |

Boosts: brand match, product type match, unit size match, package quantity match,
package type match, variant match, prior confirmed match by same merchant.
Penalties: brand conflict, variant conflict (e.g. classic vs zero), size/qty conflict, unavailable.

Match types: **identical** (same brand/size/qty/variant), **equivalent** (same
function, brand absent or matching), **substitute** (different brand,
same product type — never auto-matched).

## Replacing the mock AI parser

`AiProductParserProvider` is the seam. To use a real LLM:

1. Implement a new class with `extractFromRawName()` + `extractFromParsedRow()`.
2. Wire it in [`product-extraction.module.ts`](src/product-extraction/product-extraction.module.ts) based on `AI_PARSER_PROVIDER`.
3. Set `AI_PARSER_PROVIDER=openai` (or your value) in `.env`.

The interface is sync-friendly via Promise so deterministic and remote
implementations are interchangeable. **Do not** make the LLM the source of
truth — its output flows through the same scoring + confirmation pipeline.

## Search engine

Meilisearch is preferred. If unreachable at boot, the service logs a warning
and falls back to Postgres `ILIKE` on `raw_name`/`normalized_name`/`brand`.
Re-run `npm run search:reindex` after bulk inserts.

## What's intentionally not built

- Real OCR for invoices — `UploadProcessingService` ships a `DocumentParser`
  interface and a mock-JSON ingest path; plug a real parser in later.
- pgvector hybrid search — add as a second `ProductSearchService` strategy.
- Auth/authorization — the matching engine trusts caller context; integrate
  with the host app's guards.
