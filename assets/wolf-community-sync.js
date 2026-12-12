/* WOLF COMMUNITY – public aggregate snapshot, never contains credentials. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const root=$('wolf-community-sync');if(!root)return;
const endpoint='https://raw.githubusercontent.com/ptgamingsk/wolf-community-data/main/status.json';
const maxAge=25*60_000;
let snapshot=null,loading=false;
const tr=(sk,cs)=>document.documentElement.lang==='cs'?cs:sk;
const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
function validate(d,now=Date.now()){
  if(!d||d.version!==1||typeof d.updatedAt!=='string')return null;
  const at=Date.parse(d.updatedAt);
  if(!Number.isFinite(at)||at>now+120_000)return null;
  const members=count(d.members),vips=count(d.vips);
  const state=p=>typeof d.live?.[p]==='boolean'?d.live[p]:null;
  const video=d.video&&/^[\w-]{11}$/.test(d.video.id||'')&&typeof d.video.title==='string'&&d.video.title.trim()?{id:d.video.id,title:d.video.title.slice(0,180)}:null;
  return {at,members,vips:members!==null&&vips!==null&&vips<=members?vips:null,scheduleFresh:d.scheduleFresh===true,live:{Kick:state('Kick'),YouTube:state('YouTube')},video};
}
function render(now=Date.now()){
  const fresh=Boolean(snapshot&&now-snapshot.at<=maxAge);
  $('wolf-sync-bot').textContent=fresh?tr('● ONLINE pri kontrole','● ONLINE při kontrole'):tr('○ Stav neoverený','○ Stav neověřený');
  $('wolf-sync-bot').style.color=fresh?'var(--green,#53fc18)':'';
  const num=n=>fresh&&n!==null&&n!==undefined?n.toLocaleString(document.documentElement.lang==='cs'?'cs-CZ':'sk-SK'):'—';
  $('wolf-sync-members').textContent=num(snapshot?.members);
  $('wolf-sync-vips').textContent=num(snapshot?.vips);
  $('wolf-sync-schedule').textContent=fresh&&snapshot.scheduleFresh?tr('Synchronizovaný','Synchronizovaný'):tr('Neoverený','Neověřený');
  const label=p=>fresh&&snapshot.live[p]!==null?(snapshot.live[p]?tr('naživo','živě'):'offline'):tr('neoverené','neověřeno');
  $('wolf-sync-live').textContent='Kick: '+label('Kick')+' · YouTube: '+label('YouTube');
  const link=$('wolf-sync-video');
  if(fresh&&snapshot.video){link.href='https://www.youtube.com/watch?v='+snapshot.video.id;link.textContent='🎬 '+snapshot.video.title;link.hidden=false;link.style.display='';}
  else{link.hidden=true;link.style.display='none';link.removeAttribute('href');link.textContent='';}
  $('wolf-sync-time').textContent=snapshot?tr('Posledná synchronizácia: ','Poslední synchronizace: ')+new Date(snapshot.at).toLocaleString(document.documentElement.lang==='cs'?'cs-CZ':'sk-SK',{timeZone:'Europe/Bratislava'})+(fresh?'':tr(' · údaje už nie sú aktuálne',' · údaje již nejsou aktuální')):tr('Zatiaľ nemáme overené údaje.','Zatím nemáme ověřené údaje.');
}
async function refresh(){
  if(loading||document.hidden)return;
  loading=true;
  try{
    const response=await fetch(endpoint+'?t='+Math.floor(Date.now()/120_000),{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('Snapshot unavailable');
    const data=validate(await response.json());
    if(data&&(!snapshot||data.at>=snapshot.at))snapshot=data;
  }catch{}finally{loading=false;render();}
}
new MutationObserver(()=>render()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();void refresh();}});
render();void refresh();setInterval(()=>{render();void refresh();},120_000);
})();
