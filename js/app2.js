/* 後台第二批：關鍵字、比對規則、測試室、CSV（依賴 app.js 的 $、esc、shell、toast、guard） */
const DL={topic:'主題',concept:'核心概念',purpose:'目的／問題',execution:'執行方式'};
const KK={main:'主要詞',synonym:'同義詞',related:'相關詞',excluded:'排除詞'};

/* ---------- 關鍵字管理 ---------- */
async function keywords(){
  shell('<p>載入中…</p>','keywords');
  const kws=await API.kwList(),mains=kws.filter(k=>k.kind==='main');
  const chip=k=>`<span class="tag chip">${KK[k.kind]===KK.main?'':`<small>${KK[k.kind]}</small> `}${esc(k.term)} <a href="#" data-del="${k.id}" title="刪除">×</a></span>`;
  shell(`<h1>關鍵字管理</h1><form id="kf" class="card"><div class="bar"><select name="d">${Object.entries(DL).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><select name="k">${Object.entries(KK).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
   <label>詞彙<input name="t" required></label><label id="pl">歸屬的主要詞（同義詞／相關詞必選）<select name="p"></select></label><p class="err" id="ke"></p><button class="btn">新增</button></form>
   ${Object.entries(DL).map(([d,n])=>`<h2>${n}</h2><div class="card">${
     mains.filter(m=>m.dimension===d).map(m=>`<div class="row2"><span>${chip(m)}${kws.filter(c=>c.parent_id===m.id).map(chip).join('')}</span></div>`).join('')+
     kws.filter(k=>k.dimension===d&&k.kind==='excluded').map(chip).join('')||'尚無資料'}</div>`).join('')}`,'keywords');
  const f=$('#kf'),upd=()=>{const need=f.k.value==='synonym'||f.k.value==='related';$('#pl').hidden=!need;
    f.p.innerHTML=mains.filter(m=>m.dimension===f.d.value).map(m=>`<option value="${m.id}">${esc(m.term)}</option>`).join('')};
  f.d.onchange=f.k.onchange=upd;upd();
  f.onsubmit=e=>{e.preventDefault();guard(async()=>{
    const k=f.k.value,t=f.t.value.trim(),need=k==='synonym'||k==='related';$('#ke').textContent='';
    if(!t)return;if(need&&!f.p.value){$('#ke').textContent='請先在這個維度新增一個「主要詞」。';return}
    if(kws.some(x=>x.dimension===f.d.value&&x.kind===k&&x.term===t&&(x.parent_id||null)===(need?f.p.value:null))){$('#ke').textContent='這個詞已經存在。';return}
    await API.kwAdd({term:t,dimension:f.d.value,kind:k,parent_id:need?f.p.value:null});toast('已新增');keywords()})};
  document.querySelectorAll('[data-del]').forEach(a=>a.onclick=e=>{e.preventDefault();
    const k=kws.find(x=>x.id===a.dataset.del);
    if(confirm(`刪除「${k.term}」？`+(k.kind==='main'?'\n底下的同義詞與相關詞也會一起刪除。':'')))guard(async()=>{await API.kwDel(k.id);keywords()})});
}

/* ---------- 比對規則 ---------- */
async function rules(){
  shell('<p>載入中…</p>','rules');
  const s=await API.settings(),w=s.weights,t=s.thresholds;
  shell(`<h1>比對規則</h1><form id="rf" class="card"><h2>維度權重（合計必須等於 100）</h2>
   ${Object.entries(DL).map(([d,n])=>`<label>${n}（%）<input name="w_${d}" type="number" min="0" max="100" value="${w[d]}"></label>`).join('')}
   <h2>分數門檻</h2><label>高度相似：幾分以上<input name="high" type="number" min="2" max="100" value="${t.high}"></label>
   <label>部分相似：幾分以上<input name="partial" type="number" min="1" max="99" value="${t.partial}"></label>
   <label>幾分算滿分（1＝命中 1 個關鍵字，該維度就滿分；2＝要命中 2 個；越大越嚴格）<input name="full" type="number" min="1" max="3" step="0.5" value="${t.full||1}"></label>
   <p>低於「部分相似」門檻 → 顯示「目前沒有足夠相似案例」。「資料不足，無法判斷」是獨立狀態，不看分數。</p>
   <p class="err" id="re"></p><button class="btn">儲存</button></form>
   <div class="card"><b>固定的計算規則</b><br>每個關鍵字完整出現在玩家文字裡算 1 分；同義詞完整出現也是 1 分；相關詞出現，或關鍵字（4 字以上）有一半以上、至少 3 個連續字出現（部分命中），算 0.5 分。每個維度命中的分數達到「幾分算滿分」就是 100 分，再乘上上面的權重。案例沒填的維度算 0 分。<br>安全規則：主題與核心概念都沒命中（只有目的或執行方式相同）→ 不列為相似；只有主題／目的命中 → 最高只算「部分相似」，不會到「高度相似」。<br>總分 6 分以上但沒達到「部分相似」時，前台仍會列出最接近的案例，標示為相似度偏低。</div>`,'rules');
  $('#rf').onsubmit=e=>{e.preventDefault();guard(async()=>{
    const f=e.target,nw={},er=$('#re');er.textContent='';
    Object.keys(DL).forEach(d=>nw[d]=Number(f['w_'+d].value));
    const sum=Object.values(nw).reduce((a,b)=>a+b,0),h=Number(f.high.value),p=Number(f.partial.value),fl=Number(f.full.value);
    if(Object.values(nw).some(v=>!Number.isFinite(v)||v<0))return er.textContent='權重必須是 0 以上的數字。';
    if(sum!==100)return er.textContent=`權重合計是 ${sum}，必須剛好 100。`;
    if(!(p>=1&&p<h&&h<=100))return er.textContent='門檻要符合：1 ≤ 部分相似 < 高度相似 ≤ 100。';
    if(!(fl>=1&&fl<=3))return er.textContent='「幾分算滿分」請填 1 到 3。';
    await API.saveRules(nw,{high:h,partial:p,full:fl});toast('已儲存比對規則')})};
}

