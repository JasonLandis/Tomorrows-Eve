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

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Supabase

Backend is Supabase (`@supabase/supabase-js`). Docs: https://supabase.com/docs/reference/javascript/introduction

- The single client lives in `src/lib/supabase.ts`. Don't create others. The session is persisted via `expo-sqlite/localStorage`; keep it that way.
- All queries go in `src/lib/` (e.g. `entries.ts`), not in screens or components. Check `error` and throw it.
- Auth (`src/lib/auth.tsx`): every user starts as an anonymous Supabase user. Get the current user with `useUser()` / `useUserId()`; `user.is_anonymous` says whether they have an account.
- Accounts (`src/lib/account.ts`): Sign in with Apple and Google. "Create account" links the provider to the current anonymous user with `linkIdentity` (same user id, entries kept); "Sign in" switches to an existing account. Apple on iOS uses the native sheet + `signInWithIdToken`/`linkIdentity` with a nonce; everything else uses the browser OAuth flow (`expo-web-browser`, PKCE, `exchangeCodeForSession`). There is intentionally no email/password auth, to avoid paying for transactional email.
- Env vars: `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` (gitignored). EAS builds need them set as EAS environment variables too. Never put the service-role/secret key in an `EXPO_PUBLIC_` variable; those ship in the app bundle.
- There are no migrations. The schema below is the source of truth for agents and is edited by hand in the Supabase dashboard. Don't change the schema or policies without asking, and whenever the table or its policies change, update this section to match.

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

### Row Level Security

RLS is enabled on `entries` with one policy. The `authenticated` role includes anonymous sign-ins.

```sql
create policy "Users manage their own entries"
on public.entries
as permissive
for all
to authenticated
using ((auth.uid() = user_id))
with check ((auth.uid() = user_id));
```

Because RLS scopes every query to the current user, reads don't filter by `user_id`. Never disable RLS or add policies that widen access.

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
