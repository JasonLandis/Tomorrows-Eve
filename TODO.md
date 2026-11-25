# TODO

## app.json

- Replace `android.adaptiveIcon.backgroundColor` (`#E6F4FE`) with the app's brand color
- Replace the splash screen `backgroundColor` (`#208AEF`) with the app's brand color
- Adjust the splash screen `imageWidth` (`76`) to fit the new splash image
- Run `npx eas-cli@latest init` before the first EAS build (adds `owner` and `extra.eas.projectId`)
- Decide on iPad support with `ios.supportsTablet` (unset = iPhone layout scaled up on iPad; `true` = real iPad layout, reviewed on iPad)
- Add `ios.infoPlist.ITSAppUsesNonExemptEncryption: false` so App Store uploads don't ask the encryption question each time
- Let EAS auto-increment build numbers (`ios.buildNumber` / `android.versionCode`) via `eas.json` instead of setting them in app.json
- Add the `expo-notifications` plugin and its config (Android notification icon and color) when building reminders
- Enable Sign in with Apple (`ios.usesAppleSignIn` and/or the `expo-apple-authentication` plugin) when building accounts
- Add the Google sign-in plugin and client IDs when building accounts (exact config depends on the library chosen)
- Add Firebase Cloud Messaging config (`android.googleServicesFile`) for Android push notifications when building anonymous messages
- Optional: run `eas update:configure` to enable over-the-air updates (adds `runtimeVersion` and `updates`)
- Verify exact field names for each of the above against the Expo SDK 58 docs before adding them

## assets

All of these currently contain Expo's branding.

- `assets/images/icon.png` — main app icon (1024×1024, no transparency)
- `assets/expo.icon/` — iOS layered icon; recreate in Apple's Icon Composer, or remove `ios.icon` from app.json to fall back to `icon.png`
- `assets/images/android-icon-foreground.png` — Android adaptive icon foreground layer
- `assets/images/android-icon-background.png` — Android adaptive icon background layer (or remove it and use only `backgroundColor`)
- `assets/images/android-icon-monochrome.png` — single-color silhouette for Android themed icons
- `assets/images/splash-icon.png` — logo shown on the launch screen
- `assets/images/favicon.png` — browser tab icon (only needed if shipping web)
- Create an Android notification icon (white silhouette on a transparent background) for `expo-notifications`

## Backend (Supabase)

Suggested order: setup → core app → history → AI feedback → anonymous messages.

### Setup

- Create a Supabase project
- Install the Supabase client with `npx expo install` (check current Supabase + Expo SDK 58 docs first)
- Store the Supabase URL and anon key in environment variables, not hard-coded in source
- Configure session storage on the device so users stay signed in between launches

### Accounts

- Set up Supabase Auth with email sign-in
- Add Sign in with Apple (required by Apple if offering Google sign-in on iOS; needs a development build)
- Add Sign in with Google (needs a development build)
- Remove the custom `users` table / `password_hash` from the data model — Supabase Auth manages users
- Add a `profiles` table only if per-user settings are needed (display name, reminder time, etc.)
- Support account deletion that removes the user and all their data (required by Apple for apps with account creation)

### Core data

- Create the `entries` table: `id`, `user_id` (uuid → auth user), `day`, `message_for_tomorrow`, `reflection_message`, `satisfied`
- Add a unique constraint so each user has at most one entry per `day`
- Store `day` as the user's local date, not the server's date
- Enable row-level security so users can only read and write their own entries

### History

- Query the signed-in user's past entries, newest first
- Paginate the query so long histories load quickly

### AI feedback

- Create a Supabase Edge Function that calls the AI provider — the API key lives only in the function, never in the app
- Require a signed-in user to call the function
- Add per-user rate limits to control cost
- Make the feature opt-in and tell users their entries are sent to an AI provider

### Anonymous encouraging messages

- Design a `messages` table that records the real sender (hidden from recipients, visible to the system for moderation)
- Add row-level security so recipients can never read the sender's identity
- Add reporting of messages, blocking of users, and filtering of offensive content (required by App Store / Play Store for user-generated content)
- Send push notifications for new messages from an Edge Function

## Frontend

Suggested order: foundations → accounts → core flow → reminders → settings → history → AI feedback → messages.

### Foundations

- Define the app's colors (light and dark), spacing, and typography in one theme file
- Choose and load custom fonts with `expo-font`, if any
- Plan the navigation structure in `src/app/`: a signed-out area (sign in) and a signed-in area (Today, History, Settings, later Messages)
- Redirect to the sign-in screens when no user is signed in
- Create shared components (buttons, text inputs, screen container) so screens look consistent

### Accounts

- Sign in and sign up screens (email)
- Forgot password flow
- Apple and Google sign-in buttons
- Sign out

### Onboarding

- Short first-launch explanation of how the app works (plan tonight → see it tomorrow → reflect)
- Ask for the user's preferred reminder time
- Ask for notification permission, with an explanation before the system prompt

### Today screen (core flow)

- Decide the time windows that define "evening" (write for tomorrow), "day" (see today's plan), and "night" (reflect)
- Evening: text input for tomorrow's message, with save
- Day: show the message written last night
- Night: yes/no for "did you achieve it?" plus a reflection message
- Handle edge cases: first day with no message, a missed night, editing a saved message
- Keep text inputs visible above the keyboard

### Reminders

- Schedule local notifications with `expo-notifications` for the planning and reflection times
- Reschedule when the user changes their reminder time
- Tapping a notification opens the right part of the Today screen

### Settings

- Change reminder times
- Account info and sign out
- Delete account
- Links to the privacy policy (required for the stores, since the app collects user data)

### History

- List of past entries, newest first, loading more on scroll
- Detail view for a single entry
- Empty state for new users
- Optional: simple stats (e.g. how often goals were achieved)

### AI feedback

- Opt-in screen explaining that entries are sent to an AI provider
- Button or section to request feedback, with loading and error states
- Display the feedback in a readable format

### Anonymous encouraging messages

- Inbox of received messages
- Compose and send screen
- Report message and block sender actions
- Handle new-message push notifications

### Quality

- Loading, error, and offline states for every screen that uses the backend
- Accessibility: screen reader labels, support for larger text sizes, sufficient color contrast
- Test on both iOS and Android, in light and dark mode
- Run `npx expo lint` and `npx tsc --noEmit` before considering a feature done
