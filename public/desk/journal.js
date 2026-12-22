import {download,ticketPDF,excelStatement} from './exports.js';
import {startReview} from './trade-review.js';
const $=id=>document.getElementById(id),status=s=>{$('ticket-status').textContent=s;};
function dbRequest(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
export function startJournal(){
  const open=indexedDB.open('macro-dashboard-trade-tickets',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('trades',{keyPath:'id'});
  const db=dbRequest(open);const all=async()=>dbRequest((await db).transaction('trades').objectStore('trades').getAll());
  const checks=['Trend and price level identified','Band rejection or reclaim confirmed','RSI direction supports the setup','Confirmation candle has triggered','Invalidation and exit level recorded'];
  const evidence=checks.map(name=>{
    const wrap=document.createElement('label'),select=document.createElement('select');
    for(const v of ['Unassessed','Present','Absent'])select.add(new Option(v,v));
    wrap.append(name,select);$('setup-checks').append(wrap);return select;
  });
  function assess(){
    const pending=evidence.filter(el=>el.value==='Unassessed').length;
    $('setup-result').textContent=pending?pending+' checks remaining':evidence.filter(el=>el.value==='Present').length+' of '+checks.length+' conditions present';
    $('trade-assessment').value=checks.map((name,i)=>name+' · '+evidence[i].value).join('\n');
  }
  evidence.forEach(el=>el.onchange=assess);
  const fields=[...$('trade-sheet-builder').querySelectorAll('label input:not([type=file]),label select,label textarea')].filter(el=>el.id);
  const label=el=>el.parentElement.firstChild.textContent.trim();
  let id=crypto.randomUUID(),version=0,images={},dirty=false,saving=false;
  const before=document.createElement('label');
  before.innerHTML='Pre-entry plan chart<input id="trade-image-before" type="file" accept="image/*"><span id="trade-preview-before">Add image</span>';
  $('trade-image-entry').closest('label').before(before);
  const pending=new Set(),stages=['before','entry','management','exit'];
  const review=startReview({firstCheck:()=>evidence[0].value,getImage:()=>images.entry,changed:()=>{dirty=true;},busy:()=>saving||pending.size>0,ticketKey:()=>id});
  $('trade-sheet-builder').addEventListener('input',()=>{dirty=true;});
  function preview(stage){const box=$('trade-preview-'+stage);box.replaceChildren();if(images[stage]){const im=new Image();im.src=images[stage];im.alt=stage+' chart';box.append(im);}else box.textContent='Add image';}
  for(const stage of stages){
    const input=$('trade-image-'+stage);
    const zone=input.closest('label');
    zone.tabIndex=0;
    async function addImage(file){
      if(!file || pending.has(stage) || saving)return;
      pending.add(stage);input.disabled=true;
      try{if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16e6)throw Error('Choose a JPEG, PNG or WebP under 16 MB.');
        const img=await createImageBitmap(file);const ratio=Math.min(1,1800/Math.max(img.width,img.height));
        const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(img.width*ratio));cv.height=Math.max(1,Math.round(img.height*ratio));const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,0,0,cv.width,cv.height);img.close();
        images[stage]=cv.toDataURL('image/jpeg',.86);dirty=true;preview(stage);if(stage==='entry')review.replaceEntry();
      }catch(e){status(e.message);}finally{pending.delete(stage);input.disabled=false;}
    }
    input.onchange=()=>addImage(input.files[0]);
    zone.addEventListener('dragover',e=>e.preventDefault());
    zone.addEventListener('drop',e=>{e.preventDefault();addImage(e.dataTransfer.files[0]);});
    zone.addEventListener('paste',e=>{
      const image=[...e.clipboardData.items].find(item=>item.kind==='file' && item.type.startsWith('image/'));
      if(image){e.preventDefault();addImage(image.getAsFile());}
    });
  }
  function snapshot(){
    if(pending.size)throw Error('A chart is still being prepared.');
    const asset=$('ticket-symbol').value.trim(),side=$('plan-direction').value,fieldsByName=Object.fromEntries(fields.map(el=>[label(el),el.value.trim()]));
    const val=k=>$(k).value.trim(),entry=val('trade-entry'),date=val('trade-date'),time=val('trade-time'),out=['trade-exit-date','trade-exit-time','trade-exit-price','trade-pnl'].map(val);
    if(!asset||!date||!time||!entry||!Number.isFinite(Number(entry))||Number(entry)<=0)throw Error('Enter an instrument, entry date, time and positive entry price.');
    if(out.some(Boolean)&&!out.every(Boolean))throw Error('Complete exit date, time, price and realised P&L to close this trade.');
    if(out[0]&&(!Number.isFinite(Number(out[2]))||Number(out[2])<=0||!Number.isFinite(Number(out[3]))||out[0]+'T'+out[1]<date+'T'+time))throw Error('Check exit chronology, exit price and net P&L.');
    const evaluation=review.snapshot();fieldsByName['Trade plan review']=evaluation.text;
    return {id,version,review:evaluation.state,asset,side,at:date+'T'+time,status:out[0]?'Closed':'Open',pnl:out[0]?Number(out[3]):null,fields:fieldsByName,checks:evidence.map(el=>el.value),values:Object.fromEntries(fields.map(el=>[el.id,el.value])),images:{...images}};
  }
  function init(){
    id=crypto.randomUUID();version=0;images={};fields.forEach(el=>el.value=el.tagName==='SELECT'?'Buy':'');
    const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).split(' ');
    $('trade-date').value=now[0];$('trade-time').value=now[1];$('trade-chart-period').value='4H';$('ticket-symbol').value=$('plan-asset').selectedOptions[0]?.textContent||'GBP/USD';
    stages.forEach(s=>{$('trade-image-'+s).value='';preview(s);});evidence.forEach(el=>el.value='Unassessed');assess();review.restore(null);dirty=false;status('New ticket · London times');}
  async function render(){const trades=(await all()).sort((a,b)=>b.at.localeCompare(a.at));const closed=trades.filter(t=>t.status==='Closed');
    $('journal-totals').textContent=trades.length+' trades · '+closed.length+' closed · Net realised '+closed.reduce((v,t)=>v+t.pnl,0).toLocaleString('en-GB',{style:'currency',currency:'GBP'});
    const tbody=$('ticket-list');tbody.replaceChildren();
    for(const t of trades){const tr=tbody.insertRow();for(const v of [t.at.replace('T',' '),t.asset,t.side,t.status,t.pnl===null?'—':t.pnl.toFixed(2)])tr.insertCell().textContent=v;
      const b=document.createElement('button');b.textContent='Open ticket';tr.insertCell().append(b);b.onclick=()=>{if(pending.size||saving||(dirty&&!confirm('Discard unsaved ticket edits?')))return;
        id=t.id;version=t.version;images={...t.images};fields.forEach(el=>el.value=t.values[el.id]??'');stages.forEach(s=>{$('trade-image-'+s).value='';preview(s);});evidence.forEach((el,i)=>el.value=t.checks?.[i]||'Unassessed');assess();review.restore(t.review);dirty=false;status('Saved ticket · '+id);location.hash='trade-sheet-builder';};}
    if(!trades.length)tbody.insertRow().insertCell().textContent='No trades logged yet.';
  }
  $('save-ticket').onclick=async()=>{if(saving)return;saving=true;try{const t=snapshot(),conn=await db;
    await new Promise((resolve,reject)=>{const tx=conn.transaction('trades','readwrite'),table=tx.objectStore('trades'),read=table.get(id);let conflict=false;
      read.onsuccess=()=>{if((read.result?.version||0)!==version){conflict=true;tx.abort();return;}table.put({...t,version:version+1});};
      tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(Error(conflict?'Another tab updated this ticket. Reopen it before saving.':'Save failed. Check browser storage.'));});
    version++;dirty=false;status('Saved · '+t.status+' · '+id);await render();
    }catch(e){status(e.message);}finally{saving=false;}};
  $('new-ticket').onclick=()=>{if(!saving&&!pending.size&&(!dirty||confirm('Discard unsaved ticket edits?')))init();};
  $('ticket-pdf').onclick=async()=>{try{const t=snapshot();download(await ticketPDF(t),'Trade-ticket-'+t.at.slice(0,10)+'-'+t.id.slice(0,8)+'.pdf');status('PDF ticket downloaded.');}catch(e){status(e.message);}};
  $('ticket-print').onclick=()=>{try{const t=snapshot();let box=$('print-ticket-copy');if(!box){box=document.createElement('article');box.id='print-ticket-copy';document.body.append(box);}box.replaceChildren();
    const h=document.createElement('h1');h.textContent=t.asset+' · '+t.side+' · '+t.status;box.append(h);const ref=document.createElement('p');ref.textContent=t.id;box.append(ref);
    for(const [key,v] of Object.entries(t.fields)){if(!v)continue;const p=document.createElement('p'),b=document.createElement('b');b.textContent=key+' · ';p.append(b,v);box.append(p);}
    const ready=[];for(const [stage,u] of Object.entries(t.images)){const im=new Image();im.src=u;im.alt=stage+' chart';const title=document.createElement('h3');title.textContent=im.alt;box.append(title,im);ready.push(im.decode());}Promise.all(ready).then(()=>window.print()).catch(()=>status('Could not prepare chart for printing.'));}catch(e){status(e.message);}};
  $('statement-xlsx').onclick=async()=>{const b=$('statement-xlsx');b.disabled=true;try{download(await excelStatement((await all()).sort((a,b)=>a.at.localeCompare(b.at))),'Macro-Desk-statement.xlsx');}catch(e){$('journal-totals').textContent=e.message;}finally{b.disabled=false;}};
  init();render().catch(()=>status('Browser storage unavailable. Enable local storage for this site to save trades.'));
  return ()=>{dirty=true;};
}
