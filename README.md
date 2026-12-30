# Mo Tank

Offline water tank planner for homes in Mauritius on rationed supply.

- `npx expo start --go --lan` runs it in Expo Go (SDK 58)
- `npm test` checks the calculations
- `npm run typecheck` and `npm run lint`

`src/lib/plan.ts` holds all the calculations and the saved data shape. It has no React or native imports.

## Before a release build

- `app.json` blocks the `INTERNET` permission. A development build needs it to reach Metro, so remove that line for one.
- Have a fluent speaker check the Kreol in `src/lib/i18n.ts`.
