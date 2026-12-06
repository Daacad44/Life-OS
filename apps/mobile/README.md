# Hagid — mobile

One Expo codebase that ships to the App Store, Google Play and the web.

Talks to the existing API at `api.hagid.app`; nothing here has its own backend.

## Running it

```bash
npm install                       # from the repo root — this is a workspace
cd apps/mobile

npm run ios                       # iOS simulator
npm run android                   # Android emulator
npm run web                       # browser at localhost:8081
```

Point a development build at a local API by setting `EXPO_PUBLIC_API_URL`;
without it the app uses `extra.apiUrl` from `app.json`, which is production.

## How the session works

The API is cookie-based, and iOS and Android have no cookie jar. So:

| Platform     | Where the session lives                                                          |
| ------------ | -------------------------------------------------------------------------------- |
| iOS, Android | The opaque session token in Keychain / Keystore, sent as `Authorization: Bearer` |
| Web          | The httpOnly cookie the API already sets, sent by `credentials: 'include'`       |

The native client identifies itself with `X-Client: native`, and only then does
the API echo the token in the signup and login response. A browser never sends
that header, so the web session stays in a cookie that page scripts cannot
read — an XSS on the web app still cannot lift the token out of a response.

Both paths end at the same Redis session, so one backend serves all three.

## Layout

```
app/                    file-based routes (expo-router)
  _layout.tsx           providers + the auth gate that picks the stack
  (auth)/               login, signup
  (tabs)/               today, week, coach, focus
  menu.tsx              everything the four tabs do not carry
  tasks goals calendar habits notes
  reflection review analytics recommendations voice search memory
  health finance study career
  business automations achievements community
  notifications settings upgrade
src/
  theme/                design tokens — navy and amber, one accent
  ui/                   Screen, Card, Button, Icon, Wordmark…
  lib/api.ts            fetch wrapper around the API's { success, data } envelope
  lib/session.ts        token storage, a no-op on web by design
  lib/datetime.ts       every date formatted in the user's timezone, never UTC
  ui/QueryBoundary.tsx  loading, failure and emptiness, the same on every screen
  features/auth/        AuthContext
scripts/make-icons.py   regenerates the app icons from the mark
```

## Two things that will bite

**`babel.config.js` adds the expo-router plugin by hand.** `babel-preset-expo`
only includes it when it can `require.resolve('expo-router')` from its own
location, and npm hoists the preset to the repo root while keeping expo-router
in this package. Removing that line makes the bundle fail on a
`require.context` inside node_modules with an error that names nothing here.

**Dates never use `toISOString().slice(0, 10)`.** That is UTC. `src/lib/datetime.ts`
takes the timezone explicitly for exactly this reason — the backend's current
`todayStr()` has this bug and shows the wrong day for part of every night.

## Builds

```bash
npx eas build --profile preview --platform android    # APK to sideload
npx eas build --profile production --platform all     # store builds
npx eas submit --profile production --platform ios

npm run build:web                                     # static bundle in dist/
```

Before the first store submission, fill in the placeholders in `eas.json`
(`appleId`, `ascAppId`, `appleTeamId`, and the Play service-account key).

The web build is a single-page app: `output: "single"` in `app.json`. There is
no static pre-rendering because every screen sits behind a login, so there is
nothing to pre-render for search engines.
