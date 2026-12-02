import http from 'node:http';
import { readFileSync } from 'node:fs';
import { cleanRows, dashboard } from './usage.js';

const read = path => readFileSync(new URL(path, import.meta.url));
const rows = cleanRows(JSON.parse(read('./data/service-usage.json')));
const assets = new Map([
  ['/', ['text/html', read('./public/index.html')]],
  ['/app.js', ['text/javascript', read('./public/app.js')]],
  ['/style.css', ['text/css', read('./public/style.css')]]
]);
http.createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  if (pathname === '/api/usage') {
    const result = dashboard(rows, searchParams.get('date'), searchParams.get('service'));
    res.writeHead(result ? 200 : 400, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(result ?? { error: 'Unknown date or service' }));
  }
  const file = assets.get(pathname);
  res.writeHead(file ? 200 : 404, { 'Content-Type': (file?.[0] ?? 'text/plain') + '; charset=utf-8' });
  res.end(file?.[1] ?? 'Page not found');
}).listen(Number(process.env.PORT ?? 3000), () => console.log('Dashboard running on port ' + (process.env.PORT ?? 3000)));