/* ---------- 測試室（只讀，不會改任何資料） ---------- */
const SL={high:['高度相似','published'],partial:['部分相似','organizing'],none:['目前沒有足夠相似案例','archived'],insufficient:['資料不足，無法判斷','pending']};
function testRoom(){
  shell(`<h1>比對測試室</h1><p>輸入模擬的玩家資料，看目前的資料庫與規則會比對出什麼。測試不會寫入任何資料。</p><form id="tf" class="card">
   <label>點子名稱<input name="name"></label><label>核心概念<textarea name="concept"></textarea></label><label>想解決的問題／目的<textarea name="purpose"></textarea></label>
   <label>預計的執行方式（選填，沒填就用核心概念判斷）<textarea name="execution"></textarea></label>
   <label><input type="checkbox" name="all" style="width:auto"> 同時比對尚未發布的案例（僅測試用）</label><button class="btn">開始比對</button></form><div id="tr"></div>`,'test');
  $('#tf').onsubmit=e=>{e.preventDefault();guard(async()=>{
    const f=e.target,[cases,kws,set]=await Promise.all([API.testCases(f.all.checked),API.kwList(),API.settings()]);
    const r=Matcher.run({name:f.name.value,concept:f.concept.value,purpose:f.purpose.value,execution:f.execution.value},cases,kws,set);
    const [lab,cls]=SL[r.state];
    $('#tr').innerHTML=`<div class="card"><i class="tag ${cls}">${lab}</i> ${esc(r.reason)}<br><small>比對了 ${cases.length} 筆案例；權重 ${Object.keys(DL).map(d=>DL[d]+set.weights[d]).join('／')}；門檻 高度 ${set.thresholds.high}／部分 ${set.thresholds.partial}／滿分命中數 ${set.thresholds.full||1}</small></div>`+
     r.results.map(x=>`<div class="card"><b>${esc(x.case.title||x.case.url)}</b> <i class="tag ${x.case.status}">${ST[x.case.status]}</i> <span class="score">${x.total} 分</span>
      <small>${esc(x.case.url)}</small>${x.flags.map(t=>`<p class="err">⚠ ${t}</p>`).join('')}
      <table>${Matcher.DIMS.map(d=>{const v=x.dims[d];return `<tr><td>${DL[d]}</td><td>${v.score} 分</td><td>${v.hits.map(esc).join('、')||'—'}${v.rel.length?`<br><small>相關：${v.rel.map(esc).join('、')}</small>`:''}${v.excluded.length?`<br><small class="err">排除詞命中：${v.excluded.map(esc).join('、')}</small>`:''}${v.groups?'':'<br><small>（案例沒填這個維度）</small>'}</td></tr>`}).join('')}</table></div>`).join('')+
     (r.dropped.length?`<div class="card"><small>因案例排除詞命中而不計入：${r.dropped.map(d=>esc(d.case.title||d.case.url)+'（'+d.words.map(esc).join('、')+'）').join('；')}</small></div>`:'');
  })};
}

