import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from './server.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
test('Bratislava midnight',()=>{
 const src=readFileSync(new URL('../assets/wolf-svorka.js',import.meta.url),'utf8')
 const {phase,format}=vm.runInNewContext(src.slice(src.indexOf('const target'),src.indexOf('const t='))+';({phase,format})')
 const t=Date.parse('2026-12-31T23:00:00Z')
 assert.equal(format(t-1000).join(':'),'00:00:00:01')
 assert.equal(format(t-86400000).join(':'),'01:00:00:00')
 assert.equal(phase(t-1),'count');assert.equal(phase(t),'wish');assert.equal(phase(t+3600000),'end')
})
test('Discord mock, XP, chat and owner controls',async ctx=>{
 const id='123456789012345678',other='123456789012345679',origin='https://test.invalid'
 let t=Date.parse('2026-12-31T22:59:30Z')
 const fake=async(url,opt)=>Response.json(url.endsWith('token')?{access_token:opt.body.get('code')}:url.endsWith('member')?{roles:[id]}:{id:opt.headers.Authorization.slice(7),username:'Wolf'})
 const server=build({ORIGIN:origin,CLIENT_ID:id,CLIENT_SECRET:'test',OWNER_ID:id,GUILD_ID:id,VIP_ROLE:id,DB:':memory:'},fake,()=>t)
 await new Promise(r=>server.listen(0,'127.0.0.1',r));ctx.after(()=>server.close())
 const call=(path,cookie='',data,site=origin)=>fetch('http://127.0.0.1:'+server.address().port+'/'+path,{redirect:'manual',headers:{cookie,origin:site,'content-type':'application/json'},method:data?'POST':'GET',body:JSON.stringify(data)})
 const login=async who=>{
 const r=await call('login'),cookie=r.headers.get('set-cookie').split(';')[0],state=new URL(r.headers.get('location')).searchParams.get('state')
 const cb=await call('callback?code='+who+'&state='+state,cookie)
 return cb.headers.get('set-cookie').split(';')[0]}
 assert.equal((await call('callback?code=x&state=no')).headers.get('location'),'/?error=1')
 assert.equal((await call('room')).status,401)
 const a=await login(id),b=await login(other),room=async c=>(await call('room',c)).json()
 assert.equal((await room(a)).me.owner,true);assert.equal((await room(b)).me.vip,true)
 assert.equal((await room(b)).me.xp,10);assert.equal((await room(a)).online,2)
 const msg={body:'Zdravím!'}
 assert.equal((await call('send',b,msg,'https://other.invalid')).status,403)
 assert.equal((await call('send',b,msg)).status,200)
 assert.equal((await call('send',b,msg)).status,429)
 assert.equal((await room(b)).me.xp,15)
 t+=5000;assert.equal((await call('send',b,msg)).status,429)
 await call('send',b,{body:'Druhý pozdrav'});assert.equal((await room(b)).me.xp,15)
 await call('send',a,{body:'Test majiteľa'})
 const list=(await room(a)).messages;assert.equal(list.length,3)
 assert.equal((await call('remove',b,{n:list[2].n})).status,403)
 assert.equal((await call('remove',a,{n:list[0].n,mute:true})).status,200)
 t+=60000;assert.equal((await room(b)).me.xp,25);assert.equal((await call('send',b,msg)).status,403)
 t+=300000;assert.equal((await call('send',b,msg)).status,200)
 for(let i=0;i<14;i++){t+=61000;await call('send',b,msg)}
 assert.equal((await room(b)).me.level,2)
 await call('logout',b,{});assert.equal((await call('room',b)).status,401)
 t+=3600001;assert.equal((await call('room',a)).status,401)
})
