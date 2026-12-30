import{createServer}from'node:http';
import{randomBytes,createHash,timingSafeEqual}from'node:crypto';
import{pathToFileURL}from'node:url';
const rnd=()=>randomBytes(32).toString('base64url'),hash=v=>createHash('sha256').update(v).digest('base64url'),safe=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b)),pattern=/^[A-Za-z0-9_-]{43}$/,idPattern=/^\d{16,22}$/;
const ttl=300000,exchangeTtl=60000,cap=1000,site='https://ptgamingsk.github.io';
function fail(status){throw Object.assign(Error('Rejected'),{status})}
export function createBridge({origin,clientId,clientSecret,ownerDiscordId,request=fetch,mint,now=Date.now}){
 const parsed=new URL(origin);if(parsed.protocol!=='https:'||parsed.origin!==origin||!idPattern.test(clientId)||!idPattern.test(ownerDiscordId)||!clientSecret||typeof mint!=='function')throw Error('Missing secure Discord configuration');
 const callback=origin+'/discord/callback',flows=new Map(),codes=new Map(),limits=new Map();
 function prune(map,t){for(const [k,v]of map)if(v.until<=t)map.delete(k)}
 function rate(req,t){const ip=req.socket.remoteAddress||'unknown';let v=limits.get(ip);if(!v||v.until<=t){if(limits.size>=cap)fail(429);v={count:0,until:t+ttl};limits.set(ip,v)}if(++v.count>50)fail(429)}
 return createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");res.setHeader('Vary','Origin');
  const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))};
  const go=url=>{res.writeHead(303,{Location:url});res.end()};
  const cookie=(value,age)=>res.setHeader('Set-Cookie','__Host-wolf_discord_flow='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age);
  try{
   const t=now();for(const m of[flows,codes,limits])prune(m,t);
   const u=new URL(req.url,origin),p=u.pathname;
   if(p==='/health'&&req.method==='GET')return json(200,{available:true});
   rate(req,t);
   if(p==='/discord/start'&&req.method==='GET'){
    const challenge=u.searchParams.get('challenge');if(!pattern.test(challenge||'')||flows.size>=cap)fail(400);
    const state=rnd();flows.set(hash(state),{challenge,until:t+ttl});cookie(state,300);
    return go('https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:clientId,redirect_uri:callback,response_type:'code',scope:'identify',state,prompt:'consent'}));
   }
   if(p==='/discord/callback'&&req.method==='GET'){
    const state=u.searchParams.get('state'),oauthCode=u.searchParams.get('code'),stored=(req.headers.cookie||'').split('; ').find(x=>x.startsWith('__Host-wolf_discord_flow='))?.split('=')[1];cookie('',0);
    if(!pattern.test(state||'')||!safe(state,stored)||!oauthCode||oauthCode.length>512)fail(403);
    const k=hash(state),flow=flows.get(k);flows.delete(k);if(!flow||flow.until<=t)fail(403);
    const tokenResponse=await request('https://discord.com/api/v10/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,grant_type:'authorization_code',code:oauthCode,redirect_uri:callback}),signal:AbortSignal.timeout(8000)});
    if(!tokenResponse.ok)fail(403);const token=await tokenResponse.json();if(typeof token.access_token!=='string')fail(403);
    const userResponse=await request('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(8000)});
    if(!userResponse.ok)fail(403);const d=await userResponse.json();if(!idPattern.test(d.id||''))fail(403);
    const name=String(d.global_name||d.username||'Člen svorky').trim().slice(0,40)||'Člen svorky';
    if(codes.size>=cap)fail(429);const code=rnd();codes.set(hash(code),{challenge:flow.challenge,id:d.id,name,until:now()+exchangeTtl});
    return go(site+'/prihlasenie.html#wolf_discord_code='+code);
   }
   if(p==='/discord/exchange'){
    if(req.headers.origin!==site)fail(403);res.setHeader('Access-Control-Allow-Origin',site);res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
    if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
    if(req.method!=='POST'||!/^application\/json(?:;|$)/.test(req.headers['content-type']||''))fail(403);
    const chunks=[];let n=0;for await(const chunk of req){n+=chunk.length;if(n>2048)fail(413);chunks.push(chunk)}let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{fail(400)}
    if(!pattern.test(body?.code||'')||!pattern.test(body?.verifier||''))fail(400);
    const k=hash(body.code),record=codes.get(k);if(!record||record.until<=t||!safe(hash(body.verifier),record.challenge))fail(403);codes.delete(k);
    const token=await mint({uid:'discord:'+record.id,discordId:record.id,name:record.name,owner:record.id===ownerDiscordId});
    return json(200,{token});
   }
   return json(404,{error:'Nenájdené'});
  }catch(e){if(!res.headersSent)json(e.status||502,{error:'Prihlásenie sa nepodarilo. Skús znova.'});else res.end()}
 })
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const{initializeApp,applicationDefault}=await import('firebase-admin/app');const{getAuth}=await import('firebase-admin/auth');
 initializeApp({credential:applicationDefault(),projectId:'ptgamingskweb'});const admin=getAuth();
 const mint=async({uid,discordId,name,owner})=>{try{await admin.getUser(uid);await admin.updateUser(uid,{displayName:name})}catch(e){if(e.code!=='auth/user-not-found')throw e;await admin.createUser({uid,displayName:name})}return admin.createCustomToken(uid,{wolf_discord_id:discordId,wolf_owner:owner===true})};
 const bridge=createBridge({origin:process.env.AUTH_ORIGIN,clientId:process.env.DISCORD_CLIENT_ID,clientSecret:process.env.DISCORD_CLIENT_SECRET,ownerDiscordId:process.env.OWNER_DISCORD_ID,mint});bridge.listen(Number(process.env.PORT)||3000,process.env.HOST||'127.0.0.1');
}
