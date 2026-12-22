import {cashFlows} from './aci-math.js';
import {startSpot} from './aci-markets.js';

const lessons = [
  [
    ['Quote conventions','Choose an FX pair. Identify the base currency, the terms currency and the dealer’s side when a client buys the base. Explain why a venue quote can differ from a broker quote.'],
    ['Two-way dealing','Capture a two-way spot quote. Work out which side a buyer pays, calculate the two currency amounts, then reverse the direction and compare.'],
    ['Money-market interest','Use the repo worksheet to work out simple USD interest. Compare the overnight SOFR fixing with your assumed term funding rate and record their different tenors.'],
    ['Hedging with a swap','A borrower pays floating on a USD loan. Use the coupon worksheet to see how paying fixed and receiving floating changes the borrower’s net interest exposure.'],
    ['Exposure and controls','Identify the market, counterparty and settlement risks on your spot ticket. Record one control for each risk before attaching it.']
  ],
  [
    ['Trade lifecycle','Trace a deal from execution through capture, independent confirmation, settlement and reconciliation. Identify who owns an unmatched confirmation.'],
    ['FX settlement check','Capture the correct side of the quote, enter a base amount and reconcile both cash legs. Record the agreed value date, currency holidays and payment-versus-payment eligibility.'],
    ['Repo reconciliation','Reconcile opening cash, repo interest and closing cash to the confirmation. Record the collateral movement at each end and how an intervening coupon would be handled.'],
    ['Coupon verification','Use a confirmed fixed rate, realised floating rate and actual accrual days. Reconcile the net direction with the counterparty’s payment notice and record any break.'],
    ['Settlement exception','One currency leg was paid before the other was received. Identify principal risk, check the payment status and record the escalation and reconciliation steps.']
  ],
  [
    ['Market transmission','Choose a dated macro release. Compare the currency response with funding or yield evidence and record a second explanation for the move.'],
    ['FX forward and carry','Capture spot, enter comparable base and terms funding rates for the same maturity and derive the outright. Change one rate and explain the sign of the points.'],
    ['Repo funding','Price a USD classic repo from its opening cash. Compare term repo interest with an overnight funding assumption, then explain the collateral and rollover risks.'],
    ['Interest-rate swaps','Reconstruct a fixed-payer USD swap settlement from its fixed coupon and annualised realised floating coupon. Explain what future forwards and discount factors would be needed to value the remaining swap.'],
    ['Hedge review','Choose a company with a foreign-currency payable. Record the exposure, maturity and hedge size. Compare leaving it open with fixing the payment using a forward. Identify residual basis or timing risk.']
  ]
];
const qualifications = ['Dealing Certificate','Operations Certificate','Diploma'];
const $ = id => document.getElementById('aci-' + id);
const utc = stamp => new Date(stamp).toISOString().replace('T',' ').slice(0,19) + ' UTC';

