/* 關鍵字比對引擎 v3（不使用 AI）。後台「測試室」與前台共用同一份。
   規則：
   1) 每個關鍵字：完整出現在玩家文字裡 = 1 分；同義詞完整出現 = 1 分；
      相關詞出現 = 0.5 分；關鍵字（3 字以上）有一半以上（至少 3 字）的連續字出現 = 0.5 分（部分命中）。
   2) 每個維度：命中總分 ÷ 「幾分算滿分」（後台可調，預設 1：命中一個關鍵字該維度就滿分），最高 100 分。
   3) 總分 = 各維度分數 × 後台權重。案例沒填的維度算 0 分。
   4) 主題與核心概念都沒命中（只有目的或執行方式相同）→ 不列為相似，總分最高只到「部分相似」門檻 −1。
   5) 核心概念與執行方式都沒命中（只有主題／目的相同）→ 最高只算「部分相似」，不會到「高度相似」。
   6) 排除詞：維度排除詞出現在該維度輸入中，該維度 0 分；案例層級排除詞出現，該案例不計入。
   7) 案例層級的同義詞／相關詞併入「核心概念」維度當作額外關鍵字。
   8) 沒達「部分相似」門檻、但總分 ≥ 6 的案例，前台仍會列出最接近的幾筆，標示為相似度偏低。 */
window.Matcher=(()=>{
const DIMS=['topic','concept','purpose','execution'],LOW=6;  // 總分 ≥ LOW 但低於「部分相似」門檻：前台會當作「相似度偏低」的參考案例顯示
const norm=s=>String(s||'').normalize('NFKC').toLowerCase();
const has=(t,w)=>!!w&&t.includes(norm(w));
// 部分命中：詞長 ≥4，且至少有一半（最少 3 字）的連續片段出現在文字裡（2 字片段太常見，例如「遊戲」「設計」，不算）
function part(t,w){
  w=norm(w);const n=w.length;if(n<4)return false;
  const L=Math.max(3,Math.ceil(n/2));
  for(let i=0;i+L<=n;i++)if(t.includes(w.slice(i,i+L)))return true;
  return false;
}
function index(kws){
  const ix={syn:{},rel:{},excl:{}},by={};DIMS.forEach(d=>{ix.syn[d]={};ix.rel[d]={};ix.excl[d]=[]});
  kws.forEach(k=>by[k.id]=k);
  kws.forEach(k=>{
    if(k.kind==='excluded'){ix.excl[k.dimension].push(k.term);return}
    if(k.kind==='main'||!by[k.parent_id])return;
    const m=ix[k.kind==='synonym'?'syn':'rel'][k.dimension],p=norm(by[k.parent_id].term);(m[p]=m[p]||[]).push(k.term);
  });
  return ix;
}
const texts=i=>{const n=i.name||'',c=i.concept||'',p=i.purpose||'',e=i.execution||'';
  return{topic:norm(n+' '+c),concept:norm(c+' '+n),purpose:norm(p),execution:norm(e||(c+' '+n))}};
function scoreDims(cs,ix,T,K){
  const out={};
  DIMS.forEach(d=>{
    const g=(cs['kw_'+d]||[]).map(t=>({t,v:[t,...(ix.syn[d][norm(t)]||[])],r:ix.rel[d][norm(t)]||[]}));
    if(d==='concept'){(cs.synonyms||[]).forEach(t=>g.push({t,v:[t],r:[]}));(cs.related||[]).forEach(t=>g.push({t,v:[],r:[t]}))}
    const ex=ix.excl[d].filter(w=>has(T[d],w));let sum=0;const hits=[],rel=[];
    g.forEach(x=>{
      const hv=x.v.find(w=>has(T[d],w));
      if(hv){sum+=1;hits.push(hv===x.t?x.t:`${x.t}（同義：${hv}）`);return}
      const hr=x.r.find(w=>has(T[d],w));
      if(hr){sum+=.5;rel.push(`${x.t}（相關：${hr}）`);return}
      if(x.v.some(w=>part(T[d],w))){sum+=.5;rel.push(`${x.t}（部分命中）`)}
    });
    const full=Math.max(1,Math.min(K,g.length));
    out[d]={score:ex.length?0:Math.round(Math.min(1,sum/full)*100),hits,rel,excluded:ex,groups:g.length};
  });
  return out;
}
function run(input,cases,kws,set){
  const W=set.weights,th=set.thresholds,K=Number(th.full)||1,T=texts(input),ix=index(kws);
  if(!norm(input.name).trim()||norm(input.concept).trim().length<4)
    return{state:'insufficient',reason:'輸入內容太少：需要點子名稱，且核心概念至少 4 個字。',results:[],dropped:[]};
  if(!cases.length)return{state:'insufficient',reason:'資料庫目前沒有可比對的案例。',results:[],dropped:[]};
  const sumW=DIMS.reduce((a,d)=>a+Number(W[d]||0),0)||1,all=DIMS.map(d=>T[d]).join(' '),results=[],dropped=[];
  cases.forEach(cs=>{
    const bad=(cs.excluded||[]).filter(w=>has(all,w));
    if(bad.length){dropped.push({case:cs,words:bad});return}
    const dims=scoreDims(cs,ix,T,K),flags=[];let weak=false;
    let total=DIMS.reduce((a,d)=>a+dims[d].score*Number(W[d]||0),0)/sumW;
    if(dims.topic.score===0&&dims.concept.score===0){if(total>=th.partial){total=th.partial-1;flags.push('只有目的或執行方式相同，主題與核心概念都沒命中，不列為相似');weak=true}}
    else if(dims.concept.score===0&&dims.execution.score===0&&total>=th.high){total=th.high-1;flags.push('只有主題／目的相同，最高只算「部分相似」')}
    const nh=DIMS.reduce((a,d)=>a+dims[d].hits.length,0);
    results.push({case:cs,total:Math.round(total),dims,flags,nh,weak});
  });
  results.sort((a,b)=>b.total-a.total||b.nh-a.nh);
  const top=results.length?results[0].total:0;
  return{state:top>=th.high?'high':top>=th.partial?'partial':'none',reason:'',results:results.filter(r=>r.total>0).slice(0,10),dropped};
}
return{run,DIMS,LOW};
})();
