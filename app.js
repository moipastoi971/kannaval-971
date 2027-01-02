'use strict';
const $=s=>document.querySelector(s), q=$('#q'), city=$('#city'), kind=$('#kind'), when=$('#when'), day=$('#day'), items=$('#items'), dlg=$('dialog'), panel=$('article'), legend=$('#legend'),toggle=$('#toggle');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const local=()=>new Date(Date.now()-14400000).toISOString().slice(0,10), fmt=d=>new Date(d+'T12:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
let data,rows=[],map,layer,selected;
// Une entrée par écran. Les changements de date d'une fiche gardent son entrée.
let restoring=false;
let currentPage={hash:'',depth:0};
const filters=[q,city,kind,when,day];
function rememberPage(){
 if(restoring)return;
 currentPage.filters=filters.map(input=>input.value);
 // La liste est masquée sous la carte sur téléphone et renvoie alors zéro.
 if(items.clientHeight){
  currentPage.listTop=items.scrollTop;
  currentPage.pageTop=window.scrollY;
 }
 currentPage.filtersOpen=$('#options')?.getAttribute('aria-expanded')==='true';
 currentPage.top=dlg.scrollTop;
 currentPage.query=$('#find')?.value||'';
 currentPage.pick=$('#vselect')?.value;
 currentPage.month=$('#vfilters [aria-pressed=true]')?.dataset.month;
 currentPage.expanded=Array.from(panel.querySelectorAll('details'),d=>d.open);
 currentPage.focusGroup=document.activeElement?.dataset.g;
 currentPage.focusEvent=document.activeElement?.dataset.event;
 history.replaceState(currentPage,'');
}
function navigateTo(hash){
 if(restoring||currentPage.hash===hash)return;
 rememberPage();
 const {filters,listTop,pageTop,filtersOpen}=currentPage;
 const depth=currentPage.depth+1;
 const base=dlg.open?currentPage.base||0:currentPage.depth;
 currentPage={hash,depth,base,parent:currentPage.hash,filters,listTop,pageTop,filtersOpen};
 history.pushState(currentPage,'',location.pathname+location.search+hash);
}
function profileHash(hash){
 if(restoring)return;
 currentPage.hash=hash;
 history.replaceState(currentPage,'',hash);
}
function backToDirectory(){
 if(currentPage.parent==='#groupes')history.back();
 else directory();
}
function dismiss(){
 if(currentPage.depth>currentPage.base)history.go(currentPage.base-currentPage.depth);
 else if(currentPage.depth>0)history.back();
 else{history.replaceState({hash:'',depth:0},'',location.pathname+location.search);restorePage(history.state)}
}
function closeSheet(){
 if(!dlg.open)return;
 dlg.close();
 leaveProfile();
 panel.replaceChildren();
}
function restorePage(state){
 restoring=true;
 try{
  currentPage=state;
  $('dialog.carnival-guide[open]')?.close();
  const options=$('#options');
  if(options&&state.filtersOpen!=null&&state.filtersOpen!==(options.getAttribute('aria-expanded')==='true'))options.click();
  const {hash,top,query,pick,month,expanded,focusGroup,focusEvent}=state;
  if(state.filters&&filters.some((input,i)=>input.value!==state.filters[i])){
   filters.forEach((input,i)=>input.value=state.filters[i]);
   render();
  }
  if(hash==='#groupes'){
   directory();
   if(query){$('#find').value=query;$('#find').oninput()}
  }else if(hash.startsWith('#g-')){
   const [key,eventId]=hash.slice(3).split('/');
   group(groups.find(g=>g.id===key),eventId||pick);
   if(month)panel.querySelector('[data-month="'+CSS.escape(month)+'"]')?.click();
  }else if(hash==='#veille')openInfo();
  else{
   const ev=data.events.find(e=>'#'+e.id===hash);
   if(ev)openEvent(ev);
   else{
    closeSheet();
    selected=data.events.find(e=>'#carte/'+e.id===hash&&available(e));
    showMap(hash==='#carte'||!!selected);
    draw();
   }
  }
  if(dlg.open){
   panel.querySelectorAll('details').forEach((el,i)=>{if(expanded?.[i])el.open=true});
   if(focusGroup||focusEvent){
    const sel=focusGroup?'[data-g="'+CSS.escape(focusGroup)+'"]':'[data-event="'+CSS.escape(focusEvent)+'"]';
    panel.querySelector(sel)?.focus({preventScroll:true});
   }
   if(top!=null)dlg.scrollTop=top;
  }
  if(state.listTop!=null)items.scrollTop=state.listTop;
  if(state.pageTop!=null)window.scrollTo({top:state.pageTop,behavior:'instant'});
 }finally{restoring=false}
}
function startNavigation(){
 history.scrollRestoration='manual';
 const hash=location.hash;
 if(history.state?.hash===hash)restorePage(history.state);
 else{
  history.replaceState(currentPage,'',location.pathname+location.search);
  if(hash){
   rememberPage();
   const target={...currentPage,hash,depth:1,base:0,parent:''};
   delete target.top;
   history.pushState(target,'',hash);
   restorePage(target);
  }
 }
 window.addEventListener('popstate',ev=>{
  if(ev.state?.hash===location.hash)restorePage(ev.state);
  else{
   const page={hash:location.hash,depth:currentPage.depth+1,base:currentPage.base||0,parent:currentPage.hash};
   history.replaceState(page,'');
   restorePage(page);
  }
 });
 window.addEventListener('pagehide',rememberPage);
}


function showMap(on){
 if(on){
  navigateTo(selected?'#carte/'+selected.id:'#carte');
  closeSheet();
 }else if(!restoring&&currentPage.hash.startsWith('#carte')){
  selected=null;
  currentPage.hash='';
  history.replaceState(currentPage,'',location.pathname+location.search);
 }

 document.body.classList.toggle('mapmode',on);toggle.textContent=on?'Voir la liste':'Voir la carte';
 if(on)requestAnimationFrame(()=>{map?.invalidateSize();draw()});
 else if(!restoring&&currentPage.listTop!=null)items.scrollTop=currentPage.listTop;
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
function eventHours(e){
 const range=e.window&&e.note?.match(/de (\d+h\d*) à (\d+h\d*)/i);
 return range?range[1]+' – '+range[2]:e.time;
}
function openEvent(e){
 if(!e)return;
 navigateTo('#'+e.id);
 leaveProfile();
 const name=data.towns[e.city][0], parade=['Déboulé','Parade'].includes(e.type);
 const lineup=groups.filter(g=>within(e,g)), only=lineup.length===1&&norm(lineup[0].name)===norm(e.org||'');
 const groupLink=g=>`<button data-g="${safe(g.id)}">${safe(g.name)} <span aria-hidden="true">↗</span></button>`;
 const meet=(e.note||'').match(/^Rassemblement (?:dès|à) (\d+ h(?: \d+)?|midi)( à confirmer)?\.(?: |$)/);
 const note=(e.note||'').slice(meet?.[0].length||0).trim();
 const human=h=>safe((h||'').replace(/(\d)h(\d{2})?/g,(_,n,m)=>n+' h'+(m&&m!=='00'?' '+m:'')));
 const timing=e.window?'Créneau autorisé':parade&&e.time&&!e.time.includes('–')?'Départ':'Horaire';
 const uncertain=e.window&&/confirmer/i.test(note);
 const title=fmt(e.date)+(e.end?' au '+fmt(e.end):'');
 const known=available(e);
 const place=e.place||'Lieu à préciser';
 const lakou=/Lakou Voukoum|Espace Kiltirèl Voukoum/.test(place);
 const gps=lakou?'https://www.google.com/maps/dir/?api=1&destination=16.00046,-61.73422':'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([place,name,'Guadeloupe'].join(', '));
 const icons={
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  calendar:'M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2M7 3v4m10-4v4M3 10h18',
  camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  share:'M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2',
  map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15m6-12v15'
 };
 const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
 const extra=(label,content)=>`<details class="evmore"><summary>${label}</summary><div>${content}</div></details>`;
 const routeNote=e.decree?municipalLabel(e):!known&&parade?'Rues de passage à confirmer.':'';
 const details=note.length>130&&!uncertain;
 const org=only?'':e.org||'';
 dlg.setAttribute('aria-labelledby','event-title');
 panel.innerHTML=`<div class="evsheet">
 <div class="evtop"><span>${safe(e.status||e.type)}</span>${only?groupLink(lineup[0]):org&&org.length<40&&!lineup.length?'<b>'+safe(org)+'</b>':''}</div>
 <h2 id="event-title">${safe(e.title)}</h2>
 <div class="evdate">${icon('calendar')}<b>${safe(title)}</b></div>
 ${uncertain?'<strong class="evwarning">Départ à confirmer</strong>':''}
 <div class="evhours">${meet?`<div>Rassemblement<b>${human(meet[1])}</b>${meet[2]?'<small>À confirmer</small>':''}</div>`:''}<div>${timing}<b>${human(eventHours(e))||'À préciser'}</b></div></div>
 <div class="evplace">${icon('pin')}<div><strong>${safe(place)}</strong><span>${lakou?'Rue Arnaud Sylvie · ':''}${safe(name)}</span></div></div>
 ${routeNote?`<p class="evstatus">${safe(routeNote)}</p>`:''}
 ${uncertain?`<p class="evnote">${safe(note)}</p>`:''}
 <div class="evbuttons">
 ${known?`<button id="route">${icon('map')}Voir la carte</button>`:e.place?`<a href="${safe(gps)}" target="_blank" rel="noopener noreferrer">${icon('pin')}${lakou?'Y aller':'Trouver le lieu'}</a>`:''}
 <button id="share">${icon('share')}Partager</button></div>
 ${e.theme?`<p class="evtheme">Thème <b>${safe(e.theme)}</b></p>`:''}
 ${note&&!details&&!uncertain?`<p class="evnote">${safe(note)}</p>`:''}
 ${details?extra('Infos pratiques',safe(note)):''}
 ${known&&(e.steps?.length||e.place)?extra('Détail du parcours',(e.place?link(gps,'Trouver le lieu'):'')+(e.steps?.length?'<ol>'+e.steps.map(s=>'<li>'+safe(s)+'</li>').join('')+'</ol>':'')):''}
 ${!only&&(lineup.length||org.length>=40)?extra(lineup.length?'Groupes et organisation':'Organisation',(org?'<p>'+safe(org)+'</p>':'')+lineup.map(groupLink).join('')):''}
 ${extra(icon('camera')+'Photos et messages','<div id="evwall"></div>')}
 ${extra('Sources',Array.from(new Set(e.refs)).map(source).join(''))}
 </div>`;
 mountWall($('#evwall'),'e-'+e.id);dlg.scrollTop=0;
 if($('#route'))$('#route').onclick=()=>{selected=e;showMap(true)};
 $('#share').onclick=async()=>{try{if(navigator.share)await navigator.share({title:e.title,url:location.href});else{await navigator.clipboard.writeText(location.href);$('#share').textContent='Lien copié'}}catch(err){if(err.name!=='AbortError')window.prompt('Lien à copier',location.href)}};
 dlg.showModal();dlg.scrollTop=0
}
$('#close').onclick=dismiss;
dlg.oncancel=ev=>{ev.preventDefault();dismiss()};
function openInfo(){
 navigateTo('#veille');
 leaveProfile();
 panel.innerHTML=watchInfo()+'<h2>Veille carnaval</h2><p>Guide indépendant et évolutif. Heures de Guadeloupe (UTC−4). Les annonces peuvent changer. Vérifiez la source avant de partir.</p><p>Veille programmée toutes les 4 h. Le relevé affiché indique la dernière édition disponible. Les annonces privées ou non publiées peuvent manquer.</p><h3>Programmes suivis</h3>'+Object.keys(data.orgs).map(k=>source('o'+k)).join('')+'<h3>Autres sources</h3>'+['M','A','B','R','W','E','K','L','KK'].map(source).join('')+'<p>Les chiffres sur la carte regroupent les sorties par commune. Les tracés sont des reconstitutions indicatives. Les arrêtés municipaux font foi.</p><small>Fond et géométrie © contributeurs OpenStreetMap, ODbL. La carte charge des tuiles depuis OpenStreetMap. Centres indicatifs des communes complémentaires issus de geo.api.gouv.fr. Aucune géolocalisation demandée.</small>';
 dlg.showModal();dlg.scrollTop=0
};
$('#info').onclick=openInfo;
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
 const previousId=selected?.id,previousTop=items.scrollTop;render();items.scrollTop=previousTop;
 if(dlg.open&&dlg.classList.contains('vk'))group(groups.find(g=>g.id===dlg.dataset.gid),$('#vselect')?.value,true);
 if(previousId){selected=rows.find(x=>x.id===previousId&&available(x));draw()}
}
$('#groups').onclick=directory;
base();Promise.all([refresh(),fetch('visuels.json',{cache:'no-cache'}).then(r=>r.json()).then(v=>{baseVisuals=v;mergeVisuals()}).catch(()=>{}),fetch('groupes.json',{cache:'no-cache'}).then(r=>r.json()).then(g=>{groups=g.sort((a,b)=>a.name.localeCompare(b.name,'fr'))})]).then(()=>{
 startNavigation();
 q.oninput=city.onchange=kind.onchange=render;
 day.onchange=()=>{when.value=day.value?'pick':'next';render()};
 when.onchange=()=>{day.value=when.value==='pick'?local():'';render();if(day.value)day.focus()};
 $('#reset').onclick=reset;
 setInterval(()=>{if(!dlg.open||dlg.classList.contains('vk'))refresh().catch(()=>$('#stamp').textContent='Actualisation indisponible')},120000)
}).catch(()=>{items.innerHTML='<p>Agenda inaccessible. Vérifiez la connexion.</p><button onclick="location.reload()">Réessayer</button>'});
