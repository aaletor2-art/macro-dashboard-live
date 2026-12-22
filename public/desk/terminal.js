window.startTerminalSearch = function(read) {
  const input = document.getElementById('command-query');
  const list = document.getElementById('command-results');
  const tape = document.getElementById('terminal-tape');
  const marketRoot = document.getElementById('market-cards');
  const symbol = new URLSearchParams(location.search).get('symbol');
  const tools = [
    ['Economic calendar','/calendar','events releases'],['Companies','/companies','equities'],
    ['Markets','/markets','quotes FX commodities'],['Countries','/','economies'],
    ['Chart study','/trading-plan#chart-study','RSI Bollinger forecast'],
    ['ACI Diploma syllabus','/learn/diploma.html','five baskets active recall exam risk swaps rates'],
    ['Contract directory','/learn/contracts.html','ACI ICE CME Platts Argus RBOB BFOE Eurobob commodity prices'],
    ['Gasoline crack spreads','/learn/contracts.html?q=gasoline','ICE AEA TET RBOB sources product codes'],
    ['Commodity pricing lab','/learn/pricing.html','crack spread 3:2:1 forward curve gasoil pricing strip'],
    ['LAT practice desk','/learn/lat.html','psychology risk management technical fundamental analysis'],
    ['ACI practical lab','/trading-plan#aci-lab','forwards repo swap dealing operations diploma'],
    ['Research','/trading-plan#macro-study','fundamentals news'],
    ['Trade ticket','/trading-plan#trade-sheet-builder','FTMO cTrader Chartshot PDF'],
    ['Journal','/trading-plan#saved-trades','P&L Excel statement']
  ];
  let active = -1, matches = [];
  const compact = s => String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
  const fmt = n => Number(n).toLocaleString('en-GB',{maximumFractionDigits:5});
  function close() {
    list.hidden=true; input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant'); active=-1;
  }
  function setActive(i) {
    active=i;
    [...list.children].forEach((el,j)=>el.setAttribute('aria-selected',String(j===i)));
    if(i>=0){input.setAttribute('aria-activedescendant','command-'+i);list.children[i].scrollIntoView({block:'nearest'});}
  }
  function search() {
    const d=read(), rows=[];
    const add=(label,group,url,extra='')=>rows.push({label,group,url,extra});
    tools.forEach(([name,url,hints])=>add(name,'Workspace',url,hints));
    Object.entries(d.countries).forEach(([name,slug])=>add(name,'Country','/countries/'+slug));
    d.companies.forEach(c=>add(c.name,'Company','/companies/'+encodeURIComponent(c.id),[c.symbol,c.country,c.sector].filter(Boolean).join(' · ')));
    d.indicators.forEach(name=>add(name,'Release','/calendar?indicator='+encodeURIComponent(name),name==='Inflation'?'CPI consumer prices':''));
    (d.markets||[]).forEach(m=>{if(m.asset && m.symbol)add(m.asset,'Market','/markets?symbol='+encodeURIComponent(m.symbol),m.symbol);});
    const q=input.value.trim().toLowerCase(), tokens=q.split(/\s+/).filter(Boolean);
    const score=r=>[r.label,r.extra].some(v=>v.toLowerCase()===q)?0:compact(r.label).startsWith(compact(q))?1:2;
    matches=rows.filter(r=>tokens.every(t=>compact(r.label+' '+r.extra+' '+r.group).includes(compact(t)))).sort((a,b)=>score(a)-score(b)).slice(0,12);
    list.replaceChildren();active=-1;input.removeAttribute('aria-activedescendant');
    matches.forEach((r,i)=>{
      const a=document.createElement('a'), name=document.createElement('strong'), type=document.createElement('small');
      a.href=r.url;a.id='command-'+i;a.setAttribute('role','option');a.tabIndex=-1;
      name.textContent=r.label;type.textContent=r.group+(r.group==='Company'&&r.extra?' · '+r.extra.split(' · ')[0]:'');
      a.append(name,type);a.onclick=()=>{close();input.blur();};list.append(a);
    });
    if(!matches.length){const empty=document.createElement('span');empty.textContent='No matches for “'+input.value+'”';list.append(empty);}
    list.hidden=false;input.setAttribute('aria-expanded','true');
  }
  input.addEventListener('focus',search);input.addEventListener('input',search);
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){close();input.blur();return;}
    if(!matches.length)return;
    if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();if(list.hidden)search();setActive((active+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length);}
    if(e.key==='Enter'&&!list.hidden){e.preventDefault();list.children[Math.max(active,0)].click();}
  });
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();input.focus();input.select();}});
  input.closest('.command-search').addEventListener('focusout',e=>{if(!e.currentTarget.contains(e.relatedTarget))close();});
  list.addEventListener('mousedown',e=>e.preventDefault());
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.command-search'))close();});
  function filterMarket(){
    if(!symbol||location.pathname!=='/markets')return;
    const cards=[...marketRoot.querySelectorAll('.market-card')];
    const selected=cards.find(c=>c.querySelector('small')?.textContent.split(' · ')[0].trim()===symbol);
    cards.forEach(c=>{c.hidden=Boolean(selected)&&c!==selected;});
    if(!document.getElementById('reset-market')){const link=document.createElement('a');link.id='reset-market';link.href='/markets';link.textContent='← All markets';marketRoot.before(link);}
  }
  if(symbol)new MutationObserver(filterMarket).observe(marketRoot,{childList:true});
  window.refreshTerminalTape=()=>{
    const rows=(read().markets||[]).filter(r=>Number.isFinite(r.price??r.close));
    tape.replaceChildren();
    for(const r of rows.slice(0,8)){
      const a=document.createElement('a'),name=document.createElement('small'),price=document.createElement('b'),move=document.createElement('span');
      a.href='/markets?symbol='+encodeURIComponent(r.symbol);name.textContent=r.asset;price.textContent=fmt(r.price??r.close);
      if(Number.isFinite(r.changePct)){move.className=r.changePct<0?'negative':'positive';move.textContent=(r.changePct>0?'+':'')+r.changePct.toFixed(2)+'%';}
      a.title=[r.symbol,r.marketTime||r.date,'Indicative'].filter(Boolean).join(' · ');a.append(name,price,move);tape.append(a);
    }
    if(document.activeElement===input)search();
  };
};
