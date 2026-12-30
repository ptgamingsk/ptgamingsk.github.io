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
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!panel.animate)return
 for(let j=0;j<4;j++)for(let n=0;n<22;n++){
  const spark=document.createElement('i'),a=n*Math.PI/11,r=n%2?54:34
  spark.style.left=[14,45,68,88][j]+'%';spark.style.top=[52,38,64,42][j]+'%';panel.append(spark)
  spark.animate([{opacity:0},{opacity:1,offset:.12},{opacity:0,transform:'translate('+Math.cos(a)*r+'px,'+(Math.sin(a)*r+9)+'px)'}],{duration:1500,delay:j*850,iterations:2}).onfinish=()=>spark.remove()
 }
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
 if(state==='wish'&&last==='count')party()
 last=state
 if(state==='count')format(now).forEach((v,i)=>{const u=timer.children[i];u.firstChild.textContent=v;u.lastChild.textContent=t(['dni','hodiny','minúty','sekundy'],['dny','hodiny','minuty','sekundy'])[i]})
}
render()
const interval=setInterval(()=>{if(phase(Date.now())!==last)render();else if(last==='count')format(Date.now()).forEach((v,i)=>timer.children[i].firstChild.textContent=v);if(last==='end')clearInterval(interval)},1000)
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
})()
