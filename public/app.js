const el = id => document.getElementById(id);
const number = new Intl.NumberFormat('en-US');
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const pct = value => value == null ? '—' : value.toFixed(2) + '%';
const day = (date, options = { month: 'short', day: 'numeric', year: 'numeric' }) =>
  new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
let report;
let sequence = 0;
function row(cells) {
  const tr = document.createElement('tr');
  for (const value of cells) tr.insertCell().textContent = value;
  return tr;
}
function draw() {
  if (!report || el('report').hidden) return;
  const canvas = el('chart');
  const w = canvas.clientWidth, h = canvas.clientHeight, scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const data = report.daily;
  const max = Math.max(0.2, Math.ceil(Math.max(...data.map(d => d.rate ?? 0)) * 5) / 5);
  const x = i => 45 + i * (w - 72) / Math.max(1, data.length - 1);
  const y = r => 10 + (1 - r / max) * (h - 42);
  ctx.font = '11px system-ui';
  ctx.fillStyle = '#c3d3c7';
  for (const fraction of [0, 0.5, 1]) {
    const r = max * fraction;
    ctx.fillText(r.toFixed(1) + '%', 0, y(r) + 4);
    ctx.strokeStyle = '#445b50';
    ctx.beginPath(); ctx.moveTo(40,y(r)); ctx.lineTo(w-16,y(r)); ctx.stroke();
  }
  ctx.textAlign = 'center';
  const ticks = new Set([0, Math.floor((data.length-1)/2), data.length-1]);
  for (const i of ticks) ctx.fillText(day(data[i].date,{month:'short',day:'numeric'}),x(i),h-4);
  ctx.strokeStyle = '#b7f393'; ctx.fillStyle = '#b7f393'; ctx.lineWidth = 2.5;
  data.forEach((d,i) => {
    if (d.rate === null) return;
    if (i && data[i-1].rate !== null) {
      ctx.beginPath(); ctx.moveTo(x(i-1),y(data[i-1].rate)); ctx.lineTo(x(i),y(d.rate)); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x(i),y(d.rate),2.5,0,2*Math.PI); ctx.fill();
  });
}
function render() {
  const {date,summary,table,insight,daily} = report;
  const name = el('service').value || 'All services';
  el('period').textContent = 'Daily operations · ' + day(date);
  el('requests').textContent = table.length ? number.format(summary.requests) : '—';
  el('cost').textContent = table.length ? money.format(summary.cost) : '—';
  el('rate').textContent = pct(summary.rate);
  el('chart-label').textContent = name + ' · ' + day(daily[0].date,{month:'short',day:'numeric'}) + ' – ' + day(date,{month:'short',day:'numeric'});
  el('history').replaceChildren(...daily.map(d => row([day(d.date), pct(d.rate)])));
  el('insight-title').textContent = insight?.service ?? 'Limited history';
  el('insight').textContent = insight
    ? 'Error rate is ' + pct(insight.rate) + ', compared with ' + pct(insight.baseline) + ' over the previous seven days. ' + (insight.change > 0 ? 'Up ' : 'Down ') + Math.abs(insight.change).toFixed(2) + ' percentage points.'
    : 'A comparison needs a daily record and seven previous days of data for the same service.';
  el('inspect').hidden = !insight || Boolean(el('service').value);
  el('rows').replaceChildren(...table.map(r => row([r.service,r.region,number.format(r.requests),number.format(r.errors),pct(r.rate),r.p95_ms == null ? '—' : number.format(r.p95_ms)+' ms',money.format(r.cost)])));
  el('empty').hidden = table.length > 0;
  el('report').hidden = false;
  draw();
}
async function refresh() {
  const token = ++sequence;
  try {
    const params = new URLSearchParams();
    for (const id of ['date','service']) if (el(id).value) params.set(id, el(id).value);
    const response = await fetch('/api/usage?' + params);
    if (!response.ok) throw Error('Request failed');
    const result = await response.json();
    if (token !== sequence) return;
    if (!report) {
      el('service').replaceChildren(new Option('All services',''), ...result.services.map(s => new Option(s,s)));
      el('date').replaceChildren(...[...result.dates].reverse().map(d => new Option(day(d),d)));
      el('date').disabled = el('service').disabled = false;
    }
    report = result;
    el('error').hidden = true;
    render();
  } catch {
    if (token !== sequence) return;
    el('report').hidden = true;
    el('period').textContent = 'Data unavailable';
    el('error').textContent = 'Could not load usage data. Refresh the page to retry.';
    el('error').hidden = false;
  }
}
el('date').onchange = el('service').onchange = refresh;
el('inspect').onclick = () => { el('service').value = report.insight.service; refresh(); };
new ResizeObserver(draw).observe(el('chart'));
refresh();
