import {readings} from './math.js';

const points = [
  ['Wick tip of rejection candle', 'Outer band at that candle', 'Rejection close'],
  ['RSI before rejection', 'RSI at rejection close'],
  ['Rejection high (buy) or low (sell)', 'Executed entry level'],
  ['Rejection low (buy) or high (sell)', 'Initial stop level'],
];
const number = value => value == null || String(value).trim() === '' || !Number.isFinite(Number(value)) ? null : Number(value);
const nullable = (values, test) => values.some(v => v === null) ? null : test(...values);

export function decodeRecord(text) {
  const r = JSON.parse(text);
  const price = n => typeof n === 'number' && Number.isFinite(n) && n > 0;
  const utc = t => typeof t === 'string' && /Z$/.test(t) && Number.isFinite(Date.parse(t));
  if (r?.format !== 'macro-desk/1' || !['Buy','Sell'].includes(r.side) || r.period !== '4H' ||
      typeof r.symbol !== 'string' || !r.symbol.trim() || typeof r.id !== 'string' || !r.id ||
      !price(r.entry) || !utc(r.entryTime) || !Array.isArray(r.bars) || r.bars.length > 200 ||
      [r.stop,r.target].some(v => v != null && !price(v))) throw Error('Choose a Macro Desk Recorder position JSON.');
  const when = Date.parse(r.entryTime);
  if (r.bars.some((b,i) => !Array.isArray(b) || b.length !== 5 || !Number.isFinite(b[0]) ||
      b[0]+14400000 > when || (i && r.bars[i-1][0]>=b[0]) || !b.slice(1).every(price) ||
      b[2]<Math.max(b[1],b[3],b[4]) || b[3]>Math.min(b[1],b[2],b[4]))) throw Error('Invalid or unfinished H4 candles in this file.');
  if ([r.exit,r.exitTime,r.net].some(v=>v!=null) && (!price(r.exit) || !utc(r.exitTime) ||
      Date.parse(r.exitTime)<when || !Number.isFinite(r.net))) throw Error('Incomplete closing fill in recorder file.');
  return r;
}

