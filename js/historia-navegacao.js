/* Navegação acessível da linha do tempo histórica do GPENSC. */
(() => {
  'use strict';
  const timeline = document.querySelector('.historia-linha-tempo');
  if (!timeline || timeline.dataset.navigationReady === 'true') return;
  const items = [...timeline.querySelectorAll('.historia-item')];
  if (items.length < 2) return;
  timeline.dataset.navigationReady = 'true';

  const controls = document.createElement('nav');
  controls.className = 'historia-controles';
  controls.setAttribute('aria-label', 'Navegação pela linha do tempo');

  const makeButton = (label, glyph, direction) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'historia-controle-seta';
    button.setAttribute('aria-label', label);
    button.textContent = glyph;
    button.addEventListener('click', () => {
      const current = Math.max(0, items.findIndex(item =>
        item.offsetLeft >= timeline.scrollLeft + timeline.clientWidth * .35
      ));
      const index = direction > 0
        ? Math.min(items.length - 1, current < 0 ? 0 : current)
        : Math.max(0, current - 1);
      const target = direction > 0 && items[index] === items[current]
        ? Math.min(items.length - 1, index + 1) : index;
      items[target].scrollIntoView({behavior: reducedMotion.matches ? 'auto' : 'smooth', block:'nearest', inline:'start'});
    });
    return button;
  };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const previous = makeButton('Marco anterior', '‹', -1);
  const next = makeButton('Próximo marco', '›', 1);
  const progressWrap = document.createElement('div');
  progressWrap.className = 'historia-progresso';
  const labels = document.createElement('div');
  labels.className = 'historia-progresso-legenda';
  const currentLabel = document.createElement('span');
  currentLabel.className = 'historia-progresso-ano';
  currentLabel.setAttribute('aria-live', 'polite');
  const count = document.createElement('span');
  count.className = 'historia-progresso-contagem';
  labels.append(currentLabel, count);
  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = String(items.length - 1);
  range.step = '1';
  range.value = '0';
  range.setAttribute('aria-label', 'Percorrer os anos da linha do tempo');
  range.className = 'historia-progresso-range';
  range.addEventListener('input', () => {
    const target = items[Number(range.value)];
    target?.scrollIntoView({behavior: reducedMotion.matches ? 'auto' : 'smooth', block:'nearest', inline:'start'});
  });
  progressWrap.append(labels, range);
  controls.append(previous, progressWrap, next);
  timeline.parentNode.insertBefore(controls, timeline);

  let ticking = false;
  const update = () => {
    const center = timeline.scrollLeft + timeline.clientWidth * .35;
    let index = 0;
    items.forEach((item, i) => { if (item.offsetLeft <= center) index = i; });
    range.value = String(index);
    currentLabel.textContent = items[index].querySelector('.historia-ano')?.textContent || '';
    count.textContent = (index + 1) + ' de ' + items.length + ' marcos';
    previous.disabled = index === 0;
    next.disabled = index === items.length - 1;
    ticking = false;
  };
  timeline.addEventListener('scroll', () => {
    if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
  }, {passive:true});
  window.addEventListener('resize', update, {passive:true});
  update();
})();
