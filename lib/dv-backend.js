/* Digital Valley — Supabase backend for the public website.
   Gives the app the same small interface it uses inside Claude (user, db, room, assets), backed by
   Supabase Auth, Postgres (table dv_docs, protected by row-level security), Realtime and Storage.
   The publishable key below is meant to be public; all access control is enforced by the database. */
(function(){
  const SB_URL = 'https://gpvobpwqqyvnpunbokvd.supabase.co';
  const SB_KEY = 'sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd';
  if(!window.supabase || !window.supabase.createClient){ window.DVB = null; return; }
  const sb = window.supabase.createClient(SB_URL, SB_KEY, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}});
  const err = (e, code) => Object.assign(new Error((e && e.message) || code || 'error'), {code: code || (e && e.code) || 'unavailable'});
  const snapDoc = (id, data) => ({id, exists: data!=null, data: () => data==null ? undefined : data, metadata:{fromCache:false, hasPendingWrites:false}});
  const split = p => { const i = p.indexOf('/'); return [p.slice(0,i), p.slice(i+1)]; };

  let uid = null, session = null;
  const docListeners = new Set();   // {col, id|null, cb}
  let docsChannel = null;
  function ensureDocsChannel(){
    if(docsChannel) return;
    docsChannel = sb.channel('dv-docs').on('postgres_changes', {event:'*', schema:'public', table:'dv_docs'}, p => {
      const row = p.eventType==='DELETE' ? p.old : p.new; if(!row || !row.col) return;
      for(const l of docListeners) if(l.col===row.col && (l.id==null || l.id===row.id)) l.cb(p.eventType, row);
    }).subscribe();
  }
  const db = {
    doc(path){ const [col, id] = split(path); return {
      id, path,
      async get(){ const {data, error} = await sb.from('dv_docs').select('data').eq('col', col).eq('id', id).maybeSingle(); if(error) throw err(error); return snapDoc(id, data ? data.data : null); },
      async set(obj){ const {error} = await sb.from('dv_docs').upsert({col, id, data:obj, updated_at:new Date().toISOString()}); if(error) throw err(error, error.code==='42501' ? 'invalid_argument' : 'unavailable'); },
      async delete(){ const {error} = await sb.from('dv_docs').delete().eq('col', col).eq('id', id); if(error) throw err(error); },
      onSnapshot(next, onErr){ let cur = null, alive = true;
        this.get().then(s=>{ if(alive){ cur = s.exists ? s.data() : null; next(snapDoc(id, cur)); } }).catch(e=>onErr && onErr(e));
        const l = {col, id, cb:(ev, row)=>{ cur = ev==='DELETE' ? null : row.data; next(snapDoc(id, cur)); }}; docListeners.add(l); ensureDocsChannel();
        return () => { alive = false; docListeners.delete(l); }; }
    }; },
    collection(col){ return {
      path: col,
      doc(id){ return db.doc(col+'/'+id); },
      onSnapshot(next, onErr){ const m = new Map(); let alive = true;
        const emit = () => next({docs:[...m].map(([id,d])=>snapDoc(id,d)), size:m.size, empty:!m.size});
        sb.from('dv_docs').select('id,data').eq('col', col).limit(5000).then(({data, error})=>{ if(!alive) return; if(error){ onErr && onErr(err(error)); return; } (data||[]).forEach(r=>m.set(r.id, r.data)); emit(); });
        const l = {col, id:null, cb:(ev, row)=>{ if(ev==='DELETE') m.delete(row.id); else m.set(row.id, row.data); emit(); }}; docListeners.add(l); ensureDocsChannel();
        return () => { alive = false; docListeners.delete(l); }; }
    }; }
  };

  const user = {
    async id(){ return uid; },
    async canEdit(){ if(!uid) return false; const {data} = await sb.from('dv_admins').select('user_id').eq('user_id', uid).maybeSingle(); return !!data; },
    async profiles(ids){ const ok = ids.filter(x=>/^[0-9a-f-]{36}$/.test(x)); if(!ok.length) return {}; const {data} = await sb.from('dv_profiles').select('id,name').in('id', ok); const out = {}; (data||[]).forEach(r=>out[r.id] = {name:r.name}); return out; },
    async search(q){ q = String(q||'').trim(); let qy = sb.from('dv_profiles').select('id,name').limit(8); if(q) qy = qy.ilike('name', '%'+q.replace(/[%_]/g,'')+'%'); const {data} = await qy; return (data||[]).filter(r=>r.id!==uid).map(r=>({id:r.id, name:r.name})); },
    async setName(name){ if(uid) await sb.from('dv_profiles').upsert({id:uid, name:String(name).slice(0,60), updated_at:new Date().toISOString()}); }
  };

  const TOPICS = ['pst','pin','chat'];
  function makeRoom(name){
    const key = (uid||'guest') + '-' + Math.random().toString(36).slice(2,8), handlers = {}, peersFns = [];
    let me = {}, subscribed = false;
    const ch = sb.channel(name, {config:{presence:{key}, broadcast:{self:false}}});
    ch.on('presence', {event:'sync'}, ()=>{ const st = ch.presenceState(), peers = Object.entries(st).map(([k, metas])=>{ const m = metas[metas.length-1] || {}; return {peer:k, by:m.by||null, isMe:k===key, kind:'viewer', presence:m}; }); peersFns.forEach(f=>{ try{ f({peers}); }catch(e){} }); });
    TOPICS.forEach(t=>ch.on('broadcast', {event:t}, ({payload})=>{ (handlers[t]||[]).forEach(f=>{ try{ f(payload && payload.d, {by: payload && payload.by}); }catch(e){} }); }));
    ch.subscribe(st=>{ if(st==='SUBSCRIBED'){ subscribed = true; ch.track({by:uid, ...me}); } });
    return {
      connected: () => subscribed,
      async presence(patch){ me = {...me, ...patch}; if(subscribed) await ch.track({by:uid, ...me}); },
      onPeers(fn){ peersFns.push(fn); return () => {}; },
      emit(topic, data){ if(subscribed) ch.send({type:'broadcast', event:topic, payload:{d:data, by:uid}}); },
      on(topic, fn){ (handlers[topic] ||= []).push(fn); return () => { handlers[topic] = handlers[topic].filter(x=>x!==fn); }; },
      join(n){ return makeRoom('dv-room-'+String(n).replace(/[^a-z0-9-]/gi,'').slice(0,60)); },
      leave(){ sb.removeChannel(ch); }
    };
  }

  const assets = {
    async upload(file){ const safe = String(file.name||'file').replace(/[^\w.-]+/g,'_').slice(-80), path = uid+'/'+Date.now()+'-'+safe;
      const {error} = await sb.storage.from('dv-uploads').upload(path, file, {contentType:file.type||undefined, upsert:false}); if(error) throw err(error, 'upload_failed');
      return {id:path, url: sb.storage.from('dv-uploads').getPublicUrl(path).data.publicUrl}; }
  };

  const auth = {
    async signUp(name, email, password){ const {data, error} = await sb.auth.signUp({email, password, options:{data:{name}, emailRedirectTo: location.origin + location.pathname}}); if(error) throw error; return {session:data.session}; },
    async signIn(email, password){ const {error} = await sb.auth.signInWithPassword({email, password}); if(error) throw error; },
    async reset(email){ const {error} = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + location.pathname}); if(error) throw error; },
    async newPassword(pw){ const {error} = await sb.auth.updateUser({password:pw}); if(error) throw error; },
    async signOut(){ await sb.auth.signOut(); },
    onRecovery(fn){ sb.auth.onAuthStateChange(ev=>{ if(ev==='PASSWORD_RECOVERY') fn(); }); }
  };

  window.DVB = {
    sb, auth,
    async start(){ const {data} = await sb.auth.getSession(); session = data.session; uid = session ? session.user.id : null;
      if(!session) return null; if(sb.realtime && sb.realtime.setAuth) sb.realtime.setAuth(session.access_token);
      return {user, db, room: makeRoom('dv-lobby'), assets, email: session.user.email, name: (session.user.user_metadata||{}).name || ''}; }
  };
})();
