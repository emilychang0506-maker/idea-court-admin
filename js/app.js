const $=s=>document.querySelector(s),root=$('#root');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ST={pending:'待整理',organizing:'整理中',published:'已發布',archived:'封存'};
const arr=s=>[...new Set(String(s||'').split(/[,，、\n]+/).map(x=>x.trim()).filter(Boolean))];
const fmt=d=>new Date(d).toLocaleDateString('zh-TW');
function toast(m,bad){const t=document.createElement('div');t.className='toast'+(bad?' bad':'');t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),3500)}
async function guard(fn){try{return await fn()}catch(e){toast(e.message||'發生錯誤',1)}}
function shell(html,tab){
  root.innerHTML=`<header><b>後台｜白癡喔，有人做過了啦</b>${[['','總覽'],['quick','快速新增'],['cases','案例'],['keywords','關鍵字'],['rules','比對規則'],['test','測試室'],['csv','CSV']].map(([h,n])=>`<a href="#/${h}" class="${tab===h?'on':''}">${n}</a>`).join('')}<a href="#" id="out">登出</a></header><main>${html}</main>`;
  $('#out').onclick=async e=>{e.preventDefault();await API.logout();boot()};
}
function login(){
  root.innerHTML=`<main class="login"><h1>後台登入</h1><form id="lf" class="card"><label>Email<input name="e" type="email" required autocomplete="username"></label><label>密碼<input name="p" type="password" required autocomplete="current-password"></label><p class="err" id="le"></p><button class="btn">登入</button></form></main>`;
  $('#lf').onsubmit=async e=>{e.preventDefault();const f=e.target;$('#le').textContent='';
    try{await API.login(f.e.value.trim(),f.p.value);boot()}catch(x){$('#le').textContent=x.message}};
}
/* 總覽 */
async function dash(){
  shell('<p>載入中…</p>','');
  const rows=await API.stats(),n=s=>rows.filter(r=>r.status===s).length,cat={};
  rows.forEach(r=>{const k=r.category||'未分類';cat[k]=(cat[k]||0)+1});
  shell(`<h1>總覽</h1><div class="grid"><div class="card">案例總數<b>${rows.length}</b></div>${Object.keys(ST).map(s=>`<div class="card">${ST[s]}<b>${n(s)}</b></div>`).join('')}</div>
  <h2>最近新增</h2><div class="card list">${rows.slice(0,5).map(r=>`<a href="#/case/${r.id}"><span>${esc(r.title||r.url)}</span><i class="tag ${r.status}">${ST[r.status]}</i></a>`).join('')||'<p>還沒有案例，先到「快速新增」。</p>'}</div>
  <h2>各類別數量</h2><div class="card">${Object.entries(cat).map(([k,v])=>`<div class="row2"><span>${esc(k)}</span><b>${v}</b></div>`).join('')||'尚無資料'}</div>`,'');
}
/* 快速新增 */
function quick(){
  shell(`<h1>快速新增</h1><form id="qf" class="card"><label>原始網址（必填）<input name="url" type="url" required></label><label>簡單描述（必填）<textarea name="summary" required></textarea></label><label>資料來源平台（選填）<input name="src" placeholder="Instagram／Pinterest／Behance…"></label><label>作者／創作者（選填）<input name="author"></label><button class="btn">儲存為「待整理」</button></form>`,'quick');
  $('#qf').onsubmit=e=>{e.preventDefault();guard(async()=>{
    const f=e.target,url=f.url.value.trim(),summary=f.summary.value.trim();
    if(!url||!summary)throw new Error('網址與描述都要填');
    const dup=await API.findUrl(url);
    if(dup.length&&!confirm(`這個網址已經有案例：「${dup[0].title||dup[0].url}」。仍要新增嗎？`))return;
    await API.quickAdd({url,summary,source_platform:f.src.value.trim()||null,author:f.author.value.trim()||null});
    f.reset();toast('已新增，狀態：待整理');
  })};
}
/* 案例列表 */
let Q={q:'',status:''};
function cases(){
  shell(`<h1>案例</h1><form id="sf" class="bar"><input name="q" placeholder="搜尋名稱、描述、網址" value="${esc(Q.q)}"><select name="s"><option value="">全部狀態</option>${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${Q.status===k?'selected':''}>${v}</option>`).join('')}</select><button class="btn">搜尋</button></form><div class="card list" id="cl">載入中…</div>`,'cases');
  $('#sf').onsubmit=e=>{e.preventDefault();Q={q:e.target.q.value.trim(),status:e.target.s.value};cases()};
  guard(async()=>{const r=await API.list(Q);
    $('#cl').innerHTML=r.map(c=>`<a href="#/case/${c.id}"><span>${esc(c.title||'（未命名）')}<small>${esc(c.url)}</small></span><span><i class="tag ${c.status}">${ST[c.status]}</i><small>${esc(c.category||'')} ${fmt(c.created_at)}</small></span></a>`).join('')||'<p>沒有符合的案例。</p>'});
}
/* 編輯：t=多行 a=清單(逗號或頓號分隔) c=分類下拉 */
const F=[['基本資料',[['title','案例名稱'],['url','原始網址'],['summary','簡介','t'],['image_url','圖片網址'],['source_platform','資料來源平台'],['author','作者／創作者'],['note','備註（僅後台可見）','t']]],
['創意分析',[['category','主要分類','c'],['tags','自訂標籤','a'],['topic','主題'],['core_concept','核心概念','t'],['purpose','解決的問題／目的','t'],['execution','執行方式','t'],['medium','使用媒介'],['interaction','互動方式'],['method','實作方法','t']]],
['比對資料（多個詞用逗號或頓號分隔）',[['kw_topic','主題關鍵字','a'],['kw_concept','核心概念關鍵字','a'],['kw_purpose','目的關鍵字','a'],['kw_execution','執行方式關鍵字','a'],['synonyms','同義詞','a'],['related','相關詞','a'],['excluded','排除詞','a']]]];
async function edit(id){
  shell('<p>載入中…</p>','cases');
  await guard(async()=>{
    const [c,cats]=await Promise.all([API.get(id),API.categories()]);
    const val=k=>Array.isArray(c[k])?c[k].join('、'):(c[k]??'');
    const fld=([k,l,t])=>`<label>${l}${t==='t'?`<textarea name="${k}">${esc(val(k))}</textarea>`:t==='c'?`<select name="${k}"><option value="">（未分類）</option>${cats.map(x=>`<option ${c[k]===x?'selected':''}>${esc(x)}</option>`).join('')}</select>`:`<input name="${k}" value="${esc(val(k))}">`}</label>`;
    shell(`<p><a href="#/cases">← 返回列表</a></p><h1>編輯案例</h1><form id="ef" class="card"><label>狀態（只有「已發布」會進入玩家比對）<select name="status">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${c.status===k?'selected':''}>${v}</option>`).join('')}</select></label>${F.map(([h,fs])=>`<h2>${h}</h2>${fs.map(fld).join('')}`).join('')}<p class="err" id="ee"></p><button class="btn">儲存</button><button type="button" class="btn ghost" id="del">刪除案例</button></form>`,'cases');
    $('#ef').onsubmit=e=>{e.preventDefault();guard(async()=>{
      const f=e.target,o={};
      F.forEach(([,fs])=>fs.forEach(([k,,t])=>{if(k!=='note')o[k]=t==='a'?arr(f[k].value):(f[k].value.trim()||null)}));
      o.status=f.status.value;$('#ee').textContent='';
      if(!o.url||!o.summary){$('#ee').textContent='原始網址與簡介不能空白';return}
      if(o.status==='published'&&(!o.title||!o.core_concept||!(o.kw_topic.length+o.kw_concept.length+o.kw_purpose.length+o.kw_execution.length))){
        $('#ee').textContent='發布前至少需要：案例名稱、核心概念，以及一組以上的比對關鍵字。';return}
      await API.save(id,o,f.note.value.trim()||null);toast('已儲存');
    })};
    $('#del').onclick=()=>{if(confirm('確定永久刪除這筆案例？（建議改用「封存」保留資料）'))guard(async()=>{await API.del(id);location.hash='#/cases'})};
  });
}
function route(){
  const h=location.hash.replace(/^#\/?/,'');
  if(h==='quick')return quick();
  if(h==='cases')return cases();
  if(h==='keywords')return guard(keywords);
  if(h==='rules')return guard(rules);
  if(h==='test')return testRoom();
  if(h==='csv')return csvPage();
  if(h.startsWith('case/'))return edit(h.slice(5));
  guard(dash);
}
async function boot(){
  const u=await API.user().catch(()=>null);
  if(!u)return login();
  window.onhashchange=route;route();
}
boot();
