# Mo Tank

Offline water tank planner for homes in Mauritius on rationed supply.

- `npx expo start --go --lan` runs it in Expo Go (SDK 58)
- `npm test` checks the calculations
- `npm run typecheck` and `npm run lint`

`src/lib/plan.ts` holds all the calculations and the saved data shape. It has no React or native imports.

<!-- screenshots:start -->
<table>
  <tr>
    <td align="center" valign="top"><img src="docs/screenshots/tank.png" width="240" alt="How long the water will last"><br>How long the water will last</td>
    <td align="center" valign="top"><img src="docs/screenshots/schedule.png" width="240" alt="When the supply comes"><br>When the supply comes</td>
    <td align="center" valign="top"><img src="docs/screenshots/log.png" width="240" alt="What really came"><br>What really came</td>
  </tr>
</table>

<sub>Rendered in a browser. System controls look different on a phone.</sub>
<!-- screenshots:end -->

## Before a release build

- `app.json` blocks the `INTERNET` permission. A development build needs it to reach Metro, so remove that line for one.
- Have a fluent speaker check the Kreol in `src/lib/i18n.ts`.
