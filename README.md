# Relay — service operations dashboard

An operations lead can open the latest reporting day, compare reliability across services, and inspect the service with the largest increase in error rate. Select a service or reporting day to update the cards, trend, watch panel, and table together.

## Run

With Node.js 20 or newer installed, run `npm start` in this folder and open http://localhost:3000. No dependency installation, credentials, database, or external network access is required. Set PORT to change the port. Run `npm test` for the data-handling checks.

## Read the code

- `server.js` serves the static page and `GET /api/usage`. Both query parameters are optional. Try `/api/usage?date=2026-10-30&service=search`. Unknown selections return HTTP 400.
- `usage.js` cleans the supplied JSON and calculates all metrics. A missing date parameter selects the latest date in the export. Without a service filter, all records contribute to the totals.
- `public/` holds the browser interface. The dark trend panel, modular cards, consistent spacing, and native controls form a lightweight UI inspired by the [Astryx design system](https://github.com/meta/astryx).
- `test/usage.test.js` checks deduplication, the ambiguous row, weighted rates, missing latency, and the watch baseline.

## Calculations and data decisions

The provided fixture spans October 1–30, 2026. Requests and errors are summed. Error rate is total errors divided by total requests. Costs are summed in cents. Latency is the source's daily service-region p95. It is displayed on each row.

- The October 12 payments row occurs twice with identical values. Keep one copy. This leaves 240 of 241 input rows.
- October 19 contains a normal payments row and a second, differently capitalized Payments-API row. The gateway record is missing. Preserve the uncertain row under Unassigned and include it in fleet totals. Selecting web-gateway that day shows missing data. The chart leaves a gap.
- Two rows lack latency. Show a dash while preserving their other measurements.
- Each chart point is one reporting day up to the selected date. Expand “View trend data” for exact values.
- Service watch ranks services by percentage-point change between the selected day and the pooled error rate over the preceding seven calendar days. A service needs data on all seven days for comparison. With one service selected, the watch describes that service. A change is descriptive and does not establish a cause.

## One improvement

Add a volume-aware alert threshold so a few failures on a quiet service are less likely to distract the on-call lead.
