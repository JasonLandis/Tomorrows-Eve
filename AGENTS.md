This is an Expo/React Native app for iOS and Android only (no web build). Prioritize native patterns and performance.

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
- Tabs use `NativeTabs` in `src/app/_layout.tsx`.
- Docs: https://docs.expo.dev/router/introduction.md

## Project layout

- `src/lib/` — plain TypeScript, no React: SQLite queries (`entries.ts`), date helpers (`dates.ts`), notification scheduling, theme tokens (`theme.ts`: colors, spacing, font sizes, navigation themes).
- `src/providers/` — React context providers and their hooks (`SettingsProvider.tsx`).
- `src/hooks/` — other React hooks (`useNow`, `useReminders`, `useAppTheme`). Style components with `createThemedStyles` from `@/hooks/useAppTheme`. Spread `...t.readableWidth` into each screen's content container so it stays a centered column on tablets.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Local storage

All data stays on the device. There is no backend, no accounts, and no sync.

- **Entries** are in a SQLite database (`expo-sqlite`), `tomorrows-eve.db`. All access goes through `src/lib/entries.ts`, which opens it on first use; don't open it anywhere else or query it from screens.
- **Settings** are in `localStorage` (`expo-sqlite/localStorage/install`), read and written only by `SettingsProvider` (`settings.*` keys).

### Schema

```sql
CREATE TABLE entries (
  day TEXT PRIMARY KEY NOT NULL,                              -- app day, "YYYY-MM-DD"
  message TEXT CHECK (length(message) <= 500),
  reflection TEXT CHECK (length(reflection) <= 500),
  satisfied INTEGER CHECK (satisfied IN (0, 1))               -- SQLite has no boolean; mapped in entries.ts
);
```

- One row per day. `message` is the note written the night before for that `day`; `satisfied` and `reflection` are filled in that evening. Writes upsert with `ON CONFLICT (day)`.
- The 500-char limits come from `MAX_TEXT_LENGTH` in `src/lib/entries.ts`.
- Schema changes are migrations in `migrate()` in `entries.ts`, tracked with `PRAGMA user_version`: bump `DATABASE_VERSION` and add a step that upgrades from the previous version. Never edit an existing step; users' databases already ran it. Update this section to match.

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
