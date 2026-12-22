// Only the trading-plan interface is available offline. Request market data from its source.
const version = 'trading-plan-shell-v6';
const shell = [
  '/trading-plan', '/desk/plan.css','/desk/terminal.css','/desk/terminal.js', '/desk/plan.js', '/desk/journal.js','/desk/trade-review.js', '/desk/exports.js',
  '/desk/charts.js','/desk/math.js','/desk/aci.js','/desk/aci-markets.js','/desk/aci-math.js',
  '/app-enhancements.js?v=20260811-4','/enhancements.css?v=20260810-6',
  '/trade-sheet.css?v=20260811-1','/euro-area.css?v=20260811-1','/company-all.css?v=20260811-1',
  '/acceptance-fixes.css?v=20260811-2','/desk/app.webmanifest','/desk/icon-192.png','/desk/icon-512.png'
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(shell)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('trading-plan-shell-') && k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const url = new URL(event.request.url);
  if (event.request.method!=='GET' || url.origin!==self.location.origin) return;
  const key = url.pathname.replace(/^\/trading-plan\/$/,'/trading-plan')+url.search;
  if (!shell.includes(key)) return;
  event.respondWith(fetch(event.request).catch(async()=> (await (await caches.open(version)).match(key)) || Response.error()));
});
