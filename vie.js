'use strict';
let groups=[],watch={},cache,expires=0;
const repo='moipastoi971/kannaval-971', hub='https://github.com/'+repo, api='https://api.github.com/repos/'+repo;
const countEvents=n=>n+' événement'+(n>1?'s':'');
const within=(e,g)=>!(g.id==='explosion'&&norm(e.org)==='explosionv')&&[g.name,...(g.aliases||[])].some(n=>norm(n).length>=4&&norm([e.org,e.note,e.title].join(' ')).includes(norm(n)));
const visit=(pairs)=>Object.entries(pairs||{}).filter(([,v])=>/^https:\/\//.test(v)).map(([k,v])=>link(v,k)).join('');
function directory(){
 history.replaceState(null,'','#groupes');
 panel.innerHTML='<span class="label">Carnaval de Guadeloupe</span><h2>Les groupes</h2><input id="find" type="search" placeholder="Nom, commune, rythme…" aria-label="Rechercher un groupe"><div id="results"></div>';
 const find=$('#find');
 (find.oninput=()=>{
 let list=groups.filter(g=>norm([g.name,g.city,g.description,...(g.aliases||[])].join(' ')).includes(norm(find.value)));
 $('#results').innerHTML='<p>'+list.length+' fiche'+(list.length>1?'s':'')+' · Répertoire historique et actuel. La présence dans cet annuaire ne confirme pas une participation en 2027.'+'</p>'+list.map(g=>'<button class="group" data-g="'+safe(g.id)+'"><strong>'+safe(g.name)+'</strong><br>'+safe(g.category+' · '+g.city)+'</button>').join('');
 })();dlg.showModal();dlg.scrollTop=0
}
function group(g){
 history.replaceState(null,'','#g-'+g.id);
 const es=data.events.filter(e=>within(e,g));
 const shareGroup='<button id="copygroup">Copier le lien</button>';
 panel.innerHTML='<button id="allgroups">‹ Groupes</button><h2>'+safe(g.name)+'</h2><span class="label">'+safe(g.category+' · '+g.city)+'</span><p>'+safe(g.description)+'</p><h3>Chants et titres enregistrés</h3>'+(g.songs?.length?g.songs.map(s=>'<p>'+safe(s)+'</p>').join(''):'Aucun titre vérifié pour le moment.')+'<h3>Réseaux et sources</h3>'+shareGroup+visit(g.links)+(watch.news?.[g.id]?'<h3>Sur leurs pages</h3>'+visit(watch.news[g.id]):'')+'<h3>'+countEvents(es.length)+' dans l’agenda</h3>'+es.map(e=>'<button data-event="'+safe(e.id)+'">'+fmt(e.date)+' · '+safe(e.title)+'</button>').join('')+'<p>'+link(hub+'/issues/new?title='+encodeURIComponent('Info groupe · '+g.name)+'&body='+encodeURIComponent('Source publique et précision proposée : '),'Suggérer un ajout')+'</p>';
 $('#copygroup').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#copygroup').textContent='Lien copié'}catch{window.prompt('Lien à copier',location.href)}};$('#allgroups').onclick=directory;dlg.showModal();dlg.scrollTop=0
}
document.addEventListener('click',ev=>{
 const g=ev.target.closest('[data-g]'), e=ev.target.closest('[data-event]');
 if(g)group(groups.find(x=>x.id===g.dataset.g));
 if(e)openEvent(data.events.find(x=>x.id===e.dataset.event))
});
async function updateFeed(next){
 try{
 const r=await fetch(location.hostname==='moipastoi971.github.io'?'https://raw.githubusercontent.com/'+repo+'/main/suivi.json':'suivi.json',{cache:'no-cache',signal:AbortSignal.timeout(6000)});
 if(r.ok)watch=await r.json()
 }catch{}
 if(!watch.at)return;
 next.events.push(...(watch.extra||[]).filter(e=>!next.events.some(x=>x.id===e.id||x.date===e.date&&x.city===e.city&&norm(x.title)===norm(e.title))));
 next.events.sort((x,y)=>(x.date+(x.time||'zz')).localeCompare(y.date+(y.time||'zz')));
 for(let e of next.events){
 if(watch.times?.[e.id]&&watch.times[e.id].replace(/^0/,'')!==e.time.replace(/^0/,'')){e.time=watch.times[e.id];e.note+=" Horaire Mediatac modifié, à confirmer auprès du groupe."}
 let r=watch.routes?.[e.id];if(!r)continue;
 if(r.hold){delete e.path;delete e.steps;e.note+=' Parcours suspendu, arrêté modifié à vérifier.'}
 if(r.path&&r.url.startsWith('https://')){e.path=r.path;e.steps=r.steps;next.sources['trace'+e.id]=r.url;e.refs.push('trace'+e.id)}
 if(r.stale)e.note+=' Dernier tracé connu, source à revérifier.'
 }
 next.check=watch.at
}
function watchInfo(){
 return '<h3>Veille à distance</h3>'+(watch.at?'<p>'+safe(new Date(watch.at).toLocaleString('fr-FR',{timeZone:'America/Guadeloupe'}))+' · '+watch.ok+' sur '+watch.total+' sources lisibles. Un contrôle automatique ne confirme pas chaque annonce.</p>'+watch.alerts.map(x=>link(x.url,x.title)).join(''):'Relevé distant indisponible.')+link(hub+'/actions/workflows/veille.yml','Journal des vérifications')
}
function community(e){
 const prefix='[971:'+e.id+']', list=hub+'/issues?q='+encodeURIComponent('is:issue is:open "'+prefix+'" in:title');
 panel.insertAdjacentHTML('beforeend','<section class="social"><h3>Photos et commentaires</h3><div id="wall">Chargement…</div><textarea maxlength="750" id="message" placeholder="Votre commentaire…" aria-label="Commentaire"></textarea><label>Préparer une photo <input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label><div id="preview"></div><small>Contribution publique via GitHub avec compte gratuit. Publiez uniquement vos photos avec l’accord des personnes. Évitez les mineurs identifiables. Le texte sera prérempli. Joignez la photo préparée sur GitHub puis confirmez.</small><a target="_blank" rel="noopener" id="post">Continuer sur GitHub ↗</a>'+link(list,'Fil public et signalement')+'</section>');
 const field=$('#message'),wall=$('#wall');
 (field.oninput=()=>$('#post').href=hub+'/issues/new?title='+encodeURIComponent(prefix+' '+e.title)+'&body='+encodeURIComponent(field.value.trim()+'\n\n'+location.href))();
 $('#photo').onchange=async ev=>{
 const f=ev.target.files[0],preview=$('#preview');preview.textContent='';
 if(!f)return;
 try{
 if(f.size>12000000||!['image/png','image/webp','image/jpeg'].includes(f.type))throw Error();
 const img=await createImageBitmap(f), scale=Math.min(1,1440/Math.max(img.width,img.height)), c=document.createElement('canvas');
 c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
 const a=document.createElement('a');a.href=c.toDataURL('image/jpeg',.84);a.download='kannaval-971.jpg';a.textContent='Enregistrer la copie sans métadonnées';preview.append(c,a)
 }catch{preview.textContent='Choisissez un JPEG, PNG ou WebP de moins de 12 Mo.'}
 };
 (async()=>{
 try{
 if(!cache||Date.now()>expires){
 const res=await fetch(api+'/issues?state=open&per_page=100',{signal:AbortSignal.timeout(6500)});if(!res.ok)throw Error();cache=await res.json();expires=Date.now()+60000
 }
 const posts=cache.filter(x=>!x.pull_request&&x.title.startsWith(prefix));
 await Promise.all(posts.filter(x=>x.labels.some(l=>l.name==='publier')).slice(0,12).map(async x=>{
 try{
 const res=await fetch(api+'/issues/'+Number(x.number)+'/events?per_page=100');
 if(!res.ok)return;
 const actions=await res.json();
 const last=actions.filter(ev=>ev.event==='labeled'&&ev.label.name==='publier').pop();
 x.reviewed=!!last&&last.created_at>=x.updated_at
 }catch{}
 }));
 wall.innerHTML=posts.map(x=>{
 const approved=x.reviewed===true,body=(x.body||'').split('\n\nhttps://moipastoi971.github.io/')[0];
 const photo=body.match(/https:\/\/github\.com\/user-attachments\/assets\/[a-f0-9-]{36}/i);
 return '<div class="post"><b>@'+safe(x.user.login)+'</b>'+(approved?'<p>'+safe(body.replace(/!\[.*?\]\(.*?\)|<img[^>]*>/gi,'').slice(0,800))+'</p>'+(photo?'<img loading="lazy" referrerpolicy="no-referrer" alt="Photo de la communauté" src="'+safe(photo[0])+'">':''):' · En attente de modération')+link(hub+'/issues/'+Number(x.number),'Voir et répondre ('+Number(x.comments)+')')+'</div>'
 }).join('')||'Aucune contribution récente. Partagez votre expérience !'
 }catch{wall.textContent='Fil disponible sur GitHub.'}
 })()
}
