'use strict';
const wallHost='https://kannaval971.ledepannage971.workers.dev';
const publicImage=(topic,id)=>wallHost+'/photo?topic='+encodeURIComponent(topic)+'&id='+encodeURIComponent(id);
const memory=new Map();
function readLocal(k){try{return localStorage.getItem('k971:'+k)||memory.get(k)}catch{return memory.get(k)}}
function saveLocal(k,v){memory.set(k,v);try{localStorage.setItem('k971:'+k,v)}catch{}}
async function wallRequest(topic,path='wall',payload,before){
 const url=wallHost+'/'+path+'?topic='+encodeURIComponent(topic)+(before?'&before='+before:'');
 let r;
 try{r=await fetch(url,{signal:AbortSignal.timeout(25000),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',...(payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})})}
 catch{throw Error('Connexion impossible. Réessaie dans un instant.')}
 if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'Envoi impossible. Réessaie.');
 return r.json()
}
function cleanJPEG(b64){
 const s=atob(b64);
 let out=s.slice(0,2);
 for(let i=2;i<s.length-4;){
  const type=s.charCodeAt(i+1),len=s.charCodeAt(i+2)*256+s.charCodeAt(i+3);
  if(s.charCodeAt(i)!==255||len<2)break;
  if(type===218)return btoa(out+s.slice(i));
  if((type<225||type>239)&&type!==254)out+=s.slice(i,i+len+2);
  i+=len+2;
 }
 throw Error('Conversion impossible')
}
async function compressPhoto(f){
 if(!f||!f.type.startsWith('image/')||f.type==='image/svg+xml'||f.size>25000000)throw Error('Choisis une photo de moins de 25 Mo.');
 const url=URL.createObjectURL(f),im=new Image();
 try{
  im.src=url;await im.decode();
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  for(const max of [1440,1120,900,720,540]){
   const scale=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));
   c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));
   ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
   const img=c.toDataURL('image/jpeg',.81).split(',')[1];
   if(img&&img.length<338000)return cleanJPEG(img);
  }
 }catch{}finally{URL.revokeObjectURL(url)}
 throw Error('Cette photo est illisible. Essaie un JPEG ou un PNG.')
}
function loadCover(img,topic){
 img.dataset.topic=topic;
 img.onerror=()=>{img.hidden=true};img.onload=()=>{img.hidden=false};
 img.hidden=true;
}
function community(e){
 const box=document.createElement('div');box.innerHTML='<h3>Photos et messages</h3><div></div>';
 const start=panel.querySelector('h3');panel.insertBefore(box,start);mountWall(box.lastChild,'e-'+e.id)
}
function mountWall(el,topic){
 el.classList.add('mur');
 el.innerHTML='<form><div class="replyto" hidden></div><textarea maxlength="700" rows="2" placeholder="Écris un message…" aria-label="Ton message"></textarea><input type="text" autocomplete="nickname" aria-label="Pseudo facultatif" maxlength="30" placeholder="Pseudo (facultatif)"><div class="visual" hidden><img alt="Aperçu de la photo"><button type="button" class="erase">Enlever la photo</button></div><div class="actions"><input type="file" accept="image/*" hidden><button class="pick" type="button"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h4l2-3h6l2 3h4v15H3Z"/><circle cx="12" cy="13" r="4"/></svg> Photo</button><button type="submit">Publier</button></div><small>Visible par tous. Partage uniquement tes photos avec l’accord des personnes.</small><details><summary>Confidentialité et retrait</summary>Sans compte. Ton pseudo, ton texte et ta photo sont publics et stockés sur Cloudflare. Ce navigateur mémorise le pseudo et une clé de retrait privée. Pour la retirer, utilise « Retirer » sur ce même appareil. Un identifiant réseau temporaire limite les abus. Les signalements sont enregistrés pour modération. Après deux signalements distincts, le site masque le contenu. Évite les coordonnées privées et les mineurs reconnaissables.</details><div role="status" aria-live="polite"></div></form><div class="mur-list"></div><button type="button" class="older" hidden>Messages précédents</button>';
 const find=s=>el.querySelector(s),form=find('form'),file=find('[type=file]'),text=find('textarea'),name=find('[type=text]'),status=find('[role=status]'),list=find('.mur-list'),submit=find('[type=submit]'),more=find('.older'),reply=find('.replyto'),preview=find('.visual');
 name.value=readLocal('pseudo')||'';
 let photo=null,records=[],pending=null,parent=null,busy=false,version=0;
 const message=s=>{status.textContent=s};
 const clearPhoto=()=>{photo=null;file.value='';preview.hidden=true;preview.querySelector('img').removeAttribute('src');pending=null};
 find('.erase').onclick=clearPhoto;
 find('.pick').onclick=()=>file.click();
 file.onchange=async()=>{
  if(!file.files[0])return;
  submit.disabled=find('.pick').disabled=true;message('Préparation de la photo…');
  const f=file.files[0];clearPhoto();
  try{photo=await compressPhoto(f);preview.querySelector('img').src='data:image/jpeg;base64,'+photo;preview.hidden=false;message('')}
  catch(e){message(e.message)}
  finally{submit.disabled=find('.pick').disabled=false}
 };
 function paint(){
  const visible=records.filter(x=>!readLocal('hide'+x.id));
  const banner=panel.querySelector('.pf-cover');
  if(banner?.dataset.topic===topic){
   const first=visible.find(x=>x.pic);
   if(first){banner.src=publicImage(topic,first.id);banner.alt='Photo publiée par '+first.nick}
   else{banner.hidden=true;banner.removeAttribute('src')}
  }
  list.innerHTML=visible.map(x=>{
   const to=visible.find(p=>p.id===x.parent),mine=readLocal(x.id);
   return '<div class="entry" data-post="'+safe(x.id)+'"><div><b>'+safe(x.nick)+'</b> <time>'+safe(new Date(x.created).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'America/Guadeloupe'}))+'</time></div>'+(to?'<button class="reply-origin" type="button" data-action="parent">'+(to.pic?'<img loading="lazy" src="'+publicImage(topic,to.id)+'" alt="">':'')+'<span>En réponse à '+safe(to.nick)+'<br>'+safe(to.msg.slice(0,70))+'</span></button>':x.parent?'<small>En réponse à une publication précédente</small>':'')+(x.msg?'<p>'+safe(x.msg)+'</p>':'')+(x.pic?'<a class="fullpic" href="'+publicImage(topic,x.id)+'" target="_blank" rel="noopener noreferrer"><img loading="lazy" alt="Photo de '+safe(x.nick)+'" src="'+publicImage(topic,x.id)+'"></a>':'')+'<button type="button" data-action="reply">Répondre</button><button type="button" data-action="'+(mine?'remove':'report')+'">'+(mine?'Retirer':'Signaler')+'</button><small role="alert"></small></div>'
  }).join('')||'<p class="no-post">Pas encore de publication. À toi de commencer !</p>';
 }
 async function refreshWall(older=false){
  const n=++version;
  try{
   const next=await wallRequest(topic,'wall',null,older?records.at(-1)?.created:null);
   if(n!==version||!el.isConnected)return;
   records=older?[...records,...next]:next;more.hidden=next.length<25;paint()
  }catch{if(!records.length){list.innerHTML='<p>Le fil est indisponible.</p><button type="button">Réessayer</button>';list.querySelector('button').onclick=()=>refreshWall()}}
 }
 more.onclick=()=>refreshWall(true);
 function setReply(x){
  parent=x?.id||null;pending=null;reply.hidden=!x;reply.textContent=x?'Réponse à '+x.nick:'';
  if(x){const b=document.createElement('button');b.type='button';b.textContent='Annuler';b.onclick=()=>setReply(null);reply.append(b);text.focus();form.scrollIntoView({block:'center'})}
 }
 list.onclick=async ev=>{
  const b=ev.target.closest('[data-action]');if(!b)return;
  const row=b.closest('[data-post]'),id=row.dataset.post,act=b.dataset.action;
  if(act==='parent'){
   const target=records.find(x=>x.id===id)?.parent;
   const source=[...list.querySelectorAll('[data-post]')].find(v=>v.dataset.post===target);
   if(source){source.tabIndex=-1;source.focus();source.scrollIntoView({block:'center'})}
   return
  }
  if(act==='reply')return setReply(records.find(x=>x.id===id));
  if(!confirm(act==='remove'?'Retirer cette publication du site ?':'Signaler et masquer cette publication ?'))return;
  b.disabled=true;
  try{await wallRequest(topic,act,{id,secret:act==='remove'?readLocal(id):undefined});saveLocal('hide'+id,'1');paint();message(act==='remove'?'Publication retirée.':'Signalement transmis.')}
  catch(e){row.querySelector('[role=alert]').textContent=e.message;b.disabled=false}
 };
 form.oninput=()=>{pending=null};
 form.onsubmit=async ev=>{
  ev.preventDefault();if(busy||submit.disabled)return;
  if(!text.value.trim()&&!photo){message('Écris un message ou ajoute une photo.');text.focus();return}
  busy=true;
  const request=pending||{id:crypto.randomUUID(),secret:Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join(''),msg:text.value,nick:name.value,photo,parent};
  pending=request;saveLocal(request.id,request.secret);saveLocal('pseudo',name.value.trim());
  for(const c of form.elements)c.disabled=true;submit.textContent='Envoi…';message('');
  try{
   await wallRequest(topic,'wall',request);
   text.value='';clearPhoto();setReply(null);message('Publié !');await refreshWall()
  }catch(e){message(e.message)}
  finally{for(const c of form.elements)c.disabled=false;busy=false;submit.textContent='Publier'}
 };
 refreshWall();
 const timer=setInterval(()=>{if(!el.isConnected||!dlg.open)return clearInterval(timer);if(!document.hidden&&!busy&&records.length<=25)refreshWall()},60000)
}
