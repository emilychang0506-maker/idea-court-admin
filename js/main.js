/* ===== 工具 ===== */
const $=s=>document.querySelector(s),S=[...document.querySelectorAll('.scene')],app=$('#app'),fx=$('#fx');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const an=(el,kf,o={})=>el.animate(kf,{fill:'both',easing:'ease',...o,duration:RM?1:o.duration});
const wait=ms=>new Promise(r=>setTimeout(r,RM?0:ms));
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clear=el=>el.getAnimations().forEach(a=>a.cancel());
const G={idea:{},appeal:'',appealed:false,no:'',fresh:false,mode:'',branch:'found',result:null,result2:null,data:null};
let cur=1,busy=false,li=0;
const sc=n=>$('#s'+n);
const show=n=>{S.forEach(s=>{const on=s.id==='s'+n;s.classList.toggle('on',on);s.inert=!on});cur=n};

/* ===== 轉場模組（各自獨立） ===== */
async function fade(a,b,keep){ // 黑場切換
  await an(fx,[{opacity:0},{opacity:1}],{duration:300}).finished;
  show(+b.id[1]);
  if(!keep)await an(fx,[{opacity:1},{opacity:0}],{duration:300}).finished;
  clear(fx);
}
async function crashZoom(a,b){ // 快速推進
  const z=CFG.zoom;a.style.transformOrigin=z.origin;
  const x=an(a,[{transform:'scale(1)',filter:'blur(0)'},{transform:`scale(${z.scale})`,filter:'blur(7px)'}],{duration:z.dur,easing:z.easing});
  await x.finished;show(+b.id[1]);x.cancel();a.style.transformOrigin='';
  an(b,[{transform:'scale(1.4)',filter:'blur(6px)'},{transform:'none',filter:'none'}],{duration:260,easing:'ease-out'}).finished.then(()=>clear(b));
}
async function cylinderRoll(a,b){ // 老虎機式 3D 圓柱翻轉
  const r=CFG.roll,R=app.clientHeight/2,T=d=>`translateZ(${-R}px) rotateX(${d}deg) translateZ(${R}px)`;
  app.style.perspective=r.persp+'px';a.classList.add('on');b.classList.add('on');b.inert=false;
  const o={duration:r.dur,easing:r.easing};
  const x=an(a,[{transform:T(0)},{transform:T(r.angle)}],o),y=an(b,[{transform:T(-r.angle)},{transform:T(0)}],o);
  await Promise.all([x.finished,y.finished]);
  show(+b.id[1]);x.cancel();y.cancel();app.style.perspective='';
}
const E={};
async function go(n,how,arg){
  if(busy)return;busy=true;const a=sc(cur),b=sc(n);
  if(how==='zoom')await crashZoom(a,b);else if(how==='roll')await cylinderRoll(a,b);else await fade(a,b,how==='black');
  busy=false;E[n]&&E[n](arg);
}

/* ===== 場景 ===== */
const ph=()=>document.querySelectorAll('.ch').forEach(i=>i.src=ART[i.dataset.p]);
$('#tag1').textContent=COPY.tag;ph();
$('#go').onclick=()=>{BGM.start();go(6,'fade')};
/* 第一幕：腦內思緒（Z 軸墜落文字） */
let thTok=0;
const endTh=()=>{thTok++;sc(6).querySelectorAll('.tw').forEach(e=>e.remove());go(2,'black')};
E[6]=async()=>{
  const tok=++thTok,box=sc(6),cols=innerWidth>700?3:2,slots=[],used=new Set();
  box.querySelectorAll('.tw').forEach(e=>e.remove());
  for(let r=0;r<6;r++)for(let c=0;c<cols;c++)slots.push([(c+.5)/cols*100,(r+.7)/6.4*100]);
  const pool=THOUGHTS.slice(0,-2).sort(()=>Math.random()-.5).concat(THOUGHTS.slice(-2));
  for(let i=0;i<pool.length&&tok===thTok;i++){
    const free=slots.map((_,k)=>k).filter(k=>!used.has(k));
    if(!free.length){i--;await wait(300);continue}
    const k=free[Math.random()*free.length|0],odd=i>=pool.length-2,el=document.createElement('div');
    used.add(k);el.className='tw';el.textContent=pool[i];
    el.style.cssText=`left:${slots[k][0]+Math.random()*4-2}%;top:${slots[k][1]+Math.random()*3-1.5}%;font-size:${Math.min(innerWidth,900)*(odd?.07:.042+Math.random()*.026)}px`;
    box.append(el);
    an(el,[{opacity:0,filter:'blur(7px)',transform:`translate(-50%,-50%) translateZ(${300+Math.random()*250}px)`},{opacity:1,offset:.25},{opacity:1,filter:'blur(0)',transform:'translate(-50%,-50%) translateZ(0)'}],{duration:1000,easing:'cubic-bezier(.5,0,.9,.6)'}).finished
      .then(()=>wait(3000)).then(()=>an(el,[{opacity:1},{opacity:0}],{duration:700}).finished).then(()=>{el.remove();used.delete(k)});
    await wait(i<4?1500:i<10?850:480);
  }
  await wait(4800);
  if(tok===thTok)endTh();
};
$('#skip').onclick=endTh;

