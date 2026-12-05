# Pickfoo accounts portal

Next.js 16 (App Router, **webpack** mode) finance portal at accounts.pickfoo.in: restaurant and partner ledgers, orders, expenses, employees, adjustments, Excel export.

There is no separate backend: it calls the accounts routes in `backend/admin-api` (`src/modules/accounts/`) via `NEXT_PUBLIC_API_URL`.

## Commands

```bash
npm run dev         # port 3004
npm run typecheck   # run after every change
npm run lint
```

(This repo uses npm: it has `package-lock.json`.)

## Layout

- `src/app/(portal)/<section>/page.tsx`: authed pages; `src/app/login/` is public.
- `src/lib/axios.ts` + `src/lib/api/`: API calls. React Query for fetching, Zustand in `src/store/`.
- `src/lib/export-excel.ts`: Excel export (month selection).
- `src/proxy.ts`: Next 16 auth middleware.

Money figures shown here are used for real payouts: when changing a calculation, check it matches the backend ledger logic rather than recomputing on the client.
