const $=s=>document.querySelector(s),feed=$('#feed'),statusLine=$('#status'),form=$('form')
const el=(tag,txt)=>{const a=document.createElement(tag);a.textContent=txt;return a}
function identity(u){
 const row=el('div','');row.className='person'
 if(u.avatar){const img=el('img','');img.alt='';img.src=u.avatar;row.append(img)}
 const info=el('div',''),meta=el('div','Lv. '+u.level+' · '+u.badge);meta.className='meta'
 info.append(el('b',u.name+(u.owner?' · Majiteľ':'')+(u.vip?' · 💚 VIP':'')),meta);row.append(info);return row
}
let busy=false,prev='',signed=false
async function api(path,data){
 const r=await fetch('/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 if(r.status===401){signed=false;feed.replaceChildren();prev='';feed.hidden=form.hidden=$('#profile').hidden=true;$('#login').hidden=false;$('#online').textContent='';return null}
 const value=await r.json();if(!r.ok)throw Error(value.error);return value
}
async function refresh(){
 if(busy)return
 busy=true
 try{
  const result=await api('room');if(!result)return
  const {me,online,messages}=result;signed=true
  $('#profile').hidden=feed.hidden=form.hidden=false;$('#login').hidden=true;$('#online').textContent=online+' online'
  $('#identity').replaceChildren(identity(me));$('progress').value=me.level===50?100:me.xp%100
  $('#xp').textContent=me.xp+' XP · '+me.sent+' správ'+(me.level<50?' · Do ďalšej úrovne chýba '+(100-me.xp%100)+' XP':'')
  if(statusLine.dataset.retry){statusLine.textContent='';delete statusLine.dataset.retry}
  const fingerprint=JSON.stringify(messages);if(prev===fingerprint)return
  const bottom=!prev||feed.scrollHeight-feed.scrollTop-feed.clientHeight<60
  prev=fingerprint;feed.replaceChildren()
  if(!messages.length)feed.append(el('p','Zatiaľ tu nie sú správy. Pozdrav svorku!'))
  for(const m of messages){
   const a=el('article','');a.append(identity(m),el('p',m.body),el('time',new Date(m.t).toLocaleString('sk-SK',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Bratislava'})))
   if(me.owner||m.mine)for(const mute of me.owner&&!m.mine?[false,true]:[false]){
    const b=el('button',mute?'Zmazať a stíšiť na 5 min':'Zmazať')
    b.onclick=async()=>{if(confirm(b.textContent+'?'))try{await api('remove',{n:m.n,mute});await refresh()}catch(e){statusLine.textContent=e.message}}
    a.append(b)
   }
   feed.append(a)
  }
  if(bottom)feed.scrollTop=feed.scrollHeight
 }catch{statusLine.textContent='Spojenie sa prerušilo. Skúšam znova…';statusLine.dataset.retry='1';$('#online').textContent=''}
 finally{busy=false}
}
form.onsubmit=async e=>{e.preventDefault();const input=$('input'),b=$('form button');if(b.disabled)return;b.disabled=true;statusLine.textContent=''
 try{if(await api('send',{body:input.value})){input.value='';await refresh();feed.scrollTop=feed.scrollHeight}}
 catch(err){statusLine.textContent=err.message}finally{b.disabled=false}}
$('#logout').onclick=async()=>{try{await api('logout',{});location.replace('/')}catch{statusLine.textContent='Odhlásenie zlyhalo. Skús znova.'}}
if(location.search.includes('error=1'))statusLine.textContent='Prihlásenie sa nepodarilo. Skús ho znova alebo zvoľ druhú možnosť.'
fetch('/providers').then(r=>r.ok?r.json():null).then(p=>{if(p?.google===true)$('#google-login').hidden=false}).catch(()=>{})
refresh();setInterval(()=>{if(!document.hidden&&(signed||statusLine.dataset.retry))refresh()},3000)
