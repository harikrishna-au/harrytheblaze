# Staging

Staging is a second Cloudflare Worker, `youreselected-staging`, on a `workers.dev` address. It runs the same code as
the real site with its own test database, test sign-in and test payments. Production (`youreselected`) is not touched.

`npm run staging:deploy` stops if a setting belongs to production: the production Supabase project, a live Clerk key,
a live Razorpay key or a Supabase secret key. Staging also sends `noindex` on every page and never loads Google
Analytics, Clarity or the Meta Pixel.

## One-time setup

1. **Supabase:** create a separate project for staging. The migrations do not create every table, so copy the structure
   from production with a schema-only dump (no rows). A new project lets browser roles use every new table, so first
   revoke `anon` and `authenticated` on the `public` schema, then apply the dump's own grants. Create the buckets
   `expert-photos` (public), `expert-proofs` and `se-premium` (both private). Then deploy the functions with
   `--project-ref <staging ref>`. Always pass the ref: this checkout is linked to production.
   Functions that production runs with the JWT check off need `--no-verify-jwt`.
2. **Clerk:** use the app's Development instance, which has its own users. Copy its `pk_test_` and `sk_test_` keys.
3. **Razorpay:** switch the dashboard to Test Mode and create a key pair and a webhook secret.
4. **Staging function secrets** (`supabase secrets set --project-ref <staging ref> ...`):
   - `CLERK_ISSUER`: the development instance's Frontend API URL, `https://....clerk.accounts.dev`
   - `CLERK_AUTHORIZED_PARTIES`: the staging site's address, with no slash at the end
   - `CLERK_SECRET_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`: test values
   - `CONNECT_ADMIN_SECRET`: a new value, not production's
   - Leave `RESEND_API_KEY` unset unless you want staging to send real emails.
5. **Site settings:** `cp .env.staging.example .env.staging` and fill it in.
6. **Cloudflare:** `npx wrangler@4 login`, or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

Anyone with the address can open staging. To limit it to your team, turn on Cloudflare Access for the Worker's
`workers.dev` address in the Cloudflare dashboard.

## Daily use

- `npm run staging:dev` runs the staging Worker on this computer.
- `npm run staging:deploy` builds and publishes it.
- Pushing to the `staging` branch also deploys, through `.github/workflows/staging.yml`. That needs a GitHub
  environment named `staging` with the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and the
  `VITE_...` names from `.env.staging.example` as variables.

Before adding those secrets, limit the `staging` environment to the `staging` branch (GitHub Settings > Environments >
Deployment branches) and protect that branch. Otherwise someone who can push any branch could edit the workflow there
and read the token. Store the secrets in the environment, not the repository, and give the token only the
"Workers Scripts: Edit" permission on this account.

Test on staging, then merge to `main`. Cloudflare builds production from `main` as before.

## Not included

AI interviews and the code arena stay off unless `VITE_BACKEND_URL` and `VITE_ARENA_URL` are set. Do not point them at
the production servers: those accept only production sign-ins and use the production database.
