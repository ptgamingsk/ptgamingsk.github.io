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
function party(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 try{if(sessionStorage.getItem('wolf-newyear-fireworks-2027')==='1')return;sessionStorage.setItem('wolf-newyear-fireworks-2027','1')}catch{}
 if(document.getElementById('wolf-fireworks-2027'))return
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)return
 canvas.id='wolf-fireworks-2027';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:8999';document.body.append(canvas)
 const colors=['#53fc18','#a6ff6b','#ffd36b','#faffee','#79daff','#ff9d67'];let width=0,height=0,raf=0;const rockets=[],sparks=[];const random=(a,b)=>a+Math.random()*(b-a)
 function resize(){const dpr=Math.min(devicePixelRatio||1,1.5);width=innerWidth;height=innerHeight;canvas.width=Math.floor(width*dpr);canvas.height=Math.floor(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
 resize();window.addEventListener('resize',resize)
 const began=performance.now(),duration=22000;let lastLaunch=-1000,previous=began
 function launch(){rockets.push({x:random(width*.08,width*.92),y:height+10,goal:random(height*.12,height*.52),vx:random(-1.5,1.5),vy:-random(8,12),color:colors[Math.floor(Math.random()*colors.length)]})}
 function explode(r){const count=width<600?34:52;for(let i=0;i<count;i++){const a=i/count*Math.PI*2+random(-.09,.09),v=random(1.7,5.6);if(sparks.length<480)sparks.push({x:r.x,y:r.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,decay:random(.012,.024),color:i%11===0?'#ffffff':r.color,size:random(1.2,2.4)})}}
 function frame(now){const age=now-began,dt=Math.min(2,(now-previous)/16.67);previous=now;ctx.clearRect(0,0,width,height)
  if(age<duration-3500&&age-lastLaunch>600){launch();if(age%2300<650)launch();lastLaunch=age}
  for(let i=rockets.length-1;i>=0;i--){const r=rockets[i],x=r.x,y=r.y;r.x+=r.vx*dt;r.y+=r.vy*dt;ctx.globalAlpha=.85;ctx.strokeStyle=r.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+12);ctx.lineTo(r.x,r.y);ctx.stroke();if(r.y<=r.goal){explode(r);rockets.splice(i,1)}}
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i],x=p.x,y=p.y;p.vx*=Math.pow(.985,dt);p.vy=p.vy*Math.pow(.985,dt)+.046*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=p.decay*dt;ctx.globalAlpha=Math.max(0,p.life);ctx.strokeStyle=p.color;ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p.x,p.y);ctx.stroke();if(p.life<=0)sparks.splice(i,1)}
  ctx.globalAlpha=1;if(age<duration+1500){raf=requestAnimationFrame(frame)}else cleanup()
 }
 function cleanup(){cancelAnimationFrame(raf);window.removeEventListener('resize',resize);canvas.remove()}
 window.addEventListener('pagehide',cleanup,{once:true});raf=requestAnimationFrame(frame)
}
let last=''
function render(){
 if(box){box.querySelector('h2').textContent=t('Komunitný chat','Komunitní chat')
 box.querySelector('p').textContent=enabled?t('Prihlás sa cez Discord a získavaj XP a odznaky.','Přihlas se přes Discord a získávej XP a odznaky.'):t('Webový chat, profily a XP pripravujeme. Zatiaľ sa stretávame na Discorde.','Webový chat, profily a XP připravujeme. Zatím se potkáváme na Discordu.')
 link.textContent=enabled?t('Otvoriť chat →','Otevřít chat →'):t('Prejsť na Discord ↗','Přejít na Discord ↗')}
 const now=Date.now(),state=phase(now)
 if(state==='end'){last=state;panel.remove();return}
 if(!panel.isConnected){if(latest)latest.before(panel);else strip.after(panel)}
 panel.querySelector('h2').textContent=state==='wish'?t('Vitajte v roku 2027, vlčia svorka!','Vítejte v roce 2027, vlčí smečko!'):t('Do roku 2027','Do roku 2027')
 timer.hidden=state==='wish'
 if(state==='wish'&&last!=='wish'&&now-target<90000)party()
 last=state
 if(state==='count')format(now).forEach((v,i)=>{const u=timer.children[i];u.firstChild.textContent=v;u.lastChild.textContent=t(['dni','hodiny','minúty','sekundy'],['dny','hodiny','minuty','sekundy'])[i]})
}
render()
const interval=setInterval(()=>{if(phase(Date.now())!==last)render();else if(last==='count')format(Date.now()).forEach((v,i)=>timer.children[i].firstChild.textContent=v);if(last==='end')clearInterval(interval)},1000)
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
})()
