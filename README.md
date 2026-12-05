<div align="center">

<img src="public/favicon.svg" alt="you’re selected" width="64" height="64" />

# you’re selected

**Practice the real placement rounds. Then talk to someone who just got placed.**

Cognitive games and communication rounds modelled on company assessments (Accenture is the current campaign), plus paid 20-minute 1:1 calls with recently placed seniors.

[Live site](https://youreselected.in) · [Report an issue](https://github.com/harikrishna-au/gbar_made_easy/issues)

**6,165 registered users** (total sign-ups per the Clerk dashboard, 8 Dec 2025 – 9 Nov 2026). Licensed under MIT.

</div>

---

## What it is

you’re selected is a placement-prep web app for final-year engineering students in India. It has two offers:

| Offer | What the student gets | How it's paid |
| --- | --- | --- |
| **Practice** | Company-style cognitive games and communication rounds, with extra levels and the full communication rounds behind Premium | One-time Premium purchase via Razorpay |
| **Connect 1:1** | A 20-minute live call with a recently placed senior | Paid per booking. The team confirms the slot and sends one meeting link to both sides. |

Connect is operated manually on purpose. Student-facing copy should keep saying so. See [`PRODUCT.md`](PRODUCT.md) for users, positioning and brand rules, and [`docs/connect-admin-v1.md`](docs/connect-admin-v1.md) for the operator workflow.

## Features

- **Cognitive games.** Matrix Flow, Balloon Math, Hidden Maze for Accenture. Geo-Sudo, Grid, Motion, Switch, Digit, BART, Mapping, Dual Task and Inductive challenges for Cognizant. Best scores and attempts are saved per game.
- **Communication rounds.** Two company patterns (Accenture, Cognizant) covering conversation, listening, reading aloud, repeat, fill-in-the-blank, error correction, speaking topic and written email. Question audio is Amazon Polly; answers are scored with AI feedback.
- **Connect 1:1.** Browse seniors, pick a slot, pay, and get a confirmation. Includes an expert onboarding flow (`/placed-guru`) and a super-admin queue at `/admin?tab=connect`.
- **AI interview**, **Forge** (resume builder), **Radar** (job match) and a **coding-questions checklist** are available to Premium users.
- **Placement links.** Public, no-sign-in pages at `/placement/:code` for a single opportunity (company, role, package, skills, how to apply, FAQs). Share a short code such as `tcs-nov26`, or the job's UUID. `/placement` shows a code box. Jobs are posted and toggled active from the admin Jobs tab, and the AI `parse-job` function fills the details from a pasted description.
- **Blog** with write, my-posts and admin views.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 5, Tailwind CSS 3, shadcn/ui (Radix), Framer Motion, GSAP, React Router 6, TanStack Query |
| Auth | [Clerk](https://clerk.com) |
| Database and functions | [Supabase](https://supabase.com) (Postgres, row-level security, Deno edge functions) |
| Payments | Razorpay (PayU webhook also present) |
| Email | Resend |
| AI backend | FastAPI on AWS Lambda (via Mangum), DynamoDB, S3, Bedrock/OpenAI, Amazon Polly |
| Hosting | Vercel (frontend), AWS SAM (backend) |

## How it fits together

```
Browser (React + Vite, Vercel)
   ├── Clerk ............ sign-in, session tokens
   ├── Supabase ......... Postgres + RLS (jobs, bookings, scores, blog)
   │      └── Edge functions: payments, Connect bookings, admin, resume/job parsing
   ├── Razorpay ......... checkout; webhooks land in Supabase functions
   └── FastAPI (AWS Lambda) .. AI interview, resume, game and communication grading
          └── DynamoDB, S3, Bedrock/OpenAI, Polly
```

Public pages (landing, blog, `/placement`) read Supabase with the anon key under RLS. Anything that moves money or writes on a user's behalf goes through an edge function that verifies the Clerk token first.

## Routes

| Area | Paths |
| --- | --- |
| Marketing | `/`, `/about`, `/share`, `/terms`, `/refund` |
| Practice | `/dashboard`, `/dashboard/:companyId`, `/game/*` (matrix, balloon, hidden-maze, geo-sudo, grid-challenge, motion, switch, digit, bart, inductive, dual-task), `/game/communication`, `/game/communication-p2` |
| Premium tools | `/ai-interview`, `/forge`, `/radar`, `/coding-questions` |
| Connect 1:1 | `/connect`, `/connect/:expertId`, `/placed-guru` |
| Placement | `/placement`, `/placement/:code` (public) |
| Blog | `/blog`, `/blog/write`, `/blog/my`, `/blog/:slug` |
| Admin | `/admin`, `/admin/blog`, `/admin/connect` |
| HackWithInfy | `/hackwithinfy/*` |

## Repository layout

```
.
├── src/                      # React app
│   ├── pages/                # Routes: landing, dashboard, games, connect, forge, radar, blog…
│   │   ├── connect/          # Connect 1:1 booking flow
│   │   ├── communication-rounds/      # Accenture pattern
│   │   └── communication-rounds-p2/   # Cognizant pattern
│   ├── components/           # Shared UI; ui/ holds shadcn primitives
│   ├── hooks/ lib/ utils/    # Premium status, Razorpay, activity results, helpers
│   └── integrations/         # Supabase client
├── supabase/
│   ├── migrations/           # Schema and RLS
│   └── functions/            # Edge functions (payments, bookings, admin, resume/job parsing…)
├── backend/                  # FastAPI app packaged for Lambda (interview, resume, games)
├── communication-backend/    # Standalone FastAPI service for communication grading
├── docs/                     # Operator documentation
├── template.yaml             # AWS SAM template
├── deploy.sh                 # SAM build and deploy helper
└── PRODUCT.md                # Product and brand context
```

## Getting started

### Prerequisites

- Node.js 18+ and npm (a `bun.lockb` is also present if you prefer Bun)
- A Clerk application, a Supabase project and a Razorpay account (test mode is fine)
- Optional, for the AI backend: Python 3.11+, and AWS credentials

### 1. Run the frontend

```bash
git clone https://github.com/harikrishna-au/gbar_made_easy.git
cd gbar_made_easy
npm install
# create .env with the variables listed below
npm run dev
```

The app starts on the Vite dev server at `http://localhost:8080`, which proxies `/api` to `http://localhost:8000`. Most screens sit behind Clerk sign-in, so the Clerk key is required.

### 2. Environment variables

Create a `.env` in the repo root. `.env*` files are git-ignored.

| Variable | Purpose |
| --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |
| `VITE_RAZORPAY_KEY_ID` | Razorpay key id (public) |
| `VITE_BACKEND_URL` | Base URL of the FastAPI backend |
| `VITE_AZURE_SPEECH_KEY`, `VITE_AZURE_SPEECH_REGION` | Azure Speech, used by the speaking rounds |

Never put secret keys in a `VITE_` variable. Everything with that prefix is shipped to the browser.

### 3. Supabase

```bash
supabase link --project-ref <your-project-ref>
supabase db push                    # apply migrations
supabase functions deploy           # deploy edge functions
```

Set the secrets the functions read:

```bash
supabase secrets set \
  CLERK_SECRET_KEY=... \
  RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=... RAZORPAY_WEBHOOK_SECRET=... \
  RESEND_API_KEY=... FROM_EMAIL=... \
  CONNECT_ADMIN_SECRET=... CONNECT_ADMIN_EMAIL=... \
  OPENAI_API_KEY=... \
  GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=...
```

Other functions also read `PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT`, `RAZORPAY_MONTHLY_PLAN_ID` and `COUPON_CODES_JSON`. `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided by Supabase. `FROM_EMAIL` must be a sender verified in Resend. The Connect operator setup is in [`docs/connect-admin-v1.md`](docs/connect-admin-v1.md).

### 4. Backend (optional for local work)

The AI interview, resume parsing and game APIs live in `backend/`.

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cd ..
uvicorn backend.main:app --reload --port 8000
```

Then either set `VITE_BACKEND_URL=http://localhost:8000` or rely on the dev server proxying `/api` to that port. Environment variables read by the backend:

`OPENAI_API_KEY`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `INTERVIEW_TABLE`, `RESUME_BUCKET_NAME`, `ALLOWED_ORIGINS` (comma-separated, for CORS).

The communication grading service is separate:

```bash
cd communication-backend
pip install -r requirements.txt
python main.py        # serves on :8000
```

It needs NLTK data; run `python download_nltk.py` once.

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| `/placement/<code>` shows "Couldn't load", and the console shows a `400` from `/rest/v1/jobs` | A column the page selects is missing in your Supabase project. Run the migrations (`supabase db push`), in particular the ones adding `jobs.code` and `jobs.details`, then reload the schema cache with `notify pgrst, 'reload schema';`. |
| `/placement/<code>` shows "Code not found" | The job does not exist, is toggled Inactive in the admin Jobs tab, or the code has a typo. Only active jobs are public. |
| Blank screen or redirect loop after sign-in | `VITE_CLERK_PUBLISHABLE_KEY` is missing or belongs to a different Clerk instance. |
| `/api/...` requests fail locally | The backend is not running on port 8000, or `VITE_BACKEND_URL` points elsewhere. |
| Edge function returns 401 or 500 | A secret is missing. Check `supabase secrets list` against the list above and read the function logs in the Supabase dashboard. |
| Deep links 404 on a new host | The host needs the single-page-app rewrite that `vercel.json` provides. |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm run build:dev` | Build in development mode |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

## Deployment

- **Frontend:** Vercel. `vercel.json` rewrites every path to `index.html` so client-side routes work. Set the `VITE_*` variables in the Vercel project.
- **Backend:** AWS SAM. `deploy.sh` reads credentials from `backend/.env`, builds the container image (Docker required, so dependencies compile for Linux) and deploys `template.yaml`. Read the script before running it, because it expects specific keys in `backend/.env`.
- **Supabase:** `supabase db push` and `supabase functions deploy`, as above.

## Design principles

The UI follows a calm, near-monochrome stone-and-ink look, with Merriweather for display headings and Inter for interface text. A few rules apply when changing it:

- No generic "AI colours": purple gradients, amber glow or neon accents.
- Both offers (practice and Connect 1:1) must be visible on any selling surface.
- Never invent placement rates, company partnerships or testimonials.
- Keep money and the next action obvious. Keep the voice direct and campus-plain.

Full context is in [`PRODUCT.md`](PRODUCT.md).

## Contributing

1. Branch from the default branch.
2. Run `npm run lint` and `npm run build` before opening a pull request.
3. Keep changes focused and describe what a reviewer should look at.

## License

Released under the terms in [`LICENSE`](LICENSE).
