'use strict';
let groupMap,groupLife,groupReturn;
function groupHeading(g,logo,menu){
 return `<div class="vbar"><button id="vback" aria-label="Retour aux groupes">←</button><b>Kannaval <em>971</em></b></div>
 <div class="identity">${groupMark(g,logo)}<div><h1 id="v-title">${safe(g.name)}</h1><span>${g.id==='voukoum'?'Bas-du-Bourg · Basse-Terre':safe(g.city)}</span>${familyButton(g)}</div></div>
 <nav class="tabs" aria-label="Rubriques du groupe">${menu.map(([id,t])=>`<button data-j="${id}">${t}</button>`).join('')}</nav>
 <div class="vshell reportage"><div class="vhero" id="v-actus"><div class="mosaic" hidden></div><div class="vintro">`;
}
function nextDate(e,label,hour,locationText){
 const day=new Date(e.date+'T12:00Z'),time=hour.replace(/(\d)h(\d{2})?/g,(_,n,m)=>n+' h'+(m&&m!=='00'?' '+m:''));
 const meet=e.note?.match(/Rassemblement (?:dès|à) (\d+ h(?: \d+)?|midi)( à confirmer)?/)?.slice(1).join('');
 return `<div class="datehead"><time datetime="${e.date}">${e.date.slice(-2)}<span>${day.toLocaleDateString('fr',{month:'short'})}</span></time><div><div class="vcap">${safe(day.toLocaleDateString('fr',{weekday:'long'}))} · ${safe(label)}${e.end?' · au '+fmt(e.end):''}</div><h2>${safe(e.title)}</h2></div></div>
 <div class="mainhour"><b>${safe(time)}</b><div>${e.window?'Créneau autorisé':e.type==='Déboulé'&&e.time?'Départ annoncé':'Horaire'}${meet?`<span>Rassemblement à ${safe(meet)}</span>`:''}</div></div>
 <div class="where"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/></svg><div>${locationText}</div></div>`;
}
function following(events,current,images,key){
 const dates=events.filter(e=>e!==current&&e.date>=current.date).slice(0,2);
 if(!dates.length)return '';
 return `<section class="following"><h3>À suivre</h3><div>${dates.map((e,i)=>`<button data-${key}="${safe(e.id)}">${images[i]?`<img loading="lazy" src="${safe(images[i])}" alt="" referrerpolicy="no-referrer" onerror="this.hidden=true">`:''}<span><small>${fmt(e.date)} · ${safe(eventHours(e)||'Heure à préciser')}</small>${safe(e.title)}</span><i>›</i></button>`).join('')}</div></section>`;
}
function mountMosaic(items,start=0){
 const box=$('.mosaic'),badge=$('.vemblem');
 if(badge){
  const show=()=>{badge.parentElement.hidden=!badge.naturalWidth;badge.style.visibility='visible'};
  badge.onload=badge.onerror=show;if(badge.complete)show();
 }
 const tabs=$('.tabs');
 const highlight=id=>tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',b.dataset.j===id?'location':'false'));
 highlight('actus');
 tabs.parentElement.addEventListener('focusin',ev=>{
  const section=ev.target.closest('.vblock,.vhero');
  if(section?.id)highlight(section.id==='v-annonces'?'actus':section.id.slice(2));
 },{signal:(dlg.classList.contains('gp')?groupLife:vouLife).signal});
 if(!items.length)return;
 let index=start;
 box.innerHTML='<div class="tiles"></div><div class="vgallery"><button aria-label="Photo précédente">‹</button><span class="gnum" aria-live="polite"></span><button aria-label="Photo suivante">›</button></div><div class="gcredit"></div>';
 const [prev,next]=box.querySelectorAll('.vgallery button'),tiles=box.firstElementChild;
 function draw(n){
  box.hidden=!items.length;if(!items.length)return;
  index=(n+items.length)%items.length;
  const active=items[index];
  box.querySelector('.vgallery').hidden=items.length<2;
  box.querySelector('.gnum').textContent=(index+1)+' / '+items.length;
  box.querySelector('.gcredit').innerHTML=active.source?link(active.source,active.credit):'';
  tiles.replaceChildren();
  for(let j=0;j<Math.min(3,items.length);j++){
   const k=(index+j)%items.length,item=items[k],img=new Image();
   img.alt=item.alt||'Photo du groupe';img.referrerPolicy='no-referrer';
   img.onerror=()=>{if(!img.isConnected)return;items.splice(k,1);draw(Math.max(0,items.indexOf(active)))};
   if(j){const btn=document.createElement('button');btn.setAttribute('aria-label','Afficher la photo '+(k+1));btn.onclick=()=>{draw(k);next.focus({preventScroll:true})};btn.append(img);tiles.append(btn)}
   else tiles.append(img);
   img.src=item.url;
  }
 }
 prev.onclick=()=>draw(index-1);next.onclick=()=>draw(index+1);draw(start);
}
function profilePage(g,pick,live=false){
 const wall=live&&$('#group-wall'),top=dlg.scrollTop,focus=document.activeElement,hash=location.hash;
 if(!live)groupReturn={query:$('#find')?.value||'',scroll:$('#find')?top:0};
 leaveProfile();
 groupLife=new AbortController();
 const thread='g-'+g.id, info=watch.groups?.[g.id], media=visuals[g.id]||{};
 const {logo,avatar,cover,gallery}=media,assets=[cover,...(media.photos||[])].filter(Boolean);
 const slides=assets.filter(x=>x.type!=='Bannière'),banners=assets.filter(x=>x.type==='Bannière');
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
 dlg.classList.add('profile','vk','gp');dlg.dataset.gid=g.id;
 dlg.setAttribute('aria-labelledby','v-title');
 const nearby=data.events.filter(e=>!events.includes(e)&&norm(data.towns[e.city]?.[0]||'')===norm(g.city)&&(e.end||e.date)>=local()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
 const press=pressLinks(g);

 const menu=[['actus','Actus'],['route','Parcours'],['agenda','Agenda'],['portrait','Portrait'],...(g.songs?.length?[['culture','Chants']]:[]),['mur','Photos']];
 panel.innerHTML=`${groupHeading(g,logo||avatar,menu)}${first?`${nextDate(first,first.type,eventHours(first)||'À préciser',place(first))}<div class="vactions"><button class="vact" data-pick="${safe(first.id)}">${available(first)?'Voir le parcours':first.point?'Voir la carte':'Voir le secteur'}</button><button data-event="${safe(first.id)}">Détails et photos</button></div>
 <small>${first.window?'Départ à confirmer. ':''}${!available(first)&&['Déboulé','Parade'].includes(first.type)?'Rues de passage à confirmer. ':''}Heure de Guadeloupe.</small>`:
 `<div class="vcap">Prochaine sortie</div><h2>Date à confirmer</h2><div class="vactions"><button class="vact" data-j="${nearby.length?'agenda':'portrait'}">${nearby.length?'Sorties à '+town:'Découvrir le groupe'}</button><button data-j="mur">Publier une photo</button></div>`}</div></div>
 ${first?following(upcoming,first,slides.map(x=>x.url),'pick'):''}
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
 <div id="v-portrait" class="vblock"><div class="vcap">Portrait · ${town}</div><h2>${name}</h2>${banners.map(x=>`<img class="group-banner" loading="lazy" referrerpolicy="no-referrer" src="${safe(x.url)}" alt="Bannière de ${name}" onerror="this.hidden=true">`).join('')}<p>${safe(g.description)}</p>
 ${g.id==='aqua-band-star'?'<p>Le dimanche gras 2024, à Pointe-à-Pitre, les costumes dorés d’Aqua Band Star ont illuminé le défilé.</p>':''}
 <div class="gnet">${gallery?link(gallery.url,gallery.title):''}${visit(links)}<button id="copygroup">Partager ↗</button></div></div>
 ${g.songs?.length?`<div class="vblock" id="v-culture"><h2>Chants et enregistrements</h2><ul>${g.songs.map(t=>`<li>${safe(t)}</li>`).join('')}</ul>${visit(Object.fromEntries(Object.entries(links).filter(([k])=>/Apple Music|YouTube/.test(k))))}</div>`:''}
 <div id="v-mur" class="vblock"><div class="vcap">Avec ${name}</div><h2>Vos photos et commentaires</h2><div id="group-wall"></div></div>
 <div class="vblock vcredits"><details><summary>Sources et crédits</summary><p>${logo?'':'Logo non vérifié.'}</p><p>Veille toutes les 4 h${stamp?' · Dernier passage le '+stamp:''}${info?' · '+info.ok+' / '+info.total+' sources consultables':''}. ${!info||info.direct?'':'Aucune source directe suivie lors de ce relevé.'}</p>${credit(logo||avatar)}${assets.map(credit).join('')}${visit(refs)}</details></div></div>`;
 mountMosaic(slides);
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

// The labels match the editorial categories in groupes.json.
const carnivalGuide = [
 ['Groupe à po','Gwoup a po · Animal-hide drums',
  '« Po » veut dire « peau » en créole. Écoutez les tambours tendus de peau animale. Souvent, un chanteur lance une phrase et le groupe lui répond en marchant.',
  'In Guadeloupean Creole, po means skin. Listen for drums with animal-hide heads. A lead singer often calls out a line and the marching group answers.',
  'groupe à peau groupes à peau groupes à po tambour à peau gwoup a po'],
 ['Groupe à caisses claires','Snare drum band',
  'La caisse claire est un tambour au son vif et sec. Les fils métalliques sous le tambour vibrent à chaque frappe. Repérez les roulements rapides, souvent accompagnés de cuivres et de chorégraphies.',
  'A snare drum gets its sharp, rattling sound from wires stretched across the bottom drumhead. Listen for quick drum rolls, often paired with brass and choreographed dancing.',
  'caisse claire groupe à caisse claire groupes à caisses claires snare drums'],
 ['Groupe à synthés','Synthesizer band',
  'Le synthé est un clavier électronique. Repérez le véhicule qui transporte la sono. Il diffuse les mélodies amplifiées pendant que les percussions donnent le pas.',
  'A synthesizer is an electronic keyboard. Look for the vehicle carrying the sound system. It amplifies the melodies while percussionists set the pace.',
  'clavier groupes à synthés synthétiseur keyboard'],
 ['Groupe à mas','Mas · Masquerade group',
  'Dans le mas, le costume, le masque et la façon de bouger donnent vie à un personnage. Au Moule, Mas Moul Massif mêle caisses claires, tambours en baril, chachas et conques.',
  'In mas, costumes, masks and movement bring a character to life. In Le Moule, Mas Moul Massif combines snare drums, barrel drums, shakers and conch shells.',
  'groupes à mas'],
 ['Ti mas','Ti mas · Youth masquerade',
  'Ces formations, souvent composées de jeunes, jouent avec des masques inattendus ou humoristiques. « Ti mas » ne désigne pas seulement un défilé pour enfants.',
  'Often led by young people, these groups play with surprising or humorous masks. Ti mas does not simply mean a children’s parade.',
  'ti mass'],
 ['Déboulé collectif','Déboulé · Street procession',
  'Un déboulé, c’est une sortie en musique dans les rues. Lors d’un déboulé collectif, plusieurs groupes ou participants se retrouvent pour avancer ensemble.',
  'A déboulé is a musical procession through the streets. In a joint déboulé, different groups or participants march together.',''],
 ['Collectif','Network of groups',
  'Plusieurs groupes se réunissent pour organiser des sorties ou publier un programme commun. Chacun garde son identité musicale.',
  'Several groups work together to organise events or publish a shared calendar. Each keeps its own musical identity.','']
];
function familyOf(g){return carnivalGuide.find(row=>row[0]===g.category)}
function familyButton(g){
 const family=g&&familyOf(g);
 return `<button type="button" class="family-help" data-family="${family?family[0]:''}" aria-haspopup="dialog"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="8.5"/><path d="M10 9v6M10 5v2"/></svg>${family?family[0]:g?'Les familles du carnaval':'Comprendre les groupes'}<small>FR/EN</small></button>`
}
function groupMark(g,image){
 if(!image)return '';
 const name=(image===visuals[g.id]?.avatar?'Photo de profil':'Logo')+' de '+g.name;
 return `<button type="button" class="mark-zoom" data-emblem="${safe(g.id)}" aria-haspopup="dialog" aria-label="Agrandir · ${safe(name)}"><img class="vemblem" referrerpolicy="no-referrer" src="${safe(image.url)}" alt="${safe(name)}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M7 10h6M10 7v6"/></svg></button>`
}
function openGuide(trigger){
 const popup=document.createElement('dialog');
 popup.className='carnival-guide';
 popup.setAttribute('aria-labelledby','guide-heading');
 const id=trigger.dataset.emblem;
 const family=trigger.dataset.family;
 const item=id&&visuals[id];
 const mark=item&&(item.logo||item.avatar);
 const head=mark?groups.find(g=>g.id===id).name:'Les clés du carnaval';
 const rowHtml=([fr,en,desc,translation])=>`<section><h3>${fr}</h3><p>${desc}</p><div lang="en"><strong>${en}</strong><p>${translation}</p></div></section>`;
 const choices=family?[...carnivalGuide].sort((a,b)=>Number(b[0]===family)-Number(a[0]===family)):carnivalGuide;
 popup.innerHTML=`<header><div><small>${mark?(item.logo?'Logo':'Photo de profil'):'FR / EN · Carnival guide'}</small><h2 id="guide-heading">${safe(head)}</h2></div><button type="button" autofocus aria-label="Fermer · Close">×</button></header>
 ${mark?`<div class="big-mark"><img src="${safe(mark.url)}" alt="${safe(head)}" referrerpolicy="no-referrer"><p>${link(mark.source,mark.credit||'Source')}</p></div>`:
 choices.map(rowHtml).join('')+`<footer>Pour aller plus loin · Further reading<br>${link('https://www.lenordguadeloupe.com/blog/top-depart-pour-le-carnaval-de-guadeloupe/','Nord Grande-Terre')} ${link('https://villetroisrivieres.fr/histoire-et-origines-du-carnaval-en-guadeloupe/','Ville de Trois-Rivières')}</footer>`}`;
 document.body.append(popup);
 popup.querySelector('button').onclick=()=>popup.close();
 popup.onclick=e=>{if(e.target===popup)popup.close()};
 popup.onclose=()=>{popup.remove();if(trigger.isConnected)trigger.focus({preventScroll:true})};
 popup.showModal();
}
document.addEventListener('click',e=>{
 const trigger=e.target.closest('[data-family],[data-emblem]');
 if(trigger)openGuide(trigger)
});
