'use strict';
let vouMap,vouLife;
function renderVoukoum(g,pick,live=false){
 const wall=live&&$('#group-wall'),top=dlg.scrollTop,focus=document.activeElement,hash=location.hash;
 const prevRecord=live&&$('#v-records button[aria-pressed=true]')?.dataset.album;
 const prevSlide=live&&$('.vgallery span')?.textContent.split(' ')[0];
 const prevMonth=live&&$('#vfilters [aria-pressed=true]')?.dataset.month;
 leaveProfile();vouLife=new AbortController();
 const events=data.events.filter(e=>within(e,g)).sort((a,b)=>a.date.localeCompare(b.date));
 const upcoming=events.filter(e=>e.date>=local() && (!/^\d+h/.test(e.time)||Date.parse(e.date+'T'+e.time.split('h')[0].padStart(2,'0')+':'+(e.time.split('h')[1]||'00')+':00-04:00')>=Date.now()));
 const parades=events.filter(e=>e.type==='Déboulé');
 const active=parades.find(e=>e.date===local());
 const parade=active||upcoming.find(e=>parades.includes(e))||parades.at(-1)||events.at(-1);
 const published=e=>e.path?.length>1&&!watch.routes?.[e.id]?.hold&&(e.betweenJunctions||!watch.routes?.[e.id]?.stale);
 const atLakou=e=>/Lakou Voukoum|Espace Kiltirèl Voukoum/.test(e.place);
 const pins=e=>atLakou(e)?[16.00046,-61.73422]:({vou0109:[16.00708,-61.73688],vou0129:[16.02809,-61.69682],vou0209:[15.9811,-61.71556]})[e.id];
 const navigate=pt=>'https://www.google.com/maps/dir/?api=1&destination='+pt.join(',');
 const address=e=>atLakou(e)?'Lakou Voukoum · Rue Arnaud Sylvie, Bas-du-Bourg, Basse-Terre':place(e);
 const decision=e=>watch.municipal?.byEvent?.[e.id];
 const hasMap=e=>published(e)||decision(e)?.lines?.length||decision(e)?.crossings?.length;
 const status=e=>({
  hold:'Arrêté modifié ou suspendu. Vérifie la sortie auprès du groupe.',
  unclear:'Arrêtés à recouper. Tracé en attente.',
  possible:'Voies possibles uniquement. Le passage du groupe reste à confirmer.',
  unmapped:'Rues non localisées avec certitude. Consulte le document municipal.',
  no_order:'L’arrêté ne précise pas le parcours.',
  ordered:'Itinéraire publié. Seuls les tronçons et carrefours identifiés sont indiqués.'
 })[decision(e)?.kind]||'Rues de passage à confirmer.';
 const start=published(parade)&&!parade.betweenJunctions?parade.path[0]:pins(parade);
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
 const go=(e,label)=>`<button class="vact" data-vdate="${safe(e.id)}">${label} <span>↓</span></button>`;
 const photos=['https://static.wixstatic.com/media/f2e19d_0eff976fc573401cbe9347a83e277675~mv2.jpg','https://static.wixstatic.com/media/f2e19d_632ca92c5451433f9854607b0b81ec60~mv2.jpg','https://static.wixstatic.com/media/f2e19d_f6c7245157f0427fa4bbea6e13fb03cd~mv2.jpg'];
 const news=[...upcoming,...events.filter(e=>!upcoming.includes(e)).reverse()].slice(0,3);
 dlg.dataset.gid=g.id;dlg.classList.add('profile','vk');dlg.setAttribute('aria-labelledby','v-title');
 const slides=[[photos[2],'Tambours et rubans sous les palmes'],[cover?.url||photos[2],'Les mas en rubans dans les rues de Basse-Terre'],['https://static.wixstatic.com/media/f2e19d_229203ce39d84386a1df10533ea18388~mv2.jpg','Les mas dans la rue'],['https://static.wixstatic.com/media/f2e19d_18525634e8154cf79592a0aee53d68f2~mv2.jpg','Les rubans multicolores du défilé']];
 const press=site+'_files/ugd/f2e19d_5e485676d65d46e8bcfead4a749f3cc6.pdf';
 const discs=[
  [25,'Live An Lari La','En public · Badibou','Cinquante musiciens et deux morceaux, An Lari-la et Trans-la. Pour les enregistrer, Voukoum joue dehors, dans son quartier.','vierge-c1lki'],
  [29,'On Larel, On Lespri','1996 · Neuf titres','Sur ce disque produit par le mouvement, le gro siwo côtoie le kaladja, le mayolè et le léwòz. Parmi les titres, Chimen et Manno.','cd-on-larel-on-lespwi'],
  [27,'Lokans’ é Repriz','1999 · Aksidan épi Voukoum','À 77 ans, Sylvanie Mola, dite Aksidan, tient le premier rôle. Voukoum accompagne cette improvisatrice du bèlè de Basse-Terre, qui puise ses histoires dans la vie du voisinage.','cd-aksidan-pi-voukoum'],
  [21,'Sé tan nou','2009 · Avec Akiyo','Le dossier de presse raconte la rencontre de Voukoum et d’Akiyo sur ce disque consacré à la mobilisation du Liyannaj Kont Pwofitasyon en Guadeloupe.','cd-liyannaj-kont-pwofitasyon'],
  [23,'Ansanm Ansanm Kont Sida','2010 · Prévention','Karuk Interface produit ce disque sur une musique de Voukoum. La campagne de prévention du sida s’adresse notamment aux personnes sourdes et malentendantes.','cd-ansanm-ansanm-kont-sida'],
  [19,'Kwayandiz é Trans’','Studio · Bas-du-Bourg','Rue Mallian, cent musiciens participent à cet enregistrement chez Christian Yéyé, au studio An Ti Kabin’ La.','cd-kwayandiz-e-trans']
 ];
 const art={"1": "https://static.wixstatic.com/media/f2e19d_d1c249287613402da7034104db4de86f.gif", "12": "https://static.wixstatic.com/media/f2e19d_0632dcb7127c4fa785ac22a47ab3e5f3~mv2.jpg", "15": "https://static.wixstatic.com/media/f2e19d_e40570d496734233ae8bf46e1482a89d.gif", "19": "https://static.wixstatic.com/media/f2e19d_90a8568606244bccbab7689d6e27416e.gif", "21": "https://static.wixstatic.com/media/f2e19d_7b0ff9d3492c434492e28b94949ad101.jpg", "23": "https://static.wixstatic.com/media/f2e19d_21a2e2bc0b23402980af63ee1cd04d53.jpg", "25": "https://static.wixstatic.com/media/f2e19d_4905a2393cde4c94923d4c9421ae5c35.gif", "27": "https://static.wixstatic.com/media/f2e19d_7b867477d8d744b1bc9cd958e1e22eff.gif", "29": "https://static.wixstatic.com/media/f2e19d_0c138db4181c4a4bb6f6b2c4243b8497.gif"};
 const photoTag=(i,alt)=>`<img loading="lazy" src="${art[i]}" alt="${safe(alt)}" referrerpolicy="no-referrer">`;
 panel.innerHTML=`<div class="vbar"><button id="vback" aria-label="Retour aux groupes"><span>←</span> Groupes</button><div>${[['actus','Actus'],['route','Parcours'],['agenda','Agenda'],['portrait','Portrait'],['culture','Chants'],['mur','Photos']].map(([id,t])=>`<button data-j="${id}">${t}</button>`).join('')}</div></div>
 <div class="vshell reportage"><div class="vhero" id="v-actus">
 <div class="vphoto"><img alt="${slides[0][1]}" src="${safe(slides[0][0])}" referrerpolicy="no-referrer" fetchpriority="high"></div>
 <div class="vbrand">
 <div class="vid">${logo?`<img class="vemblem" src="${safe(logo.url)}" referrerpolicy="no-referrer" alt="Emblème de Voukoum">`:''}
 <div class="vsub">Carnaval 2027 · Guadeloupe</div></div>
 <h1 id="v-title">Voukoum</h1>
 <div class="vintro"><div class="vcap">${active?'Déboulé du jour':upcoming.includes(parade)?'Prochain déboulé':'Dernier déboulé'} · ${date(parade)}</div>
 <h2>${safe(parade.title)}</h2>
 <div class="vtimes">${rdv(parade)?`<div>Rassemblement<b>${safe(rdv(parade))}</b></div>`:''}<div>Départ annoncé<b>${safe(clock(parade))}</b></div></div>
 <p>${safe(address(parade))}</p>
 <div class="vactions">${go(parade,hasMap(parade)?'Voir la carte':start?'Voir le départ':'Voir le secteur')}${start?link(navigate(start),'Y aller'):'<button data-j="agenda">Agenda</button>'}</div>
 <small>${published(parade)&&!parade.betweenJunctions?'Tracé disponible · Choisis ton point de passage.':status(parade)} Heures de Guadeloupe.</small></div></div>
 <div class="vgallery"><button aria-label="Photo précédente">‹</button><span aria-live="polite">1 / 4</span><button aria-label="Photo suivante">›</button></div></div>
   <div id="v-annonces" class="vblock"><div class="vcap">Carnaval 2027</div><h2>Les actus de Voukoum</h2><p class="vcredit">Photos d’archives du mouvement Voukoum</p>
 <div class="vnews">${news.map((e,i)=>`<div><img loading="lazy" src="${[photos[1],photos[0],photos[2]][i]}" alt="" referrerpolicy="no-referrer"><div class="vcap">${date(e)} · ${safe(clock(e))}</div><h3>${safe(e.title)}</h3><p>${safe(stories[e.id]||[e.theme,e.note,place(e)].filter(Boolean).join(' · '))}</p>${go(e,e.type==='Déboulé'?'Voir le parcours':'Situer le lieu')}</div>`).join('')}</div>
 <div class="vlinks">Sources et actualités ${visit(watch.news?.voukoum)}${pressLinks(g)}</div>
 <small>Arrêtés de Basse-Terre toutes les 15 min · Veille générale toutes les 4 h${watch.at?' · Dernier passage le '+new Date(watch.at).toLocaleString('fr-FR',{timeZone:'America/Guadeloupe'}):''} · Les annonces sont tirées du programme de Voukoum.</small></div>
 <div id="v-route" class="vblock"><div class="vcap">An lari · Heures de Guadeloupe</div>
 <div class="vhead"><h2>Parcours</h2><select aria-label="Choisir la sortie" id="vselect">${events.map(e=>`<option value="${safe(e.id)}">${date(e)} · ${safe(e.type)}</option>`).join('')}</select></div>
 <div class="vlinks">${visit(watch.vouArretes)}</div>
 <div id="vdecision" aria-live="polite"></div><div class="vsplit"><div id="vinfo" aria-live="polite"></div><div id="vmap" aria-label="Carte des départs et des passages"></div></div></div>
 <div class="vblock" id="v-agenda"><div class="vcap">${countEvents(events.length)} · ${events.filter(e=>e.type==='Déboulé').length} déboulés</div>
 <div class="vhead"><h2>Dékatman Mas 2027</h2>${link(g.links['Programme 2027'],'Livret du groupe · PDF 54 Mo')}</div>
 <div id="vfilters"></div><div id="vlist"></div></div>
 <div class="vblock vstory" id="v-portrait">
 <div class="vcap">Portrait musical</div><h2>La rue pour studio</h2><p>Cinquante musiciens, deux morceaux et, pour salle d’enregistrement, une rue de Badibou. Sur <em>An Lari La</em>, Voukoum fait entrer son quartier dans le disque.</p>
 <div class="vby"><b>Kannaval 971</b> <span>1ᵉʳ janvier 2027</span> <span>Portrait d’après les archives de Voukoum</span></div>
 <div class="vchapter">
 <div><h2>Après le feu de Vaval</h2>
 <p class="vopening">On venait de brûler Vaval. À Basse-Terre, le carnaval de 1988 était fini. Pour les habitants réunis le 20 mars au Bas-du-Bourg, il restait une question à régler. Qui allait décider de la culture du quartier ?</p>
 <p>Dans le récit qu’en fait le mouvement, c’est à cette réunion que les gens de Badibou entendent pour la première fois le nom de Voukoum. Le mot évoque le chahut, le tapage. Le Mouvman Kiltirèl Gwadloup tient à préciser ce qu’il entend par là.</p>
 <blockquote>« C’est un désordre organisé, pas une anarchie »<cite>${link(site+'about','Voukoum, historique du mouvement')}</cite></blockquote>
 <p>La première mise à l’épreuve a lieu au carnaval de 1989. Cette année-là, le mouvement se constitue aussi en association. Il se donne deux chantiers qui se rejoignent dans la rue, la recherche sur les mas traditionnels et la pratique de la <em>mizik a mas gro siwo</em> de Basse-Terre.</p></div>
 <figure><img loading="lazy" src="${photos[0]}" alt="Le drapeau rouge de Voukoum au-dessus du cortège" referrerpolicy="no-referrer"><figcaption>Le nom du mouvement au-dessus du cortège. Photo publiée par Voukoum.</figcaption></figure></div>
 <div class="vchapter vother"><div><h2>Comment faire marcher un tambour ?</h2>
 <p>Un ka à porter sur la durée d’un déboulé, c’est une question de poids et d’encombrement. Les musiciens de Voukoum en réduisent le format, prennent des baguettes et adaptent à ces instruments les sept rythmes de base du gwoka.</p>
 <p>Leur dossier de presse raconte ce que les enfants apprennent en atelier, dès cinq ans. Avant de jouer, il y a de quoi fabriquer. Sur la liste du matériel, on trouve des fûts métalliques, des cercles de fer, des cordes de marin et des peaux de chèvre. Un peu plus bas, des manches à balai et des tringles à rideaux.</p>
 <p>La leçon passe ensuite d’un registre à l’autre. On distingue la basse, le médium qui chante, celui qui accompagne, puis l’aigu. Le chacha et la conque de lambi ont aussi leur place dans cet orchestre de marche.</p>
 <div class="vfoot">${link(site+'genese','La genèse du groupe')} ${link(press+'#page=8','Ateliers, pages 8 et 9')}</div></div>
 <figure>${photoTag(1,'Tambours de différentes tailles réunis autour de fleurs')}<figcaption>Les peaux tournées vers l’objectif, les tambours laissent voir leurs différences de diamètre. Archives de Voukoum.</figcaption></figure></div>
 </div>
 <div class="vblock vdiscs" id="v-culture"><div class="vcap">Chants de Voukoum</div><h2>À écouter avant le déboulé</h2>
 <div class="songs">${link('https://music.apple.com/fr/song/1796874322','01　Kominikasyon')} ${link('https://music.apple.com/fr/song/1796835448','02　Kréyòl An Karayib-La')}</div>
 <small>Sur Apple Music, ouvre « Paroles » si l’option est disponible pour le titre.</small>
 <div class="vcap">Discographie du mouvement</div><div class="vhead"><h2>Du trottoir au studio</h2>${link(g.links['Apple Music'],'Écouter sur Apple Music')}</div>
 <p>Pour <em>Live An Lari La</em>, cinquante musiciens jouent en pleine rue. Pour <em>Kwayandiz é Trans’</em>, ils sont cent en studio. Entre les deux, on reste au Bas-du-Bourg.</p>
 <div id="v-records" role="group" aria-label="Choisir une pochette pour lire sa notice">${discs.map(([i,title],n)=>`<button data-album="${n}" aria-pressed="false" aria-controls="v-liner">${photoTag(i,'')}<span>${safe(title)}</span></button>`).join('')}</div>
 <div id="v-liner" aria-live="polite"></div><div class="vfoot">${link(site+'untitled','Les pochettes et les versos')} ${link(press+'#page=10','Discographie, pages 10 à 14')}</div></div>
 <div class="vblock vstory vfinal"><div class="vchapter"><div><div class="vcap">Le répertoire vivant</div><h2>Ce que le mas garde en mémoire</h2>
 <p>Sur le disque de 1999, une voix mène la danse. Celle d’Aksidan, Charlotte Sylvanie Mola à l’état civil. À 77 ans, cette spécialiste du bèlè improvise sur les petits événements du quotidien. Une histoire entre voisins suffit à faire chanson. Cette fois, Voukoum accompagne.</p>
 <p>Dans la rue aussi, le mouvement sait à qui il doit ses gestes. Le 10 janvier 2027, le <em>Mas-a-Kongo</em> rend hommage à Guy Pommier, une figure de la danse sur bâton. Voukoum rappelle que ce mas a d’abord servi à tourner en dérision les travailleurs congolais engagés en Guadeloupe. Le groupe y lit aujourd’hui une forme d’insoumission.</p>
 <p>Le 19 février 2027, Aksidan aurait eu 105 ans. Pour son anniversaire, Voukoum annonce un konvwa au cimetière à 16 h, puis un repas au local à 17 h 30. À Badibou, le carnaval continue après les cendres.</p>
 <div class="vfoot">${link(site+'mas-a-kongo-guy-pommier','Le récit du Mas-a-Kongo')} ${link(site+'cd-aksidan-pi-voukoum','Aksidan et le bèlè')}</div></div>
 <figure>${photoTag(12,'Le cortège du Mas-a-Kongo, bandeaux rouges autour des têtes')}<figcaption>Les bandeaux rouges du Mas-a-Kongo. Photo tirée de la page consacrée à Guy Pommier, sur le site de Voukoum.</figcaption></figure></div>
 <div class="vbridge">${events.filter(e=>['vou0110','vou0219'].includes(e.id)).map(e=>go(e,date(e)+' · '+safe(e.title))).join('')}</div></div>
 <div class="vblock" id="v-mur"><div class="vcap">Dans la rue avec Voukoum</div><h2>Vos photos et commentaires</h2><p>Tu étais dans le cortège ? Partage ta photo ou raconte ton déboulé.</p><div id="group-wall"></div></div>
 <div class="vblock vcredits">Page indépendante de Kannaval 971 · ${link(site,'Photos et pochettes · Voukoum')} ${logo?link(logo.source,'Emblème sur HelloAsso'):''} ${link(site+'contact','Contacter le groupe')}</div></div>`;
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
 $('.vshell').style.setProperty('--visuel','url("'+photo.src+'")');
 let slide=0;
 const displaySlide=(index,tries=0)=>{
  slide=index;
  photo.onerror=()=>{
   if(!photo.isConnected)return;
   if(tries+1<slides.length)displaySlide((index+1)%slides.length,tries+1);
   else{photo.hidden=true;$('.vgallery span').textContent='Photos indisponibles'}
  };
  photo.hidden=false;
  photo.alt=slides[index][1];
  if(photo.getAttribute('src')!==slides[index][0])photo.src=slides[index][0];
  else if(photo.complete&&!photo.naturalWidth)return photo.onerror();
  $('.vgallery span').textContent=(index+1)+' / '+slides.length;
 };
 displaySlide(Number(prevSlide||1)-1);
 const album=n=>{
  const [,title,meta,summary,slug]=discs[n];
  $('#v-records').querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===n));
  $('#v-liner').innerHTML=`<div><div class="vcap">${safe(meta)}</div><h3>${safe(title)}</h3></div><div><p>${safe(summary)}</p>${link(site+slug,'Notice de Voukoum')}</div>`;
 };
 album(Number(prevRecord||0));
 $('#v-records').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
  album(i);
  const liner=$('#v-liner');
  if(liner.getBoundingClientRect().bottom>innerHeight)liner.scrollIntoView({block:'nearest'});
 });
 $('.vgallery').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>displaySlide((slide+(i?1:-1)+slides.length)%slides.length));
 const map=vouMap=L.map('vmap',{scrollWheelZoom:false,attributionControl:true});
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 const layer=L.layerGroup().addTo(map);
 const show=(e,scroll)=>{
  $('#vselect').value=e.id;
  history.replaceState(null,'','#g-voukoum'+(scroll?'/'+e.id:''));
  const lakou=atLakou(e), path=published(e)?e.path:null;
  const doc=decision(e), ordered=doc?.kind==='ordered';
  const drawDoc=doc&&(!path||e.betweenJunctions)&&!watch.routes?.[e.id]?.hold;
  const pin=e.betweenJunctions?pins(e):path?.[0]||pins(e);
  const docs=$('#vdecision');
  docs.innerHTML=(doc?`<div><strong>${drawDoc?status(e):'Arrêté municipal'}</strong> ${link(doc.url,'Lire le PDF')}</div>`:'')+
   (drawDoc&&doc.lines?.length?`<span class="vkey ${ordered?'ordered':''}">${ordered?'Tronçons entre carrefours · '+doc.lines.length:'Voies possibles · '+doc.lines.length+' localisées, sans ordre de passage'}</span>`:'')+
   (watch.municipal?.status==='offline'?'Accès aux arrêtés indisponible. Nouvelle tentative automatique.':watch.municipal?.status==='incomplete'?'Certains arrêtés restent illisibles. Nouvelle tentative automatique.':'');

  const center=pin||data.towns[e.city].slice(1);
  const steps=(path&&e.steps?.length?e.steps:null)||({vou0115:['Lakou Voukoum','Baillif','Retour à Basse-Terre'],vou0129:['Mairie de Saint-Claude','Basse-Terre'],vou0205:['Gourbeyre','Basse-Terre'],vou0209:['Plage de Rivière-Sens','Basse-Terre'],vou0219:['Cimetière','Local de Voukoum à 17 h 30']})[e.id];
  const other=!path&&({vou0115:'97104',vou0129:'bt',vou0205:'bt',vou0209:'bt'})[e.id];
  const street=e.type==='Déboulé', hour=rdv(e);
  const stops=[];
  if(path&&!e.betweenJunctions){
   const lengths=[0];
   for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+map.distance(path[i-1],path[i]));
   const total=lengths.at(-1);
   for(let n=0;n<=4;n++){
    const dist=total*n/4;
    const i=Math.max(1,lengths.findIndex(v=>v>=dist));
    const r=(dist-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
    const pt=path[i].map((v,j)=>path[i-1][j]+r*(v-path[i-1][j]));
    if(n===4&&map.distance(pt,path[0])<35){stops[0].name='Départ et retour';continue}
    stops.push({pt,name:n===0?'Départ':n===4?'Arrivée':`À ${Math.round(dist)} m du départ`});
   }
  }
  $('#vinfo').innerHTML=`<div class="vcap">${date(e)} · ${safe(e.type)}</div><h3>${safe(e.title)}</h3>
  ${e.theme?`<div>${safe(e.theme)}</div>`:''}<div class="vtimes">${hour?`<div>Rassemblement<b>${safe(hour)}</b></div>`:''}<div>${street?'Départ':'Horaire'}<b>${safe(clock(e))}</b></div></div>
  <strong>${safe(place(e))}</strong>${lakou?'<br>Rue Arnaud Sylvie, Bas-du-Bourg':''}
  ${steps?`<ol>${steps.map(s=>`<li>${safe(s)}</li>`).join('')}</ol>`:''}
  ${!hour&&e.note&&!steps?`<p>${safe(e.note)}</p>`:''}
  ${other?'<button id="vwide" aria-pressed="false">Voir les communes</button>':''}<p>${!pin&&!path?'Secteur indicatif. Point de rendez-vous à préciser. ':pin&&!lakou?'Repère du site, point de rencontre indicatif. ':''}${street&&!path&&!doc?'Parcours rue par rue à confirmer.':''}${safe(watch.routes?.[e.id]?.hold?' Tracé suspendu.':watch.routes?.[e.id]?.stale?' Tracé à revérifier.':'')}</p>
  ${drawDoc?'<div id="vstreets"></div>':''}${path&&!e.betweenJunctions?`<h4>Où voir passer Voukoum ?</h4><p>Repères calculés le long du tracé. Vérifie sur place l’accès public au bord de la rue.</p><div id="vstops">${stops.map((s,i)=>`<button data-stop="${i}">${i+1} · ${s.name}</button>`).join('')}<button id="vfull">Revoir tout le tracé</button></div>`:street&&pin&&!doc?'<p>Pour voir le départ, rejoins le secteur du rassemblement avant '+safe(clock(e))+'.</p>':''}
  <div class="vsources">${link(g.links['Programme 2027']+({'vou0103':'#page=7','vou0129':'#page=15','vou0209':'#page=20'}[e.id]||''),'Programme officiel')} ${path&&watch.routes?.[e.id]?.url?link(watch.routes[e.id].url,'Source du tracé'):''}</div>
  ${pin?link(navigate(pin),street?'Aller au départ':'Y aller'):''}<button id="vcal">＋ Calendrier</button><button data-event="${safe(e.id)}">Photos de cette date</button>`;
  $('#vcal').onclick=()=>vouICS(e);
  map.closePopup();layer.clearLayers();map.invalidateSize();
  const here=$('#vmap');
  if(path&&!e.betweenJunctions){
   L.polyline(path,{color:'white',weight:10}).addTo(layer);
   const line=L.polyline(path,{color:'#9c1749',weight:6}).addTo(layer);
   const full=()=>{map.closePopup();map.fitBounds(line.getBounds(),{padding:[30,30],animate:false})};
   full();
   $('#vfull').onclick=full;
   const popup=(pt,name)=>`<strong>${safe(name)}</strong><br>${link(navigate(pt),'Itinéraire vers ce point')}`;
   line.on('click',ev=>L.popup().setLatLng(ev.latlng).setContent(popup([ev.latlng.lat,ev.latlng.lng],'Point sur le tracé')).openOn(map));
   stops.forEach(({pt,name},i)=>{
    const marker=L.marker(pt,{title:name,icon:L.divIcon({className:'vnumber',html:String(i+1),iconSize:[30,30]})}).addTo(layer).bindPopup(popup(pt,name));
    $('#vstops').children[i].onclick=()=>{here.scrollIntoView({block:'center'});map.setView(pt,17,{animate:false});marker.openPopup()};
   });
  }else{
   map.setView(center,pin?17:13,{animate:false});
   if(pin)L.marker(pin,{icon:L.divIcon({className:'vdot',iconSize:[22,22]})}).addTo(layer).bindTooltip(safe(e.place),{permanent:true,direction:'top',offset:[0,-12]}).bindPopup(link(navigate(pin),'Y aller'));
  }
  if(drawDoc&&(doc.lines?.length||doc.crossings?.length)){
   const bounds=L.latLngBounds([]), list=$('#vstreets');
   const group=document.createElement('details');
   group.open=ordered;
   group.innerHTML=`<summary>${ordered?'Carrefours du parcours':'Voir les rues possibles'}</summary>`;
   list.append(group);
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
   (doc.crossings||[]).forEach(({name,pt},i)=>{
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

function vouICS(e,g={name:'Voukoum',id:'voukoum'}) {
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
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kannaval 971//Groupes//FR',
    'BEGIN:VEVENT', 'UID:' + e.date + '-' + e.id + '@moipastoi971.github.io',
    'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(start),
    'SUMMARY:' + escapeText(g.name+' · ' + e.title), 'LOCATION:' + escapeText(place),
    'DESCRIPTION:' + escapeText([e.note, e.theme, 'Heure de Guadeloupe : ' + e.time].filter(Boolean).join('\n')),
    'URL:https://moipastoi971.github.io/kannaval-971/#g-'+g.id+'/'+e.id,
    'END:VEVENT', 'END:VCALENDAR', ''
  ].map(fold).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([calendar], {type:'text/calendar;charset=utf-8'}));
  a.download = g.id+'-' + e.date + '.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