export function gradeTrade(values, record, marks) {
  const buy = values.side === 'Buy', sign = buy ? 1 : -1;
  const entry=number(values.entry), stop=number(values.stop), target=number(values.target);
  const rules=[];
  function add(name,result,source,pass,fail,missing) {
    rules.push({name,result,source,note:result===null?missing:result?pass:fail});
  }
  const period=String(values.period||'').trim();
  add('Four-hour setup',period?/^(?:h4|4\s*(?:h|hr|hrs|hour|hours))$/i.test(period):null,record?'cTrader chart':'Ticket chart period','Setup uses the plan’s H4 timeframe.','This timeframe differs from the 4H reversal plan.','Record the entry chart timeframe.');
  const bars=record?.bars??[], bar=bars.at(-1), series=readings(bars), current=series.at(-1), prior=series.at(-2);
  const source='cTrader H4 candles and fill';
  const chart='Entry chart · user-marked';
  const mark=(group,index)=>marks[group]?.[index]?.y??null;
  // Screen y grows down. Use a tolerance in intrinsic image pixels for visually indistinct levels.
  function measured(group, count, test) {
    const y=Array.from({length:count},(_,i)=>mark(group,i));
    return nullable(y,test);
  }
  const band = buy?current?.low:current?.high;
  const fromBand=Number.isFinite(band);
  const reclaimed=fromBand?(buy?bar[3]<=band&&bar[4]>band:bar[2]>=band&&bar[4]<band):
    measured(0,3,(wick,edge,close)=>Math.abs(close-edge)<1?null:sign*(wick-edge)>=-1&&sign*(edge-close)>0);
  add('Outer-band reclaim',reclaimed,fromBand?source:chart,'Wick reached the outer band and closed back inside.','The wick and close do not show a reclaim.','Mark the wick, outer band and close on the entry chart.');
  const fromRSI=Number.isFinite(prior?.rsi)&&Number.isFinite(current?.rsi);
  const reversedMarks=marks[1]?.length===2 && marks[1][1].x<=marks[1][0].x;
  const turn=fromRSI?sign*(current.rsi-prior.rsi)>0:measured(1,2,(a,b)=>reversedMarks||Math.abs(a-b)<1?null:sign*(a-b)>0);
  add('RSI direction',turn,fromRSI?source:chart,fromRSI?'RSI(14) '+prior.rsi.toFixed(1)+' → '+current.rsi.toFixed(1)+' turns with the trade.':'Marked RSI turns with the trade.','RSI did not turn in the trade direction.','Mark consecutive RSI readings in the same panel.');
  const trigger=bar&&entry!==null?sign*(entry-(buy?bar[2]:bar[3]))>0:
    measured(2,2,(level,fill)=>Math.abs(level-fill)<1?null:sign*(level-fill)>0);
  add('Confirmation at entry',trigger,bar?source:chart,'Entry cleared the rejection candle extreme.','The fill did not clear the rejection extreme.','Mark the rejection extreme and fill on the same price scale.');
  const priceSource=record?'cTrader opening fill':'Ticket prices';
  const protective=nullable([entry,stop],(e,s)=>s>0 && sign*(e-s)>0 && (bar ? (buy?s<=bar[3]:s>=bar[2]) : measured(3,2,(extreme,sl)=>sign*(sl-extreme)>=0)));
  add('Invalidation stop',protective,bar?priceSource:'Ticket prices + marked chart','Stop protected the rejection extreme.','Recheck the stop against entry and the rejection extreme.','Record entry and stop, then mark the rejection extreme and initial stop on the chart.');
  const reward=nullable([entry,target],(e,t)=>t>0&&sign*(t-e)>0);
  add('Exit target',reward,priceSource,'Target is on the profit side of entry.','Target is on the wrong side of the fill or at entry.','Record the initial target.');
  const level=values.level==='Present'?true:values.level==='Absent'?false:null;
  add('Trend and price level identified',level,'Trader checklist','You marked the trend and price level as identified.','Identify the trend and mark the level before entry.','Assess trend and price level in the setup checklist.');
  const known=rules.filter(r=>r.result!==null), passed=known.filter(r=>r.result).length;
  const summary=known.length===rules.length?'Plan grade · '+Math.round(100*passed/rules.length)+'%':'Provisional · '+known.length+'/'+rules.length+' rules assessed';
  const risk=entry!==null&&stop!==null?sign*(entry-stop):0, exit=number(values.exit);
  let outcome='';
  if(risk>0 && exit!==null){
    const move=sign*(exit-entry);
    outcome='Exit review · '+(move/risk).toFixed(2)+'R before costs. ';
    if(move < -risk)outcome+='The exit exceeded the original price risk. Compare the exit chart and fills for slippage or a changed stop.';
    else if(target!==null&&sign*(target-entry)>0&&sign*(exit-target)>=0)outcome+='The exit reached or exceeded the planned target.';
    else if(move>0)outcome+='The trade exited in profit. Compare the exit chart with your planned target and recorded reason.';
    else outcome+='Compare the exit fill with your original invalidation and recorded reason.';
  }
  return {rules,summary:summary+' · '+passed+' passed',outcome};
}

const byId=id=>document.getElementById(id);
const escapeDate = timestamp => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(timestamp)).split(' ');

