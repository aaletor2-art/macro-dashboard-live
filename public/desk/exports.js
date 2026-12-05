export function download(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
// ISO 32000 image-only A4 pages. Page content is rendered locally so screenshots never leave the browser.
export function imagePDF(images){
  const bytes=s=>new TextEncoder().encode(s),chunks=[],offset=[0];let pos=0;
  const add=data=>{const b=typeof data==='string'?bytes(data):data;chunks.push(b);pos+=b.length;};
  const obj=(id,...parts)=>{offset[id]=pos;add(id+' 0 obj\n');parts.forEach(add);add('\nendobj\n');};
  add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
  images.forEach((image,i)=>{const page=3+i*3;
    obj(page,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(page+1)+' 0 R >> >> /Contents '+(page+2)+' 0 R >>');
    obj(page+1,'<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n',image,'\nendstream');
    const paint='q 595 0 0 842 0 0 cm /Im Do Q\n';obj(page+2,'<< /Length '+paint.length+' >>\nstream\n'+paint+'endstream');
  });
  const xref=pos;add('xref\n0 '+offset.length+'\n0000000000 65535 f \n');offset.slice(1).forEach(n=>add(String(n).padStart(10,'0')+' 00000 n \n'));
  add('trailer\n<< /Size '+offset.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'});
}
export async function ticketPDF(t){
  let cv,ctx,y;const images=[];
  function page(){cv=document.createElement('canvas');cv.width=1190;cv.height=1684;ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1190,1684);ctx.fillStyle='#164d3e';ctx.font='bold 36px sans-serif';ctx.fillText('Macro Desk   /   Trade ticket',70,86);ctx.font='20px sans-serif';ctx.fillText(t.id+'   ·   Page '+(images.length+1),70,123);y=180;}
  async function end(){const blob=await new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(Error('PDF image failed')),'image/jpeg',.9));images.push(new Uint8Array(await blob.arrayBuffer()));}
  async function room(height){if(y+height>1590){await end();page();}}
  async function line(text,bold=false){await room(38);ctx.font=(bold?'bold ':'')+'24px sans-serif';ctx.fillStyle=bold?'#15533e':'#172720';ctx.fillText(text,70,y);y+=34;}
  async function paragraph(text){
    ctx.font='24px sans-serif';
    for(const para of String(text).split('\n')){let buf='';for(const ch of para){if(ctx.measureText(buf+ch).width>1040){await line(buf);buf='';}buf+=ch;}await line(buf);}
  }
  page();await line(t.asset+' · '+t.side+' · '+t.status,true);
  for(const [label,v] of Object.entries(t.fields)){if(v==='')continue;await room(84);await line(label,true);await paragraph(v);y+=8;}
  for(const [label,src] of Object.entries(t.images)){if(!src)continue;const img=new Image();img.src=src;await img.decode();const k=Math.min(1050/img.width,1160/img.height);const height=img.height*k;await room(height+72);await line(label+' chart',true);ctx.drawImage(img,70,y,img.width*k,height);y+=height+40;}
  await end();return imagePDF(images);
}
let excel;
async function excelJS(){
  if(!excel)excel=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/desk/exceljs.min.js';s.onload=()=>resolve(window.ExcelJS);s.onerror=()=>{excel=null;reject(Error('Excel export library unavailable. Retry.'));};document.head.append(s);});
  return excel;
}
export async function excelStatement(trades){
  const lib=await excelJS(),book=new lib.Workbook();book.creator='Macro Desk';
  const summary=book.addWorksheet('Summary'),sheet=book.addWorksheet('All trades');
  const closed=trades.filter(t=>t.status==='Closed');
  summary.addRows([['Statement currency','GBP'],['Trades',trades.length],['Open',trades.length-closed.length],['Closed',closed.length],['Net realised P&L',closed.reduce((v,t)=>v+t.pnl,0)],['Generated UTC',new Date().toISOString()]]);
  summary.columns[0].width=24;summary.columns[1].width=28;summary.getCell('B5').numFmt='#,##0.00;[Red](#,##0.00);0.00';
  const labels=[...new Set(trades.flatMap(t=>Object.keys(t.fields)))].filter(k=>!['Instrument','Direction','Net realised P&L (£, after fees)'].includes(k));
  sheet.addRow(['Trade ID','Instrument','Direction','Status','Net realised GBP',...labels,'Attached charts']);
  for(const t of trades){const row=sheet.addRow([t.id,t.asset,t.side,t.status,t.pnl,...labels.map(k=>{
    const v=t.fields[k]??'';return /^(Lot size|Entry price|Exit price|Stop loss|Target|Pips|Actual duration \(hours\))$/.test(k)&&v!==''&&Number.isFinite(Number(v))?Number(v):v;
  }),Object.keys(t.images).filter(k=>t.images[k]).join(', ')]);row.getCell(5).numFmt='#,##0.00;[Red](#,##0.00);0.00';}
  sheet.views=[{state:'frozen',ySplit:1}];sheet.autoFilter={from:{row:1,column:1},to:{row:1,column:sheet.columnCount}};
  sheet.columns.forEach((c,i)=>c.width=i===0?39:i<5?20:30);sheet.getRow(1).font={bold:true};
  return new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
