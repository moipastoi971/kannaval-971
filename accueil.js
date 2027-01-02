(() => {
 const options = $('#options'), choices = $('#choices'), shortcuts = $('#shortcuts');
 function expand(open) {
  choices.hidden = !open;
  shortcuts.hidden = open;
  options.setAttribute('aria-expanded', String(open));
 }
 function sync() {
  const count = [city.value, kind.value, ['pick','all'].includes(when.value)].filter(Boolean).length;
  options.querySelector('span').textContent = count ? 'Filtres · '+count : 'Filtres';
  for (const button of shortcuts.children) button.setAttribute('aria-pressed',String(button.dataset.period === when.value));
  $('#reset').hidden = !count && !q.value && when.value === 'next';
  $('#agendaTab').setAttribute('aria-pressed',String(!document.body.classList.contains('mapmode')));
  $('#mapTab').setAttribute('aria-pressed',String(document.body.classList.contains('mapmode')));
 }
 options.onclick = () => expand(choices.hidden);
 choices.addEventListener('keydown', e => {
  if(e.key === 'Escape'){expand(false);options.focus()}
 });
 for (const button of shortcuts.children) button.onclick = () => {
  if(!when.onchange)return;
  when.value = button.dataset.period;
  when.dispatchEvent(new Event('change'));
 };
 $('#agendaTab').onclick = () => {if(toggle.onclick)showMap(false)};
 $('#mapTab').onclick = () => {if(toggle.onclick)showMap(true)};
 $('#groupsTab').onclick = () => $('#groups').click();
 const observer = new MutationObserver(sync);
 observer.observe(items,{childList:true});
 observer.observe(document.body,{attributes:true,attributeFilter:['class']});
 sync();
})();
document.querySelector('.intro a').addEventListener('click', event => {
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!toggle.onclick)return;
 const featured = groups.find(g=>g.id==='explosion');
 if(featured){event.preventDefault();group(featured)}
});
