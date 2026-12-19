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
  async categories(){return ok(await sb.from('settings').select('categories').eq('id',1).single()).categories}
};
})();
