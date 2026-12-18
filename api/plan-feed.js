const symbols = new Set(("AUDUSD=X CAD=X CHF=X EURUSD=X GBPUSD=X JPY=X NZDUSD=X DX-Y.NYB GC=F SI=F CL=F BZ=F NG=F HG=F ZC=F ZW=F ZS=F KC=F CC=F CNY=X INR=X KRW=X TWD=X SGD=X HKD=X BRL=X MXN=X NGN=X ZAR=X EGP=X KES=X GHS=X MAD=X AOA=X ETB=X XOF=X RWF=X ^GSPC ^IXIC ^GDAXI ^FTSE ^RUT").split(" "));
const inverted = symbol => symbol.endsWith("=X") && !symbol.endsWith("USD=X");
const feeds = [
  ["Bank of England","https://www.bankofengland.co.uk/rss/news"],
  ["Federal Reserve","https://www.federalreserve.gov/feeds/press_all.xml"],
  ["ECB","https://www.ecb.europa.eu/rss/press.html"],
  ["BBC Business","https://feeds.bbci.co.uk/news/business/rss.xml"]
];
const stamp = () => new Date().toISOString();
async function read(url) {
  const r = await fetch(url,{headers:{"user-agent":"MacroDesk/1.0","accept":"*/*"},signal:AbortSignal.timeout(8500)});
  if(!r.ok) throw Error("Source unavailable");
  return r;
}
export function fourHour(data,symbol,now=Date.now()/1000) {
  const q=data.indicators.quote[0], bins=new Map();
  for(const [i,t] of data.timestamp.entries()){
    const raw=[q.open[i],q.high[i],q.low[i],q.close[i]];
    if(!raw.every(n=>Number.isFinite(n)&&n>0)||t+3600>now) continue;
    const [o,h,l,c]=raw,values=inverted(symbol)?[1/o,1/l,1/h,1/c]:raw;
    const start=Math.floor(t/14400)*14400;
    if(start+14400>now)continue;
    const b=bins.get(start);
    if(b){b[2]=Math.max(b[2],values[1]);b[3]=Math.min(b[3],values[2]);b[4]=values[3];}
    else bins.set(start,[start,...values]);
  }
  return [...bins.values()].sort((a,b)=>a[0]-b[0]).slice(-360);
}
const plain = v => String(v||"").replace(/<!\[CDATA\[|\]\]>/g,"").replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();
const tag = (s,k)=>plain(s.match(new RegExp("<"+k+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+k+">","i"))?.[1]);
async function stories([publisher,url]){
  const xml=await (await read(url)).text();
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].slice(0,12).flatMap(([,s])=>{
    const title=tag(s,"title"),link=tag(s,"link"),time=Date.parse(tag(s,"pubDate")||tag(s,"dc:date"));
    return title&&/^https?:\/\//.test(link)&&Number.isFinite(time)?[{publisher,title,link,date:new Date(time).toISOString(),summary:tag(s,"description").slice(0,650)}]:[];
  });
}
export default async function handler(req,res){
  res.setHeader("Cache-Control","public,s-maxage=300,stale-while-revalidate=300");
  try{
    if (req.query.view === "issuer") {
      const ciks = new Map([["AAPL","0000320193"],["MSFT","0000789019"],["NVDA","0001045810"]]);
      const ticker = String(req.query.ticker || "");
      const cik = ciks.get(ticker);
      if (!cik) return res.status(400).json({error:"Choose a supported issuer."});
      res.setHeader("Cache-Control","public,s-maxage=14400,stale-while-revalidate=3600");
      const url = "https://data.sec.gov/api/xbrl/companyconcept/CIK"+cik+"/us-gaap/LongTermDebtNoncurrent.json";
      const response = await fetch(url,{headers:{"User-Agent":"Macro Desk research dashboard (https://macro-dashboard-live.vercel.app)","Accept":"application/json"},signal:AbortSignal.timeout(9000)});
      if (!response.ok) throw Error();
      const concept = await response.json();
      const periods = (concept.units?.USD || []).filter(x =>
        ["10-Q","10-K","10-Q/A","10-K/A"].includes(x.form) && x.end && x.filed && Number.isFinite(x.val) && /^\d{10}-\d{2}-\d{6}$/.test(x.accn)
      );
      periods.sort((a,b)=>b.end.localeCompare(a.end) || b.filed.localeCompare(a.filed));
      const fact = periods[0];
      if (!fact) throw Error();
      const filing = "https://www.sec.gov/Archives/edgar/data/"+Number(cik)+"/"+fact.accn.replaceAll("-","")+"/"+fact.accn+"-index.htm";
      return res.json({ticker, issuer:concept.entityName, amount:fact.val, currency:"USD", period:fact.end, filed:fact.filed, form:fact.form, filing});
    }
    if (req.query.view === "sofr") {
      const data = await (await read("https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json")).json();
      const fixing = data.refRates?.[0] ?? data.referenceRates?.[0];
      if (fixing?.type !== "SOFR" || !Number.isFinite(fixing.percentRate) || !/^\d{4}-\d{2}-\d{2}$/.test(fixing.effectiveDate)) throw Error();
      return res.json({rate: fixing.percentRate, effective: fixing.effectiveDate, checked: stamp()});
    }
    if (req.query.view === "spot") {
      res.setHeader("Cache-Control", "no-store");
      const pair = String(req.query.pair || "");
      if (!["EUR/USD", "GBP/USD", "EUR/GBP"].includes(pair)) return res.status(400).json({error: "Unsupported currency pair."});
      const url = "https://api.kraken.com/0/public/Depth?count=1&pair=" + pair.replace("/", "");
      const data = await (await read(url)).json();
      const book = Object.values(data.result || {})[0];
      const bid = Number(book?.bids?.[0]?.[0]), ask = Number(book?.asks?.[0]?.[0]);
      if (!(bid > 0 && ask >= bid && Number.isFinite(ask))) throw Error();
      return res.json({pair, bid, ask, checked: stamp()});
    }
    if(req.query.view==="news"){
      const result=await Promise.allSettled(feeds.map(stories));
      const items=result.flatMap(x=>x.status==="fulfilled"?x.value:[]).sort((a,b)=>b.date.localeCompare(a.date));
      return res.status(items.length?200:503).json({items,checked:stamp(),available:result.filter(x=>x.status==="fulfilled"&&x.value.length).length});
    }
    const symbol=String(req.query.symbol||"GBPUSD=X");
    if(!symbols.has(symbol))return res.status(400).json({error:"Select a supported chart market."});
    const url="https://query1.finance.yahoo.com/v8/finance/chart/"+encodeURIComponent(symbol)+"?interval=1h&range=3mo";
    const data=(await (await read(url)).json()).chart?.result?.[0];
    const bars=fourHour(data,symbol);
    if(bars.length<20)throw Error();
    return res.json({symbol,bars,checked:stamp(),source:"Yahoo Finance",inverted:inverted(symbol),url:"https://finance.yahoo.com/quote/"+encodeURIComponent(symbol)+"/history/"});
  }catch{return res.status(503).json({error:"The upstream feed is unavailable."});}
}
