This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (hooks, utils, shared components) outside `src/app/`; a component used by only one screen lives in that screen's file.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Tabs: native uses `NativeTabs` in `src/app/_layout.tsx`; web uses a themed top bar built with `expo-router/ui` in `src/app/_layout.web.tsx`. Add or rename tabs in both. Tab root screens hide their Stack header on web (the top bar replaces it).
- Docs: https://docs.expo.dev/router/introduction.md

## Project layout

- `src/lib/` — plain TypeScript, no React: Supabase queries, auth actions, date helpers (`dates.ts`), notification scheduling, theme tokens (`theme.ts`: colors, spacing, font sizes, navigation themes).
- `src/providers/` — React context providers and their hooks (`AuthProvider.tsx`, `SettingsProvider.tsx`).
- `src/hooks/` — other React hooks (`useNow`, `useReminders`, `useAppTheme`). Style components with `createThemedStyles` from `@/hooks/useAppTheme`. Spread `...t.readableWidth` into each screen's content container so it stays a centered column on desktop web and iPad.
- `src/components/` — UI used by more than one screen (create it when needed). Single-use components stay in their screen's file with their own `createThemedStyles` hook (e.g. `useAccountStyles` in `src/app/settings/index.tsx`).

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Supabase

Backend is Supabase (`@supabase/supabase-js`). Docs: https://supabase.com/docs/reference/javascript/introduction

- The single client lives in `src/lib/supabase.ts`. Don't create others. The session is persisted via `expo-sqlite/localStorage`; keep it that way.
- All queries go in `src/lib/` (e.g. `entries.ts`), not in screens or components. Check `error` and throw it.
- Auth: every user starts as an anonymous Supabase user (`ensureSession()` in `src/lib/account.ts`). Get the current user with `useUser()` / `useUserId()` from `src/providers/AuthProvider.tsx`; `user.is_anonymous` says whether they have an account.
- Accounts (`src/lib/account.ts`, which also has `signOut`): Sign in with Apple (iOS only — Android and web would need Apple's web sign-in: a Services ID and a client secret that expires every 6 months, not set up) and Google (all platforms). "Create account" links the provider to the current anonymous user with `linkIdentity` (same user id, entries kept); "Sign in" switches to an existing account. Apple uses the native sheet + `signInWithIdToken`/`linkIdentity` with a nonce; Google uses the browser OAuth flow (`expo-web-browser`, PKCE, `exchangeCodeForSession`). There is intentionally no email/password auth, to avoid paying for transactional email.
- Env vars: `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` (gitignored). EAS builds need them set as EAS environment variables too. Never put the service-role/secret key in an `EXPO_PUBLIC_` variable; those ship in the app bundle.
- There are no migrations. The schema below is the source of truth for agents and is edited by hand in the Supabase dashboard. Don't change the schema or policies without asking, and whenever a table or its policies change, update this section to match.

### Schema

```sql
create table public.entries (
  id bigint generated always as identity not null,
  user_id uuid not null default auth.uid (),
  day date not null,
  message text null,
  reflection text null,
  satisfied boolean null,
  updated_at timestamp with time zone not null default now(),
  constraint entries_pkey primary key (id),
  constraint entries_user_id_day_key unique (user_id, day),
  constraint entries_user_id_fkey foreign KEY (user_id) references auth.users (id) on delete CASCADE,
  constraint entries_message_for_tomorrow_check check ((char_length(message) <= 500)),
  constraint entries_reflection_message_check check ((char_length(reflection) <= 500))
);
```

- One row per user per day. `message` is the note written the night before for that `day`; `satisfied` and `reflection` are filled in that evening. Writes upsert with `onConflict: "user_id,day"`.
- The 500-char limits are mirrored by `MAX_TEXT_LENGTH` in `src/lib/entries.ts`. Keep them in sync.

```sql
create table public.settings (
  user_id uuid not null default auth.uid() primary key
    references auth.users (id) on delete cascade,
  reflection_start_hour smallint not null default 21
    check (reflection_start_hour between 0 and 23),
  reflection_end_hour smallint not null default 0
    check (reflection_end_hour between 0 and 6),
  appearance text not null default 'system'
    check (appearance in ('system', 'light', 'dark')),
  updated_at timestamp with time zone not null default now()
);

grant select, insert, update, delete on table public.settings to authenticated;
```

- One row per user: the settings synced across their devices. Queries are in `src/lib/settings.ts`; writes upsert with `onConflict: "user_id"`.
- `SettingsProvider` keeps `localStorage` as the instant/offline copy and syncs with this row: on user change or app foreground it loads the row (or creates it from local values if missing); local changes are pushed in order, and a failed push is retried on the next load instead of being overwritten.
- `reminderEnabled` is deliberately per-device (notification permission is per-device) and not stored here.
- The defaults and the `reflection_end_hour` max (6) are mirrored by `DEFAULT_SYNCED` and `MAX_REFLECTION_END_HOUR` in `src/providers/SettingsProvider.tsx`. Keep them in sync.

### Row Level Security

RLS is enabled on `entries` and `settings`, each with one policy. The `authenticated` role includes anonymous sign-ins.

```sql
create policy "Users manage their own entries"
on public.entries
as permissive
for all
to authenticated
using ((auth.uid() = user_id))
with check ((auth.uid() = user_id));

create policy "Users manage their own settings"
on public.settings
as permissive
for all
to authenticated
using ((auth.uid() = user_id))
with check ((auth.uid() = user_id));
```

Because RLS scopes every query to the current user, reads don't filter by `user_id`. Never disable RLS or add policies that widen access.

New tables created in the SQL editor aren't automatically granted to the API roles in this project: without an explicit `grant ... to authenticated`, queries fail with "permission denied for table" before RLS is even checked. Grant `authenticated` only (not `anon`); RLS still limits each user to their own rows.

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
