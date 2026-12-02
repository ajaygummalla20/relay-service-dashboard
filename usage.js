// The attached export uses one row per service, region and UTC day.
export function cleanRows(raw) {
  const seen = new Set();
  return raw.filter(row => {
    const key = JSON.stringify([row.date, row.service, row.region, row.requests, row.errors, row.p95_ms, row.cost_usd]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(row => row.date === '2026-10-19' && row.service === 'Payments-API'
    ? { ...row, service: 'Unassigned' } : row);
}

export function totals(rows) {
  let requests = 0, errors = 0, cents = 0;
  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    cents += Math.round(row.cost_usd * 100);
  }
  return { requests, errors, cost: cents / 100, rate: requests ? errors / requests * 100 : null };
}

export function dashboard(rows, date, service) {
  const dates = [...new Set(rows.map(r => r.date))].sort();
  date ??= dates.at(-1);
  const services = [...new Set(rows.map(r => r.service))].sort();
  if (!dates.includes(date) || (service !== null && !services.includes(service))) return null;
  const scoped = rows.filter(r => service === null || r.service === service);
  const today = scoped.filter(r => r.date === date);
  const daily = dates.filter(d => d <= date).map(d => {
    const day = scoped.filter(r => r.date === d);
    return { date: d, ...totals(day), observed: day.length > 0 };
  });
  const table = today.map(row => ({ ...row, ...totals([row]) }))
    .sort((a, b) => b.rate - a.rate);
  const start = new Date(Date.parse(date) - 7 * 86400000).toISOString().slice(0, 10);
  const comparisons = table.flatMap(row => {
    const prior = scoped.filter(r => r.service === row.service && r.date >= start && r.date < date);
    if (new Set(prior.map(r => r.date)).size !== 7 || row.rate === null) return [];
    const baseline = totals(prior).rate;
    if (baseline === null) return [];
    return [{ service: row.service, baseline, rate: row.rate, change: row.rate - baseline }];
  }).sort((a,b) => b.change - a.change);
  return { date, dates, services, summary: totals(today), table, daily, insight: comparisons[0] ?? null };
}