/* ---------- CSV ---------- */
const csvEsc=v=>{v=Array.isArray(v)?v.join('、'):(v??'');v=String(v);return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const toCsv=(cols,rows)=>'\ufeff'+[cols.join(','),...rows.map(r=>cols.map(c=>csvEsc(r[c])).join(','))].join('\r\n');
function parseCsv(t){
  t=t.replace(/^\ufeff/,'');const rows=[];let r=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){r.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f);f='';if(r.some(x=>x!==''))rows.push(r);r=[]}
    else f+=c}
  r.push(f);if(r.some(x=>x!==''))rows.push(r);return rows;
}
const dl=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:(type||'text/csv')+';charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
const CASE_COLS=['id','title','url','summary','image_url','source_platform','author','status','category','tags','topic','core_concept','purpose','execution','medium','interaction','method','kw_topic','kw_concept','kw_purpose','kw_execution','synonyms','related','excluded','note','created_at'];
const KW_COLS=['id','term','dimension','kind','parent_id','created_at'];
const HM={url:['url','網址','原始網址'],summary:['summary','簡單描述','描述','簡介'],source:['source','source_platform','資料來源','來源'],author:['author','作者','作者／創作者'],note:['note','備註']};
const nurl=u=>String(u||'').trim().toLowerCase().replace(/\/+$/,'');
function csvPage(){
  shell(`<h1>CSV 匯入／匯出</h1>
  <div class="card"><h2 style="margin-top:0">匯出</h2><div class="bar"><button class="btn" id="e1">匯出案例</button><button class="btn" id="e2">匯出關鍵字</button><button class="btn" id="e3">下載完整備份</button></div>
  <small>完整備份 = 案例 CSV＋關鍵字 CSV＋規則設定。免費方案沒有自動備份，請定期下載並存在自己的電腦或雲端，<b>不要放進公開的 GitHub</b>。</small></div>
  <div class="card"><h2 style="margin-top:0">匯入案例</h2><p>必要欄位：URL、簡單描述；選填：資料來源、作者、備註。匯入後一律是「待整理」。</p>
  <div class="bar"><input type="file" id="cf" accept=".csv,text/csv"><button class="btn ghost" id="tp" style="margin:0">下載範本</button></div><div id="pv"></div></div>`,'csv');
  const stamp=()=>new Date().toISOString().slice(0,10);
  $('#e1').onclick=()=>guard(async()=>{const r=(await API.exportCases()).map(c=>{const p=Array.isArray(c.case_private)?c.case_private[0]:c.case_private;return{...c,note:p?p.note:''}});dl(`cases-${stamp()}.csv`,toCsv(CASE_COLS,r));toast(`已匯出 ${r.length} 筆案例`)});
  $('#e2').onclick=()=>guard(async()=>{const r=await API.kwList();dl(`keywords-${stamp()}.csv`,toCsv(KW_COLS,r));toast(`已匯出 ${r.length} 個關鍵字`)});
  $('#e3').onclick=()=>guard(async()=>{const [c,k,s]=await Promise.all([API.exportCases(),API.kwList(),API.settings()]);
    dl(`cases-${stamp()}.csv`,toCsv(CASE_COLS,c.map(x=>{const p=Array.isArray(x.case_private)?x.case_private[0]:x.case_private;return{...x,note:p?p.note:''}})));
    setTimeout(()=>dl(`keywords-${stamp()}.csv`,toCsv(KW_COLS,k)),400);setTimeout(()=>dl(`settings-${stamp()}.json`,JSON.stringify(s,null,2),'application/json'),800);toast('已下載 3 個備份檔')});
  $('#tp').onclick=()=>dl('import-template.csv','\ufeffURL,簡單描述,資料來源,作者,備註\r\nhttps://example.com/work,範例：用投籃遊戲做垃圾分類的互動裝置,Behance,某設計師,\r\n');
  $('#cf').onchange=e=>guard(async()=>{
    const file=e.target.files[0];if(!file)return;
    const rows=parseCsv(await file.text()),head=(rows.shift()||[]).map(x=>x.trim()),col={};
    Object.entries(HM).forEach(([k,names])=>col[k]=head.findIndex(h=>names.includes(h.toLowerCase())));
    if(col.url<0||col.summary<0){$('#pv').innerHTML='<p class="err">找不到必要欄位「URL」和「簡單描述」，請對照範本檔的標題列。</p>';return}
    const have=new Set((await API.allUrls()).map(x=>nurl(x.url))),seen=new Set(),ok=[],bad=[],dup=[];
    rows.forEach((r,i)=>{const o={line:i+2};Object.keys(HM).forEach(k=>o[k]=col[k]>=0?(r[col[k]]||'').trim():'');
      if(!o.url||!o.summary||!/^https?:\/\//i.test(o.url))return bad.push(o);
      const u=nurl(o.url);if(have.has(u)){o.why='資料庫已有';dup.push(o)}else if(seen.has(u)){o.why='檔案內重複';dup.push(o)}else ok.push(o);seen.add(u)});
    $('#pv').innerHTML=`<p>可匯入 <b>${ok.length}</b> 筆；缺少必填或網址格式不對 <b>${bad.length}</b> 筆（會略過）；網址重複 <b>${dup.length}</b> 筆（預設不匯入）。</p>
     ${bad.length?`<p class="err">略過的列：第 ${bad.map(b=>b.line).join('、')} 列</p>`:''}
     ${dup.length?`<div class="card">${dup.map((d,i)=>`<label><input type="checkbox" class="dupc" data-i="${i}" style="width:auto"> 第 ${d.line} 列（${d.why}）仍要匯入：${esc(d.url)}</label>`).join('')}</div>`:''}
     <button class="btn" id="go" ${ok.length||dup.length?'':'disabled'}>確認匯入</button>`;
    $('#go').onclick=()=>guard(async()=>{
      const extra=[...document.querySelectorAll('.dupc')].filter(c=>c.checked).map(c=>dup[c.dataset.i]);
      const n=await API.importRows([...ok,...extra]);toast(`已匯入 ${n} 筆，狀態：待整理`);$('#pv').innerHTML='';$('#cf').value=''});
  });
}