export function startReview({firstCheck, getImage, changed, busy, ticketKey}) {
  let record=null, marks=[[],[],[],[]], active=-1;
  const panel=document.createElement('section');
  panel.className='plan-card';
  panel.innerHTML=`
    <h3>Trade plan review</h3>
    <p>Grade the 4H RSI and Bollinger reversal using the last completed rejection candle before entry. Each of the seven rules counts equally. A final grade needs evidence for every rule.</p>
    <details><summary>Import a cTrader recorder file</summary>
      <p>In cTrader Algo on Mac or Windows, create a C# cBot named MacroDeskRecorder, replace its code with the downloaded source, then build it. Start a local instance on the visible H4 chart before entry. Click Capture pre-entry plan to keep the chart before the next fill. The recorder also saves the visible chart at entry and exit. The instance log shows the folder.</p>
      <a href="/downloads/MacroDeskRecorder.cs" download>Download recorder source (.cs)</a>
      <label>Position JSON <input type="file" accept=".json,application/json" data-file></label>
      <p>Choose the position JSON and attach its matching PNGs under Chart evidence. To add closing fills, reopen the same ticket and import its updated JSON.</p>
      <button type="button" data-detach>Detach recorder data</button>
    </details>
    <p data-source role="status"></p>
    <details data-markup><summary>Measure an entry screenshot</summary>
      <p>Attach the entry chart above. Select a rule, then click its requested points in order. Use a single linear price scale and upright RSI panel. Keep the exit chart for outcome review.</p>
      <div class="desk-line" data-tools></div><p data-prompt aria-live="polite"></p>
      <div data-plot style="position:relative;display:none;max-width:100%;width:fit-content;line-height:0">
        <img alt="Entry chart for marking rule evidence" style="display:block;max-width:100%;height:auto;cursor:crosshair">
        <div data-dots style="position:absolute;inset:0;pointer-events:none"></div>
      </div>
      <button type="button" data-clear>Clear chart measurements</button>
    </details>
    <h4 data-summary></h4><div class="desk-scroll"><table><thead><tr><th>Plan rule</th><th>Result</th><th>Evidence and feedback</th></tr></thead><tbody></tbody></table></div>
    <p data-outcome></p>`;
  panel.id='trade-plan-review';
  byId('trade-sheet-builder').append(panel);
  const jump=document.createElement('button');jump.type='button';jump.textContent='Review plan adherence ↓';jump.onclick=()=>panel.scrollIntoView({block:'start'});
  byId('trade-sheet-builder').querySelector('.trade-sheet-actions').append(jump);
  const find=s=>panel.querySelector(s), image=find('img'), file=find('[data-file]');
  const names=['Band reclaim','RSI turn','Entry trigger','Stop placement'];
  function prompt(){
    find('[data-prompt]').textContent=active<0?'Choose a measurement to start or replace it.':names[active]+' · '+points[active][marks[active].length];
  }
  for(let i=0;i<names.length;i++){
    const b=document.createElement('button');b.type='button';b.textContent=names[i];
    b.onclick=()=>{if(!getImage()){find('[data-prompt]').textContent='Add an entry screenshot under Chart evidence first.';return;}
      active=i;marks[i]=[];changed();draw();render();prompt();};find('[data-tools]').append(b);
  }
  function draw(){
    const src=getImage(), plot=find('[data-plot]');plot.style.display=src?'block':'none';
    if(src&&image.getAttribute('src')!==src)image.src=src;
    if(!src)image.removeAttribute('src');
    const dots=find('[data-dots]');dots.replaceChildren();
    if(!image.naturalWidth) return;
    for(const [g,group] of marks.entries())for(const [i,p] of group.entries()){
      const dot=document.createElement('span');dot.textContent=['B','R','T','S'][g]+(i+1);
      dot.style.cssText='position:absolute;transform:translate(-50%,-50%);padding:2px;color:white;background:#173340;border:1px solid #6ce4ef;border-radius:3px;font:10px monospace';
      dot.style.left=p.x/image.naturalWidth*100+'%';dot.style.top=p.y/image.naturalHeight*100+'%';dots.append(dot);
    }
  }
  image.onload=draw;
  image.onclick=e=>{
    if(active<0||!image.naturalWidth)return;
    const bounds=image.getBoundingClientRect();
    marks[active].push({x:(e.clientX-bounds.left)*image.naturalWidth/bounds.width,y:(e.clientY-bounds.top)*image.naturalHeight/bounds.height});
    if(marks[active].length===points[active].length)active=-1;
    changed();draw();prompt();render();
  };
  function resetMarks(){active=-1;marks=[[],[],[],[]];draw();prompt();render();}
  find('[data-clear]').onclick=()=>{resetMarks();changed();};
  const val=id=>byId(id).value;
  function result(){
    const r=record;
    return gradeTrade({period:r?r.period:val('trade-chart-period'),side:r?r.side:val('plan-direction'),entry:r?r.entry:val('trade-entry'),stop:r?r.stop:val('trade-stop'),
      target:r?r.target:val('trade-target'),exit:r?.exit??val('trade-exit-price'),level:firstCheck()},r,marks);
  }
  function render(){
    const {rules,summary,outcome}=result();
    find('[data-summary]').textContent=summary;
    const tbody=find('tbody');tbody.replaceChildren();
    for(const r of rules){const tr=tbody.insertRow();for(const v of [r.name,r.result===null?'Unassessed':r.result?'Pass':'Miss',r.note+' · '+r.source])tr.insertCell().textContent=v;}
    find('[data-outcome]').textContent=outcome;
    find('[data-detach]').disabled=!record;
    find('[data-source]').textContent=record?'Recorder · '+record.symbol+' #'+record.id+' · grading uses original fill and opening levels.'+
      (record.net!=null?' Broker net '+record.net+' '+record.currency+'.':'')+
      (record.net!=null&&record.currency!=='GBP'?' Enter GBP equivalent in the ticket to save the close.':''):'Using ticket prices and marked chart evidence.';
  }
  byId('trade-sheet-builder').addEventListener('input',render);
  find('[data-detach]').onclick=()=>{record=null;changed();render();};
  file.onchange=async()=>{
    const input=file.files[0], key=ticketKey();file.value='';
    if(!input || busy())return;
    try{
      if(input.size>150000)throw Error('Position JSON is too large.');
      const next=decodeRecord(await input.text());
      if(key!==ticketKey()||busy())return;
      const oldId=val('trade-ctrader-id').trim();
      if((oldId&&oldId!==next.id)||(record&&(record.symbol!==next.symbol||record.entryTime!==next.entryTime)))throw Error('Open a new ticket for a different position.');
      if(!confirm('Apply '+next.side+' '+next.symbol+' position '+next.id+' to this ticket? Broker fields will be replaced.'))return;
      const [date,time]=escapeDate(next.entryTime);
      const changes={'trade-ctrader-id':next.id,'ticket-symbol':next.symbol,'plan-direction':next.side,'trade-chart-period':'4H','trade-date':date,'trade-time':time,'trade-stop':next.stop,'trade-target':next.target,'trade-entry':next.entry};
      if(next.exitTime){
        const [d,t]=escapeDate(next.exitTime);Object.assign(changes,{'trade-exit-date':d,'trade-exit-time':t,'trade-exit-price':next.exit});
        if(next.currency==='GBP')changes['trade-pnl']=next.net;
      }
      record=next;for(const [k,v] of Object.entries(changes))byId(k).value=v??'';
      changed();render();
    }catch(e){find('[data-source]').textContent=e.message;}
  };
  return {
    render,
    replaceEntry:resetMarks,
    restore(state){record=state?.record??null;marks=state?.marks??[[],[],[],[]];active=-1;draw();prompt();render();},
    snapshot(){const r=result();return {state:{record,marks},text:[r.summary,...r.rules.map(x=>x.name+' · '+(x.result===null?'Unassessed':x.result?'Pass':'Miss')+' · '+x.note+' ('+x.source+')'),r.outcome].filter(Boolean).join('\n')};}
  };
}
