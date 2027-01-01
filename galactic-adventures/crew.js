/* Experimental cooperative room using the site's existing public Realtime connection.
   Invite codes are not authentication. Never send names, chat, personal data or credentials.
   Clients enforce seven participants; production needs a server-authoritative seat lease. */
const URL='https://gpvobpwqqyvnpunbokvd.supabase.co', KEY='sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd';
export const MAX_CREW=7;
export const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),v=>(v%36).toString(36)).join('').toUpperCase();
export const safeCode=v=>/^[A-Z0-9]{10}$/.test(v);
const validId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function validMove(m){return Array.isArray(m)&&(m.length===5||m.length===6)&&num(m[0],-80,80)&&num(m[1],-12,40)&&num(m[2],-100,40)&&num(m[3],-7,7)&&num(m[4],0,9)&&(m.length===5||Array.isArray(m[5])&&m[5].length===12&&m[5].every(Number.isInteger)&&m[5][0]>=0&&m[5][0]<=6&&m[5][1]>=0&&m[5][1]<=6&&m[5][2]>=0&&m[5][2]<=3&&m[5][3]>=0&&m[5][3]<=2&&m[5].slice(4).every(v=>v>=-1&&v<=6))}
export function accepted(st){return Object.keys(st).filter(validId).sort((a,b)=>(Number(st[a]?.[0]?.at)||0)-(Number(st[b]?.[0]?.at)||0)||a.localeCompare(b)).slice(0,MAX_CREW)}
let loading;
function load(){return loading ||= new Promise((ok,no)=>{if(window.supabase)return ok();const s=document.createElement('script');s.src='/lib/supabase.js';s.onload=ok;s.onerror=()=>{loading=null;no(new Error('Realtime library unavailable'))};document.head.append(s)})}
export async function openCrew(code,callbacks){
 if(!safeCode(code))throw Error('Enter the ten-character crew code.');
 await load();
 const sb=window.supabase.createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},realtime:{params:{eventsPerSecond:5}}});
 const id=crypto.randomUUID(),started=Date.now(),channel=sb.channel('dv-ga-v1-'+code,{config:{presence:{key:id},broadcast:{self:false,ack:false}}});
 let members=[],ready=false,closed=false,last=0,deadline,initial=true;
 const notify=(s)=>callbacks.status?.(s, members.length);
 const send=(event,payload)=>{if(ready&&!closed)channel.send({type:'broadcast',event,payload:{...payload,i:id}})};
 const close=(reason='Disconnected')=>{if(closed)return;closed=true;ready=false;clearTimeout(deadline);try{sb.removeChannel(channel);sb.realtime.disconnect()}catch{}notify(reason)};
 const api={id,code,get count(){return members.length},get live(){return ready&&!closed},get host(){return members[0]===id},get members(){return members.slice()},close,
  move(m){if(validMove(m)&&performance.now()-last>=320){last=performance.now();send('move',{m})}},
  intent(a){send('intent',{a})},snapshot(run){if(api.host)send('snapshot',{run})},request(){send('request',{})}};
 const sender=p=>p&&validId(p.i)&&members.includes(p.i)&&p.i!==id;
 channel.on('presence',{event:'sync'},()=>{if(closed)return;const st=channel.presenceState(),all=accepted(st);if(!st[id])return;if(!all.includes(id)){close('Crew full (maximum seven explorers).');return;}const before=members;members=all;ready=true;clearTimeout(deadline);for(const k of before)if(!all.includes(k))callbacks.leave?.(k);notify('Crew '+code+' · '+members.length+'/7');callbacks.members?.(api,initial);initial=false;});
 channel.on('broadcast',{event:'move'},({payload:p})=>{if(sender(p)&&validMove(p.m))callbacks.move?.(p.i,p.m)});
 channel.on('broadcast',{event:'intent'},({payload:p})=>{if(sender(p)&&api.host&&p.a&&typeof p.a==='object')callbacks.intent?.(p.i,p.a)});
 channel.on('broadcast',{event:'snapshot'},({payload:p})=>{if(sender(p)&&p.i===members[0])callbacks.snapshot?.(p.run)});
 channel.on('broadcast',{event:'request'},({payload:p})=>{if(sender(p)&&api.host)callbacks.request?.()});
 channel.subscribe(status=>{if(closed)return;if(status==='SUBSCRIBED')channel.track({at:started}).then(result=>{if(result!=='ok')close('Unable to join crew. Try solo.')});else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status))close('Crew connection lost; continue solo or reconnect.')});
 deadline=setTimeout(()=>close('Crew connection timed out. Solo remains available.'),12000);
 return api;
}
