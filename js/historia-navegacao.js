/* Atalhos para os anos cadastrados. Os registros continuam legíveis sem JS. */
(() => {
  'use strict';
  const timeline = document.querySelector('.gp-cronologia');
  if (!timeline || timeline.querySelector('.gp-anos')) return;
  const years = new Map();
  for (const item of timeline.querySelectorAll('.gp-marco')) {
    const year = item.querySelector('.gp-ano')?.textContent.trim();
    if (!year) continue;
    item.dataset.year = year;
    if (years.has(year)) continue;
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
    link.setAttribute('aria-controls', item.id);
    nav.append(link);
    return link;
  });
  const list = document.createElement('div');
  list.className = 'gp-marcos';
  list.append(...timeline.children);
  timeline.append(nav, list);

  const wide = matchMedia('(min-width:901px)');
  const records = [...list.querySelectorAll('.gp-marco')];
  const fromHash = () => items.findIndex(item => '#' + item.id === location.hash);
  let active = -1;
  let selected;
  let frame;
  function show(index) {
    if (active === index) return;
    links[active]?.removeAttribute('aria-current');
    active = index;
    const link = links[index];
    link.setAttribute('aria-current', 'location');
    for (const record of records) {
      record.hidden = wide.matches && record.dataset.year !== items[index].dataset.year;
    }
    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
    }
  }
  function track() {
    frame = null;
    if (wide.matches) return;
    if (selected && Math.abs(scrollY - selected.y) < 4) return;
    selected = null;
    let index = 0;
    items.forEach((item, i) => {
      if (item.getBoundingClientRect().top <= Math.min(180, innerHeight * .25)) index = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) index = items.length - 1;
    show(index);
  }
  function schedule() {
    if (!wide.matches && frame == null) frame = requestAnimationFrame(track);
  }
  function jump(index, focus = false) {
    show(index);
    if (wide.matches) {
      if (focus) links[index].focus({preventScroll:true});
      const top = nav.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight / 2) window.scrollTo({top:scrollY + top - 12, behavior:'instant'});
    } else {
      if (focus) items[index].focus({preventScroll:true});
      window.scrollTo({top:scrollY + items[index].getBoundingClientRect().top - nav.offsetHeight - 6, behavior:'instant'});
      selected = {y:scrollY};
    }
  }
  function choose(index) {
    if (location.hash !== links[index].hash) history.pushState(history.state, '', links[index].hash);
    jump(index, true);
  }
  nav.addEventListener('click', event => {
    const i = links.indexOf(event.target.closest('a'));
    if (i < 0 || event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    // O Zenscroll do Quarto também intercepta âncoras no window.
    event.stopPropagation();
    choose(i);
  });
  nav.addEventListener('keydown', event => {
    const i = links.indexOf(event.target);
    if (i < 0 || event.metaKey || event.altKey || event.ctrlKey) return;
    const next = {ArrowRight:i+1, ArrowLeft:i-1, Home:0, End:links.length-1}[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    const index = Math.max(0, Math.min(next, links.length - 1));
    if (wide.matches) choose(index);
    else links[index].focus();
  });

  // Arraste no eixo ou no registro, mantendo a rolagem vertical por toque.
  let start;
  timeline.addEventListener('pointerdown', event => {
    if (!wide.matches || !event.isPrimary || event.button || event.target.closest('.gp-relato a')) return;
    if (event.pointerType === 'mouse' && event.target.closest('p,h2')) return;
    start = {x:event.clientX, y:event.clientY, id:event.pointerId};
  });
  timeline.addEventListener('dragstart', event => {
    if (start) event.preventDefault();
  });
  timeline.addEventListener('pointermove', event => {
    if (start?.id === event.pointerId && Math.abs(event.clientX - start.x) > 10) {
      timeline.setPointerCapture(event.pointerId);
    }
  });
  window.addEventListener('pointerup', event => {
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) < 42 || Math.abs(dx) <= Math.abs(dy)) return;
    const next = active - Math.sign(dx);
    if (links[next]) choose(next);
  });
  window.addEventListener('pointercancel', () => { start = null; });
  wide.addEventListener('change', () => {
    const index = active;
    const visible = timeline.getBoundingClientRect().top < 0 && timeline.getBoundingClientRect().bottom > 0;
    active = -1;
    if (visible) jump(index);
    else show(index);
  });
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', () => requestAnimationFrame(() => {
    if (fromHash() >= 0) jump(fromHash());
    else if (wide.matches) show(0);
    else schedule();
  }));
  list.setAttribute('aria-live','polite');
  show(Math.max(0, fromHash()));
  if (fromHash() >= 0) window.addEventListener('load', () => requestAnimationFrame(() => {
    if (fromHash() >= 0) jump(fromHash());
  }), {once:true});
  else schedule();
})();
