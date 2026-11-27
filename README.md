# Casper

Splitwise-style shared expenses: groups, invite codes, normalized splits, and simplified settlements. Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase** (Auth + Postgres with RLS).

## Local setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Environment**

   Copy `.env.example` to `.env.local` and set your Supabase project values:

   ```bash
   cp .env.example .env.local
   ```

   - `NEXT_PUBLIC_SUPABASE_URL` — project URL (Dashboard → Settings → API)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon/public key

3. **Database**

   Run the project SQL in the Supabase SQL editor (tables `groups`, `group_members`, `expenses`, `expense_splits`, RLS, RPCs `create_group_with_member` / `join_group_by_invite_code`, and table `GRANT`s for `authenticated`).

   For local auth, you may want to disable **Confirm email** under Authentication → Providers → Email.

4. **Run the app**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Sign up or sign in, create or join a group, then add expenses on the group page.

5. **Checks (optional)**

   ```bash
   npm run lint
   npx tsc --noEmit
   ```

## Integer-cent money model

All money is stored and computed as **integer cents** (`amount_cents`, `owed_cents`) to avoid floating-point drift.

- UI amounts are entered in dollars; conversion uses `dollarsToCents` / `parseDollarsInput` in `src/lib/money.ts` and `src/types/expenses.ts`.
- Display uses `formatCents`.
- Splits live in **`expense_splits`** rows (`expense_id`, `user_id`, `owed_cents`), not JSONB.
- Equal splits use `splitEquallyCents`; suggested settlements use `simplifyDebts` in `src/lib/debt-simplification.ts`.

## Scripts

| Command        | Description              |
| -------------- | ------------------------ |
| `npm run dev`  | Dev server (Turbopack)   |
| `npm run build`| Production build         |
| `npm run start`| Start production server  |
| `npm run lint` | ESLint                   |