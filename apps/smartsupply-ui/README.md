# SmartSupply UI

Next.js 14 (App Router) admin + merchant front-end for the SmartSupply
matching engine.

```powershell
# from repo root
npm install
npm run smartsupply:dev      # backend on :3002
npm run smartsupply-ui:dev   # this app on :3003
```

Pages:
- `/` — landing
- `/admin/matching` — review pending product match suggestions, accept/reject
- `/merchant/products/search` — merchant-facing fuzzy search with friendly labels

API base: `NEXT_PUBLIC_API_BASE` (defaults to `http://localhost:3002`).
