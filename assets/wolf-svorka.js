(()=>{
'use strict'
const api=document.currentScript.dataset.room
const target=Date.parse('2027-01-01T00:00:00+01:00')
const phase=ms=>ms<target?'count':ms<target+86400000?'wish':'end'
const format=ms=>[86400,3600,60,1].map((s,i)=>String(Math.floor((target-ms+999)/1000/s)%[100000,24,60,60][i]).padStart(2,'0'))
const t=(sk,cz)=>document.documentElement.lang==='cs'?cz:sk
const latest=document.getElementById('wolf-latest-uploads'),strip=document.querySelector('.wolf-platform-strip'),join=document.querySelector('.wolf-join'),dashboard=document.querySelector('.wolf-dashboard')
if(!latest&&!strip)return
const enabled=/^https:\/\/[a-z0-9.-]+\/?$/.test(api)
const box=enabled?document.createElement('section'):null
let link=null
if(box){box.className='wolf-room card';box.innerHTML='<h2></h2><p></p><a class="btn primary"></a>';box.id='wolf-room';(join||dashboard||latest||strip).before(box);link=box.querySelector('a');link.href=api}
const panel=document.createElement('section')
panel.id='wolf-midnight'
panel.innerHTML='<div><small>PTGAMINGSK · WOLF EDITION</small><h2></h2></div><div role="timer"></div>'
const timer=panel.lastElementChild
for(let i=0;i<4;i++){const unit=document.createElement('div');unit.innerHTML='<b></b><span></span>';timer.append(unit)}
let audioCtx=null,recording=null,source=null,stopParty=null;
const audioUrl='https://upload.wikimedia.org/wikipedia/commons/3/39/Fireworks_in_distance_5.ogg';
// Sound: Ezwa, "Fireworks in distance - 5", public domain (Wikimedia Commons).
const soundButton=document.createElement('button');soundButton.type='button';soundButton.className='wolf-ny-sound';soundButton.textContent=t('🔊 Zapnúť zvuk oslavy','🔊 Zapnout zvuk oslavy');soundButton.setAttribute('aria-pressed','false');panel.firstElementChild.append(soundButton);
let soundEnabled=false;
function playRecording(){
 if(!soundEnabled||!audioCtx||!recording||audioCtx.state!=='running')return;
 const t=audioCtx.currentTime;source=audioCtx.createBufferSource();const gain=audioCtx.createGain();
 source.buffer=recording;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.65,t+.6);gain.gain.setValueAtTime(.65,t+20);gain.gain.linearRampToValueAtTime(0,t+23);
 source.connect(gain).connect(audioCtx.destination);source.start(t,5,23);
}
function stopRecording(){if(source){try{source.stop()}catch{}source=null}}
soundButton.addEventListener('click',async ()=>{
 if(soundEnabled){soundEnabled=false;stopRecording();soundButton.setAttribute('aria-pressed','false');soundButton.textContent=t('🔊 Zapnúť zvuk oslavy','🔊 Zapnout zvuk oslavy');return}
 soundButton.disabled=true;soundButton.textContent=t('Načítavam zvuk…','Načítám zvuk…');
 try{
  if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  await audioCtx.resume();
  if(!recording){const response=await fetch(audioUrl);if(!response.ok)throw Error('Zvuk nedostupný');recording=await audioCtx.decodeAudioData(await response.arrayBuffer())}
  soundEnabled=true;soundButton.setAttribute('aria-pressed','true');soundButton.textContent=t('🔇 Vypnúť zvuk oslavy','🔇 Vypnout zvuk oslavy');
  if(document.getElementById('wolf-fireworks-2027'))playRecording();
 }catch(e){soundButton.textContent=t('🔊 Skúsiť zvuk znova','🔊 Zkusit zvuk znovu');console.warn(e)}
 soundButton.disabled=false;
});
function party(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 try{if(sessionStorage.getItem('wolf-newyear-fireworks-2027')==='1')return;sessionStorage.setItem('wolf-newyear-fireworks-2027','1')}catch{}
 if(document.getElementById('wolf-fireworks-2027'))return
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)return
 const banner=document.createElement('div');banner.id='wolf-newyear-banner';banner.setAttribute('aria-hidden','true');banner.innerHTML='<div class="wolf-ny-intro" style="font-size:clamp(20px,4vw,48px);letter-spacing:.16em;color:#e4ffdc;font-weight:800">'+t('VITAJ NÁM, NOVÝ ROK','VÍTEJ, NOVÝ ROKU')+'</div><div class="wolf-ny-year" style="font-size:clamp(96px,27vw,400px);font-weight:1000;line-height:1;color:#ffe092;text-shadow:0 0 36px #53fc18,0 6px 12px #000;letter-spacing:-.03em">2027</div><div class="wolf-ny-signature" style="font-size:clamp(16px,2.4vw,32px);font-weight:800;color:#d0ffba">PTGAMINGSK · WOLF EDITION</div>';banner.style.cssText='position:fixed;inset:0;display:grid;place-content:center;text-align:center;pointer-events:none;z-index:8998;background:#0006;padding:14px';document.body.append(banner);playRecording();
 canvas.id='wolf-fireworks-2027';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:8999';document.body.append(canvas)
 const colors=['#53fc18','#a6ff6b','#ffd36b','#faffee','#79daff','#ff9d67'];let width=0,height=0,raf=0;const rockets=[],sparks=[];const random=(a,b)=>a+Math.random()*(b-a)
 function resize(){const dpr=Math.min(devicePixelRatio||1,1.5);width=innerWidth;height=innerHeight;canvas.width=Math.floor(width*dpr);canvas.height=Math.floor(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
 resize();window.addEventListener('resize',resize)
 const began=performance.now(),duration=22000;let lastLaunch=-1000,previous=began
 function launch(){rockets.push({x:random(width*.08,width*.92),y:height+10,goal:random(height*.12,height*.52),vx:random(-1.5,1.5),vy:-random(8,12),color:colors[Math.floor(Math.random()*colors.length)]})}
 function explode(r){const count=width<600?48:76;for(let i=0;i<count;i++){const a=i/count*Math.PI*2+random(-.09,.09),v=random(1.7,5.6);if(sparks.length<(width<600?650:1200))sparks.push({x:r.x,y:r.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,decay:random(.012,.024),color:i%11===0?'#ffffff':r.color,size:random(1.2,2.4)})}}
 function frame(now){const age=now-began,dt=Math.min(2,(now-previous)/16.67);previous=now;ctx.clearRect(0,0,width,height)
  if(age<duration-3500&&age-lastLaunch>330){launch();launch();if(age%1700<420)launch();lastLaunch=age}
  for(let i=rockets.length-1;i>=0;i--){const r=rockets[i],x=r.x,y=r.y;r.x+=r.vx*dt;r.y+=r.vy*dt;ctx.globalAlpha=.85;ctx.strokeStyle=r.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+12);ctx.lineTo(r.x,r.y);ctx.stroke();if(r.y<=r.goal){explode(r);rockets.splice(i,1)}}
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i],x=p.x,y=p.y;p.vx*=Math.pow(.985,dt);p.vy=p.vy*Math.pow(.985,dt)+.046*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=p.decay*dt;ctx.globalAlpha=Math.max(0,p.life);ctx.strokeStyle=p.color;ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p.x,p.y);ctx.stroke();if(p.life<=0)sparks.splice(i,1)}
  ctx.globalAlpha=1;if(age<duration+1500){raf=requestAnimationFrame(frame)}else cleanup()
 }
 function cleanup(){cancelAnimationFrame(raf);window.removeEventListener('resize',resize);canvas.remove();banner.remove();stopRecording();stopParty=null}
 stopParty=cleanup;window.addEventListener('pagehide',cleanup,{once:true});raf=requestAnimationFrame(frame)
}
let last=''
function render(){
 if(box){box.querySelector('h2').textContent=t('Komunitný chat','Komunitní chat')
 box.querySelector('p').textContent=enabled?t('Prihlás sa cez Discord a získavaj XP a odznaky.','Přihlas se přes Discord a získávej XP a odznaky.'):t('Webový chat, profily a XP pripravujeme. Zatiaľ sa stretávame na Discorde.','Webový chat, profily a XP připravujeme. Zatím se potkáváme na Discordu.')
 link.textContent=enabled?t('Otvoriť chat →','Otevřít chat →'):t('Prejsť na Discord ↗','Přejít na Discord ↗')}
 const now=Date.now(),state=phase(now)
 if(state==='end'){last=state;panel.remove();return}
 if(!panel.isConnected){if(latest)latest.before(panel);else strip.after(panel)}
 panel.querySelector('h2').textContent=state==='wish'?t('Vitaj nám, nový rok 2027! 🎆','Vítej, roku 2027! 🎆'):t('Do roku 2027','Do roku 2027')
 timer.hidden=state==='wish';soundButton.hidden=state==='wish'&&now-target>=90000
 if(state==='wish'&&last!=='wish'&&now-target<90000)party()
 last=state
 if(state==='count')format(now).forEach((v,i)=>{const u=timer.children[i];u.firstChild.textContent=v;u.lastChild.textContent=t(['dni','hodiny','minúty','sekundy'],['dny','hodiny','minuty','sekundy'])[i]})
}
render()
const interval=setInterval(()=>{if(phase(Date.now())!==last)render();else if(last==='count')format(Date.now()).forEach((v,i)=>timer.children[i].firstChild.textContent=v);if(last==='end')clearInterval(interval)},1000)
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
})()
