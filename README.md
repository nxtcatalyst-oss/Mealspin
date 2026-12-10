# MealSpin 🎰

> Spin the wheel. Decide your fate. Eat well.

A Vegas-style meal picker for a group that eats together every week. Press a button, watch the wheel spin, and get a random meal plus suggested sides — with cooldown rules so the same meal doesn't come back too soon.

Live: https://mealspin-gules.vercel.app

## Tech Stack

- **Next.js 14** (App Router) + **TypeScript** — modern full-stack React framework
- **Tailwind CSS** — utility-first styling with custom Vegas color theme
- **Prisma** + **Supabase Postgres** — hosted database
- **Claude Haiku 5.5** (Anthropic API) — side dish suggestions and recipes
- **Framer Motion** — smooth reveal animations
- **date-fns** — date formatting and calculations
- **canvas-confetti** — celebration effect on meal confirmation
- **lucide-react** — icons

## Setup

```bash
# 1. Clone and install
git clone <repo>
cd mealspin
npm install

# 2. Configure environment (see .env.example)
#    DATABASE_URL  Supabase transaction pooler (port 6543, ?pgbouncer=true)
#    DIRECT_URL    Supabase session pooler (port 5432), used for migrations
#    ANTHROPIC_API_KEY

# 3. Create database schema
npx prisma db push

# 4. Seed with sample meals (wipes existing data) and test history
npm run db:seed

# 5. Start development server
npm run dev
```

Open **http://localhost:3000**

## How It Works

### Spin → Preview → Confirm or Reject

The core flow is a 3-step loop:

1. **Spin** — the wheel animates, an eligible meal is selected (not yet saved)
2. **Preview** — the meal is revealed with 3–4 suggested sides (tap "Different sides" for new ones) and a recipe if someone taps "Find Recipe"

Claude's sides and recipe are saved per meal (`meal_ai_cache` table) and reused whenever that meal comes up again, so the API is only called the first time, on "Different sides", or after the meal's details are edited.
3. **Confirm** — writes the selection and its sides to history, starts cooldown
   — or —
   **Reject & Re-spin** — excludes the meal from *this session only* (not from history) and spins again

**Only confirmed selections are saved to history.** Rejected meals are not counted against you.

### Cooldown System

- Default cooldown: **21 days**
- If a meal was confirmed within the last 21 days, it is excluded from the random pool
- Blocked meals are shown in the eligibility status ("X on cooldown")
- Cooldown is configurable: 7 / 14 / 21 / 28 / 42 days via the settings gear icon
- If no eligible meals remain, the app shows an explanation and offers to reduce the cooldown

### Selection History

- Main view: last 7 days of confirmed selections
- Tabs: "This Week" | "Last 3 Weeks" | "All Time"
- Sort: newest first
- Each item shows: meal name, category, timestamp, relative time

## Architecture

```
mealspin/
├── prisma/
│   ├── schema.prisma          # Database models
│   └── seed.ts                # 27 sample meals + test history
├── src/
│   ├── types/index.ts         # Shared TypeScript interfaces
│   ├── lib/
│   │   ├── prisma.ts          # Prisma singleton client
│   │   └── selectionService.ts  # ← Core business logic
│   ├── app/
│   │   ├── api/
│   │   │   ├── meals/         # CRUD for meals
│   │   │   ├── spin/          # POST → pick eligible meal
│   │   │   ├── selections/    # Confirm selections / fetch history
│   │   │   ├── settings/      # Cooldown configuration
│   │   │   ├── ai/sides/      # Claude side dish suggestions
│   │   │   ├── ai/recipe/     # Claude-written recipe
│   │   │   └── health/        # DB check, hit daily by Vercel cron
│   │   ├── page.tsx           # Main spin page
│   │   └── meals/page.tsx     # Meal management
│   └── components/
│       ├── SpinWheel.tsx      # SVG roulette wheel with forwardRef
│       ├── MealReveal.tsx     # Spotlight reveal with confetti
│       ├── HistoryPanel.tsx   # Tabbed selection history
│       ├── MealManager.tsx    # Full CRUD list
│       ├── MealForm.tsx       # Add/edit form with tag input
│       ├── EligibilityStatus.tsx  # Status pill + cooldown selector
│       └── NoEligibleMealsPanel.tsx  # Fallback when pool is empty
```

The eligibility algorithm lives entirely in `src/lib/selectionService.ts` — pure, testable, no side effects:

```typescript
getEligibilityResult(allMeals, history, cooldownDays, sessionRejectedIds)
// → { eligibleMeals, blockedMeals, sessionRejectedMeals, totalEnabled }
```

## Useful Commands

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run db:seed      # Reset and re-seed database
npm run db:studio    # Open Prisma Studio (visual DB browser)
npm run db:reset     # Full reset + reseed
```

## Deployment

Hosted on Vercel, with the database on Supabase (free tier).

```bash
vercel --prod --scope brenden-s-projects-a2a323ba --yes
```

Set `DATABASE_URL`, `DIRECT_URL` and `ANTHROPIC_API_KEY` in the Vercel project's environment variables.

**Keeping the database awake:** free Supabase projects pause after about a week without activity. `vercel.json` schedules a daily cron that calls `/api/health`, which runs one query. If the site ever shows "Can't reach the meal list", check the project in the Supabase dashboard and restore it.

**Database access:** row level security is on for all tables and the public `anon`/`authenticated` roles have no access. The app connects directly as `postgres` through Prisma, which isn't affected.

## Future Upgrades

- **Auth** — add NextAuth.js; the schema has `selectedBy` field ready to go
- **Group voting** — add a "veto" mechanic where multiple users vote before confirming
- **Notifications** — post the week's pick and sides to the group chat
- **Scheduling** — "Plan meals for the week" view
- **Rejection analytics** — separate `spin_events` table to track why meals get rejected
- **Weighted randomness** — give recently-added meals higher spin weight
- **Ingredient notes** — attach shopping list items to each meal

---

*MealSpin — built with Next.js, Prisma, and a touch of Vegas magic.*
