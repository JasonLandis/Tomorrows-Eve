# TODO

Suggested order: backend setup → core data → frontend foundations → email accounts → Today screen.

## Backend (Supabase)

### Setup

- Create a Supabase project
- Install the Supabase client with `npx expo install` (check current Supabase + Expo SDK 58 docs first)
- Store the Supabase URL and anon key in environment variables, not hard-coded in source
- Configure session storage on the device so users stay signed in between launches

### Accounts

- Set up Supabase Auth with email sign-in
- Remove the custom `users` table / `password_hash` from the data model — Supabase Auth manages users

### Core data

- Create the `entries` table: `id`, `user_id` (uuid → auth user), `day`, `message_for_tomorrow`, `reflection_message`, `satisfied`
- Add a unique constraint so each user has at most one entry per `day`
- Store `day` as the user's local date, not the server's date
- Enable row-level security so users can only read and write their own entries

## Frontend

### Foundations

- Define the app's colors (light and dark), spacing, and typography in one theme file
- Plan the navigation structure in `src/app/`: a signed-out area (sign in) and a signed-in area (Today first; History and Settings later)
- Redirect to the sign-in screens when no user is signed in
- Create shared components (buttons, text inputs, screen container) so screens look consistent

### Accounts

- Sign in and sign up screens (email)
- Sign out

### Today screen (core flow)

- Decide the time windows that define "evening" (write for tomorrow), "day" (see today's plan), and "night" (reflect)
- Evening: text input for tomorrow's message, with save
- Day: show the message written last night
- Night: yes/no for "did you achieve it?" plus a reflection message
- Handle edge cases: first day with no message, a missed night, editing a saved message
- Keep text inputs visible above the keyboard
