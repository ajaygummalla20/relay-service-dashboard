import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanRows, totals, dashboard } from '../usage.js';

const raw = JSON.parse(readFileSync(new URL('../data/service-usage.json', import.meta.url)));
const rows = cleanRows(raw);
test('removes the identical payment row and preserves genuinely distinct traffic', () => {
  assert.equal(rows.length, 240);
  assert.equal(totals(rows).requests, totals(raw).requests - 92895);
  const day = dashboard(rows, '2026-10-19', null);
  assert.equal(day.table.length, 8);
  assert.equal(day.table.find(r => r.service === 'Unassigned').requests, 588035);
  assert.equal(dashboard(rows, day.date, 'web-gateway').table.length, 0);
});
test('weights errors by request volume and sums money in cents', () => {
  const result = totals([{requests:10, errors:5, cost_usd:0.1},{requests:990, errors:5, cost_usd:0.2}]);
  assert.equal(result.rate, 1);
  assert.equal(result.cost, 0.3);
  assert.equal(totals([]).rate, null);
});
test('missing latency does not remove traffic', () => {
  const view = dashboard(rows, '2026-10-05', 'media-resize');
  assert.equal(view.table[0].p95_ms, null);
  assert.equal(view.summary.requests, 56975);
});
test('latest-day watch ranks the increase against the previous seven days', () => {
  const view = dashboard(rows, null, null);
  assert.equal(view.date, '2026-10-30');
  assert.equal(view.insight.service, 'search');
  const baseline = rows.filter(r => r.service === 'search' && r.date >= '2026-10-23' && r.date < view.date);
  assert.equal(view.insight.baseline, totals(baseline).rate);
  assert.equal(view.table[0].p95_ms, 1389);
  assert.equal(dashboard(rows, '2026-10-01', 'search').insight, null);
});
