'use strict';
let visuals={},groups=[],watch={};
const repo='moipastoi971/kannaval-971', hub='https://github.com/'+repo;
const countEvents=n=>n+' événement'+(n>1?'s':'');
const within=(e,g)=>!(g.id==='explosion'&&norm(e.org)==='explosionv')&&[g.name,...(g.aliases||[])].some(n=>norm(n).length>=4&&norm([e.org,e.note,e.title].join(' ')).includes(norm(n)));
const visit=(pairs)=>Object.entries(pairs||{}).filter(([,v])=>/^https:\/\//.test(v)).map(([k,v])=>link(v,k)).join('');
document.addEventListener('error',e=>{if(e.target.matches?.('.group img,.pf-badge,.pf-cover'))e.target.hidden=true},true);
function directory(){leaveProfile();
 history.replaceState(null,'','#groupes');
 panel.innerHTML='<span class="label">Carnaval de Guadeloupe</span><h2>Les groupes</h2><input id="find" type="search" placeholder="Nom, commune, rythme…" aria-label="Rechercher un groupe"><div id="results"></div>';
 const find=$('#find');
 (find.oninput=()=>{
 let list=groups.filter(g=>norm([g.name,g.city,g.description,...(g.aliases||[])].join(' ')).includes(norm(find.value)));
 $('#results').innerHTML='<p>'+list.length+' fiche'+(list.length>1?'s':'')+' · Répertoire historique et actuel. La présence dans cet annuaire ne confirme pas une participation en 2027.'+'</p>'+list.map(g=>'<button class="group" data-g="'+safe(g.id)+'">'+(visuals[g.id]?.logo?'<img loading="lazy" alt="" referrerpolicy="no-referrer" src="'+safe(visuals[g.id].logo.url)+'">':'')+'<span><strong>'+safe(g.name)+'</strong><br>'+safe(g.category+' · '+g.city)+'</span></button>').join('');
 })();dlg.showModal();dlg.scrollTop=0
}
function group(g){if(g.id==='voukoum')return renderVoukoum(g);leaveProfile();profilePage(g)}
function leaveProfile(){vouLife?.abort();vouMap?.remove();vouMap=null;dlg.classList.remove('profile','vk');dlg.removeAttribute('aria-labelledby')}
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
