# Civic Connect

Civic Connect is a mobile-first hackathon prototype for reporting and following civic issues in Surat. Residents can pin an issue, check for duplicates, follow repairs, and tell the community whether the problem is still there.

<img src="mobile-preview.png" alt="Surat map with issue markers and a nearby reports list" width="320">

## Try the demo

Download the repository from **Code → Download ZIP**, extract it, and open **index.html** in a modern browser. The standalone file includes the Surat map, font, icons, and sample photos. Opening an incident in Google Maps requires an internet connection.

1. Select **Report**, move the pin, and confirm its position.
2. Add a title, choose a category, and submit the report. Photos are optional.
3. Open **Profile → Officer demo** to update the case and submit repair evidence.
4. Return to **Alerts** or **Saved** to see the update. To try independent repair feedback, open the existing **Streetlight out** case as a resident.

Alerts use distance from an incident pin to a simulated current position or saved point. The default radius is 500 metres. Change it under **Profile → Alert settings**.

## Demo boundaries

This browser prototype uses local storage. Accounts, reports, and alerts are local to the browser and origin. There is no shared backend, live tracking, government integration, or push delivery. The officer workflow is simulated.

Use fictional details, a throwaway password, and dummy Aadhaar digits such as `999999999999`. Registration discards the number without verification. Never enter a real identifier or upload sensitive evidence.

## Develop

Use Node.js and npm. The checked-in page runs without a build. To rebuild after editing the source, run these commands from the repository root.

```sh
npm ci
npm run build
```

Commit the regenerated `index.html` alongside source changes. The build uses the included map extract and does not fetch map tiles.

| File | Responsibility |
| --- | --- |
| `src/state.js` | Demo cases, local state, distance filters, notification matching |
| `src/map.js` | Map rendering, labels, markers, pan and zoom |
| `src/ui.js` | Navigation, search, issue details, saved places, and alerts |
| `src/forms.js` | Registration, login, reporting, and officer updates |
| `src/style.css` | Mobile and desktop layout |
| `build.mjs` | Bundles the source and assets into one HTML file |

The Playwright CLI scripts in `tests/` exercise the report and repair flow, login, map controls, and community feedback. Serve the repository locally, create `output/playwright/`, and run each script in a fresh Playwright browser session on the demo page using `npx playwright-cli run-code --filename=tests/qa.js` or `npx playwright-cli run-code --filename=tests/check.js`. Inspect the returned `errors` list.

## Credits

The map uses [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) data via [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/). The derived extract in `src/surat.json` is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The optional Windows extraction script in `src/get-map.mjs` records the original tile source and processing steps.

The standalone file contains the license notices for DM Sans and Lucide. Incident photos are AI-generated illustrations of fictional cases.
