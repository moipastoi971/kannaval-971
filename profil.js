'use strict';
let groupMap,groupLife,groupReturn;
// Tons relevés sur les emblèmes, éclaircis pour la lecture sur fond sombre.
const emblemes={
 'chenn-la':['cf2820','ff8975','d2b355'],'mas-ka-kle':['aa1d21','ffdf54','e8c63c'],
 'moun-ki-moun':['0d8141','f6e45a','ce3842'],'mangrov-la':['43822e','e2ef60','209fc1'],
 'inite-mas':['b53909','ffbd21','f71001'],'waka-chire-band':['562e64','ff9cce','a62e68'],
 'kontak':['353a8c','ffda65','c14c8f'],'guimbo-all-star':['191919','f8eb04','f8eb04'],
 'pirouli-band':['2f5271','b1dc6c','368bad'],'pikan':['4e9031','ffe83b','e01816'],
 'ti-kanno':['24553c','e6e04e','a13926'],'akiyo':['942e22','e5dc65','a64139'],
 'nukila':['6b241f','efc271','a5794d'],'sonje-sa':['3a6291','f9d362','b29239'],
 'vidim':['96364e','ffbc73','b77236'],'mas-ay':['6c402b','f2bd85','9d6c3b'],
 'kle-la':['242424','ffffff','bdbdbd'],'nasyon-a-neg-mawon':['594122','ebc780','735e30']
};
function groupPalette(g){
 const tones=emblemes[g.id];
 if(tones){
  const [base,accent,trim]=tones;
  return `--deep:color-mix(in srgb,#${base} 20%,#080709);--sea:color-mix(in srgb,#${base} 35%,#110f12);--mint:#${accent};--sand:color-mix(in srgb,#${accent} 20%,white);--trim:#${trim};--base:#${base}`;
 }
 if(g.id==='aqua-band-star')return '--deep:#19130c;--sea:#302315;--mint:#f5c557;--sand:#fff5da;--trim:#cc9131';
 const p=g.palette;
 return p&&[p.bg,p.paper,p.accent,p.heading].every(s=>/^#[0-9a-f]{6}$/i.test(s))
  ?`--deep:${p.bg};--sea:${p.paper};--mint:${p.accent};--sand:${p.heading}`:'';
}
function profilePage(g,pick,live=false){
 const wall=live&&$('#group-wall'),top=dlg.scrollTop,focus=document.activeElement,hash=location.hash;
 if(!live)groupReturn={query:$('#find')?.value||'',scroll:$('#find')?top:0};
 leaveProfile();
 groupLife=new AbortController();
 const thread='g-'+g.id, info=watch.groups?.[g.id], media=visuals[g.id]||{};
 const {logo,cover,gallery}=media,slides=[cover,...(media.photos||[])].filter(Boolean);
 const name=safe(g.name),town=safe(g.city);
 const events=data.events.filter(e=>within(e,g)).sort((a,b)=>a.date.localeCompare(b.date));
 const upcoming=events.filter(e=>(e.end||e.date)>=local()),past=events.filter(e=>(e.end||e.date)<local()).reverse();
 const first=upcoming[0],links={},refs={};
 for(const [k,url] of Object.entries(g.links||{}))(/^(Facebook|Instagram|TikTok|YouTube|Site du groupe|Programme du groupe|Apple Music)/i.test(k)?links:refs)[k]=url;
 const stamp=watch.at&&new Date(watch.at).toLocaleString('fr-FR',{timeZone:'America/Guadeloupe',dateStyle:'short',timeStyle:'short'});
 const date=e=>fmt(e.date)+(e.end?' au '+fmt(e.end):'');
 const hour=e=>safe(eventHours(e)||'Heure à confirmer');
 const place=e=>safe([e.place,data.towns[e.city]?.[0]].filter(Boolean).join(' · '));
 const credit=a=>a?link(a.source,a.credit)+(a.licence?link(a.licence,'Licence'):''):'';
 const dateCard=(e,other=false)=>`<button class="vfeature" ${other===true?'data-event':'data-pick'}="${safe(e.id)}"><span class="vday"><strong>${e.date.slice(-2)}</strong>${new Date(e.date+'T12:00Z').toLocaleString('fr',{month:'short'})}</span><span><span class="vtag">${safe(e.type)} · ${hour(e)}</span><b>${safe(e.title)}</b><small>${place(e)}</small></span><i>→</i></button>`;
 const linksNews=visit(watch.news?.[g.id]);
 const changed=(info?.changed||[]).filter(x=>x.url?.startsWith('https://')).map(x=>link(x.url,x.title)).join('');
 const seed=Array.from(g.id).reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,1);
 dlg.classList.add('profile','vk','gp');dlg.dataset.gid=g.id;
 dlg.setAttribute('aria-labelledby','v-title');
 dlg.style.cssText=groupPalette(g);
 const nearby=data.events.filter(e=>!events.includes(e)&&norm(data.towns[e.city]?.[0]||'')===norm(g.city)&&(e.end||e.date)>=local()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
 const press=pressLinks(g);

 const creditText=g.id==='aqua-band-star'?'Or des costumes du dimanche gras 2024 · RCI.':emblemes[g.id]?'Couleurs inspirées de l’emblème du groupe.':g.palette?.source==='visuel'?'Palette inspirée du visuel du groupe.':'Palette éditoriale de Kannaval 971.';
 const menu=[['actus','Actus'],['route','Parcours'],['agenda','Agenda'],['portrait','Portrait'],...(g.songs?.length?[['culture','Chants']]:[]),['mur','Photos']];
 panel.innerHTML=`<div class="vbar"><button id="vback" aria-label="Retour aux groupes"><span>←</span> Groupes</button><div>${menu.map(([id,t])=>`<button data-j="${id}">${t}</button>`).join('')}</div></div>
 <div class="vshell reportage"><div class="vhero" id="v-actus">
 <div class="vphoto mot${seed%4}" style="--angle:${seed%130}deg;--step:${16+seed%22}px">
 <div class="gposter" aria-hidden="true"></div>
 ${slides.length?'<img referrerpolicy="no-referrer" fetchpriority="high" alt="">':''}</div>
 <div class="vbrand"><div class="vid">${logo?`<img class="vemblem" referrerpolicy="no-referrer" src="${safe(logo.url)}" alt="Logo de ${name}">`:''}
 <div class="vsub">Carnaval 2027 · ${town}</div></div><h1 id="v-title">${name}</h1>
 <div class="vintro">${first?`<div class="vcap">${safe(first.type)} · ${date(first)}</div><h2>${safe(first.title)}</h2>
 <div class="vtimes"><div>${first.window?'Créneau autorisé':first.type==='Déboulé'?'Départ annoncé':'Horaire'}<b>${hour(first)}</b></div></div>
 <p>${place(first)}</p><div class="vactions"><button class="vact" data-pick="${safe(first.id)}">${available(first)?'Voir le parcours':first.point?'Voir la carte':'Voir le secteur'}</button><button data-event="${safe(first.id)}">Détails et photos</button></div>
 <small>${first.window?'Départ à confirmer. ':''}${!available(first)&&['Déboulé','Parade'].includes(first.type)?'Rues de passage à confirmer. ':''}Heure de Guadeloupe.</small>`:
 `<div class="vcap">Prochaine sortie</div><h2>Date à confirmer</h2><div class="vactions"><button class="vact" data-j="${nearby.length?'agenda':'portrait'}">${nearby.length?'Sorties à '+town:'Découvrir le groupe'}</button><button data-j="mur">Publier une photo</button></div>`}</div></div>
 ${slides.length?`<div class="vgallery"><span class="gcredit"></span>${slides.length>1?'<button aria-label="Photo précédente">‹</button><span class="gnum" aria-live="polite"></span><button aria-label="Photo suivante">›</button>':''}</div>`:''}</div>
 ${upcoming.length||press||linksNews||changed?`<div id="v-annonces" class="vblock"><div class="vcap">Carnaval 2027</div><h2>Les actus de ${name}</h2>
 ${upcoming.length?`${slides.length?`<p class="vcredit">Photos d’archives</p>`:''}<div class="vnews">${upcoming.slice(0,3).map((e,i)=>`<div>${slides[i]?`<img loading="lazy" src="${safe(slides[i].url)}" alt="" referrerpolicy="no-referrer" onerror="this.hidden=true">`:''}<div class="vcap">${date(e)} · ${hour(e)}</div><h3>${safe(e.title)}</h3><p>${[place(e),safe(e.theme),safe(e.note)].filter(Boolean).join(' · ')}</p><button class="vact" data-pick="${safe(e.id)}">${available(e)?'Voir le parcours':'Situer le rendez-vous'} →</button></div>`).join('')}</div>`:''}
 ${press}${linksNews?`<div class="gnet">${linksNews}</div>`:''}${changed?`<details><summary>Pages modifiées à vérifier</summary>${changed}</details>`:''}</div>`:''}
 ${events.length?`<div id="v-route" class="vblock"><div class="vcap">Heures de Guadeloupe</div><div class="vhead"><h2>Parcours et rendez-vous</h2>
 ${events.length?`<select aria-label="Choisir la sortie" id="vselect">${events.map(e=>`<option value="${safe(e.id)}">${date(e)}${e.time?" · "+hour(e):""}</option>`).join('')}</select>`:''}</div>
 <div class="vsplit"><div id="vinfo" aria-live="polite"></div><div id="vmap" aria-label="Carte du rendez-vous"></div></div></div>`:''}
 <div id="v-agenda" class="vblock">${events.length?`<div class="vcap">${countEvents(events.length)}</div><h2>Agenda de ${name}</h2>`:'<h2 id="v-route">Agenda et parcours</h2>'}
 ${upcoming.length?`<div class="vlead">${upcoming.map(e=>dateCard(e)).join('')}</div>`:events.length?'<p>Aucune prochaine date confirmée.</p>':'<p>Les horaires et le parcours seront affichés ici dès leur confirmation.</p>'}
 ${past.length?`<details><summary>Sorties passées (${past.length})</summary><div class="vlead">${past.map(e=>dateCard(e)).join('')}</div></details>`:''}
 ${!first&&nearby.length?`<h3>Autres sorties à ${town}</h3><small>La participation de ${name} n’est pas annoncée.</small><div class="vlead">${nearby.map(e=>dateCard(e,true)).join('')}</div>`:''}</div>
 <div id="v-portrait" class="vblock"><div class="vcap">Portrait · ${town}</div><h2>${name}</h2><p>${safe(g.description)}</p>
 ${g.id==='aqua-band-star'?'<p>Le dimanche gras 2024, à Pointe-à-Pitre, les costumes dorés d’Aqua Band Star ont illuminé le défilé.</p>':''}
 <div class="gnet">${gallery?link(gallery.url,gallery.title):''}${visit(links)}<button id="copygroup">Partager ↗</button></div></div>
 ${g.songs?.length?`<div class="vblock" id="v-culture"><h2>Chants et enregistrements</h2><ul>${g.songs.map(t=>`<li>${safe(t)}</li>`).join('')}</ul>${visit(Object.fromEntries(Object.entries(links).filter(([k])=>/Apple Music|YouTube/.test(k))))}</div>`:''}
 <div id="v-mur" class="vblock"><div class="vcap">Avec ${name}</div><h2>Vos photos et commentaires</h2><div id="group-wall"></div></div>
 <div class="vblock vcredits"><details><summary>Sources et crédits</summary><p>${creditText} ${logo?'':'Logo non vérifié.'}</p><p>Veille toutes les 4 h${stamp?' · Dernier passage le '+stamp:''}${info?' · '+info.ok+' / '+info.total+' sources consultables':''}. ${!info||info.direct?'':'Aucune source directe suivie lors de ce relevé.'}</p>${credit(logo)}${slides.map(credit).join('')}${visit(refs)}</details></div></div>`;
 const badge=$('.vemblem');
 if(badge){badge.onload=()=>badge.style.visibility='visible';badge.onerror=()=>badge.hidden=true;if(badge.naturalWidth)badge.onload()}
 const img=$('.vphoto img');
 if(img){
  let index=0;
  function showImage(i,tries=0){
   const item=slides[i];index=i;
   img.onerror=()=>{if(!img.isConnected)return;if(tries+1<slides.length)showImage((i+1)%slides.length,tries+1);else{img.hidden=true;$('.gcredit').textContent='Photo indisponible'}};
   img.hidden=false;img.classList.toggle('banner',item.type==='Bannière');img.alt=item.alt||((item.type||'Photo')+' · '+g.name);
   img.src=item.url;$('.gcredit').innerHTML=link(item.source,item.credit);
   if($('.gnum'))$('.gnum').textContent=(i+1)+' / '+slides.length;
  }
  showImage(0);
  $('.vgallery').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>showImage((index+(i?1:-1)+slides.length)%slides.length));
 }
 $('#vback').onclick=()=>{
  const origin=groupReturn;directory();const input=$('#find');input.value=origin.query;input.dispatchEvent(new Event('input'));
  dlg.scrollTop=origin.scroll;panel.querySelector('[data-g="'+g.id+'"]')?.focus({preventScroll:true});
 };
 $('#copygroup').onclick=async ev=>{
  const btn=ev.currentTarget,url=location.href;
  try{if(navigator.share)await navigator.share({title:g.name,url});else{await navigator.clipboard.writeText(url);btn.textContent='Lien copié'}}
  catch(err){if(err.name!=='AbortError')window.prompt('Lien à copier',url)}
 };
 const jump=id=>{const el=$('#v-'+(id==='route'&&!events.length?'agenda':id));el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start'})};
 dlg.showModal();dlg.scrollTop=0;history.replaceState(null,'','#'+thread);
 function selectEvent(e,scroll){
  $('#vselect').value=e.id;
  const r=watch.routes?.[e.id];
  if(scroll)history.replaceState(null,'','#'+thread+'/'+e.id);
  $('#vinfo').innerHTML=`<div class="vcap">${date(e)} · ${safe(e.type)}${past.includes(e)?' · Archive':''}</div><h3>${safe(e.title)}</h3>
  ${safe(e.theme)}<div class="vtimes"><div>${e.window?'Créneau autorisé':'Horaire'}<b>${hour(e)}</b></div></div><strong>${place(e)}</strong><p>${safe(e.note)}</p>
  ${e.steps?.length?`<ol>${e.steps.map(s=>`<li>${safe(s)}</li>`).join('')}</ol>`:''}
  ${e.decree?`<div class="mnotice">${safe(municipalLabel(e))} · ${link(e.decree.url,'Lire l’arrêté')}<div id="vstreets"></div></div>`:''}
  <p>${hasStreets(e)?'Carte reconstituée à partir des rues identifiées.':e.path?'Tracé indicatif · vérifier les arrêtés en vigueur.':e.point?'Lieu du concert · repère indicatif.':e.type==='Déboulé'||e.type==='Parade'?'Carte centrée sur la commune. Aucun tracé rue par rue confirmé.':'Carte centrée sur la commune. Le lieu précis n’est pas cartographié.'}</p>
  ${e.place?link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([e.place,data.towns[e.city][0],'Guadeloupe'].join(', ')),'Chercher le lieu'):''}
  ${/^\d{1,2}h(\d{2})?$/.test(e.time)?'<button id="vcal">＋ Calendrier</button>':''}<button data-event="${safe(e.id)}">Détails et photos</button>
  ${r?.url?link(r.url,'Source du tracé'):''}`;
  if($('#vcal'))$('#vcal').onclick=()=>vouICS(e,g);
  if(groupMap)groupMap.remove();
  groupMap=L.map('vmap',{scrollWheelZoom:false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(groupMap);
  if(hasStreets(e))drawMunicipal(groupMap,L.layerGroup().addTo(groupMap),e.decree,e.point);
  else if(e.path){
   const path=L.polyline(e.path,{weight:6,color:'#ad1843'}).addTo(groupMap);
   groupMap.fitBounds(path.getBounds(),{padding:[25,25],animate:false});
   L.marker(e.path[0],{icon:L.divIcon({className:'vdot',iconSize:[22,22]})}).addTo(groupMap).bindTooltip('Départ',{permanent:true,direction:'top'});
  }else if(e.point){
   groupMap.setView(e.point,16,{animate:false});
   L.marker(e.point,{icon:L.divIcon({className:'vdot',iconSize:[22,22]})}).addTo(groupMap).bindTooltip(safe(e.place.split(',')[0]),{permanent:true,direction:'top'});
  }else groupMap.setView(data.towns[e.city].slice(1),13,{animate:false});
  if(scroll&&document.activeElement!==$('#vselect'))jump('route');
 }
 panel.addEventListener('click',ev=>{
  const btn=ev.target.closest('button');if(!btn)return;
  if(btn.dataset.j)jump(btn.dataset.j);
  if(btn.dataset.pick)selectEvent(events.find(e=>e.id===btn.dataset.pick),true);
 },{signal:groupLife.signal});
 if(events.length){
  $('#vselect').onchange=ev=>selectEvent(events.find(e=>e.id===ev.target.value),true);
  const chosen=events.find(e=>e.id===pick);
  selectEvent(chosen||first||past[0],!!chosen&&!live);
 }
 if(wall){
  $('#group-wall').replaceWith(wall);if(wall.contains(focus))focus.focus({preventScroll:true});
  history.replaceState(null,'',hash);dlg.scrollTop=top;
 }else mountWall($('#group-wall'),thread);
}

function pressLinks(g){
 const news=(watch.press?.[g.id]||[]).filter(n=>n.url?.startsWith('https://'));
 return news.length?'<div class="gpress"><h3>Dans la presse</h3>'+news.map(n=>'<div><small>'+safe(n.date)+'</small> '+link(n.url,n.title)+'</div>').join('')+'</div>':'';
}
