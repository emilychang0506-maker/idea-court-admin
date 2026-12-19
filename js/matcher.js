/* 關鍵字比對引擎（不使用 AI）。後台「測試室」與之後的前台共用同一份。
   規則：
   1) 四個維度各自算分：命中的關鍵字組數 ÷ max(案例該維度關鍵字數, 3)；同義詞算命中，相關詞算 0.5。
   2) 總分 = 各維度分數 × 後台設定的權重（案例沒填的維度算 0 分）。
   3) 只有「主題／目的」命中、核心概念與執行方式都沒命中時，總分最高只到「部分相似」門檻 -1。
   4) 排除詞：維度排除詞出現在該維度輸入中，該維度 0 分；案例層級排除詞出現，該案例不計入。
   5) 案例層級的同義詞／相關詞併入「核心概念」維度當作額外關鍵字。 */
window.Matcher=(()=>{
const DIMS=['topic','concept','purpose','execution'],MIN_TERMS=3;
const norm=s=>String(s||'').normalize('NFKC').toLowerCase();
const has=(t,w)=>!!w&&t.includes(norm(w));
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
function scoreDims(cs,ix,T){
  const out={};
  DIMS.forEach(d=>{
    const g=(cs['kw_'+d]||[]).map(t=>({t,v:[t,...(ix.syn[d][norm(t)]||[])],r:ix.rel[d][norm(t)]||[]}));
    if(d==='concept'){(cs.synonyms||[]).forEach(t=>g.push({t,v:[t],r:[]}));(cs.related||[]).forEach(t=>g.push({t,v:[],r:[t]}))}
    const ex=ix.excl[d].filter(w=>has(T[d],w));let sum=0;const hits=[],rel=[];
    g.forEach(x=>{
      const hv=x.v.find(w=>has(T[d],w));
      if(hv){sum+=1;hits.push(hv===x.t?x.t:`${x.t}（同義：${hv}）`)}
      else{const hr=x.r.find(w=>has(T[d],w));if(hr){sum+=.5;rel.push(`${x.t}（相關：${hr}）`)}}
    });
    const base=g.length?sum/Math.max(g.length,MIN_TERMS):0;
    out[d]={score:ex.length?0:Math.round(base*100),hits,rel,excluded:ex,groups:g.length};
  });
  return out;
}
function run(input,cases,kws,set){
  const W=set.weights,th=set.thresholds,T=texts(input),ix=index(kws);
  if(!norm(input.name).trim()||norm(input.concept).trim().length<4)
    return{state:'insufficient',reason:'輸入內容太少：需要點子名稱，且核心概念至少 4 個字。',results:[],dropped:[]};
  if(!cases.length)return{state:'insufficient',reason:'資料庫目前沒有可比對的案例。',results:[],dropped:[]};
  const sumW=DIMS.reduce((a,d)=>a+Number(W[d]||0),0)||1,all=DIMS.map(d=>T[d]).join(' '),results=[],dropped=[];
  cases.forEach(cs=>{
    const bad=(cs.excluded||[]).filter(w=>has(all,w));
    if(bad.length){dropped.push({case:cs,words:bad});return}
    const dims=scoreDims(cs,ix,T),flags=[];
    let total=DIMS.reduce((a,d)=>a+dims[d].score*Number(W[d]||0),0)/sumW;
    if(dims.concept.score===0&&dims.execution.score===0&&total>=th.partial){total=th.partial-1;flags.push('只有主題／目的相同，核心概念與執行方式都沒命中，已降級')}
    results.push({case:cs,total:Math.round(total),dims,flags});
  });
  results.sort((a,b)=>b.total-a.total);
  const top=results.length?results[0].total:0;
  return{state:top>=th.high?'high':top>=th.partial?'partial':'none',reason:'',results:results.filter(r=>r.total>0).slice(0,10),dropped};
}
return{run,DIMS,MIN_TERMS};
})();
