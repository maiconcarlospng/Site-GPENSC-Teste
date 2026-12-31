/* Calendário público: lê exclusivamente eventos e defesas gerados pelo Quarto. */
(() => {
  'use strict';
  const root = document.querySelector('[data-agenda]');
  const source = document.querySelector('.gp-agenda-dados');
  if (!root || !source) return;

  const entries = [...source.querySelectorAll('[data-dia]')]
    .map(el => ({...el.dataset, titulo:el.textContent.trim()}))
    .filter(item => /^\d{4}-\d{2}-\d{2}$/.test(item.dia))
    .sort((a,b) => a.dia.localeCompare(b.dia));
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date());
  const part = type => parts.find(p => p.type === type).value;
  const today = [part('year'),part('month'),part('day')].join('-');
  const list = root.querySelector('.gp-ag-lista');
  if (!list) return;
  const make = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const monthName = date => date.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  const shortMonth = iso => new Date(Number(iso.slice(0,4)),Number(iso.slice(5,7))-1,1)
    .toLocaleDateString('pt-BR',{month:'short'}).replace('.','');

  function show(items, mode = 'month') {
    list.replaceChildren();
    if (!items.length) {
      const state = make('div',undefined,'gp-ag-empty-state');
      if (root.dataset.agenda === 'mes') {
        state.append(make('strong',mode === 'day'
          ? 'Nenhuma atividade nesta data.' : 'Nenhuma atividade agendada.'));
      } else {
        const illustration = document.createElement('img');
        illustration.src = 'img/ilustracoes/agenda.svg';
        illustration.alt = '';
        illustration.setAttribute('aria-hidden','true');
        illustration.loading = 'lazy';
        state.append(illustration,
          make('strong',mode === 'day' ? 'Nenhuma atividade nesta data' : 'Sem atividades cadastradas neste mês'),
          make('p',mode === 'day'
            ? 'Escolha outro dia ou veja a programação do mês.'
            : 'Novas reuniões, defesas e eventos aparecem aqui quando forem publicados.'));
      }
      list.append(state);
      return;
    }
    for (const item of items) {
      const card = make('article',undefined,'gp-ag-event');
      const date = make('div',undefined,'gp-ag-event-date');
      date.append(make('strong',String(Number(item.dia.slice(8,10)))),
        make('small',shortMonth(item.dia)));
      const body = make('div',undefined,'gp-ag-event-content');
      if (root.dataset.agenda==='mes' && item.dia.slice(0,4)!==today.slice(0,4))
        date.append(make('small',item.dia.slice(0,4)));
      if (item.tipo) body.append(make('span',item.tipo));
      body.append(make('strong',item.titulo));
      if (item.local) body.append(make('p',item.local));
      if (/^https?:\/\//i.test(item.url || '')) {
        const link = make('a','Mais informações');
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        body.append(link);
      }
      card.append(date,body);
      list.append(card);
    }
  }

  root.hidden = false;
  if (root.dataset.agenda === 'inicio') {
    show(entries.filter(e => e.dia >= today).slice(0,3));
    return;
  }
  const grid = root.querySelector('.gp-ag-grade');
  const period = root.querySelector('[data-periodo]');
  const viewAll = root.querySelector('[data-todos]');
  const more = root.querySelector('[data-mais]');
  const upcoming = entries.filter(item=>item.dia>=today);
  if (!grid || !period) return;
  const narrow = matchMedia('(max-width:800px)');
  const side = root.querySelector('.gp-ag-side');
  const calendar = root.querySelector('.gp-ag-calendar');
  function placeList(){
    if(narrow.matches) calendar.before(side);
    else calendar.after(side);
  }
  placeList();
  narrow.addEventListener('change',placeList);
  let expanded = false;
  let month = new Date(Number(part('year')),Number(part('month'))-1,1);
  let selected = null;
  function render() {
    const y = month.getFullYear(), m = month.getMonth();
    const prefix = y + '-' + String(m+1).padStart(2,'0') + '-';
    const label = monthName(month);
    const events = entries.filter(item => item.dia.startsWith(prefix));
    const items = selected ? events.filter(item=>item.dia===selected) : upcoming;
    root.querySelector('.gp-ag-nav strong').textContent = label.charAt(0).toLocaleUpperCase('pt-BR') + label.slice(1);
    period.textContent = selected
      ? 'Atividades de '+Number(selected.slice(8))+' de '+label
      : 'Próximas atividades';
    viewAll.hidden = !selected;
    if(more){
      more.hidden = !!selected || items.length<=3;
      more.textContent = expanded ? 'Ver menos atividades' : 'Ver mais atividades';
      more.setAttribute('aria-expanded',String(expanded));
    }
    show(selected || expanded ? items : items.slice(0,3),selected ? 'day' : 'upcoming');

    grid.replaceChildren();
    for (const weekday of ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']) {
      grid.append(make('span',weekday,'gp-ag-weekday'));
    }
    for (let i=0;i<(month.getDay()+6)%7;i++) {
      const spacer = make('span',undefined,'gp-ag-empty');
      spacer.setAttribute('aria-hidden','true');
      grid.append(spacer);
    }
    for (let day=1;day<=new Date(y,m+1,0).getDate();day++) {
      const iso = prefix+String(day).padStart(2,'0');
      const count = events.filter(e=>e.dia===iso).length;
      const button = make('button',String(day),'gp-ag-day'+(count?' is-event':''));
      button.type = 'button';
      button.setAttribute('aria-label',day+' de '+label+(count?', '+count+(count===1?' atividade':' atividades'): ', sem atividades'));
      button.setAttribute('aria-pressed',String(iso===selected));
      if (iso===today) button.setAttribute('aria-current','date');
      button.addEventListener('click',()=>{
        selected=selected===iso?null:iso;
        render();
        if(narrow.matches){
          period.focus({preventScroll:true});
          side.scrollIntoView({block:'nearest'});
        } else {
          grid.querySelectorAll('button')[day-1].focus({preventScroll:true});
        }
      });
      grid.append(button);
    }
  }
  for (const button of root.querySelectorAll('[data-mover]')) {
    button.addEventListener('click',()=>{
      month = new Date(month.getFullYear(),month.getMonth()+Number(button.dataset.mover),1);
      selected = null;
      render();
    });
  }
  root.querySelector('[data-hoje]')?.addEventListener('click',()=>{
    month = new Date(Number(part('year')),Number(part('month'))-1,1);
    selected = null;
    render();
  });
  viewAll.addEventListener('click',()=>{
    selected=null;
    render();
    period.focus({preventScroll:true});
  });
  more?.addEventListener('click',()=>{
    expanded=!expanded;
    render();
    if(expanded){
      const firstNew=list.children[3];
      firstNew.tabIndex=-1;
      firstNew.focus({preventScroll:true});
      firstNew.scrollIntoView({block:'nearest'});
    } else {
      period.focus({preventScroll:true});
      side.scrollIntoView({block:'nearest'});
    }
  });
  render();
})();
