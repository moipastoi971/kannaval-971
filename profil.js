'use strict';

function profilePage(g) {
  const {logo,cover,gallery}=visuals[g.id]||{};
  const credit=(asset,label)=>asset?'<p>'+link(asset.source,label+' · '+asset.credit)+(asset.licence?link(asset.licence,'Licence CC BY-SA 4.0'):'')+'</p>':'';
  const thread = 'g-' + g.id;
  const previousQuery = $('#find')?.value || '';
  const previousScroll = dlg.open ? dlg.scrollTop : 0;
  history.replaceState(null, '', '#' + thread);
  const seed = [...g.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const today = local();
  const events = data.events.filter(e => within(e, g));
  const upcoming = events.filter(e => (e.end || e.date) >= today);
  const archives = events.filter(e => (e.end || e.date) < today).reverse();
  const social = {}, references = {};
  for (const [label, url] of Object.entries(g.links || {})) {
    const official = /^(Instagram|Facebook|Apple Music|Site du groupe|Programme 2027|Programme du groupe|YouTube|TikTok)$/i.test(label);
    (official ? social : references)[label] = url;
  }
  const dates = list => list.map(e => {
    const date = fmt(e.date) + (e.end ? ' au ' + fmt(e.end) : '');
    return `<button class="pf-date" data-event="${safe(e.id)}">
      <span>${safe(date)} · ${safe(e.time || 'Horaire à préciser')}</span>
      <strong>${safe(e.title)}</strong>
      ${safe(data.towns[e.city][0])}${e.place ? ' · ' + safe(e.place) : ''}
    </button>`;
  }).join('');
  const songs = g.songs || [];
  const pageLinks = visit(watch.news?.[g.id]);
  dlg.classList.add('profile');
  dlg.dataset.gid=g.id;
  dlg.setAttribute('aria-labelledby', 'pf-name');
  panel.innerHTML = `
    <div class="pf-top">
      <button id="allgroups"><span aria-hidden="true">‹</span> Groupes</button>
      <button id="copygroup"><span aria-hidden="true">↗</span> Partager</button>
    </div>
    <div class="pf-hero ${cover?"has-cover":""} pf-tone-${seed % 6}" style="--spin:${seed % 120 - 60}deg;--step:${12 + seed % 16}deg">
      ${cover?'<img class="pf-cover" data-format="'+safe(cover.type)+'" referrerpolicy="no-referrer" src="'+safe(cover.url)+'" alt="'+safe(cover.type+' · '+g.name)+'">':''}
    </div>
    <div class="identity">
      ${logo?'<img referrerpolicy="no-referrer" class="pf-badge" src="'+safe(logo.url)+'" alt="Visuel de profil de '+safe(g.name)+'">':''}
      <div class="pf-title">
        <p>${safe(g.category)} · ${safe(g.city)}</p>
        <h2 tabindex="-1" id="pf-name">${safe(g.name)}</h2>
      </div>
    </div>
    <nav class="pf-tabs" aria-label="Dans cette fiche">
      <button data-jump="pf-feed">Photos et messages</button>
      <button data-jump="pf-agenda">Sorties${events.length ? ' (' + events.length + ')' : ''}</button>
      ${songs.length ? '<button data-jump="pf-songs">Chants</button>' : ''}
      <button data-jump="pf-more">Liens</button>
    </nav>
    <div class="pf-content">
      <div class="pf-about">
        <p>${safe(g.description)}</p>
        ${visit(social)}
        ${gallery?link(gallery.url,gallery.title):''}
        ${cover||logo?'<details class="credits"><summary>Crédits des visuels</summary>'+credit(logo,'Profil')+credit(cover,'Couverture')+'</details>':''}
      </div>
      <div id="pf-feed" tabindex="-1">
        <h3>Photos et messages</h3>
        <div id="group-wall"></div>
      </div>
      <div class="pf-details">
        <div id="pf-agenda" tabindex="-1">
          <h3>Les sorties de ${safe(g.name)}</h3>
          ${dates(upcoming) || '<p>Aucune prochaine sortie annoncée pour le moment.</p>'}
          ${archives.length ? '<details><summary>Sorties passées (' + archives.length + ')</summary>' + dates(archives) + '</details>' : ''}
        </div>
        <div id="pf-songs" tabindex="-1">
          <h3>Chants et enregistrements</h3>
          ${songs.length ? '<ul>' + songs.map(s => '<li>' + safe(s) + '</li>').join('') + '</ul>' : '<p>Aucun titre vérifié pour le moment.</p>'}
          ${g.links?.['Apple Music'] ? link(g.links['Apple Music'], 'Écouter sur Apple Music') : ''}
        </div>
        <div id="pf-more" tabindex="-1">
          ${pageLinks ? '<h3>Sur leurs pages</h3>' + pageLinks : ''}
          <h3>Sources et repères</h3>
          ${visit(references)}
        </div>
      </div>
    </div>`;
  $('#allgroups').onclick = () => {
    dlg.classList.remove('profile');
    dlg.removeAttribute('aria-labelledby');
    directory();
    const search = $('#find');
    search.value = previousQuery;
    search.dispatchEvent(new Event('input'));
    const row = Array.from(panel.querySelectorAll('[data-g]')).find(el => el.dataset.g === g.id);
    dlg.scrollTop = previousScroll;
    row?.focus({preventScroll:true});
    row?.scrollIntoView({block:'nearest'});
  };
  $('#copygroup').onclick = async ev => {
    const button = ev.currentTarget;
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({title:g.name, url});
      else {
        await navigator.clipboard.writeText(url);
        button.textContent = 'Lien copié';
      }
    } catch (error) {
      if (error.name !== 'AbortError') window.prompt('Lien à copier', url);
    }
  };
  panel.querySelectorAll('[data-jump]').forEach(button => {
    button.onclick = () => {
      const area = document.getElementById(button.dataset.jump);
      area.focus({preventScroll:true});
      area.scrollIntoView({block:'start'});
    };
  });
  dlg.showModal();
  dlg.scrollTop = 0;
  $('#pf-name').focus({preventScroll:true});

  mountWall($('#group-wall'), thread);
}
