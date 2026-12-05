import {readings,scenarios} from './math.js';
const $=id=>document.getElementById(id);
const price=v=>v.toLocaleString('en-GB',{maximumFractionDigits:5});
const when=t=>new Date(t*1000).toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'});
function panel(id){
  const cv=$(id),w=Math.max(320,cv.clientWidth),h=cv.clientHeight||300,d=Math.min(2,devicePixelRatio||1);
  cv.width=w*d;cv.height=h*d;const c=cv.getContext('2d');c.scale(d,d);c.font='12px system-ui';c.fillStyle='#465b51';
  return {c,w,h};
}
function line(c,points,color,width=1){if(!points.length)return;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
const assets={'GBP/USD':'GBPUSD=X','EUR/USD':'EURUSD=X','AUD/USD':'AUDUSD=X','USD per JPY':'JPY=X','NZD/USD':'NZDUSD=X','USD per CAD':'CAD=X','USD per CHF':'CHF=X','FTSE 100':'^FTSE','DAX':'^GDAXI','S&P 500':'^GSPC','Nasdaq Composite':'^IXIC','Russell 2000':'^RUT','US Dollar Index':'DX-Y.NYB','Gold futures':'GC=F','Silver futures':'SI=F','Brent crude':'BZ=F','WTI crude':'CL=F','Natural gas':'NG=F','Copper':'HG=F','Wheat':'ZW=F','Corn':'ZC=F','Soybeans':'ZS=F','Coffee':'KC=F','Cocoa':'CC=F'};
export function startCharts(attach){
  const market=$('plan-asset'),cursor=$('history-cursor');Object.entries(assets).forEach(([n,v])=>market.add(new Option(n,v)));
  let bars=[],rev=0,summary='',forecast='',source='';
  function draw(){
    const {c,w,h}=panel('plan-chart'),axis=55,bottom=h*.65;
    const series=bars.slice(0,Number(cursor.value)+1),results=readings(series),start=Math.max(0,series.length-64),view=series.slice(start);
    const F=panel('scenario-chart');summary='';forecast='';
    if(!view.length){c.fillText('Waiting for dated market candles',12,28);F.c.fillText('A forecast needs at least 40 observed bars.',12,28);$('bar-read').textContent='';$('scenario-read').textContent='';return;}
    const vals=view.flatMap((b,i)=>[b[2],b[3],results[start+i].low,results[start+i].high]).filter(Number.isFinite);
    const lo=Math.min(...vals),hi=Math.max(...vals),x=i=>axis+(i+.5)*(w-axis-12)/view.length,y=v=>bottom-8-(v-lo)/(hi-lo||1)*(bottom-28);
    for(const v of [lo,(lo+hi)/2,hi]){line(c,[[axis,y(v)],[w-5,y(v)]],'#dbe4df');c.fillText(price(v),2,y(v)+3);}
    view.forEach((b,i)=>{const color=b[4]>=b[1]?'#18765b':'#a1473c';line(c,[[x(i),y(b[2])],[x(i),y(b[3])]],color);const cw=Math.max(2,(w-axis)/view.length*.62);c.fillStyle=color;c.fillRect(x(i)-cw/2,Math.min(y(b[1]),y(b[4])),cw,Math.max(1,Math.abs(y(b[4])-y(b[1]))));});
    for(const [field,color] of [['high','#4681a4'],['mid','#936c38'],['low','#4681a4']])line(c,view.flatMap((b,i)=>Number.isFinite(results[start+i][field])?[[x(i),y(results[start+i][field])]]:[]),color,1.5);
    const ry=v=>h-24-v/100*(h-bottom-42);c.fillStyle='#485e52';for(const v of [30,70]){line(c,[[axis,ry(v)],[w-5,ry(v)]],'#ccd8d0');c.fillText('RSI '+v,2,ry(v)+3);}
    line(c,view.flatMap((b,i)=>results[start+i].rsi===null?[]:[[x(i),ry(results[start+i].rsi)]]),'#704bad',1.8);
    c.fillText(when(view[0][0]),axis,h-3);c.textAlign='right';c.fillText(when(view.at(-1)[0]),w-5,h-3);
    const last=view.at(-1),r=results.at(-1);summary='Bar '+when(last[0]+14400)+' London close · '+price(last[4]);
    if(r.mid!=null){const width=(r.high-r.low)/r.mid*100;summary+=' · RSI(14) '+r.rsi.toFixed(1)+' · '+(last[4]>r.high?'above upper band':last[4]<r.low?'below lower band':last[4]>=r.mid?'inside upper half':'inside lower half')+' · lower / mid / upper '+[r.low,r.mid,r.high].map(price).join(' / ')+' · bandwidth '+width.toFixed(2)+'%.';}
    $('bar-read').textContent=summary;
    const horizon=+$('horizon').value,s=scenarios(series,horizon),ctx=F.c;
    if(!s.length){$('scenario-read').textContent='Replay at least 40 completed bars to estimate the range.';return;}
    const levels=[10,25,50,75,90],grid=[{h:0,values:levels.map(()=>last[4])},...s],all=grid.flatMap(b=>b.values),min=Math.min(...all),max=Math.max(...all),angle=+$('rotate').value*Math.PI/180;
    const project=(i,j)=>{const X=(i/horizon-.5),Z=(j/4-.5)*.6,Y=(grid[i].values[j]-min)/(max-min||1)-.5;return [F.w*.5+(X*Math.cos(angle)+Z*Math.sin(angle))*F.w*.66,F.h*.49-Y*F.h*.52+(Z*Math.cos(angle)-X*Math.sin(angle))*F.h*.24];};
    for(let i=0;i<horizon;i++)for(let j=0;j<4;j++){
      const pts=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(p=>project(...p));ctx.beginPath();pts.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=['#b6d5e2','#98c5cc','#a2c8b3','#c9dec4'][j];ctx.fill();ctx.strokeStyle='#688d83';ctx.stroke();}
    line(ctx,grid.map((_,i)=>project(i,2)),'#184f40',2.5);
    ctx.fillStyle='#244738';const lab=(text,i,j,dx,dy)=>{const [x,y]=project(i,j);ctx.fillText(text,Math.max(3,Math.min(F.w-92,x+dx)),y+dy);};
    lab('Latest close',0,2,-29,20);lab('P90 '+price(s.at(-1).values[4]),horizon,4,3,-4);lab('P10 '+price(s.at(-1).values[0]),horizon,0,3,14);
    ctx.fillText('Horizon: 0 → '+horizon+' bars   /   Depth: return percentile   /   Height: price',12,F.h-10);
    const end=s.at(-1);forecast=horizon+' bars ahead · median '+price(end.values[2])+' · historical middle 80% '+price(end.values[0])+' to '+price(end.values[4])+' · '+end.n+' overlapping windows.';$('scenario-read').textContent=forecast;
  }
  async function refresh(){const current=++rev,symbol=market.value,key='macro:4h:'+symbol,previous=bars[Number(cursor.value)]?.[0],atEnd=Number(cursor.value)===bars.length-1;
    const accept=(data,cached)=>{bars=data.bars;source=(cached?'Cached · ':'')+data.source+' · '+symbol+' · checked '+new Date(data.checked).toLocaleString('en-GB',{timeZone:'Europe/London'});$('feed-status').textContent=source+' London · last completed window '+when(bars.at(-1)[0]+14400)+' · indicative UTC four-hour buckets';cursor.max=bars.length-1;const ix=previous&&!atEnd?bars.findIndex(b=>b[0]===previous):-1;cursor.value=ix<0?bars.length-1:ix;draw();};
    $('feed-status').textContent='Checking '+symbol+'…';
    try{const r=await fetch('/api/plan-feed?symbol='+encodeURIComponent(symbol));if(!r.ok)throw Error();const data=await r.json();if(!data.bars?.length)throw Error();if(current!==rev)return;accept(data,false);try{sessionStorage.setItem(key,JSON.stringify(data));}catch{}}
    catch{if(current!==rev)return;let data;try{data=JSON.parse(sessionStorage.getItem(key));}catch{}if(data?.bars?.length)accept(data,true);else{bars=[];draw();$('feed-status').textContent='Market feed unavailable for '+symbol+'. Retry to request candles.';}}
  }
  market.onchange=()=>{bars=[];draw();refresh();};cursor.oninput=$('rotate').oninput=$('horizon').onchange=draw;$('study-refresh').onclick=refresh;
  const cv=$('scenario-chart');let drag;cv.onpointerdown=e=>{drag={x:e.clientX,a:+$('rotate').value};cv.setPointerCapture(e.pointerId);};cv.onpointermove=e=>{if(drag){$('rotate').value=drag.a+(e.clientX-drag.x)/3;draw();}};cv.onpointerup=cv.onpointercancel=()=>{drag=null;};
  let raf;window.addEventListener('resize',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(draw);});
  $('capture-study').onclick=()=>{if(summary)attach(market.selectedOptions[0].textContent,source+'\n'+summary+'\n'+forecast);};
  refresh();setInterval(()=>{if(!document.hidden&&location.pathname.includes('trading-plan'))refresh();},300000);
}
