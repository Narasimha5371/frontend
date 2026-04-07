# Frontend (Internship Agent)

Next.js dashboard for secure internship discovery and application review.

## Product guardrails

- Shows internship listings only.
- Blocks pay-to-apply opportunities.
- Prioritizes paid internships in listing order.
- Restricts application submission to vetted job IDs from indexed listings.

## Security defaults

- Clerk-protected routes via `src/proxy.ts`.
- Global security headers set in `next.config.ts`:
  - Content Security Policy
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - Referrer and permissions policies
- API calls are no-store and authenticated with Bearer tokens.

## Local development

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

Set environment values in `.env.local`:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Build

```bash
npm run build
npm run start
```