E[2]=async q=>{
  li=0;$('#t2').textContent=COPY.lines[0];
  const c=$('#c2'),d=$('#d2'),st=$('#st2'),b=$('#bang');
  [c,d,st,b].forEach(clear);c.style.opacity=0;d.style.opacity=0;b.innerHTML='';
  st.style.opacity=q?1:0;
  if(!q){
    for(const t of COPY.bang){const s=document.createElement('span');s.textContent=t;b.append(s);await an(s,[{transform:'scale(2.4)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:150,easing:'cubic-bezier(.2,1.4,.4,1)'}).finished;await wait(CFG.bang)}
    await an(b,[{opacity:1},{opacity:0}],{duration:200}).finished;b.innerHTML='';
    an(st,[{opacity:0},{opacity:1}],{duration:300});
  }
  c.style.opacity=1;
  await an(c,[{transform:'translateX(-112%)'},{transform:'translateX(5%)',offset:.6},{transform:'translateX(-2%)',offset:.8},{transform:'translateX(0)'}],{duration:CFG.enter.dur,easing:'ease-out'}).finished;
  an(d,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:260});
};
$('#n2').onclick=()=>{if(li<COPY.lines.length-1){li++;$('#t2').textContent=COPY.lines[li];return}go(7,'zoom')};

const shake=el=>an(el,[{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'none'}],{duration:240});
function check(ids){let ok=true;ids.forEach(k=>{const el=$('#'+k),v=el.value.trim(),er=el.nextElementSibling;er.textContent=v?'':'這一欄還是空的，請先填寫。';if(!v){ok=false;shake(el)}});return ok}
$('#f3').onsubmit=e=>{e.preventDefault();if(!check(['name','concept','purpose']))return;
  G.idea={name:$('#name').value.trim(),concept:$('#concept').value.trim(),purpose:$('#purpose').value.trim(),execution:$('#execution').value.trim()};G.fresh=true;G.result=G.result2=null;go(4,'roll')};
/* 法庭：案件單由桌面物件變成填寫介面 */
const sheet=$('#sheet'),dim=$('#dim'),f3=$('#f3');
E[7]=()=>{[sheet,dim,f3].forEach(clear);sheet.hidden=false;f3.hidden=true;dim.style.display='none';delete sheet.dataset.b;$('#t7').textContent=COPY.look};
sheet.onclick=async()=>{
  if(sheet.dataset.b)return;sheet.dataset.b=1;
  const r=sheet.getBoundingClientRect(),W=innerWidth,H=innerHeight,s=Math.min(W*.8/r.width,2.6);
  dim.style.display='block';an(dim,[{opacity:0},{opacity:1}],{duration:500});
  await an(sheet,[{transform:'rotate(-4deg)'},{transform:`translate(${W/2-r.left-r.width/2}px,${H*.45-r.top-r.height/2}px) scale(${s}) rotate(0deg)`}],{duration:700,easing:'cubic-bezier(.3,.7,.2,1)'}).finished;
  sheet.hidden=true;f3.hidden=false;
  an(f3,[{transform:'perspective(700px) rotateX(-70deg) scaleY(.6)',opacity:0,transformOrigin:'50% 0'},{transform:'none',opacity:1,transformOrigin:'50% 0'}],{duration:450,easing:'ease-out'});
};
$('#b3').onclick=async()=>{
  await an(f3,[{opacity:1},{opacity:0}],{duration:200}).finished;
  f3.hidden=true;clear(f3);clear(sheet);sheet.hidden=false;delete sheet.dataset.b;
  an(dim,[{opacity:1},{opacity:0}],{duration:300}).finished.then(()=>{dim.style.display='none';clear(dim)});
};

const caseNo=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return`IC-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${Math.floor(1000+Math.random()*9000)}`};
const BRN={found:'win',none:'lose',short:'review',error:'review'},DLN={topic:'主題',concept:'核心概念',purpose:'目的',execution:'執行方式'};
const branchOf=r=>r.state==='high'||r.state==='partial'?'found':r.state==='none'?'none':'short';
const safeUrl=u=>/^https?:\/\//i.test(u||'')?esc(u):'#';
function caseCard(x){
  const c=x.case,hit=d=>x.dims[d].hits;
  const sim=Matcher.DIMS.filter(d=>hit(d).length).map(d=>`<li>${DLN[d]}：${hit(d).map(esc).join('、')}</li>`).join('');
  const miss=Matcher.DIMS.flatMap(d=>(c['kw_'+d]||[]).filter(k=>!hit(d).some(h=>h.startsWith(k))).map(esc));
  const info=[['核心概念',c.core_concept],['執行方式',c.execution],['使用媒介',c.medium],['互動方式',c.interaction]].filter(a=>a[1]).map(a=>`<li>${a[0]}：${esc(a[1])}</li>`).join('');
  return `<article class="card"><h3>${esc(c.title||'（未命名案例）')} <span class="sc">${x.total} 分</span></h3>
  <p class="src">作者／來源：${esc([c.author,c.source_platform].filter(Boolean).join('／')||'未註明')}　<a href="${safeUrl(c.url)}" target="_blank" rel="noopener noreferrer">查看原始作品</a></p>
  <div class="tags">${[c.category,...(c.tags||[])].filter(Boolean).map(t=>`<span>${esc(t)}</span>`).join('')}</div>
  <b>相似處（命中的關鍵字）</b><ul>${sim||'<li>沒有命中的關鍵字</li>'}</ul>
  <b>差異處（案例有、但你的內容沒提到的部分）</b><ul>${info}${miss.length?`<li>未命中的關鍵字：${miss.join('、')}</li>`:''}${info||miss.length?'':'<li>案例沒有填寫更多資料</li>'}</ul>
  ${x.flags.map(f=>`<p class="note">⚠ ${esc(f)}</p>`).join('')}</article>`;
}
function render4(){
  const box=$('#res'),hero=$('#hero'),br=G.branch,R=G.result,h=`<h2>案件：${esc(G.idea.name)}</h2>`;
  hero.classList.remove('bob');hero.src=ART[BRN[br]];$('#act').hidden=br==='short'||br==='error';
  if(br==='error'){$('#t4').textContent='無法取得案例資料。';
    box.innerHTML=h+'<article class="card"><h3>目前無法連線到案例資料庫</h3><p>請檢查網路後重試。這不代表你的點子沒有相似案例。</p><button class="btn" id="retry">重新審查</button></article>';
    $('#retry').onclick=()=>{G.fresh=true;E[4]()};return}
  if(br==='found'){$('#t4').textContent=`審查結果：找到${R.state==='high'?'高度':'部分'}相似的案例。是否上訴？`;
    box.innerHTML=h+'<p class="demo">依關鍵字比對與後台設定的權重計算，分數僅供參考，不代表系統理解了你的創意。以下是最相關的案例。</p>'+R.results.slice(0,3).map(caseCard).join('')}
  else if(br==='none'){$('#t4').textContent='審查結果：目前未找到足夠相似的案例。是否上訴？';
    box.innerHTML=h+'<article class="card"><h3>目前資料庫未找到足夠相似的案例。</h3><p>這不代表此點子在全世界都沒有出現過，只代表目前資料庫沒有足夠相似的紀錄。</p></article>'}
  else{$('#t4').textContent='審查結果：資料不足，無法判斷。';
    box.innerHTML=h+`<article class="card"><h3>資料不足，無法判斷</h3><p>${esc(R.reason)}</p></article>`}
}
E[4]=async()=>{
  if(!G.fresh)return;G.fresh=false;G.no=caseNo();
  const box=$('#res'),hero=$('#hero'),L=['翻閱檔案中…','比對關鍵字中…','天秤傾斜中…'];
  hero.src=ART.review;hero.classList.add('bob');$('#act').hidden=true;$('#t4').textContent=COPY.wait;
  box.innerHTML='<div class="load"><div class="lamp"><i></i><i></i><i></i></div><p id="ld">'+L[0]+'</p></div>';
  const p=Data.load().catch(()=>null);
  for(let i=1;i<=L.length;i++){await wait(CFG.review/L.length);const e=$('#ld');if(e&&L[i])e.textContent=L[i]}
  const d=await p;
  if(!d){G.branch='error';render4();return}
  G.data=d;G.result=Matcher.run(G.idea,d.cases,d.kws,d.set);G.branch=branchOf(G.result);render4();
};
$('#app1').onclick=()=>{G.mode='appeal';go(5,'fade')};
$('#acc').onclick=()=>{G.mode='verdict';go(5,'fade')};

const LB={high:'高度相似',partial:'部分相似',none:'未找到足夠相似案例',insufficient:'資料不足，無法判斷'};
function rerun(){ // 上訴：沿用第一次載入的案例與關鍵字，只把補充說明併入「執行方式」重新比對
  const i=G.idea,base=i.execution||((i.concept||'')+' '+(i.name||''));
  G.result2=Matcher.run({...i,execution:base+' '+G.appeal},G.data.cases,G.data.kws,G.data.set);
}
const tips=()=>{const b=branchOf(G.result2||G.result);return b==='found'?['把你與最相近案例的差異濃縮成一句話，放在作品說明開頭。','回到案例原文確認它是否真的和你的點子相同，再決定如何調整。','挑出最相近的執行方式，想想你能怎麼改寫它。']:b==='none'?['這只代表資料庫目前沒有足夠相似的紀錄，建議你自己再搜尋一次。','持續記錄你的靈感來源，之後被問到時能說明差異。']:['補充核心概念與預計的做法後再審查一次，判斷會更準確。']};
const vb=()=>{
  const R=G.result,F=G.result2||R,br=branchOf(F);
  let s=`<h4>初步審查摘要</h4><p>${LB[R.state]}${R.results.length&&R.state!=='insufficient'?`（最高 ${R.results[0].total} 分）`:''}。${esc(R.reason||'')}</p>`;
  if(G.result2)s+=`<p>上訴後重新比對：${LB[F.state]}${F.results.length&&F.state!=='insufficient'?`（最高 ${F.results[0].total} 分）`:''}。</p>`;
  if(br==='found')s+='<h4>相似處與差異</h4><ul>'+F.results.slice(0,3).map(x=>`<li>${esc(x.case.title||x.case.url)}（${x.total} 分）　相似：${Matcher.DIMS.filter(d=>x.dims[d].hits.length).map(d=>DLN[d]+'—'+x.dims[d].hits.map(esc).join('、')).join('；')||'—'}　<a href="${safeUrl(x.case.url)}" target="_blank" rel="noopener noreferrer">原始作品</a></li>`).join('')+'</ul>';
  else if(br==='none')s+='<p>目前資料庫未找到足夠相似的案例。這不代表此點子在全世界都沒有出現過。</p>';
  return s;
};
E[5]=async()=>{
  const f=$('#f5'),v=$('#vw'),l=$('#l5');l.hidden=true;
  if(G.mode==='appeal'){f.hidden=false;v.hidden=true;$('#t5').textContent=COPY.appeal;return}
  f.hidden=true;v.hidden=false;$('#t5').textContent=COPY.verdict;
  $('#v').innerHTML=`<div class="no">案件編號 ${G.no}</div><h2>判決書</h2><p class="demo" style="margin:8px 0">本判決依關鍵字比對與資料庫目前的案例產生，僅供參考。</p>
   <h4>案件</h4><p>${esc(G.idea.name)}</p>
   ${vb()}
   ${G.appealed?`<h4>上訴補充內容</h4><p>${esc(G.appeal)}</p><p style="color:#5b6572;font-size:.85rem">複審沿用第一次案例，僅分析補充內容。</p>`:''}
   <h4>後續創作建議</h4><ul>${tips().map(t=>`<li>${t}</li>`).join('')}</ul>
   <div class="stamp">審判長<br>之印</div>`;
  b5.scrollTop=0;
};
const b5=$('#b5');
$('#f5').onsubmit=async e=>{e.preventDefault();if(!check(['diff']))return;
  G.appeal=$('#diff').value.trim();G.appealed=true;G.mode='verdict';if(G.data&&G.result)rerun();
  $('#f5').hidden=true;$('#l5').hidden=false;await wait(1600);E[5]()};
$('#b5back').onclick=()=>go(4,'fade');
$('#again').onclick=()=>{['name','concept','purpose','execution','diff'].forEach(k=>$('#'+k).value='');document.querySelectorAll('.err').forEach(e=>e.textContent='');
  Object.assign(G,{idea:{},appeal:'',appealed:false,no:'',fresh:false,mode:'',branch:'found',result:null,result2:null,data:null});go(1,'fade')};
