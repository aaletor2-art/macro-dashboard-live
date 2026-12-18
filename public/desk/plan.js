import {startLab} from './aci.js';
import {startJournal} from './journal.js';
import {startCharts} from './charts.js';
const $=id=>document.getElementById(id);
function element(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
function link(label,url){const a=element('a',label);if(/^https?:\/\//.test(url)){a.href=url;a.target='_blank';a.rel='noopener noreferrer';}return a;}
async function json(url){const response=await fetch(url,{signal:AbortSignal.timeout(18000)});if(!response.ok)throw Error();return response.json();}
const themes=[
  [/inflation|consumer price|producer price|cost of living/i,'Inflation and real rates','A price surprise can change the expected policy path. Compare the actual reading with consensus and the prior release, then check whether two-year yields and the currency confirm the repricing.'],
  [/interest rate|monetary policy|rate cut|rate hike|central bank|fomc|policy decision/i,'Monetary policy','Separate the policy decision from guidance about the next meeting. Compare the front-end yield reaction with the move in the local currency. A fully priced decision can have little effect.'],
  [/employment|payroll|wage|jobless|unemployment/i,'Labour market','Compare jobs, wages and revisions. Faster wage growth can lift expected policy rates, while weakening hiring can weigh on growth. Record which signal the bond market responds to.'],
  [/oil|gas|crude|energy|opec/i,'Energy and inflation','Identify whether the move reflects supply or demand. Check the front-month contract, energy importers’ currencies and inflation-sensitive yields for confirmation.'],
  [/gdp|retail|growth|output|pmi/i,'Growth and demand','Separate nominal from real growth and check the comparison period. Compare the surprise with index futures, the yield curve and cyclical sectors before assigning a direction.'],
  [/bank|capital|credit|loan/i,'Credit conditions','Determine which borrowers or balance sheets are affected. Check relevant bank shares, government yields and credit spreads before drawing a broader market conclusion.']
];
function mechanism(story){return themes.find(([re])=>re.test(story.title+' '+story.summary))?.slice(1)||['Market context','Identify the affected market and the timing of the announcement. Compare the move before and after publication against a related market, then record an alternative explanation.'];}
function start(){
  if(!/^\/trading-plan\/?$/.test(location.pathname)||$('chart-study').dataset.started)return;
  $('chart-study').dataset.started='yes';
  const workspace = document.querySelector('.desk-workspace');
  const panels = [...workspace.querySelector('.tool-panes').children];
  const links = [...document.querySelectorAll('.workspace-nav a')];
  const showView = () => {
    const selected = panels.find(panel => '#'+panel.id === location.hash) || $('chart-study');
    panels.forEach(panel => { panel.hidden = panel !== selected; });
    links.forEach(link => {
      if (link.hash === '#'+selected.id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    window.dispatchEvent(new Event('resize'));
  };
  showView();
  window.addEventListener('hashchange',showView);
  document.querySelectorAll('.tool-panes details').forEach(detail =>
    detail.addEventListener('toggle',()=>{ if(detail.open) window.dispatchEvent(new Event('resize')); })
  );
  const meta = document.querySelector('header .meta');
  if (meta && !meta.closest('details')) {
    const menu = document.createElement('details');
    menu.className = 'desk-data-menu';
    const title = element('summary','Data sources');
    meta.replaceWith(menu); menu.append(title,meta);
  }
  let mark=()=>{};
  const append=(id,text)=>{const box=$(id);box.value+=(box.value?'\n\n':'')+text;box.dispatchEvent(new Event('input',{bubbles:true}));mark();$('ticket-status').textContent='Evidence attached. Save the ticket to retain it.';};
  startCharts((asset,note)=>{if($('ticket-symbol').value && $('ticket-symbol').value!==asset&&!confirm('Attach '+asset+' analysis to this ticket for '+$('ticket-symbol').value+'?'))return;append('trade-technical',asset+'\n'+note);});
  mark=startJournal();
  startLab(text=>append('trade-macro-logic',text));
  const sel=$('plan-country');['United Kingdom','United States','Euro Area','Japan','China','Australia','Canada','India','Brazil','Nigeria','South Africa'].forEach(n=>sel.add(new Option(n,n)));
  let revision=0,newsRevision=0;
  async function fundamentals(){
    const rev=++revision,country=sel.value,slug=country.toLowerCase().replaceAll(' ','-'),box=$('macro-read');
    box.textContent='Checking '+country+' releases…';let rows=[],events=[];
    try{if(country==='United Kingdom'){
      const uk=await json('/api/plan-uk');rows=uk.map(r=>({name:r.name,value:r.value,unit:r.unit,period:r.period,source:r.source,url:r.url,status:r.status==='Live'?'Source checked':'Cached',basis:r.basis}));
      const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      events=uk.filter(r=>r.next&&r.next>=day).sort((a,b)=>a.next.localeCompare(b.next));
    }else{
      const results=await Promise.allSettled(['inflation','gdp','unemployment'].map(k=>json('/api/history?country='+encodeURIComponent(slug)+'&indicator='+k)));
      rows=results.flatMap(r=>{if(r.status!=='fulfilled')return [];const v=r.value,last=v.observations?.at(-1);return last&&Number.isFinite(last.value)?[{name:v.indicator,value:last.value,unit:'%',period:v.frequency==='annual'?last.date.slice(0,4):last.date,source:v.source,url:v.sourceUrl,basis:v.frequency+' · '+v.unit,status:'Source series'}]:[];});
    }}catch{}
    if(rev!==revision)return;box.replaceChildren();if(!rows.length){box.textContent='No dated readings are available for '+country+'.';return;}
    const grid=element('div','');grid.className='desk-facts';for(const r of rows){const card=element('article','');card.append(element('small',r.name),element('b',Number(r.value).toLocaleString('en-GB',{maximumFractionDigits:4})+r.unit),element('small',r.basis+' · '+r.period),link(r.source+' ↗',r.url),element('small',r.status));grid.append(card);}box.append(grid);
    if(events.length)box.append(element('p','Next tracked UK release · '+events[0].name+' · '+events[0].next));
    const b=element('button','Attach dated fundamentals');b.onclick=()=>append('trade-fundamental',country+'\n'+rows.map(r=>r.name+' '+r.value+r.unit+' · '+r.period+' · '+r.source+' · '+r.url).join('\n'));box.append(b);
  }
  async function news(){
    const rev=++newsRevision,box=$('desk-news');box.textContent='Checking publishers…';
    try{const data=await json('/api/plan-feed?view=news');if(rev!==newsRevision)return;box.replaceChildren();box.append(element('small','Business and central-bank news · '+data.available+' publisher feeds · checked '+new Date(data.checked).toLocaleString('en-GB',{timeZone:'Europe/London'})+' London'));
      const items=data.items.slice(0,18);for(const [i,s] of items.entries()){const d=document.createElement('details');d.className='desk-story';d.open=i===0;
        const [theme,analysis]=mechanism(s);d.append(element('summary',s.title),element('small',s.publisher+' · '+new Date(s.date).toLocaleString('en-GB',{timeZone:'Europe/London'})+' London'));
        if(s.summary&&s.summary!==s.title)d.append(element('p',s.summary));d.append(element('b','What to watch · '+theme),element('p',analysis),link('Read the full release ↗',s.link));
        const b=element('button','Attach to trade thesis');b.onclick=()=>append('trade-macro-logic',s.title+' · '+s.publisher+' · '+s.date+'\n'+s.link+'\nStudy question: '+analysis);d.append(' ',b);box.append(d);}
    }catch{if(rev===newsRevision){box.replaceChildren(element('p','Publisher feeds are temporarily unavailable.'),link('Bank of England news ↗','https://www.bankofengland.co.uk/news'),' · ',link('Federal Reserve releases ↗','https://www.federalreserve.gov/newsevents/pressreleases.htm'));}}
  }
  sel.onchange=fundamentals;$('refresh-macro').onclick=()=>{fundamentals();news();};fundamentals();news();
  setInterval(()=>{if(!document.hidden&&location.pathname.includes('trading-plan')){fundamentals();news();}},900000);
}
window.addEventListener('macro:plan',start);start();
