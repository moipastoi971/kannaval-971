'use strict';
let visuals={},groups=[],watch={};
const repo='moipastoi971/kannaval-971', hub='https://github.com/'+repo;
const countEvents=n=>n+' événement'+(n>1?'s':'');
function within(e,g){
 const known=watch.groups?.[g.id];
 if(watch.base&&known&&Array.isArray(known.events)&&watch.base===data?.feedBase)return known.events.includes(e.id);
 const words=s=>String(s||'').normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const org=words(e.org);
 if(g.id==='explosion'&&org==='explosion v')return false;
 const matches=(e.groups||[]).includes(g.id);
 if(matches)return true;
 const roster=e.org==='Carnaval de Marie-Galante'&&e.title==='Bik à Carnaval';
 return [g.name,...(g.aliases||[])].some(n=>{
  const w=words(n);
  if(!w)return false;
  const has=t=>(' '+words(t)+' ').includes(' '+w+' ');
  if(org===w)return true;
  if(['waka','chire-band','lyannaj','explosion'].includes(g.id)&&/(waka chire band|lyannaj nord basse terre|explosion v)/.test(org))return false;
  return has(org)||(roster&&has(e.note))||(w.length>3&&has(e.title)&&!['explosion','waka','samba','magistral','excellence','vibration','kiss','volcan','pikan','magma','phoenix'].includes(g.id))
 });
}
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
function group(g,pick,live=false){if(!g)return;if(g.id==='voukoum')return renderVoukoum(g,pick,live);profilePage(g,pick,live)}
function leaveProfile(){groupLife?.abort();groupMap?.remove();groupMap=null;dlg.classList.remove('gp');dlg.removeAttribute('style');delete dlg.dataset.gid;vouLife?.abort();vouMap?.remove();vouMap=null;dlg.classList.remove('profile','vk');dlg.removeAttribute('aria-labelledby')}
document.addEventListener('click',ev=>{
 const g=ev.target.closest('[data-g]'), e=ev.target.closest('[data-event]');
 if(g)group(groups.find(x=>x.id===g.dataset.g));
 if(e)openEvent(data.events.find(x=>x.id===e.dataset.event))
});
async function updateFeed(next){
 const sources=['suivi.json'];
 if(location.hostname==='moipastoi971.github.io')sources.push('https://raw.githubusercontent.com/'+repo+'/main/suivi.json');
 const feeds=await Promise.all(sources.map(async url=>{
  try{
   const r=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(6000)});
   if(r.ok)return await r.json();
  }catch{}
 }));
 // Les caches de Pages et du dépôt ne sont pas invalidés en même temps.
 const stamp=x=>Math.max(Date.parse(x?.at)||0,Date.parse(x?.pdfUpdated)||0);
 for(const feed of feeds)if(feed?.at&&stamp(feed)>stamp(watch))watch=feed;
 if(!watch.at)return;
 next.events.push(...(watch.extra||[]).filter(e=>!next.events.some(x=>x.id===e.id||x.date===e.date&&x.city===e.city&&norm(x.title)===norm(e.title))));
 next.events.sort((x,y)=>(x.date+(x.time||'zz')).localeCompare(y.date+(y.time||'zz')));
 for(let e of next.events){
 if(watch.times?.[e.id]&&watch.times[e.id].replace(/^0/,'')!==e.time.replace(/^0/,'')){e.time=watch.times[e.id];e.note+=" Horaire Mediatac modifié, à confirmer auprès du groupe."}
 const decision=watch.municipal?.byEvent?.[e.id];
 if(decision?.kind==='hold'||decision?.kind==='unclear'){
  delete e.path;delete e.steps;e.note+=' Arrêté à vérifier avant le départ.';continue
 }
 if(decision?.path?.length>1&&!watch.routes?.[e.id]?.hold&&(!watch.routes?.[e.id]?.path||watch.routes[e.id].stale)){
  e.path=decision.path;e.steps=decision.steps;e.betweenJunctions=true;
  e.note+=' Tracé entre les intersections identifiées dans l’arrêté.';
  next.sources['trace'+e.id]=decision.url;e.refs.push('trace'+e.id);continue
 }
 let r=watch.routes?.[e.id];if(!r)continue;
 if(r.hold){delete e.path;delete e.steps;e.note+=' Parcours suspendu, arrêté modifié à vérifier.'}
 if(r.path&&r.url.startsWith('https://')){e.path=r.path;e.steps=r.steps;next.sources['trace'+e.id]=r.url;e.refs.push('trace'+e.id)}
 if(r.stale)e.note+=' Dernier tracé connu, source à revérifier.'
 }
 next.pdfUpdated=watch.pdfUpdated;
 next.check=watch.at
}
function watchInfo(){
 return '<h3>Veille à distance</h3>'+(watch.at?'<p>'+safe(new Date(watch.at).toLocaleString('fr-FR',{timeZone:'America/Guadeloupe'}))+' · '+watch.ok+' sur '+watch.total+' sources lisibles. Un contrôle automatique ne confirme pas chaque annonce.</p>'+watch.alerts.map(x=>link(x.url,x.title)).join(''):'Relevé distant indisponible.')+link(hub+'/actions/workflows/veille.yml','Journal des vérifications')
}
