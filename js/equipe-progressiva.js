(() => {
  const page = document.querySelector('.pagina-sobre');
  if (!page || page.dataset.progressiveReady) return;
  page.dataset.progressiveReady = 'true';
  const root = page.querySelector('.equipe-diretorio');
  const search = root?.querySelector('#equipe-busca');
  const filter = root?.querySelector('#equipe-categoria-filtro');
  const empty = root?.querySelector('#equipe-filtro-vazio');
  const alumni = page.querySelector('.equipe-arquivo-egressos');
  const mobile = window.matchMedia('(max-width: 767px)');
  const normal = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
  const groups = [...(root?.querySelectorAll('.equipe-categoria-grupo') || [])].map(el => ({
    el, category: normal(el.dataset.equipeCategoria), items: [...el.querySelectorAll('.membro-card')],
    sentinel: el.querySelector('.gp-equipe-progress'), alumni: false
  }));
  if (alumni) groups.push({el: alumni, category: 'egressos', items: [...alumni.querySelectorAll('.equipe-egressos-lista > li')], sentinel: alumni.querySelector('.gp-equipe-progress'), alumni: true});
  const batch = group => group.alumni ? (mobile.matches ? 16 : 24) : (mobile.matches ? 6 : 12);
  let observer;
  const limits = new Map();
  function render() {
    const term = normal(search?.value), category = normal(filter?.value);
    let total = 0;
    for (const group of groups) {
      const matches = group.items.filter(item =>
        (!category || category === group.category) &&
        (!term || normal(item.dataset.busca || item.textContent).includes(term)));
      const limit = !observer || !group.sentinel || term || category ? Infinity : (limits.get(group) ?? batch(group));
      const visible = new Set(matches.slice(0, limit));
      for (const item of group.items) item.hidden = !visible.has(item);
      group.el.hidden = matches.length === 0;
      total += matches.length;
      if (group.alumni) group.el.querySelector('summary').textContent = 'Egressos (' + matches.length + ')';
      if (group.sentinel) {
        const more = matches.length > limit;
        group.sentinel.hidden = !more;
        if (more) observer.observe(group.sentinel);
        else observer?.unobserve(group.sentinel);
      }
    }
    if (empty) empty.style.display = total ? 'none' : 'block';
  }
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      let changed = false;
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.target.hidden) continue;
        const group = groups.find(g => g.sentinel === entry.target);
        if (!group) continue;
        observer.unobserve(entry.target);
        limits.set(group, (limits.get(group) ?? batch(group)) + batch(group));
        changed = true;
      }
      if (changed) render();
    }, {rootMargin: '0px 0px 160px 0px'});
  }
  const reset = () => { for (const group of groups) if (!group.alumni) limits.delete(group); render(); };
  let wasOpen = false, searching = false;
  search?.addEventListener('input', () => {
    const active = Boolean(normal(search.value));
    if (alumni && active && !searching) wasOpen = alumni.open;
    reset();
    if (alumni) alumni.open = active ? !alumni.hidden : wasOpen;
    searching = active;
  });
  filter?.addEventListener('change', reset);
  const resize = () => render(); // Never hide previously revealed profiles on rotation.
  if (mobile.addEventListener) mobile.addEventListener('change', resize);
  else mobile.addListener(resize);
  // Print the complete directory, without progressive hiding.
  let printOpen;
  window.addEventListener('beforeprint', () => { if(alumni){printOpen=alumni.open;alumni.open=true;} for (const group of groups) for (const item of group.items) item.hidden = false; });
  window.addEventListener('afterprint', () => {if(alumni) alumni.open=printOpen;render();});
  render();
})();