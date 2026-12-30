import{getFirestore,doc,getDocFromServer,getDocsFromServer,collection,query,orderBy,limit,setDoc,updateDoc,serverTimestamp}from'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const ownerUid='31tZecrBBZWthuizmG7g4ovcLyC2';
const label={pending:'Čaká na schválenie',approved:'Schválené majiteľom',rejected:'Neschválené'};
function element(tag,text=''){const e=document.createElement(tag);e.textContent=text;return e}
function button(text,run){const b=element('button',text);b.type='button';b.className='btn';b.addEventListener('click',async()=>{b.disabled=true;try{await run()}catch{const note=document.getElementById('wolf-membership-note');if(note)note.textContent='Operáciu sa nepodarilo vykonať. Skús to znova.'}finally{b.disabled=false}});return b}
export async function membership(auth,user,identityVerified){
 if(!user||identityVerified)return null;
 try{const snap=await getDocFromServer(doc(getFirestore(auth.app),'wolfMembershipRequests',user.uid));const data=snap.exists()?snap.data():null;return data?.email===user.email?data:null}catch{return null}
}
export async function renderMembership(auth,user,identityVerified,owner,data,refresh){
 const previous=document.getElementById('wolf-membership-panel');if(previous)previous.remove();
 const signed=document.getElementById('signed-in');if(!signed||!user||(!owner&&identityVerified))return;
 const panel=element('section');panel.id='wolf-membership-panel';panel.style.cssText='border:1px solid #375847;border-radius:12px;padding:16px;margin:18px 0;background:#112319';
 const heading=element('h2',owner?'Čakajúce registrácie – správa členov':'Schválenie členstva');panel.append(heading);
 const note=element('p',owner?'Iba overený majiteľ môže schváliť alebo odobrať komunitný prístup. E-mail sa tým neoverí.':data?label[data.status]||'Neznámy stav':'Ak ti neprichádza overovací e-mail, môžeš požiadať majiteľa o ručné schválenie komunitného prístupu.');note.id='wolf-membership-note';panel.append(note);signed.append(panel);
 const db=getFirestore(auth.app);
 if(owner&&user.uid===ownerUid&&identityVerified){
   const list=element('div');panel.append(button('Obnoviť žiadosti',async()=>load()),list);
   async function load(){list.replaceChildren(element('p','Načítavam…'));try{const snaps=await getDocsFromServer(query(collection(db,'wolfMembershipRequests'),orderBy('requestedAt','desc'),limit(50)));if(!panel.isConnected||auth.currentUser?.uid!==user.uid)return;list.replaceChildren();const sorted=snaps.docs.slice().sort((a,b)=>(a.data().status==='pending'?0:1)-(b.data().status==='pending'?0:1));if(!sorted.length){list.append(element('p','Zatiaľ žiadne žiadosti.'));return}for(const snap of sorted){const d=snap.data(),row=element('article');row.style.cssText='padding:12px;margin:8px 0;border:1px solid #375847;border-radius:10px';row.append(element('strong',String(d.name)),element('p',String(d.email)+' (neoverený údaj)'),element('p',label[d.status]||'Neznámy stav'));const review=async status=>{if(auth.currentUser?.uid!==user.uid)return;if(!confirm((status==='approved'?'Schváliť komunitný prístup členovi ':'Odobrať komunitný prístup členovi ')+d.name+'?'))return;await updateDoc(snap.ref,{status,reviewedAt:serverTimestamp()});await load()};if(d.status!=='approved')row.append(button('Schváliť člena',()=>review('approved')));if(d.status!=='rejected')row.append(button(d.status==='approved'?'Odobrať schválenie':'Zamietnuť',()=>review('rejected')));list.append(row)}}catch{if(panel.isConnected)list.replaceChildren(element('p','Žiadosti sa nedajú načítať. Skús znova.'))}}
   await load();return
 }
 if(identityVerified)return;
 if(!data&&user.email){panel.append(button('Požiadať majiteľa o schválenie',async()=>{if(auth.currentUser?.uid!==user.uid)return;const name=(user.displayName||'Člen svorky').trim().slice(0,80)||'Člen svorky';if(!confirm('Odoslať žiadosť majiteľovi? Uvidí tvoju prezývku a zadanú e-mailovú adresu, ktorá zatiaľ nie je overená.'))return;await setDoc(doc(db,'wolfMembershipRequests',user.uid),{name,email:user.email,status:'pending',requestedAt:serverTimestamp()});await refresh()}))}
 panel.append(button('Skontrolovať schválenie',refresh));
}
