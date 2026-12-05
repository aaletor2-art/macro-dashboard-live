export function readings(bars) {
  let gain=0,loss=0;
  return bars.map((bar,i)=>{
    const c=bar[4];
    if(i){const d=c-bars[i-1][4];if(i<=14){gain+=Math.max(0,d)/14;loss+=Math.max(0,-d)/14;}
      else{gain=(13*gain+Math.max(0,d))/14;loss=(13*loss+Math.max(0,-d))/14;}}
    const rsi=i<14?null:gain+loss===0?50:loss===0?100:100-100/(1+gain/loss);
    if(i<19)return {rsi};
    const window=bars.slice(i-19,i+1),mid=window.reduce((s,b)=>s+b[4],0)/20;
    const sd=Math.sqrt(window.reduce((s,b)=>s+(b[4]-mid)**2,0)/20);
    return {rsi,mid,low:mid-2*sd,high:mid+2*sd};
  });
}
export function scenarios(bars,horizon) {
  const close=bars.at(-1)?.[4];if(!close || bars.length<40)return [];
  return Array.from({length:horizon},(_,k)=>{
    const h=k+1,returns=bars.slice(h).map((b,i)=>b[4]/bars[i][4]).sort((a,b)=>a-b);
    const price=p=>{const j=(returns.length-1)*p,i=Math.floor(j);return close*(returns[i]+(returns[Math.ceil(j)]-returns[i])*(j-i));};
    return {h,values:[.1,.25,.5,.75,.9].map(price),n:returns.length};
  });
}
