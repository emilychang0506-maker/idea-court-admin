/* 從 Supabase 讀取「已發布」案例、關鍵字與比對設定（玩家只有讀取權限，由資料庫 RLS 把關） */
const Data=(()=>{
  let sb;
  const all=async(t,flt)=>{let out=[],from=0;
    for(;;){let q=sb.from(t).select('*').range(from,from+999);if(flt)q=flt(q);
      const {data,error}=await q;if(error)throw new Error(error.message);
      out=out.concat(data);if(data.length<1000)return out;from+=1000}};
  return{async load(){
    sb=sb||supabase.createClient(SB.URL,SB.KEY);
    const [cases,kws,s]=await Promise.all([all('cases',q=>q.eq('status','published')),all('keywords'),sb.from('settings').select('*').eq('id',1).single()]);
    if(s.error)throw new Error(s.error.message);
    return{cases,kws,set:s.data};
  }};
})();
