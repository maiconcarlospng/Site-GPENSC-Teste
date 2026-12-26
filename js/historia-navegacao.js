/* Atalhos para os anos cadastrados. Os registros continuam legíveis sem JS. */
(() => {
  'use strict';
  const timeline = document.querySelector('.gp-cronologia');
  if (!timeline || timeline.querySelector('.gp-anos')) return;
  const years = new Map();
  for (const item of timeline.querySelectorAll('.gp-marco')) {
    const year = item.querySelector('.gp-ano')?.textContent.trim();
    if (!year || years.has(year)) continue;
    item.id = 'ano-' + year;
    item.tabIndex = -1;
    years.set(year, item);
  }
  if (years.size < 2) return;
  const nav = document.createElement('nav');
  nav.className = 'gp-anos';
  nav.setAttribute('aria-label', 'Ir para um ano da história do GPENSC');
  const items = [...years.values()];
  const links = [...years].map(([year, item]) => {
    const link = document.createElement('a');
    link.textContent = year;
    link.href = '#' + item.id;
    nav.append(link);
    return link;
  });
  const list = document.createElement('div');
  list.className = 'gp-marcos';
  list.append(...timeline.children);
  timeline.append(nav, list);

  // Um único ano ativo, inclusive quando os últimos marcos cabem juntos na tela.
  let active = -1;
  let frame;
  let selected;
  function jump() {
    const index = items.findIndex(item => '#' + item.id === location.hash);
    if (index < 0) return schedule();
    const target = items[index];
    const inset = matchMedia('(max-width:900px)').matches ? nav.offsetHeight + 6 : 12;
    target.focus({preventScroll:true});
    window.scrollTo({top:scrollY + target.getBoundingClientRect().top - inset, behavior:'instant'});
    selected = {index, y:scrollY};
    schedule();
  }
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
    jump();
  });
  function update() {
    frame = null;
    const line = Math.min(180, innerHeight * .25);
    let index = 0;
    items.forEach((el, i) => {
      if (el.getBoundingClientRect().top <= line) index = i;
    });
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    if (atEnd) index = items.length - 1;
    if (selected && Math.abs(scrollY - selected.y) < 4) index = selected.index;
    else selected = null;
    if (active === index) return;
    links[active]?.removeAttribute('aria-current');
    active = index;
    const link = links[index];
    link.setAttribute('aria-current', 'location');
    if (nav.scrollWidth > nav.clientWidth && !nav.contains(document.activeElement)) {
      nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
    }
  }
  function schedule() {
    if (frame == null) frame = requestAnimationFrame(update);
  }
  nav.addEventListener('keydown', event => {
    const i = links.indexOf(event.target);
    if (i < 0 || event.metaKey || event.altKey || event.ctrlKey) return;
    const next = {ArrowRight:i+1, ArrowDown:i+1, ArrowLeft:i-1, ArrowUp:i-1, Home:0, End:links.length-1}[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    links[Math.max(0, Math.min(next, links.length - 1))].focus();
  });
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', () => requestAnimationFrame(jump));
  timeline.addEventListener('load', schedule, true);
  if (location.hash) window.addEventListener('load', () => requestAnimationFrame(jump), {once:true});
  update();
})();
