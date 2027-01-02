'use strict';
let visuals={},baseVisuals={},groups=[],watch={};
// Même fusion au démarrage et lors des mises à jour d'une fiche déjà ouverte.
function mergeVisuals(){
 const next={...baseVisuals};
 for(const [id,extra] of Object.entries(watch.media?.items||{})){
  if(!/^[a-z0-9-]+$/.test(id))continue;
  const item={...(baseVisuals[id]||{})};
  const valid=x=>x?.url?.startsWith('https://')&&x.source?.startsWith('https://');
  if(!item.logo&&valid(extra.logo))item.logo=extra.logo;
  const known=new Set([item.cover,...(item.photos||[])].filter(Boolean).map(x=>x.url));
  for(const image of extra.photos||[]){
   if(!valid(image)||known.has(image.url))continue;
   known.add(image.url);
   if(!item.cover)item.cover=image;
   else item.photos=[...(item.photos||[]),image];
  }
  next[id]=item;
 }
 visuals=next;
}
const repo='moipastoi971/kannaval-971', hub='https://github.com/'+repo;
const countEvents=n=>n+' événement'+(n>1?'s':'');
function within(e,g){
 if(e.groups?.includes(g.id))return true;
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
document.addEventListener('load',e=>{if(e.target.matches?.('.group img'))e.target.classList.add('loaded')},true);
document.addEventListener('error',e=>{if(e.target.matches?.('.group img,.pf-badge,.pf-cover'))e.target.hidden=true},true);
function directory(){
 navigateTo('#groupes');
 leaveProfile();
 // Une vignette chargée tardivement ne doit pas déplacer la liste au retour.
 dlg.style.overflowAnchor='none';
 panel.innerHTML='<span class="label">Carnaval de Guadeloupe</span><h2>Les groupes</h2><div class="directory-guide">'+familyButton()+'</div><input id="find" type="search" placeholder="Nom, commune, rythme…" aria-label="Rechercher un groupe"><div id="results"></div>';
 const find=$('#find');
 (find.oninput=()=>{
 const query=norm(find.value);
 let list=groups.filter(g=>{
  const family=familyOf(g);
  return norm([g.name,g.city,g.description,...(g.aliases||[]),g.category,family?.[1],family?.[4]].join(' ')).includes(query);
 });
 $('#results').innerHTML='<p>'+list.length+' fiche'+(list.length>1?'s':'')+' · Répertoire historique et actuel. La présence dans cet annuaire ne confirme pas une participation en 2027.'+'</p>'+list.map(g=>'<button class="group" data-g="'+safe(g.id)+'">'+((visuals[g.id]?.logo||visuals[g.id]?.avatar)?'<img loading="lazy" alt="" referrerpolicy="no-referrer" src="'+safe((visuals[g.id].logo||visuals[g.id].avatar).url)+'">':'')+'<span><strong>'+safe(g.name)+'</strong><br>'+safe(g.category+' · '+g.city)+'</span></button>').join('');
 })();dlg.showModal();dlg.scrollTop=0
}
function group(g,pick,live=false){
 if(!g)return;
 if(!live)navigateTo('#g-'+g.id+(pick?'/'+pick:''));
 if(g.id==='voukoum')return renderVoukoum(g,pick,live);
 profilePage(g,pick,live);
}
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
 mergeVisuals();
 next.events.push(...(watch.extra||[]).filter(e=>!next.events.some(x=>x.id===e.id||x.date===e.date&&x.city===e.city&&norm(x.title)===norm(e.title))));
 for(const doc of Object.values(watch.municipal?.byEvent||{})){
  if(doc.event&&!next.events.some(e=>e.id===doc.id||e.date===doc.event.date&&e.city===doc.event.city&&e.org===doc.event.org)){
   next.events.push({...doc.event,refs:[...doc.event.refs]});
  }
 }
 next.events.sort((x,y)=>(x.date+(x.time||'zz')).localeCompare(y.date+(y.time||'zz')));
 for(let e of next.events){
 if(watch.times?.[e.id]&&watch.times[e.id].replace(/^0/,'')!==e.time.replace(/^0/,'')){e.time=watch.times[e.id];e.note+=" Horaire Mediatac modifié, à confirmer auprès du groupe."}
 const decision=watch.municipal?.byEvent?.[e.id];
 if(decision){
  e.decree=decision;
  next.sources['trace'+e.id]=decision.url;
  if(!e.refs.includes('trace'+e.id))e.refs.push('trace'+e.id);
 }
 if(decision?.kind==='hold'||decision?.kind==='unclear'){
  delete e.path;delete e.steps;e.note+=' Arrêté à vérifier avant le départ.';continue
 }
 if(!e.path&&decision?.path?.length>1&&!watch.routes?.[e.id]?.hold&&(!watch.routes?.[e.id]?.path||watch.routes[e.id].stale)){
  e.path=decision.path;e.steps=decision.steps;e.betweenJunctions=true;
  e.note+=' Tracé entre les intersections identifiées dans l’arrêté.';
  continue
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
 const m=watch.media;
 const summary=m?.at?'<h3>Logos et photos</h3><p>'+ (m.stale?'Dernier contrôle indisponible. ':'')+'Relevé du '+safe(new Date(m.at).toLocaleString('fr-FR',{timeZone:'America/Guadeloupe'}))+' · '+Number(m.groups)+' groupes suivis · '+Number(m.pages)+' pages examinées · '+Number(m.added)+' ajout(s). '+Number(m.unavailable)+' ressource(s) inaccessible(s).</p>':'';
 return coverage()+summary+'<h3>Veille à distance</h3>'+(watch.at?'<p>'+safe(new Date(watch.at).toLocaleString('fr-FR',{timeZone:'America/Guadeloupe'}))+' · '+watch.ok+' sur '+watch.total+' sources lisibles. Un contrôle automatique ne confirme pas chaque annonce.</p>'+watch.alerts.map(x=>link(x.url,x.title)).join(''):'Relevé distant indisponible.')+link(hub+'/actions/workflows/veille.yml','Journal des vérifications')
}

function drawMunicipal(map,layer,doc,pin){
 const ordered=doc.kind==='ordered',here=map.getContainer();
 const navigate=pt=>'https://www.google.com/maps/dir/?api=1&destination='+pt.join(',');
  if(doc&&(doc.lines?.length||doc.crossings?.length)){
   const bounds=L.latLngBounds([]), list=here.id==='vmap'?$('#vstreets'):null;
   const group=document.createElement('details');
   group.open=ordered;
   group.innerHTML=`<summary>${ordered?'Carrefours du parcours':'Voir les rues possibles'}</summary>`;
   if(list)list.append(group);
   function control(name,fn){
    const button=document.createElement('button');button.textContent=name;
    button.onclick=()=>{here.scrollIntoView({block:'center'});fn()};group.append(button);
   }
   for(const road of doc.lines||[]){
    const style=ordered?{color:'#ac1749',weight:6}:{color:'#674291',weight:4,dashArray:'6 7'};
    const line=L.polyline(road.parts,style).addTo(layer);
    bounds.extend(line.getBounds());
    line.bindPopup(safe(road.name)+(ordered?' · Tronçon identifié':' · Passage non garanti'));
    if(!ordered)control(road.name,()=>{map.fitBounds(line.getBounds(),{maxZoom:17});line.openPopup()});
   }
   const points=new Map();
   for(const {name,pt} of doc.crossings||[]){
    const key=pt.join(',');
    if(points.has(key))points.get(key).repeat=true;
    else points.set(key,{name,pt});
   }
   Array.from(points.values()).forEach(({name,pt,repeat},i)=>{
    if(repeat)name+=' · aller et retour';
    const label=(i+1)+' · '+name;
    bounds.extend(pt);
    const marker=L.marker(pt,{title:label,icon:L.divIcon({className:'vnumber vjct',html:String(i+1),iconSize:[21,21]})}).addTo(layer);
    marker.bindPopup(`<strong>${safe(label)}</strong><br>${link(navigate(pt),'Rejoindre ce carrefour')}`);
    control(label,()=>{map.setView(pt,17,{animate:false});marker.openPopup()});
   });
   if(pin&&!ordered)bounds.extend(pin);
   const full=()=>{map.closePopup();map.fitBounds(bounds,{padding:[22,22],maxZoom:17,animate:false})};
   if(pin)control('Rassemblement',()=>map.setView(pin,17,{animate:false}));
   control('Vue d’ensemble',full);full();
  }

}
function hasStreets(e){
 return !watch.routes?.[e.id]?.hold&&(!e.path||e.betweenJunctions)&&!!(e.decree?.lines?.length||e.decree?.crossings?.length);
}
function available(e){return !!e.path||hasStreets(e)}
function municipalLabel(e){
 if(!e.decree)return '';
 if(e.path&&!e.betweenJunctions)return 'Parcours publié';
 return ({possible:'Pointillés · voies possibles, passage non garanti',ordered:'Tronçons et carrefours identifiés dans l’ordre du défilé',unmapped:'Rues non localisées avec certitude',unclear:'Itinéraire à recouper',no_order:'Parcours non précisé',hold:'Sortie à revérifier'})[e.decree.kind]||'Arrêté municipal';
}
function coverage(){
 const towns=Object.values(watch.municipal?.towns||{}).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
 if(!towns.length)return '';
 const online=towns.filter(t=>t.status==='ok'||t.status==='partial').length;
 const count=towns.reduce((sum,t)=>sum+t.read,0);
 const matched=towns.reduce((sum,t)=>sum+t.matched,0);
 return `<section class="mwatch"><span class="label">Arrêtés municipaux · Guadeloupe</span>
 <h2>${online} communes sur ${towns.length}</h2><p>Au moins une page municipale accessible. ${count} PDF lus, ${matched} sorties associées. Vérification programmée toutes les 15 minutes. Un site accessible peut ne publier aucun arrêté.</p>
 <details><summary>Voir les ${towns.length} communes</summary>
 ${towns.map(t=>`<div><strong>${safe(t.name)}</strong><span>${t.status==='offline'?'Accès indisponible':t.status==='missing'?'Aucune source municipale trouvée':(t.register?'Rubrique des actes':'Pages municipales')+(t.status==='partial'?' · accès partiel':'')+' · '+t.read+' PDF lus · '+t.matched+' sorties associées'}</span>${t.urls.map((u,i)=>link(u,'Source '+(i+1))).join(' ')}</div>`).join('')}</details></section>`
}
