import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const key=()=>randomBytes(32).toString('hex')
const hash=x=>createHash('sha256').update(x).digest('hex')
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Bratislava'})
const ranks=[[1,'🐾 Vlčie mláďa'],[5,'🐺 Mladý vlk'],[10,'🛡️ Strážca svorky'],[20,'⚔️ Vlčí bojovník'],[35,'👑 Alfa vlk'],[50,'💎 WOLF LEGEND']]
const fail=(code,msg)=>{throw Object.assign(new Error(msg),{status:code})}
export function build(env,request=fetch,now=Date.now,verifyGoogle){
 const {ORIGIN,CLIENT_ID,CLIENT_SECRET,GUILD_ID,VIP_ROLE,OWNER_ID,DB}=env
 if(!/^https:\/\/[a-z0-9.-]+$/.test(ORIGIN)||!CLIENT_SECRET||!DB||![CLIENT_ID,GUILD_ID,VIP_ROLE,OWNER_ID].every(x=>/^\d{16,22}$/.test(x)))throw Error('Skontroluj nastavenia služby')
 const {GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET}=env
 const googleEnabled=!!(GOOGLE_CLIENT_ID&&GOOGLE_CLIENT_SECRET)
 if((GOOGLE_CLIENT_ID||GOOGLE_CLIENT_SECRET)&&(!googleEnabled||!GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com')))throw Error('Neplatné nastavenie Google prihlásenia')
 const googleRedirect=ORIGIN+'/callback/google'
 let googleClient
 async function validateGoogle(idToken){
  if(verifyGoogle)return verifyGoogle(idToken,GOOGLE_CLIENT_ID)
  if(!googleClient){const {OAuth2Client}=await import('google-auth-library');googleClient=new OAuth2Client(GOOGLE_CLIENT_ID)}
  const ticket=await googleClient.verifyIdToken({idToken,audience:GOOGLE_CLIENT_ID})
  return ticket.getPayload()
 }
 const db=new DatabaseSync(DB)
 db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS auth(k TEXT PRIMARY KEY,uid TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,avatar TEXT,vip INTEGER,xp INTEGER DEFAULT 0,visit TEXT DEFAULT '',last INTEGER DEFAULT 0,award INTEGER DEFAULT 0,seen INTEGER DEFAULT 0,sent INTEGER DEFAULT 0,muted INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS chat(n INTEGER PRIMARY KEY AUTOINCREMENT,uid TEXT,body TEXT,t INTEGER);`)
 const sql=q=>db.prepare(q), asset=f=>readFileSync(new URL(f,import.meta.url))
 const files={'/':['text/html',asset('room.html')],'/room.js':['text/javascript',asset('room.js')],'/room.css':['text/css',asset('room.css')]}
 const profile=u=>{const level=Math.min(50,1+Math.floor(u.xp/100)),google=u.id.startsWith('google:');return {name:u.name,avatar:u.avatar,vip:!google&&!!u.vip,level,badge:ranks.filter(([l])=>l<=level).at(-1)[1],owner:!google&&u.id===OWNER_ID,provider:google?'google':'discord'}}
 const redirect=ORIGIN+'/callback'
 async function discord(path,opts){
  const r=await request('https://discord.com/api/v10/'+path,{...opts,signal:AbortSignal.timeout(8000)})
  if(!r.ok)fail(403,'Prihlásenie zlyhalo. Over členstvo na Discorde PTGamingSK a skús to znova.')
  return r.json()
 }
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src https://cdn.discordapp.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  res.setHeader('X-Content-Type-Options','nosniff')
  const json=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
  const go=location=>{res.writeHead(303,{location});res.end()}
  const cookie=(k,v,s)=>{const previous=res.getHeader('Set-Cookie')||[];res.setHeader('Set-Cookie',[...[].concat(previous),'__Host-'+k+'='+v+'; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age='+s])}
  const read=k=>(req.headers.cookie||'').split('; ').find(x=>x.startsWith('__Host-'+k+'='))?.split('=')[1]||''
  try{
   const url=new URL(req.url,ORIGIN),p=url.pathname,t=now(),get=req.method==='GET'
   if(get&&Object.hasOwn(files,p)){res.writeHead(200,{'Content-Type':files[p][0]+'; charset=utf-8'});return res.end(files[p][1])}
   if(!get&&(req.method!=='POST'||req.headers.origin!==ORIGIN||req.headers['content-type']!=='application/json'))fail(403,'Neplatná požiadavka')
   if(get&&p==='/providers')return json({discord:true,google:googleEnabled})
   if(get&&p==='/login/google'){
    if(!googleEnabled)fail(404,'Google prihlásenie zatiaľ nie je dostupné.')
    const state=key(),nonce=key(),verifier=key()
    const challenge=createHash('sha256').update(verifier).digest('base64url')
    cookie('google-flow',[state,nonce,verifier].join('.'),300)
    return go('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:GOOGLE_CLIENT_ID,redirect_uri:googleRedirect,response_type:'code',scope:'openid profile',state,nonce,code_challenge:challenge,code_challenge_method:'S256',access_type:'online',prompt:'select_account'}))
   }
   if(get&&p==='/callback/google'){
    if(!googleEnabled)fail(404,'Google prihlásenie zatiaľ nie je dostupné.')
    const [state,nonce,verifier]=read('google-flow').split('.'),code=url.searchParams.get('code')
    cookie('google-flow','',0)
    if(![state,nonce,verifier].every(x=>/^[a-f0-9]{64}$/.test(x||''))||state!==url.searchParams.get('state')||!code||code.length>4096)return go('/?error=1')
    try{
     const tr=await request('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:GOOGLE_CLIENT_ID,client_secret:GOOGLE_CLIENT_SECRET,grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri:googleRedirect}),signal:AbortSignal.timeout(8000)})
     if(!tr.ok)return go('/?error=1')
     const token=await tr.json()
     if(typeof token.id_token!=='string'||token.id_token.length>12000)return go('/?error=1')
     const a=await validateGoogle(token.id_token)
     if(!a||a.nonce!==nonce||typeof a.sub!=='string'||!/^[A-Za-z0-9_-]{1,255}$/.test(a.sub))return go('/?error=1')
     const uid='google:'+a.sub
     const name=(typeof a.name==='string'?a.name.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,60):'')||'Člen svorky'
     sql('INSERT INTO users(id,name,avatar,vip) VALUES(?,?,?,0) ON CONFLICT(id) DO UPDATE SET name=excluded.name,avatar=excluded.avatar,vip=0').run(uid,name,'')
     const k=key();sql('DELETE FROM auth WHERE expires<=? OR uid=?').run(t,uid)
     sql('INSERT INTO auth VALUES(?,?,?)').run(hash(k),uid,t+3600000);cookie('wolf',k,3600);return go('/')
    }catch{return go('/?error=1')}
   }
   if(get&&p==='/login'){
    const state=key();cookie('state',state,300)
    return go('https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:CLIENT_ID,redirect_uri:redirect,response_type:'code',scope:'identify guilds.members.read',state}))
   }
   if(get&&p==='/callback'){
    const state=read('state'),code=url.searchParams.get('code')
    cookie('state','',0)
    if(!state||state!==url.searchParams.get('state')||!code)return go('/?error=1')
    try{
     const token=await discord('oauth2/token',{method:'POST',body:new URLSearchParams({client_id:CLIENT_ID,client_secret:CLIENT_SECRET,grant_type:'authorization_code',code,redirect_uri:redirect})})
     const opts={headers:{Authorization:'Bearer '+token.access_token}}
     const [a,m]=await Promise.all([discord('users/@me',opts),discord('users/@me/guilds/'+GUILD_ID+'/member',opts)])
     if(!/^\d{16,22}$/.test(a.id)||m.pending||!Array.isArray(m.roles))return go('/?error=1')
     const avatar=a.avatar?'https://cdn.discordapp.com/avatars/'+a.id+'/'+encodeURIComponent(a.avatar)+'.png?size=64':''
     sql('INSERT INTO users(id,name,avatar,vip) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,avatar=excluded.avatar,vip=excluded.vip').run(a.id,a.username,avatar,+m.roles.includes(VIP_ROLE))
     const k=key();sql('DELETE FROM auth WHERE expires<=? OR uid=?').run(t,a.id)
     sql('INSERT INTO auth VALUES(?,?,?)').run(hash(k),a.id,t+3600000);cookie('wolf',k,3600);return go('/')
    }catch{return go('/?error=1')}
   }
   const k=hash(read('wolf')),u=sql('SELECT users.* FROM users JOIN auth ON uid=id WHERE k=? AND expires>?').get(k,t)
   if(!u)fail(401,'Najprv sa prihlás.')
   if(!get&&p==='/logout'){sql('DELETE FROM auth WHERE k=?').run(k);cookie('wolf','',0);return json({ok:true})}
   if(get&&p==='/room'){
    const d=day.format(t)
    if(t-u.seen>=12000||u.visit!==d)sql('UPDATE users SET seen=?, xp=xp+CASE WHEN visit<>? THEN 10 ELSE 0 END,visit=? WHERE id=?').run(t,d,d,u.id)
    const me=sql('SELECT * FROM users WHERE id=?').get(u.id)
    const online=sql('SELECT count(*) n FROM users JOIN auth ON uid=id WHERE seen>? AND expires>?').get(t-45000,t).n
    const messages=sql('SELECT users.*,n,body,t FROM chat JOIN users ON uid=id WHERE t>? ORDER BY n DESC LIMIT 60').all(t-604800000).reverse().map(x=>({...profile(x),n:x.n,body:x.body,t:x.t,mine:x.id===u.id}))
    return json({me:{...profile(me),xp:me.xp,sent:me.sent},online,messages})
   }
   if(get)fail(404,'Neznáma cesta')
   let raw='';req.setEncoding('utf8');for await(const chunk of req){raw+=chunk;if(raw.length>4096)fail(413,'Príliš dlhá správa')}
   let data;try{data=JSON.parse(raw)}catch{fail(400,'Neplatné údaje')}
   const user=sql('SELECT * FROM users WHERE id=?').get(u.id)
   if(!sql('SELECT 1 FROM auth WHERE k=? AND expires>?').get(k,now()))fail(401,'Prihlás sa znova.')
   if(p==='/send'){
    const body=typeof data?.body==='string'?data.body.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim():''
    if(!body||body.length>400||/https?:|www\.|discord\.gg|@everyone|@here/i.test(body))fail(400,'Napíš 1 až 400 znakov bez odkazov a hromadných označení.')
    if(user.muted>t)fail(403,'Písanie máš dočasne pozastavené.')
    if(t-user.last<4000||sql('SELECT body FROM chat WHERE uid=? AND t>?').all(u.id,t-60000).some(x=>x.body.toLowerCase()===body.toLowerCase()))fail(429,'Počkaj chvíľu alebo zmeň opakovanú správu.')
    const bonus=t-user.award>=60000&&body.length>=5
    db.exec('BEGIN IMMEDIATE')
    try{
     sql('INSERT INTO chat(uid,body,t) VALUES(?,?,?)').run(u.id,body,t)
     sql('UPDATE users SET last=?,sent=sent+1,xp=xp+?,award=? WHERE id=?').run(t,bonus?5:0,bonus?t:user.award,u.id)
     sql('DELETE FROM chat WHERE n<=(SELECT max(n)-500 FROM chat) OR t<?').run(t-604800000)
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
   }else if(p==='/remove'&&Number.isSafeInteger(data?.n)){
    const msg=sql('SELECT uid FROM chat WHERE n=?').get(data.n)
    if(!msg||(msg.uid!==u.id&&u.id!==OWNER_ID))fail(403,'Bez oprávnenia.')
    if(data.mute&&u.id===OWNER_ID&&msg.uid!==u.id)sql('UPDATE users SET muted=? WHERE id=?').run(t+300000,msg.uid)
    sql('DELETE FROM chat WHERE n=?').run(data.n)
   }else fail(404,'Neznáma cesta')
   json({ok:true})
  }catch(e){json({error:e.status?e.message:'Chyba služby.'},e.status||500)}
 })
 const cleanup=setInterval(()=>{sql('DELETE FROM chat WHERE t<?').run(now()-604800000);sql('DELETE FROM auth WHERE expires<=?').run(now())},3600000)
 server.on('close',()=>{clearInterval(cleanup);db.close()})
 return server
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build(process.env).listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1')
