'use strict';
const $=s=>document.querySelector(s), q=$('#q'), city=$('#city'), kind=$('#kind'), when=$('#when'), day=$('#day'), items=$('#items'), dlg=$('dialog'), panel=$('article'), legend=$('#legend'),toggle=$('#toggle');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const local=()=>new Date(Date.now()-14400000).toISOString().slice(0,10), fmt=d=>new Date(d+'T12:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
let data,rows=[],map,layer,selected;
function showMap(on){
 document.body.classList.toggle('mapmode',on);toggle.textContent=on?'Voir la liste':'Voir la carte';
 if(on)requestAnimationFrame(()=>{map?.invalidateSize();draw()});
}
function base(){
 if(!window.L){legend.textContent='Carte indisponible. Les fiches restent accessibles dans la liste.';return}
 map=L.map('map',{zoomAnimation:false,scrollWheelZoom:true}).setView([16.18,-61.5],9);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 layer=L.featureGroup().addTo(map);
}
function draw(){
 if(!map||!$('#map').clientWidth)return;
 layer.clearLayers();
 if(selected){
  if(hasStreets(selected))drawMunicipal(map,layer,selected.decree,selected.point);
  else{
  L.polyline(selected.path,{weight:9,color:'white'}).addTo(layer);
  L.polyline(selected.path,{weight:5,color:'#bc1150'}).addTo(layer);
  L.circleMarker(selected.path[0],{radius:8,color:'#261538',fillColor:'#ffca3b',fillOpacity:1}).addTo(layer).bindTooltip(selected.betweenJunctions?'Premier carrefour identifié':'Départ',{permanent:true,direction:'top'});
  }
  legend.innerHTML='<b>'+safe(selected.title)+'</b> · '+safe(municipalLabel(selected)||'Tracé indicatif · OpenStreetMap (ODbL)')+' <button id="back">Fiche</button><button id="overview">Toutes les communes</button>';
  $('#back').onclick=()=>openEvent(selected);$('#overview').onclick=reset;
 }else{
 let missing=0;
 for(const [code,[name,lat,lon]] of Object.entries(data.towns)){
 const es=rows.filter(e=>e.city===code);if(!es.length)continue;if(!lat){missing+=es.length;continue}
 const m=L.marker([lat,lon],{title:name+' · '+countEvents(es.length),alt:name+' · '+countEvents(es.length),icon:L.divIcon({className:'pin'+(es.some(available)?' route':''),html:String(es.length)+'<small>év.</small>',iconSize:[38,38]})}).addTo(layer);
 m.bindTooltip(safe(name)+' · '+countEvents(es.length));m.on('click',()=>{selected=null;city.value=code;render();showMap(false);if(es.length===1)openEvent(es[0])});
 }
 legend.innerHTML='Événements par commune · Repères approximatifs, pas les départs. Rose = parcours disponible. '+(missing?missing+' sans commune précise. ':'')+'<button id="overview">Vue d’ensemble</button>';
 $('#overview').onclick=reset;
 }
 if(layer.getLayers().length)map.fitBounds(layer.getBounds(),{animate:false,padding:[32,40],maxZoom:selected?17:12});
 else map.setView([16.18,-61.5],9)
}
function render(){
 const today=local(), d=new Date(today+'T12:00Z'), w=d.getUTCDay();d.setUTCDate(d.getUTCDate()+(w===0?-1:6-w));const sat=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+1);const sun=d.toISOString().slice(0,10);
 let [start,end]=({next:[today,'9999'],all:['','9999'],today:[today,today],week:[sat,sun],pick:[day.value,day.value]})[when.value];
 const needle=norm(q.value);
 rows=data.events.filter(e=>(e.end||e.date)>=start&&e.date<=end&&(!city.value||e.city===city.value)&&(!kind.value||kind.value===e.type||(kind.value==='Parcours tracés'&&(e.path||hasStreets(e)&&e.decree.kind==='ordered')))&&norm([data.towns[e.city][0],e.title,e.org,e.place,e.theme,e.note,e.type,...(e.steps||[])].join(' ')).includes(needle));
 $('#count').textContent=countEvents(rows.length);
 let last='';
 items.innerHTML=rows.map(e=>{
 const date=e.date<start?start:e.date;
 const group=last===date?'':'<h3>'+fmt(date)+'</h3>';last=date;
 return group+'<button class="card" data-key="'+safe(e.id)+'"><b>'+safe(e.time||'À préciser')+'</b><span><span class="label">'+safe(e.status||e.type)+(available(e)?e.decree?.kind==='possible'?' · Voies possibles':' · Parcours':'')+'</span><strong>'+safe(e.title)+'</strong>'+safe(data.towns[e.city][0])+(e.place?' · '+safe(e.place):'')+(e.end?'<br>Jusqu’au '+fmt(e.end):'')+'</span><i>›</i></button>'
 }).join('')||'<p>Aucune annonce recensée pour ces critères. Essayez une autre date ou consultez toute la saison.</p><button id="all">Voir toute la saison</button>';
 if($('#all'))$('#all').onclick=()=>{reset();when.value='all';render()};
 items.scrollTop=0;selected=null;draw()
}
function reset(){q.value=city.value=kind.value=day.value='';when.value='next';render()}
const link=(url,txt)=>'<a target="_blank" rel="noopener noreferrer" href="'+safe(url)+'">'+safe(txt)+' ↗</a>';
const source=k=>k.startsWith('trace')?link(data.sources[k],'Source du parcours'):link(data.sources[k],data.orgs[k.slice(1)]||({KK9:'KKFèt',KK16:'KKFèt',KK23:'KKFèt',KK:'KKFèt',VOU:'Voukoum · Programme 2027',M:'Mediatac',A:'Arrêté municipal',T:'Ti Guadeloupe',R:'RCI',B:'RCI'}[k]||'Îles de Guadeloupe'));
function openEvent(e){leaveProfile();
 history.replaceState(null,'','#'+e.id);
 const name=data.towns[e.city][0];
 panel.innerHTML='<span class="label">'+safe(e.status||e.type)+'</span><h2>'+safe(e.title)+'</h2><b>'+fmt(e.date)+(e.end?' au '+fmt(e.end):'')+' · '+safe(e.time||'Horaire à préciser')+'</b><p>'+safe(name)+'<br>'+safe(e.place||'Lieu précis à confirmer')+'</p>'+(e.theme?'<p>Thème · <b>'+safe(e.theme)+'</b></p>':'')+(e.org?'<p>Groupe ou programme · '+safe(e.org)+'</p>':'')+(e.note?'<p>'+safe(e.note)+'</p>':'')+(e.decree?'<p>'+safe(municipalLabel(e))+'</p>':'')+(available(e)?'<button id="route">Voir la carte</button><ol>'+(e.steps||[]).map(s=>'<li>'+safe(s)+'</li>').join('')+'</ol>':['Parade','Déboulé'].includes(e.type)?'<p>Parcours détaillé à confirmer.</p>':'')+(e.place?link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(e.place+', '+name+', Guadeloupe'),'Rechercher le lieu'):'')+'<button id="share">Partager</button><h3>Sources</h3>'+e.refs.map(source).join('');
 panel.insertAdjacentHTML('afterbegin',groups.filter(g=>within(e,g)).map(g=>'<button data-g="'+safe(g.id)+'">'+safe(g.name)+' ↗</button>').join(''));
 community(e);dlg.scrollTop=0;
 if($('#route'))$('#route').onclick=()=>{selected=e;dlg.close();showMap(true)};
 $('#share').onclick=async()=>{try{if(navigator.share)await navigator.share({title:e.title,url:location.href});else{await navigator.clipboard.writeText(location.href);$('#share').textContent='Lien copié'}}catch(err){if(err.name!=='AbortError')window.prompt('Lien à copier',location.href)}};
 dlg.showModal();dlg.scrollTop=0
}
$('#close').onclick=()=>dlg.close();dlg.onclose=()=>{leaveProfile();history.replaceState(null,'',location.pathname+location.search);panel.replaceChildren()};
$('#info').onclick=()=>{
 panel.innerHTML=watchInfo()+'<h2>Veille carnaval</h2><p>Guide indépendant et évolutif. Heures de Guadeloupe (UTC−4). Les annonces peuvent changer. Vérifiez la source avant de partir.</p><p>Veille programmée toutes les 4 h. Le relevé affiché indique la dernière édition disponible. Les annonces privées ou non publiées peuvent manquer.</p><h3>Programmes suivis</h3>'+Object.keys(data.orgs).map(k=>source('o'+k)).join('')+'<h3>Autres sources</h3>'+['M','A','B','R','W','E','K','L','KK'].map(source).join('')+'<p>Les chiffres sur la carte regroupent les sorties par commune. Les tracés sont des reconstitutions indicatives. Les arrêtés municipaux font foi.</p><small>Fond et géométrie © contributeurs OpenStreetMap, ODbL. La carte charge des tuiles depuis OpenStreetMap. Centres indicatifs des communes complémentaires issus de geo.api.gouv.fr. Aucune géolocalisation demandée.</small>';
 dlg.showModal();dlg.scrollTop=0
};
items.onclick=ev=>{let b=ev.target.closest('[data-key]');if(b)openEvent(data.events.find(e=>e.id===b.dataset.key))};
toggle.onclick=()=>showMap(!document.body.classList.contains('mapmode'));
async function refresh(){
 const res=await fetch('agenda.json',{cache:'no-cache'});if(!res.ok)throw Error();const bytes=await res.arrayBuffer(),next=JSON.parse(new TextDecoder().decode(bytes));
 if(globalThis.crypto?.subtle)next.feedBase=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 await updateFeed(next);
 if(data?.feedBase===next.feedBase&&data?.updated===next.updated&&data.pdfUpdated===next.pdfUpdated&&data.check===next.check&&data.today===local())return;
 data=next;data.today=local();const old=city.value;city.length=1;
 Object.entries(data.towns).filter(([k])=>k!=='mg').sort((a,b)=>a[1][0].localeCompare(b[1][0],'fr')).forEach(([k,[name]])=>city.add(new Option(name,k)));
 city.value=old;
 $('#stamp').innerHTML='Veille · Guadeloupe<br><b>'+new Date(data.check||data.updated).toLocaleString('fr-FR',{timeZone:'America/Guadeloupe',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'</b>';
 if(Date.now()-Date.parse(data.check||data.updated)>6*3600000)$('#stamp').innerHTML+='<br>À actualiser';
 const previousId=selected?.id;render();
 if(dlg.open&&dlg.classList.contains('vk'))group(groups.find(g=>g.id===dlg.dataset.gid),$('#vselect')?.value,true);
 if(previousId){selected=rows.find(x=>x.id===previousId&&available(x));draw()}
}
$('#groups').onclick=directory;
base();Promise.all([refresh(),fetch('visuels.json',{cache:'no-cache'}).then(r=>r.json()).then(v=>{visuals=v}).catch(()=>{}),fetch('groupes.json').then(r=>r.json()).then(g=>{groups=g.sort((a,b)=>a.name.localeCompare(b.name,'fr'))})]).then(()=>{
 const deep=()=>{if(location.hash.startsWith('#g-')){const [key,pick]=location.hash.slice(3).split('/');return group(groups.find(g=>g.id===key),pick)}if(location.hash==='#groupes')return directory();const e=data.events.find(e=>e.id===location.hash.slice(1));if(e)openEvent(e)};deep();window.onhashchange=deep;
 q.oninput=city.onchange=kind.onchange=render;
 day.onchange=()=>{when.value=day.value?'pick':'next';render()};
 when.onchange=()=>{day.value=when.value==='pick'?local():'';render();if(day.value)day.focus()};
 $('#reset').onclick=reset;
 setInterval(()=>{if(!dlg.open||dlg.classList.contains('vk'))refresh().catch(()=>$('#stamp').textContent='Actualisation indisponible')},120000)
}).catch(()=>{items.innerHTML='<p>Agenda inaccessible. Vérifiez la connexion.</p><button onclick="location.reload()">Réessayer</button>'});
