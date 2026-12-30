/* WOLF COMMUNITY – public aggregate snapshot, never contains credentials. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const root=$('wolf-community-sync'),uploads=$('wolf-latest-uploads');if(!root&&!uploads&&!$('pt-hero-live'))return;
const endpoints=[
  {url:'https://raw.githubusercontent.com/ptgamingsk/wolf-community-data/main/status.json'},
  {url:'https://api.github.com/repos/ptgamingsk/wolf-community-data/contents/status.json?ref=main',accept:'application/vnd.github.raw+json'}
];
const maxAge=6*60_000;
let snapshot=null,loading=false;
const tr=(sk,cs)=>document.documentElement.lang==='cs'?cs:sk;
const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
function validate(d,now=Date.now()){
  if(!d||d.version!==1||typeof d.updatedAt!=='string')return null;
  const at=Date.parse(d.updatedAt);
  if(!Number.isFinite(at)||at>now+120_000)return null;
  const members=count(d.members),vips=count(d.vips);
  const state=p=>typeof d.live?.[p]==='boolean'?d.live[p]:null;
  const cleanVideo=v=>v&&/^[\w-]{11}$/.test(v.id||'')&&typeof v.title==='string'&&v.title.trim()?{id:v.id,title:v.title.slice(0,180)}:null;
  const video=cleanVideo(d.video),latestVideo=cleanVideo(d.latestVideo),latestShort=cleanVideo(d.latestShort);
  const checked=p=>{const t=Date.parse(d.liveCheckedAt?d.liveCheckedAt[p]:d.updatedAt);return Number.isFinite(t)&&t<=now+60000?t:NaN;};
  const completed=Array.isArray(d.completedStreamDates)?d.completedStreamDates.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)):[];
  const yt=d.youtubeStats,ytAt=Date.parse(yt?.updatedAt);const youtubeStats=Number.isFinite(ytAt)&&ytAt<=now+60000&&['subscribers','views','videos'].every(k=>count(yt[k])!==null)?{subscribers:yt.subscribers,views:yt.views,videos:yt.videos,updatedAt:new Date(ytAt).toISOString()}:null;
  return {at,members,vips:members!==null&&vips!==null&&vips<=members?vips:null,scheduleFresh:d.scheduleFresh===true,live:{Kick:state('Kick'),YouTube:state('YouTube')},kickAt:checked('Kick'),youtubeAt:checked('YouTube'),completed,youtubeStats,video,latestVideo,latestShort};
}
function render(now=Date.now()){
  const fresh=Boolean(snapshot&&now-snapshot.at<=maxAge);
  if(uploads){
    const show=(id,v,path)=>{const a=$(id);if(!a)return;const title=a.querySelector('strong');a.hidden=!v;if(v){a.href='https://www.youtube.com/'+path+v.id;title.textContent=v.title;}else{a.removeAttribute('href');title.textContent='';}};
    const video=snapshot?.latestVideo||(!snapshot?.latestShort?snapshot?.video:null),short=snapshot?.latestShort?.id===video?.id?null:snapshot?.latestShort;
    show('wolf-home-video',video,'watch?v=');show('wolf-home-short',short,'shorts/');
    uploads.hidden=!(video||short);const time=$('wolf-home-upload-time');if(time&&snapshot)time.textContent=tr('Overené: ','Ověřeno: ')+new Date(snapshot.at).toLocaleString(document.documentElement.lang==='cs'?'cs-CZ':'sk-SK',{timeZone:'Europe/Bratislava'})+(fresh?'':tr(' · údaje môžu meškať',' · údaje se mohou opožďovat'));
  }
  if(!root)return;
  
  $('wolf-sync-bot').textContent=fresh?tr('● ONLINE pri kontrole','● ONLINE při kontrole'):tr('○ Stav neoverený','○ Stav neověřený');
  $('wolf-sync-bot').style.color=fresh?'var(--green,#53fc18)':'';
  const num=n=>fresh&&n!==null&&n!==undefined?n.toLocaleString(document.documentElement.lang==='cs'?'cs-CZ':'sk-SK'):'—';
  $('wolf-sync-members').textContent=num(snapshot?.members);
  $('wolf-sync-vips').textContent=num(snapshot?.vips);
  $('wolf-sync-schedule').textContent=fresh&&snapshot.scheduleFresh?tr('Synchronizovaný','Synchronizovaný'):tr('Neoverený','Neověřený');
  const label=p=>{const k=p==='Kick'?window.ptResolveKickLive?.(window.ptLatestKickStats,now):null;const t=p==='Kick'?snapshot?.kickAt:snapshot?.youtubeAt;const value=p==='Kick'&&window.ptResolveKickLive?k?.isLive:(Number.isFinite(t)&&now-t<=(p==='Kick'?15:25)*60000?snapshot?.live[p]:null);return typeof value==='boolean'?(value?tr('naživo','živě'):'offline'):tr('neoverené','neověřeno');};
  $('wolf-sync-live').textContent='Kick: '+label('Kick')+' · YouTube: '+label('YouTube');
  const typed=Boolean(snapshot?.latestVideo||snapshot?.latestShort);
  const showVideo=(id,v,prefix,path)=>{
    const link=$(id);if(!link)return;
    if(fresh&&v){link.href='https://www.youtube.com/'+path+v.id;link.textContent=prefix+v.title;link.hidden=false;link.style.display='';}
    else{link.hidden=true;link.style.display='none';link.removeAttribute('href');link.textContent='';}
  };
  showVideo('wolf-sync-video',typed?snapshot?.latestVideo:snapshot?.video,typed?tr('🎬 Najnovšie video: ','🎬 Nejnovější video: '):'🎬 ','watch?v=');
  showVideo('wolf-sync-short',snapshot?.latestShort?.id===snapshot?.latestVideo?.id?null:snapshot?.latestShort,tr('📱 Najnovší Short: ','📱 Nejnovější Short: '),'shorts/');
  $('wolf-sync-time').textContent=snapshot?tr('Posledná synchronizácia: ','Poslední synchronizace: ')+new Date(snapshot.at).toLocaleString(document.documentElement.lang==='cs'?'cs-CZ':'sk-SK',{timeZone:'Europe/Bratislava'})+(fresh?'':tr(' · údaje už nie sú aktuálne',' · údaje již nejsou aktuální')):tr('Zatiaľ nemáme overené údaje.','Zatím nemáme ověřené údaje.');
}
async function readSource(source,nonce){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const separator=source.url.includes('?')?'&':'?';
    const response=await fetch(source.url+separator+'t='+nonce,{
      cache:'no-store',signal:controller.signal,
      ...(source.accept?{headers:{Accept:source.accept}}:{})
    });
    if(!response.ok)throw Error('Snapshot unavailable');
    let body=await response.json();
    // Contents API can also return a base64-encoded JSON envelope.
    if(body?.encoding==='base64'&&typeof body.content==='string'){
      const bytes=Uint8Array.from(atob(body.content.replace(/\s/g,'')),c=>c.charCodeAt(0));
      body=JSON.parse(new TextDecoder().decode(bytes));
    }
    const data=validate(body);
    if(!data)throw Error('Invalid snapshot');
    if(!snapshot||data.at>snapshot.at||(data.at===snapshot.at&&data.kickAt>snapshot.kickAt)){snapshot=data;if(data.youtubeStats&&(!window.ptWolfYouTubeStats||Date.parse(data.youtubeStats.updatedAt)>Date.parse(window.ptWolfYouTubeStats.updatedAt))){window.ptWolfYouTubeStats=Object.freeze(data.youtubeStats);window.dispatchEvent(new Event('pt-wolf-youtube-stats'));}window.ptWolfKickSnapshot=Object.freeze({at:data.kickAt,isLive:data.live.Kick,completedStreamDates:data.completed});render();window.dispatchEvent(new Event('pt-wolf-kick-status'));}
    return data;
  }finally{clearTimeout(timeout);}
}
async function refresh(){
  if(loading||document.hidden)return;
  loading=true;
  try{
    const nonce=Date.now();
    await Promise.allSettled(endpoints.map(source=>readSource(source,nonce)));
  }finally{loading=false;render();}
}
new MutationObserver(()=>render()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();void refresh();}});
window.addEventListener('pt-kick-stats-updated',()=>render());
render();void refresh();setInterval(()=>{render();void refresh();},30_000);
})();
