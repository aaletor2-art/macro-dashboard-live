// Each quote is identified by venue, currency pair, transport and receipt time.
export function startSpot(pairControl, render, resolvePair = () => pairControl.value) {
  let socket, retryTimer, snapshotTimer, deadline, active = 0, retry = 2000;
  const enabled = () => !document.hidden && navigator.onLine;
  function stop() {
    active++;
    clearTimeout(retryTimer);
    clearTimeout(snapshotTimer);
    clearTimeout(deadline);
    if (socket) { socket.onclose = null; socket.close(); socket = null; }
  }
  function connect() {
    stop();
    const generation = active, pair = resolvePair();
    if (!pair) { render(null, 'Indicative completed candles · streaming quotes available here for EUR/USD and GBP/USD.'); return; }
    render(null, enabled() ? 'Connecting to Kraken…' : 'Stream paused');
    if (!enabled()) return;
    let streamReady = false;
    async function snapshot() {
      try {
        const res = await fetch('/api/plan-feed?view=spot&pair=' + encodeURIComponent(pair), {cache:'no-store', signal:AbortSignal.timeout(10000)});
        if (!res.ok) throw Error();
        const data = await res.json();
        if (active === generation && !streamReady && data.pair === pair) render({...data, source:'Polled snapshot (15-second refresh)'}, '');
      } catch {
        if (active === generation && !streamReady) render(null, 'Quote unavailable · retrying');
      }
      if (active === generation && !streamReady) snapshotTimer = setTimeout(snapshot, 15000);
    }
    function subscribe() {
      if (generation !== active) return;
      try { socket = new WebSocket('wss://ws.kraken.com/v2'); }
      catch { retryTimer = setTimeout(subscribe, 30000); return; }
      const conn = socket;
      const watchdog = () => { clearTimeout(deadline); deadline = setTimeout(() => conn.close(), 15000); };
      watchdog();
      conn.onopen = () => conn.send(JSON.stringify({method:'subscribe',params:{channel:'ticker',symbol:[pair],event_trigger:'bbo',snapshot:true}}));
      conn.onmessage = event => {
        if (generation !== active || conn !== socket) return;
        watchdog();
        let msg;
        try { msg = JSON.parse(event.data); } catch { return; }
        if (msg.success === false) { conn.close(); return; }
        if (msg.channel !== 'ticker' || !Array.isArray(msg.data)) return;
        const received = new Date().toISOString();
        for (const q of msg.data) {
          if (q.symbol !== pair || !(Number.isFinite(q.bid) && q.bid > 0 && Number.isFinite(q.ask) && q.ask >= q.bid)) continue;
          streamReady = true; retry = 2000; clearTimeout(snapshotTimer);
          render({pair,bid:q.bid,ask:q.ask,checked:received,venueTime:q.timestamp || '',type:msg.type,source:'Streaming'}, '');
        }
      };
      conn.onclose = () => {
        if (active !== generation) return;
        clearTimeout(deadline);
        if (streamReady) { streamReady = false; render(null,'Reconnecting…'); snapshot(); }
        retryTimer = setTimeout(subscribe, retry);
        retry = Math.min(30000, retry * 2);
      };
    }
    snapshot(); subscribe();
  }
  pairControl.addEventListener('change', connect);
  document.addEventListener('visibilitychange', connect);
  for (const e of ['online','offline','pageshow']) window.addEventListener(e, connect);
  window.addEventListener('pagehide', stop);
  connect();
}
