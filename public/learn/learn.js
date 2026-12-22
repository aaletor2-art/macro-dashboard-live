import {contracts,syllabus,formula,lat} from './catalog.js';
import {baskets,latWork} from './studies.js';
const root=document.getElementById('content');
function element(tag,text,parent){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(parent)parent.append(e);return e;}
function link(parent,text,url){const a=element('a',text,parent);a.href=url;return a;}
function button(parent,text,action){const b=element('button',text,parent);b.type='button';b.onclick=action;return b;}
function section(title){const s=element('section',null,root);element('h2',title,s);return s;}
function input(parent,label,type='text'){const w=element('label',label,parent),v=element('input',null,w);v.type=type;return v;}
function select(parent,label,names){const w=element('label',label,parent),v=element('select',null,w);for(const n of names)v.add(new Option(n,n));return v;}
function sources(parent,items){const p=element('div',null,parent);p.className='links';for(const [text,url] of items)link(p,text,url);}
function recall(parent,getCards){
  const box=element('section',null,parent);box.id='recall';element('h2','Recall practice',box);
  const prompt=element('h3','',box),answer=element('p','',box);answer.id='answer';
  const controls=element('div',null,box);controls.className='bar';
  let queue=[],index=0,correct=0;
  const reveal=button(controls,'Reveal answer',()=>{answer.hidden=false;reveal.hidden=true;again.hidden=known.hidden=false;});
  const again=button(controls,'Practise again',()=>{queue.push(queue[index]);index++;show();});
  const known=button(controls,'Recalled',()=>{index++;correct++;show();});
  const restart=button(controls,'Start new round',reset);
  const count=element('p','',box);count.setAttribute('aria-live','polite');
  function show(){const card=queue[index];prompt.textContent=card?.[0]||'Round complete';answer.textContent=card?.[1]||'';answer.hidden=true;again.hidden=known.hidden=true;reveal.hidden=!card;restart.hidden=!!card;count.textContent=correct+' recalled · '+(queue.length-index)+' remaining';}
  function reset(){queue=getCards().slice();for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];}index=correct=0;show();if(!queue.length)prompt.textContent='No matching cards';}
  reset();return reset;
}
function diploma(){
  sources(root,[['Official syllabus (PDF)',syllabus],['June 2026 formulae (PDF)',formula],['Annex 1 · commodities',syllabus+'#page=15'],['Annex 2 · other instruments',syllabus+'#page=16']]);
  const annex=element('details',null,root);annex.className='card';element('summary','Annex 2 · currencies, futures and overnight swaps',annex);element('p','G10 currency set · AUD, CAD, CHF, EUR, GBP, JPY, NOK, NZD, SEK and USD.',annex);element('p','Overnight references · EUR €STR, USD SOFR, CHF SARON, GBP SONIA and JPY TONA. For each currency, practise naming the daily benchmark, a listed futures contract and the floating leg of an OTC OIS.',annex);sources(annex,[['See the contract venues and codes','contracts.html?group=Rates%20and%20bonds']]);
  const choose=select(root,'Recall basket',['All baskets',...baskets.map(b=>b[0])]);
  const reset=recall(root,()=>baskets.filter(b=>choose.selectedIndex===0||choose.value===b[0]).flatMap(b=>b[2]));choose.onchange=reset;
  for(const [i,[name,scope,cards]] of baskets.entries()){
    const d=element('details',null,root);d.className='card';element('summary',name,d);element('p',scope,d);
    for(const [q,a] of cards){const step=element('details',null,d);element('summary',q,step);element('p',a,step);}
    sources(d,[['Syllabus section '+(i+1),syllabus+'#page='+[3,5,7,10,12][i]],['Apply in the terminal', ['pricing.html','/trading-plan#aci-lab','contracts.html?group=Rates%20and%20bonds','lat.html','/trading-plan#saved-trades'][i]]]);
  }
}
function directory(){
  const bar=element('div',null,root);bar.className='bar';const query=input(bar,'Search instrument, venue or code','search');
  const selectGroup=select(bar,'Market',['All markets',...new Set(contracts.map(x=>x.group))]);const params=new URLSearchParams(location.search);
  query.value=params.get('q')||'';if([...selectGroup.options].some(x=>x.value===params.get('group')))selectGroup.value=params.get('group');
  link(bar,'Practise these records ↓','#recall');
  const count=element('p','',root),wrap=element('div',null,root);wrap.className='scroll';
  const table=element('table',null,wrap),head=table.createTHead().insertRow();
  for(const t of ['Instrument / type','Venue or source','Code / factor','What to memorise'])element('th',t,head);
  const body=table.createTBody();
  function matches(){const terms=query.value.toLowerCase().trim().split(/\s+/);return contracts.filter(c=>(selectGroup.selectedIndex===0||c.group===selectGroup.value)&&terms.every(t=>[c.group,c.name,c.kind,c.source,c.code,c.convention].join(' ').toLowerCase().includes(t)));}
  const reset=recall(root,()=>matches().map(c=>['Which source and convention go with '+c.name+'?',c.source+' · '+c.code+' · '+c.convention]));
  function render(){const rows=matches();body.replaceChildren();for(const c of rows){const row=body.insertRow(),cell=row.insertCell();element('strong',c.name,cell);element('small',c.kind,cell);link(row.insertCell(),c.source,c.url);row.insertCell().textContent=c.code;row.insertCell().textContent=c.convention;}count.textContent=rows.length+' matching records';reset();}
  query.oninput=selectGroup.onchange=render;render();
  sources(root,[['ACI Annex 1',syllabus+'#page=15'],['ACI Annex 2',syllabus+'#page=16']]);
}
const factors={Gasoline:8.33,Naphtha:8.9,'Jet fuel':7.8,Diesel:7.45,'Heavy fuel oil':6.35};
const modes=[
 {title:'Product crack vs Brent',fields:['Product bid (USD/t)','Product offer (USD/t)','Brent bid (USD/bbl)','Brent offer (USD/bbl)'],sample:[750,752,76,76.2],how:'Divide each product price by the chosen barrel factor. For the crack bid subtract the crude offer. For the crack offer subtract the crude bid.',calc:([pb,po,cb,co],f)=>[pb/f-co,po/f-cb]},
 {title:'RBOB crack vs WTI',fields:['RBOB bid (USD/gal)','RBOB offer (USD/gal)','WTI bid (USD/bbl)','WTI offer (USD/bbl)'],sample:[2.12,2.13,72,72.1],how:'Convert each gasoline quote from USD/gal to USD/bbl using 42. Sell product and buy crude for the crack bid. Reverse both legs for the offer.',calc:([pb,po,cb,co])=>[42*pb-co,42*po-cb]},
 {title:'US 3:2:1 refining spread',fields:['RBOB (USD/gal)','ULSD (USD/gal)','WTI (USD/bbl)'],sample:[2.12,2.29,72],how:'Value two gasoline barrels and one distillate barrel at 42 gallons each. Deduct three WTI barrels, then divide by three crude barrels. This gross margin proxy excludes refining costs.',calc:([g,h,w])=>[(42*(2*g+h)-3*w)/3]},
 {title:'Imply a missing strip price',fields:['Strip average (USD/bbl)','Known segment (USD/bbl)','Known pricing days','Missing pricing days'],sample:[78,77,12,8],how:'Multiply the strip average by all pricing days. Deduct the known contribution. Divide the remainder by missing days, assuming equal weight per pricing day.',calc:([avg,known,a,b])=>[(avg*(a+b)-known*a)/b]}
];
function pricing(){
  const s=section('Worksheet');const mode=select(s,'Exercise',modes.map(x=>x.title));const detail=element('div',null,s);
  function show(){detail.replaceChildren();const i=mode.selectedIndex,m=modes[i];element('p',m.how,detail);
    const product=i===0?select(detail,'Product · ACI barrel factor',Object.keys(factors).map(k=>k+' · '+factors[k]+' bbl/t')):null;
    const grid=element('div',null,detail);grid.className='grid';const fields=m.fields.map(k=>{const x=input(grid,k,'number');x.step='any';return x;});
    const actions=element('div',null,detail);actions.className='bar';const out=element('output','',detail);
    button(actions,'Load practice quotes',()=>{fields.forEach((x,j)=>x.value=m.sample[j]);out.textContent='Illustrative inputs loaded.';});
    button(actions,'Calculate',()=>{const values=fields.map(x=>x.valueAsNumber);if(values.some(v=>!Number.isFinite(v))){out.textContent='Enter every quote or weight.';return;}
      if(i<2&&(values[0]>values[1]||values[2]>values[3])){out.textContent='Each bid must be at or below its offer.';return;}
      if(i===3&&values.slice(2).some(v=>v<=0||!Number.isInteger(v))){out.textContent='Use positive whole pricing days.';return;}
      const result=m.calc(values,product?Object.values(factors)[product.selectedIndex]:1);out.textContent=(result.length===2?'Bid / offer · ':'Implied price or spread · ')+result.map(v=>v.toFixed(2)).join(' / ')+' USD/bbl';});
    detail.oninput=()=>out.textContent='';
  }mode.onchange=show;show();
  const f=section('Barrel factors and expiry');element('p','ACI exam factors, in barrels per metric tonne: '+Object.entries(factors).map(([k,v])=>k+' '+v).join(' · '),f);
  const expiry=[
    ['ICE Brent','Normally the last ICE business day two months before delivery. See the exchange rule for Christmas and New Year.'],
    ['ICE low sulphur gasoil','Count back two ICE business days from the 14th of the delivery month.'],
    ['NYMEX WTI','In the preceding month, count back three NYMEX business days from the 25th. If the 25th is closed, start from the preceding business day.'],
    ['NYMEX RBOB and ULSD','Last NYMEX business day of the month before delivery.'],
    ['Month-average swap','Average the specified official futures settlements over the contract’s pricing days. Identify the reference month on each date.']];
  for(const [label,text] of expiry){const p=element('p',null,f);element('strong',label+' · ',p);p.append(text);}
  sources(f,[['ACI formulae · p. 6',formula+'#page=6'],['CME crack spreads','https://www.cmegroup.com/articles/2024/trading-crack-spreads.html'],['Look up contracts','contracts.html']]);
}
function latDesk(){
  sources(root,[['LAT teaching pillars',lat],['Trade ticket','/trading-plan#trade-sheet-builder']]);
  const p=section('Session worksheet'),pillar=select(p,'Choose a pillar',latWork.map(x=>x[0])),title=element('h3','',p),task=element('p','',p),destination=link(p,'','');
  const label=element('label','Session note',p),note=element('textarea',null,label);note.rows=5;note.placeholder='Instrument and time · evidence · decision · review';
  const drafts=new Map();let current;
  const status=element('output','',p);
  function load(){if(current)drafts.set(current,note.value);current=pillar.value;const [,name,body,url,action]=latWork[pillar.selectedIndex];title.textContent=name;task.textContent=body;destination.href=url;destination.textContent=action;try{note.value=drafts.get(current)??localStorage.getItem('lat-practice:'+current)??'';}catch{note.value=drafts.get(current)||'';}status.textContent='';}
  button(p,'Save note on this device',()=>{try{localStorage.setItem('lat-practice:'+current,note.value);status.textContent='Saved for '+current.toLowerCase()+'.';}catch{status.textContent='Device storage unavailable. Copy the note to keep it.';}});
  button(p,'Copy to trade journal',async()=>{if(!note.value.trim()){status.textContent='Write a session note first.';return;}try{await navigator.clipboard.writeText(current+' · '+note.value);status.textContent='Copied. Paste into your trade ticket.';}catch{note.focus();note.select();status.textContent='Text selected. Copy it into your ticket.';}});
  pillar.onchange=load;load();
}
({diploma,contracts:directory,pricing,lat:latDesk})[document.body.dataset.page]();
