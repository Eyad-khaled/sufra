# Sufra · سفرة

QR menus and table ordering for restaurants, in Arabic and English.

Each table has its own QR code. A guest scans it and gets the restaurant's menu, styled in the restaurant's colours. They order from their phone. The order appears on the kitchen screen right away. Waiters see which tables have food ready, who called them and who wants the bill. The owner sees the night's numbers and can edit the menu during service.

The demo restaurant is **OOZE**, a smash-burger place. A second one, **Habba Coffee**, shows the restaurant switcher and a different look. All orders, guests and sales in the demo are generated.

## Run it

Sufra runs on [Supabase](https://supabase.com): Postgres, Auth and Realtime. Copy `.env.example` to `.env.local` and fill in your project's URL and publishable key, then:

```bash
npm install
npm run dev          # http://localhost:3220 in this workspace; Next's default is 3000
```

The database schema, functions and demo data live in `supabase/migrations/`. Apply them in order to a new project (Supabase CLI: `supabase db push`). Migration 0004 seeds two demo restaurants with two weeks of service, and a `pg_cron` job reseeds them every night at 02:00 UTC. Open `/demo` to pick a screen. Every demo account uses the password `sufra-demo`:

| Screen  | Path          | Demo account        |
| ------- | ------------- | ------------------- |
| Guest   | `/t/<token>`  | none (scan a table) |
| Kitchen | `/kitchen`    | kitchen@sufra.demo  |
| Floor   | `/floor`      | waiter@sufra.demo   |
| Owner   | `/app`        | owner@sufra.demo    |

The best way to see it: open a guest menu on your phone and the kitchen screen on a laptop, then place an order. **Reset demo data**, in the owner sidebar, reseeds the demo (at most once a minute).

In the Supabase dashboard, under Authentication → URL Configuration, set the Site URL to where the app runs. Sign-up confirmation emails link to `/auth/confirm` on it.

Other scripts: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npm run db:gen-demo`, which regenerates migration 0003 from `src/lib/db/seed-data.ts`.

## What's in it

**Guest** (`/t/[token]`)
- Themed menu with categories, tags and sold-out states.
- Option groups with min/max rules.
- Cart with service and VAT worked out.
- Live order tracker, "call waiter" and "ask for the bill".
- Each restaurant chooses whether guests stay anonymous or must leave a name and phone number (optional or required). A guest who gives them can be remembered on that device.

**Kitchen** (`/kitchen`)
- Board with New, Cooking and Ready columns.
- Chime on new tickets; timers turn amber, then red.
- Marking an item sold out hides it from every guest immediately.

**Floor** (`/floor`)
- Table grid by zone, coloured by state.
- A task list of waiter calls, food to run and bills to settle.

**Owner** (`/app`)
- Overview: today vs. the same time yesterday, 14-day revenue, best sellers, busy hours, prep time and share of named guests.
- Orders history with filters.
- Menu editor, with a live preview of each item in the restaurant's theme.
- Tables & QR: printable tent cards, plus rotating a table's code.
- Brand editor: presets, colours, typeface, layout, corners and texture. It checks contrast and shows a live phone preview.
- Settings: guest identity, service/VAT, default language, Arabic digits.

**Everywhere**
- Full Arabic and English.
- Right-to-left layout.
- Optional Arabic-Indic digits.

## Architecture

- **Next.js 16 App Router.** Pages are server components that query Supabase with the visitor's session (`lib/supabase/server.ts`), so Row Level Security applies to every read. `proxy.ts` refreshes the auth session on staff routes.
- **Postgres on Supabase.**
  - Money is stored as integers in piasters, times as epoch milliseconds.
  - Order lines copy names and prices when the order is placed, so later menu edits don't change past orders.
  - Order numbers restart each day in the restaurant's own timezone.
- **Writes go through the database.**
  - Guests have no account. They call `place_order` and `request_service`, security-definer functions that check the table token, re-price every line from the menu, validate option rules and rate-limit the table.
  - Kitchen and floor actions call `set_order_status`, `settle_table`, `resolve_request` and `set_item_available`, which check the caller's role at that order's restaurant.
  - Owners edit menus, tables and settings with plain inserts and updates, which RLS limits to restaurants they manage.
- **Realtime.**
  - Triggers on orders, requests and items send a Supabase Realtime broadcast to `restaurant:<id>` (a private channel; RLS on `realtime.messages` admits only that restaurant's staff) and `table:<token>` (the guest's channel).
  - Events carry no data. A client that hears one re-fetches its snapshot. It also re-fetches on (re)connect and when the tab becomes visible again, so a missed event can't leave a screen out of date.
- **Theming.**
  - A restaurant's theme is a small JSON object, turned into `--m-*` CSS variables.
  - The guest app, the brand preview and the item preview all render the same components.
- **i18n.** A flat en/ar dictionary in `lib/i18n/messages.ts` holds the copy. Menu content has an English and an Arabic field for every name.

### Data model

`auth.users` → `profiles` · `restaurants` → `memberships` (owner · manager · kitchen · waiter)

`restaurants` → `dining_tables` (random token in the QR) · `categories` → `items` ↔ `option_groups` → `options`

`dining_tables` → `guest_sessions` → `orders` → `order_items`, `order_events` · `service_requests`

### Security model

- **Staff accounts** use Supabase Auth (email and password, with email confirmation). Sessions live in cookies managed by `@supabase/ssr`.
- **Row Level Security** is on for every table. Anyone can read restaurants and menus; only a restaurant's staff can read its tables, orders and requests; only owners and managers can change its menu, tables and settings.
- **No secret key in the app.** The server uses the same publishable key as the browser. Everything privileged runs in database functions that check who is calling.
- **Guests** hold only the table token. It can be rotated from Tables & QR, which kills any printed copy. A guest sees only their own table's orders.
- **Prices** are always recomputed in the database; whatever the client sends is ignored.

## Before selling it

- Turn on leaked-password protection and set up a custom SMTP sender in Supabase Auth (the built-in sender is rate-limited).
- Add rate limiting on login and sign-up at the edge.
- Add billing (e.g. a monthly plan per restaurant) and a custom domain.
