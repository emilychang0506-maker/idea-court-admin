/* 所有資料庫操作都集中在這裡 */
(()=>{
const C=window.APP_CONFIG,sb=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_KEY);
const ok=r=>{if(r.error)throw new Error(r.error.message);return r.data};
const clean=s=>s.replace(/[,()*%\\]/g,' ');
window.API={
  async user(){
    const {data:{session}}=await sb.auth.getSession();if(!session)return null;
    const a=ok(await sb.from('admins').select('role').eq('user_id',session.user.id).maybeSingle());
    if(!a){await sb.auth.signOut();return null}
    return {email:session.user.email,role:a.role};
  },
  async login(email,pw){
    const r=await sb.auth.signInWithPassword({email,password:pw});
    if(r.error)throw new Error('帳號或密碼不正確');
    if(!await this.user())throw new Error('這個帳號沒有後台管理權限');
  },
  logout(){return sb.auth.signOut()},
  async stats(){return ok(await sb.from('cases').select('id,title,url,status,category,created_at').order('created_at',{ascending:false}).limit(1000))},
  async list({q,status}){
    let r=sb.from('cases').select('id,title,url,status,category,created_at').order('created_at',{ascending:false}).limit(200);
    if(status)r=r.eq('status',status);
    if(q){q=clean(q);r=r.or(`title.ilike.*${q}*,summary.ilike.*${q}*,url.ilike.*${q}*`)}
    return ok(await r);
  },
  async findUrl(url){return ok(await sb.from('cases').select('id,title,url').ilike('url',url.replace(/[%_\\]/g,'\\$&')).limit(3))},
  async quickAdd(o){return ok(await sb.from('cases').insert({...o,status:'pending'}).select('id').single())},
  async get(id){
    const c=ok(await sb.from('cases').select('*, case_private(note)').eq('id',id).single());
    const p=Array.isArray(c.case_private)?c.case_private[0]:c.case_private;
    c.note=p?p.note:null;delete c.case_private;return c;
  },
  async save(id,fields,note){
    ok(await sb.from('cases').update(fields).eq('id',id));
    ok(await sb.from('case_private').upsert({case_id:id,note}));
  },
  async del(id){ok(await sb.from('cases').delete().eq('id',id))},
  async all(table,sel,order,flt){let out=[],from=0;for(;;){let q=sb.from(table).select(sel).range(from,from+999);if(flt)q=flt(q);if(order)q=q.order(order);const d=ok(await q);out=out.concat(d);if(d.length<1000)return out;from+=1000}},
  kwList(){return this.all('keywords','*','created_at')},
  async kwAdd(o){ok(await sb.from('keywords').insert(o))},
  async kwDel(id){ok(await sb.from('keywords').delete().eq('id',id))},
  async settings(){return ok(await sb.from('settings').select('*').eq('id',1).single())},
  async saveRules(weights,thresholds){ok(await sb.from('settings').update({weights,thresholds,updated_at:new Date().toISOString()}).eq('id',1))},
  testCases(includeAll){return this.all('cases','*','created_at',includeAll?null:q=>q.eq('status','published'))},
  exportCases(){return this.all('cases','*, case_private(note)','created_at')},
  allUrls(){return this.all('cases','url')},
  async importRows(rows){
    let n=0;
    for(let i=0;i<rows.length;i+=100){
      const ch=rows.slice(i,i+100);
      const ins=ok(await sb.from('cases').insert(ch.map(r=>({url:r.url,summary:r.summary,source_platform:r.source||null,author:r.author||null,status:'pending'}))).select('id'));
      const notes=ins.map((x,j)=>ch[j].note?{case_id:x.id,note:ch[j].note}:null).filter(Boolean);
      if(notes.length)ok(await sb.from('case_private').upsert(notes));
      n+=ins.length;
    }
    return n;
  },
  async categories(){return ok(await sb.from('settings').select('categories').eq('id',1).single()).categories}
};
})();