export function startLab(attach) {
  const track = $('track'), topic = $('topic'), mode = $('mode'), pair = $('pair');
  const diplomaUrl='https://www.acifma.com/sites/default/files/inline-files/ACI%20Diploma%20%28June%202025%29%20Syllabus_Final.pdf';
  const originalTopics=[...topic.options].map(o=>o.text);
  const diplomaTopics=['Foreign Exchange and Commodities','Interest Rates','Linear Derivatives','Option-Based Derivatives','Principles of Risk'];
  function setTopics(){topic.replaceChildren(...(track.selectedIndex===2?diplomaTopics:originalTopics).map(n=>new Option(n,n)));}
  const learning=document.createElement('nav');learning.className='desk-tabs';learning.setAttribute('aria-label','Learning pages');
  for(const [name,url] of [['Diploma syllabus','diploma'],['Contract directory','contracts'],['Pricing lab','pricing'],['LAT practice','lat']]){
    const a=document.createElement('a');a.href='/learn/'+url+'.html';a.textContent=name;learning.append(a);
  }
  document.querySelector('.workspace-nav').after(learning);
  const notes = new Map();
  let key, latest, captured = '', fields = {}, result = '';
  function clearResult() { result = ''; $('result').textContent = ''; $('status').textContent = ''; }
  function field(name, label, value = '', options) {
    const wrap = document.createElement('label');
    wrap.textContent = label;
    const el = document.createElement(options ? 'select' : 'input');
    if (options) options.forEach(item => el.add(new Option(item,item)));
    else { el.type = 'number'; el.step = 'any'; el.inputMode = 'decimal'; }
    el.value = value;
    el.oninput = () => {
      if (name === 'spot' || name === 'side') {
        captured = '';
        if (name === 'side') fields.spot.value = '';
        $('origin').textContent = 'Use an agreed rate or capture the venue quote.';
      }
      clearResult();
    };
    wrap.append(el); $('inputs').append(wrap); fields[name] = el;
  }
  function worksheet() {
    const fx = ['forward','spot'].includes(mode.value);
    const [base, terms] = pair.value.split('/');
    $('inputs').replaceChildren(); fields = {}; captured = ''; clearResult();
    field('amount',fx ? 'Base amount (' + base + ')' : mode.value === 'repo' ? 'Opening repo cash (USD)' : 'Swap notional (USD)','100000');
    if (mode.value === 'spot') field('side','Base currency side','Buy',['Buy','Sell']);
    if (fx) field('spot',mode.value === 'spot' ? 'Agreed spot rate' : 'Mid spot rate');
    if (mode.value !== 'spot') field('days','Actual days','30');
    if (mode.value === 'forward') {
      field('rate',base + ' term funding rate (%)'); field('second',terms + ' term funding rate (%)');
    } else if (mode.value === 'repo') field('rate','Agreed repo rate (%)');
    else if (mode.value === 'swap') {
      field('rate','Fixed rate (%)'); field('second','Annualised realised floating rate (%)');
    }
    $('origin').textContent = {
      spot:'Buy uses the offer. Sell uses the bid. Enter the confirmed value date in your note.',
      forward:'Simple-interest parity at mid. GBP uses ACT/365F. EUR and USD use ACT/360. Supply maturity-matched rates. The result excludes cross-currency basis and dealing spread.',
      repo:'USD ACT/360 classic repo with no interim coupon. Use cash already adjusted for margin or haircut.',
      swap:'Single USD coupon, fixed payer, both legs ACT/360. Use the realised annualised compounded rate for the whole period.'
    }[mode.value];
    $('use').disabled = !fx || !latest;
  }
  function lesson() {
    if (key !== undefined) notes.set(key,$('note').value);
    key = track.selectedIndex + '-' + topic.selectedIndex;
    $('note').value = notes.get(key) || '';
    const isDiploma=track.selectedIndex===2;
    const diplomaTasks=[
      ['Quote a forward or a product crack','Capture a dated FX quote or open the pricing lab for a two-sided gasoline crack. Record the venue or assessment, both units and both sides.'],
      lessons[2][2], lessons[2][3],
      ['Map the option exposure','Sketch a long call at expiry. Identify where delta changes most and what a rise in implied volatility does before expiry. Use the option drills on the syllabus page.'],
      ['Review portfolio risk','Identify a liquidity shortfall or a counterparty exposure. Record a control and a stress scenario, then open the risk drills.']
    ];
    const [title, task] = isDiploma?diplomaTasks[topic.selectedIndex]:lessons[track.selectedIndex][topic.selectedIndex];
    $('task').textContent = title + ' · ' + task;
    const evidence = isDiploma?[[ '/learn/pricing.html','Practise commodity pricing'],['/learn/diploma.html','Review rates and repo'],['/learn/contracts.html?group=Rates%20and%20bonds','Compare rate futures'],['/learn/diploma.html','Study options'],['/learn/diploma.html','Study risk']][topic.selectedIndex]:[
      ['#macro-study','Open releases and news'], ['#chart-study','Replay the currency chart'],
      ['#macro-study','Compare published rates'], ['#trade-sheet-builder','Open the trade ticket'],
      track.selectedIndex === 2 ? ['/companies','Research company exposure'] : ['#trade-sheet-builder','Review settlement details']
    ][topic.selectedIndex];
    $('evidence').href=evidence[0]; $('evidence').textContent=evidence[1];
    const name = qualifications[track.selectedIndex];
    $('source').href = isDiploma?diplomaUrl:'https://acifma.com/sites/default/files/inline-files/' + encodeURIComponent('ACI '+name+' New Version Syllabus 8 Jul 2024_Final.pdf');
    mode.value = (isDiploma?['forward','repo','swap','spot','repo']:['spot','spot','repo','swap','spot'])[topic.selectedIndex];
    worksheet();
  }
  const tape = [];
  let count = 0;
  function timePart(value) { return value ? value.split('T').pop().replace(/Z$/,'') : 'unavailable'; }
  function updateQuote(q, status) {
    latest = q;
    $('quote').textContent = q ? q.bid.toFixed(5)+' bid / '+q.ask.toFixed(5)+' offer' : status;
    if (!q || q.type === 'snapshot') { tape.length = 0; count = 0; }
    if (q?.source === 'Streaming') {
      count++;
      tape.unshift([timePart(q.venueTime), timePart(q.checked), q.bid.toFixed(5), q.ask.toFixed(5)].join('   '));
      if (tape.length > 8) tape.pop();
    }
    $('ticks').textContent = tape.length ? 'Venue UTC       Received UTC    Bid       Offer\n'+tape.join('\n') : 'Waiting for the venue stream…';
    $('clock').textContent = q ? q.source+' · '+q.pair+' · received '+timePart(q.checked)+' UTC'+(count ? ' · '+count+' messages' : '') : 'Venue-specific spot FX';
    $('use').disabled = !q || !fields.spot;
  }
  $('use').onclick = () => {
    if (!latest || latest.pair !== pair.value || !fields.spot) return;
    const side = fields.side?.value;
    fields.spot.value = side ? (side === 'Buy' ? latest.ask : latest.bid) : ((latest.bid+latest.ask)/2).toFixed(6);
    captured = 'Kraken '+latest.pair+' · bid '+latest.bid+' / offer '+latest.ask+' · '+latest.source+' · received '+latest.checked+(latest.venueTime ? ' · venue '+latest.venueTime : '');
    $('origin').textContent = captured; clearResult();
  };
  $('calculate').onclick = () => {
    clearResult();
    try {
      const values = Object.fromEntries(Object.entries(fields).map(([name,el])=>[name,el.tagName==='SELECT' ? el.value : el.valueAsNumber]));
      result = cashFlows(mode.value,values,pair.value);
      $('result').textContent = result;
    } catch(error) { $('result').textContent = error.message; }
  };
  $('attach').onclick = () => {
    const note = $('note').value.trim();
    if (!note && !result) { $('status').textContent='Write a study note or calculate the worksheet first.'; return; }
    const inputs = result ? Object.values(fields).map(el=>el.parentElement.firstChild.textContent+' '+el.value).join(' · ') : '';
    const exercise = result ? mode.selectedOptions[0].textContent : '';
    attach(['ACI '+track.value+' · '+topic.value,$('task').textContent,exercise,captured,inputs,result,note].filter(Boolean).join('\n'));
    $('status').textContent='Attached. Save the trade ticket to keep this exercise.';
  };
  track.onchange=()=>{setTopics();lesson();};topic.onchange=lesson;setTopics();
  mode.onchange = worksheet; pair.onchange = worksheet;
  lesson(); startSpot(pair,updateQuote);
  const chartMarket = document.getElementById('plan-asset');
  startSpot(chartMarket,(q,status)=>{
    document.getElementById('chart-live-quote').textContent = q
      ? 'Current Kraken '+q.pair+' · '+q.bid.toFixed(5)+' bid / '+q.ask.toFixed(5)+' offer · '+q.source+' · '+timePart(q.checked)+' UTC'
      : status;
  },()=>({'GBPUSD=X':'GBP/USD','EURUSD=X':'EUR/USD'}[chartMarket.value]));
  async function refreshFixing() {
    try {
      const response = await fetch('/api/plan-feed?view=sofr',{signal:AbortSignal.timeout(13000)});
      if (!response.ok) throw Error();
      const data = await response.json();
      $('sofr').textContent = data.rate.toFixed(2)+'% SOFR';
      $('fixing').textContent = 'Effective '+data.effective+' · publication checked '+utc(data.checked);
    } catch { $('sofr').textContent='Fixing unavailable'; $('fixing').textContent='See the official publication.'; }
  }
  let issuerRevision = 0, debtEvidence = '';
  async function fetchIssuer() {
    const revision = ++issuerRevision;
    const ticker = $('issuer').value;
    debtEvidence = ''; $('debt-attach').disabled = true; $('filing').hidden = true;
    $('debt').textContent = 'Checking SEC EDGAR…';
    try {
      const response = await fetch('/api/plan-feed?view=issuer&ticker='+encodeURIComponent(ticker),{signal:AbortSignal.timeout(14000)});
      if (!response.ok) throw Error();
      const data = await response.json();
      if (revision !== issuerRevision) return;
      const amount = new Intl.NumberFormat('en-GB',{style:'currency',currency:'USD',currencyDisplay:'code',maximumFractionDigits:0}).format(data.amount);
      const line = data.issuer+' · noncurrent long-term debt '+amount+' at '+data.period+' · '+data.form+' filed '+data.filed;
      $('debt').textContent = line; $('filing').href = data.filing; $('filing').hidden = false;
      debtEvidence = line+' · SEC EDGAR · '+data.filing; $('debt-attach').disabled=false;
    } catch { if (revision === issuerRevision) $('debt').textContent='The filing figure is currently unavailable.'; }
  }
  $('issuer-panel').ontoggle = () => { if ($('issuer-panel').open) fetchIssuer(); };
  $('issuer').onchange = fetchIssuer;
  $('debt-attach').onclick = () => {
    if (debtEvidence) { attach(debtEvidence); $('status').textContent='Funding evidence attached. Save the trade ticket to keep it.'; }
  };
  refreshFixing(); setInterval(()=>{if(!document.hidden) refreshFixing();}, 1800000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/plan-worker.js',{scope:'/trading-plan'}).catch(()=>{});
}
