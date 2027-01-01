'use strict';
let vouMap,vouLife;
function renderVoukoum(g,pick,live=false){
 const wall=live&&$('#group-wall'),top=dlg.scrollTop,focus=document.activeElement,hash=location.hash;
 const prevMonth=live&&$('#vfilters [aria-pressed=true]')?.dataset.month;
 leaveProfile();vouLife=new AbortController();
 const events=data.events.filter(e=>within(e,g)).sort((a,b)=>a.date.localeCompare(b.date));
 const upcoming=events.filter(e=>e.date>=local() && (!/^\d+h/.test(e.time)||Date.parse(e.date+'T'+e.time.split('h')[0].padStart(2,'0')+':'+(e.time.split('h')[1]||'00')+':00-04:00')>=Date.now()));
 const first=upcoming[0]||events.at(-1), parade=upcoming.find(e=>e.type==='Déboulé')||first;
 const {logo,cover}=visuals.voukoum||{}, site='https://www.voukoum.com/';
 const city=e=>data.towns[e.city][0], place=e=>[e.place,city(e)].filter(Boolean).join(' · ');
 const rdv=e=>e.note?.match(/Rassemblement (?:dès|à) (\d+ h(?: \d+)?|midi)( à confirmer)?/)?.slice(1).join('');
 const clock=e=>e.time?.replace('h',' h ').trim()||'À préciser';
 const date=e=>fmt(e.date).replace(/^./,s=>s.toUpperCase());
 const stories={
 vou0102:'Avant le premier konvwa, le lakou accueille la libation et la purification des tambours en hommage aux ancêtres. La répétition de Mizik Dérénal suit la cérémonie.',
 vou0103:'Soixante ans après mars et mai 1967, les képis rouges ouvrent le premier konvwa. Voukoum prévoit un temps de silence en mémoire des disparus.',
 vou0110:'Bandeau rouge, mélasse et noir de fumée. Le Mas-a-Kongo rend hommage à Guy Pommier, maître de la danse sur bâton à Basse-Terre.',
 vou0117:'De l’argile sur la peau, des feuillages autour du corps. Après le déboulé, les participants rejoignent la mer à Rivière-Sens pour le démofwazaj.'
 };
 const go=(e,label)=>`<button class="vact" data-vdate="${safe(e.id)}">${label} <span>↗</span></button>`;
 const photos=['https://static.wixstatic.com/media/f2e19d_0eff976fc573401cbe9347a83e277675~mv2.jpg','https://static.wixstatic.com/media/f2e19d_632ca92c5451433f9854607b0b81ec60~mv2.jpg','https://static.wixstatic.com/media/f2e19d_f6c7245157f0427fa4bbea6e13fb03cd~mv2.jpg'];
 const news=[...upcoming,...events.filter(e=>!upcoming.includes(e)).reverse()].slice(0,3);
 dlg.classList.add('profile','vk');dlg.setAttribute('aria-labelledby','v-title');
 panel.innerHTML=`<div class="vbar"><button id="vback">‹ Groupes</button><div>${[['route','Parcours'],['actus','Actus'],['agenda','Agenda'],['culture','Mizik'],['mur','Photos']].map(([id,t])=>`<button data-j="${id}">${t}</button>`).join('')}</div></div>
 <div class="vhero">
 <div class="vbrand"><div class="vcap">Mouvman Kiltirèl Gwadloup</div>
 <h1 id="v-title" aria-label="Voukoum">${[...'VOUKOUM'].map(l=>`<span>${l}</span>`).join('')}</h1>
 <div class="vline">Bas-du-Bourg · Basse-Terre <b>Depuis 1988</b></div></div>
 <div class="vphoto"><img alt="Les mas en rubans de Voukoum dans la rue" src="${safe(cover?.url||photos[2])}" referrerpolicy="no-referrer" fetchpriority="high"><button data-j="mur">＋ Publier une photo</button>${logo?`<img class="vemblem" src="${safe(logo.url)}" referrerpolicy="no-referrer" alt="Emblème de Voukoum">`:''}</div>
 <div class="vlead"><div class="vcap">${upcoming.length?'Prochain rendez-vous':'Dernière date publiée'}</div>
 <b>${date(first)} · ${safe(clock(first))}</b><h2>${safe(first.title)}</h2>${safe(place(first))}<div>${go(first,first.type==='Déboulé'?'Voir le parcours':'Voir le lieu')}</div>${parade!==first?`<button class="vnext" data-vdate="${safe(parade.id)}">Déboulé · ${date(parade)} · ${safe(clock(parade))} ↗</button>`:''}</div></div>
 <div class="vstripe"></div>
 <div id="v-route" class="vblock"><div class="vcap">An lari · Heures de Guadeloupe</div>
 <div class="vhead"><h2>Parcours</h2><select aria-label="Choisir la sortie" id="vselect">${events.map(e=>`<option value="${safe(e.id)}">${date(e)} · ${safe(e.type)}</option>`).join('')}</select></div>
 <div class="vsplit"><div id="vinfo" aria-live="polite"></div><div id="vmap" aria-label="Carte du rendez-vous"></div></div></div>
 <div id="v-actus" class="vblock"><div class="vcap">Journal du mouvement · Saison 2027</div><h2>Actualités</h2>
 <div class="vnews">${news.map((e,i)=>`<div><div class="vcap">${date(e)} · ${safe(clock(e))}</div><h3>${safe(e.title)}</h3><p>${safe(stories[e.id]||[e.theme,e.note,place(e)].filter(Boolean).join(' · '))}</p>${go(e,e.type==='Déboulé'?'Voir le parcours':'Voir le lieu')}</div>`).join('')}</div>
 <div class="vlinks">Sur le site du groupe ${visit(watch.news?.voukoum)}</div>
 <small>Veille toutes les 4 h${watch.at?' · Dernier passage le '+new Date(watch.at).toLocaleString('fr-FR',{timeZone:'America/Guadeloupe'}):''} · Les annonces sont tirées du programme de Voukoum.</small></div>
 <div class="vblock" id="v-agenda"><div class="vcap">${countEvents(events.length)} · ${events.filter(e=>e.type==='Déboulé').length} déboulés</div>
 <div class="vhead"><h2>Dékatman Mas 2027</h2>${link(g.links['Programme 2027'],'Livret du groupe · PDF 54 Mo')}</div>
 <div id="vfilters"></div><div id="vlist"></div></div>
 <div class="vblock" id="v-culture"><div class="vcap">Badibou · Basse-Terre</div><h2>Mas é mizik</h2>
 <div class="vculture"><img loading="lazy" src="${photos[0]}" alt="Le drapeau de Voukoum" referrerpolicy="no-referrer"><div><h3>Du lakou à la rue</h3>
 <p>Depuis 1988, à Bas-du-Bourg, Voukoum fait vivre les mas traditionnels. La terre, le feuillage ou le roucou transforment les corps. À chaque sortie, le choix du mas raconte une histoire.</p>${link(site+'genese','Aux origines de Voukoum')}
 <h3>La Mizik a Mas Gro Siwo</h3><p>Pour jouer en marchant, les musiciens ont conçu de petits tambours inspirés du ka. Ils les frappent avec des baguettes et y adaptent les sept rythmes du gwoka.</p>
 <p>${g.songs.map(safe).join(' &nbsp; / &nbsp; ')}</p>${link(site+'cd-on-larel-on-lespwi','Le disque de 1996')} ${link(g.links['Apple Music'],'Écouter sur Apple Music')}</div>
 <img loading="lazy" src="${photos[1]}" alt="Les tambours derrière les palmes" referrerpolicy="no-referrer"></div></div>
 <div class="vblock" id="v-mur"><div class="vcap">Dans la rue avec Voukoum</div><h2>Vos photos et commentaires</h2><div id="group-wall"></div></div>
 <div class="vblock vcredits">Page indépendante de Kannaval 971 · ${link(site,'Photos et site de Voukoum')} ${logo?link(logo.source,'Emblème sur HelloAsso'):''} ${link(site+'contact','Contacter le groupe')}</div>`;
 dlg.showModal();dlg.scrollTop=0;
 const jump=id=>{
  const section=$('#v-'+id);
  section.tabIndex=-1;
  section.focus({preventScroll:true});
  section.scrollIntoView({block:'start'});
 };
 $('#vback').onclick=directory;
 const emblem=$('.vemblem');
 if(emblem){
  const reveal=()=>{if(emblem.naturalWidth)emblem.style.visibility='visible'};
  emblem.onload=reveal;reveal();
 }
 const photo=$('.vphoto img');
 photo.onerror=()=>{photo.onerror=null;photo.src=photos[2]};
 if(photo.complete&&!photo.naturalWidth)photo.onerror();
 const map=vouMap=L.map('vmap',{scrollWheelZoom:false,attributionControl:true});
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 const layer=L.layerGroup().addTo(map);
 const show=(e,scroll)=>{
  $('#vselect').value=e.id;
  history.replaceState(null,'','#g-voukoum'+(scroll?'/'+e.id:''));
  const lakou=/Lakou Voukoum|Espace Kiltirèl Voukoum/.test(e.place);
  const pin=lakou?[16.00046,-61.73422]:({vou0109:[16.00708,-61.73688],vou0129:[16.02809,-61.69682],vou0209:[15.9811,-61.71556]})[e.id];
  const center=pin||data.towns[e.city].slice(1);
  const steps=e.steps||({vou0115:['Lakou Voukoum','Baillif','Retour à Basse-Terre'],vou0129:['Mairie de Saint-Claude','Basse-Terre'],vou0205:['Gourbeyre','Basse-Terre'],vou0209:['Plage de Rivière-Sens','Basse-Terre'],vou0219:['Cimetière','Local de Voukoum à 17 h 30']})[e.id];
  const other=!e.path&&({vou0115:'97104',vou0129:'bt',vou0205:'bt',vou0209:'bt'})[e.id];
  const street=e.type==='Déboulé', hour=rdv(e);
  $('#vinfo').innerHTML=`<div class="vcap">${date(e)} · ${safe(e.type)}</div><h3>${safe(e.title)}</h3>
  ${e.theme?`<div>${safe(e.theme)}</div>`:''}<div class="vtimes">${hour?`<div>Rassemblement<b>${safe(hour)}</b></div>`:''}<div>${street?'Départ':'Horaire'}<b>${safe(clock(e))}</b></div></div>
  <strong>${safe(place(e))}</strong>${lakou?'<br>Rue Arnaud Sylvère, Bas-du-Bourg':''}
  ${steps?`<ol>${steps.map(s=>`<li>${safe(s)}</li>`).join('')}</ol>`:''}
  ${!hour&&e.note&&!steps?`<p>${safe(e.note)}</p>`:''}
  ${other?'<button id="vwide" aria-pressed="false">Voir les communes</button>':''}<p>${!pin&&!e.path?'Secteur indicatif. Point de rendez-vous à préciser. ':pin&&!lakou?'Repère du site, point de rencontre indicatif. ':''}${street&&!e.path?'Parcours rue par rue à confirmer.':''}${safe(watch.routes?.[e.id]?.hold?' Tracé suspendu.':watch.routes?.[e.id]?.stale?' Tracé à revérifier.':'')}</p>
  ${pin?link('https://www.google.com/maps/dir/?api=1&destination='+pin.join(','),'Y aller'):''}<button id="vcal">＋ Calendrier</button><button data-event="${safe(e.id)}">Photos de cette date</button>`;
  $('#vcal').onclick=()=>vouICS(e);
  layer.clearLayers();map.invalidateSize();
  if(e.path)map.fitBounds(L.polyline(e.path,{color:'#b02a12',weight:6}).addTo(layer).getBounds(),{padding:[24,24],animate:false});
  else map.setView(center,pin?16:13,{animate:false});
  if(pin||e.path)L.marker(e.path?.[0]||pin,{icon:L.divIcon({className:'vdot',iconSize:[22,22]})}).addTo(layer).bindTooltip(e.path?'Départ':safe(e.place),{permanent:true,direction:'top',offset:[0,-12]});
  if(other){
   const [name,lat,lon]=data.towns[other],wide=$('#vwide');
   let sector;
   wide.onclick=()=>{
    if(sector){
     sector.remove();sector=null;map.setView(center,pin?16:13,{animate:false});
     wide.textContent='Voir les communes';
    }else{
     sector=L.circle([lat,lon],{radius:500,color:'#8b290a',dashArray:'4 4',fillOpacity:0.06}).addTo(layer);
     sector.bindTooltip(safe(name)+' · secteur indicatif',{permanent:true,direction:lat>center[0]?'top':'bottom'});
     map.fitBounds([center,[lat,lon]],{padding:[65,65],animate:false});
     wide.textContent='Recentrer sur le départ';
    }
    wide.setAttribute('aria-pressed',!!sector);
   };
  }
  if(scroll&&document.activeElement!==$('#vselect'))jump('route');
 };
 const months=[...new Set(events.map(e=>e.date.slice(0,7)))];
 $('#vfilters').innerHTML=['Tout',...months].map((m,i)=>`<button aria-pressed="${i===0}" data-month="${m}">${i?new Date(m+'-01T12:00Z').toLocaleString('fr',{month:'long'}):m}</button>`).join('');
 const list=m=>$('#vlist').innerHTML=events.filter(e=>m==='Tout'||e.date.startsWith(m)).map(e=>`<button data-vdate="${safe(e.id)}"><span>${date(e)}</span><b>${safe(clock(e))}</b><strong>${safe(e.title)}</strong><span>${safe(place(e))}</span><i>↗</i></button>`).join('');
 list('Tout');
 $('.vbar').parentElement.addEventListener('click',function handle(ev){
  const btn=ev.target.closest('button');
  if(!btn)return;
  const {j,vdate,month}=btn.dataset;
  if(j)jump(j);
  if(vdate)show(events.find(e=>e.id===vdate),true);
  if(month){$('#vfilters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===btn));list(month)}
 },{signal:vouLife.signal});
 $('#vselect').onchange=ev=>show(events.find(e=>e.id===ev.target.value),true);
 const chosen=events.find(e=>e.id===pick);
 show(chosen||parade,!!chosen&&!live);
 if(wall){
  $('#group-wall').replaceWith(wall);
  if(prevMonth&&months.includes(prevMonth))$('#vfilters [data-month="'+prevMonth+'"]').click();
  if(wall.contains(focus))focus.focus({preventScroll:true});
  history.replaceState(null,'',hash);
  dlg.scrollTop=top;
 }else mountWall($('#group-wall'),'g-voukoum');
}

function vouICS(e) {
  const time = /^([01]?\d|2[0-3])h([0-5]\d)?$/.exec(e.time);
  if (!time || !/^\d{4}-\d\d-\d\d$/.test(e.date)) return false;
  const stamp = date => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
  // La Guadeloupe reste à UTC−4 toute l’année.
  const start = new Date(e.date + 'T' + time[1].padStart(2, '0') + ':' + (time[2] || '00') + ':00-04:00');
  const city = typeof data !== 'undefined' && data?.towns?.[e.city]?.[0];
  const place = [e.place, city && !e.place?.includes(city) && city, 'Guadeloupe'].filter(Boolean).join(', ');
  const escapeText = s => s.replace(/[\\,;]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');
  const utf8 = new TextEncoder();
  function fold(line) {
    let bytes = 0, out = '';
    for (const char of line) {
      const length = utf8.encode(char).length;
      if (bytes + length > 75) { out += '\r\n '; bytes = 1; }
      out += char;
      bytes += length;
    }
    return out;
  }
  const calendar = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kannaval 971//Voukoum//FR',
    'BEGIN:VEVENT', 'UID:' + e.date + '-' + e.id + '@moipastoi971.github.io',
    'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(start),
    'SUMMARY:' + escapeText('Voukoum · ' + e.title), 'LOCATION:' + escapeText(place),
    'DESCRIPTION:' + escapeText([e.note, e.theme, 'Heure de Guadeloupe : ' + e.time].filter(Boolean).join('\n')),
    'URL:https://moipastoi971.github.io/kannaval-971/#g-voukoum',
    'END:VEVENT', 'END:VCALENDAR', ''
  ].map(fold).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([calendar], {type:'text/calendar;charset=utf-8'}));
  a.download = 'voukoum-' + e.date + '.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
