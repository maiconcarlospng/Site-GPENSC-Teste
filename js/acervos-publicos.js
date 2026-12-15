/* Navegação pública: dados já publicados pelo Quarto; sem API ou coleta externa. */
(() => {
  'use strict';
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  function init(root) {
    if(root.dataset.gpReady) return;
    const cards = Array.from(root.querySelectorAll('[data-gp-filter-item]'));
    const controls = root.querySelector('.gp-acervo-controles');
    const pagination = root.querySelector('.gp-acervo-paginacao');
    if (!cards.length || !controls || !pagination) return;
    root.dataset.gpReady = '1';
    const teaching = root.dataset.gpAcervo === 'ensino';
    const limit = Number(root.dataset.gpLimite) || 12;
    const meta = cards.map(el => ({el, text:norm((el.dataset.gpConteudo || '')+' '+el.textContent), category:el.dataset.gpCategoria||'',year:el.dataset.gpAno||'',day:el.dataset.gpDia||''}));
    const search = make('input'); search.type='search'; search.placeholder=teaching?'Título ou atividade':'Título ou palavra-chave';
    const wrap = (name, input) => { const l=make('label');l.append(make('span',name),input);controls.append(l); };
    const select = (name, items, all) => {
      const s=make('select');
      for(const [val, label] of [['',all],...items]){const o=make('option',label);o.value=val;s.append(o);}
      wrap(name,s);return s;
    };
    wrap('Buscar', search);
    const unique = key => [...new Set(meta.map(x=>x[key]).filter(Boolean))];
    const categories = unique('category').sort((a,b)=>a.localeCompare(b,'pt-BR'));
    const category = select(teaching?'Tipo de atividade':'Categoria',categories.map(c=>[c,c]),'Todas');
    const years = unique('year').sort((a,b)=>b.localeCompare(a));
    const year = select('Ano',years.map(y=>[y,y]),'Todos');
    let period=null;
    const statusOf=x=>!x.day?'sem-data':x.day>=today?'futuras':'anteriores';
    if(teaching) {
      period=select('Período',[['futuras','Próximas atividades'],['anteriores','Atividades anteriores'],['sem-data','Data a confirmar']],'Todos');
      meta.sort((a,b)=>{
        const rank={futuras:0,anteriores:1,'sem-data':2};
        const diff=rank[statusOf(a)]-rank[statusOf(b)];
        if(diff)return diff;
        return statusOf(a)==='futuras'?a.day.localeCompare(b.day):b.day.localeCompare(a.day);
      });
      const grid=cards[0].parentElement;
      for(const x of meta){
        grid.append(x.el);
        x.el.append(make('p',{'futuras':'Próxima atividade','anteriores':'Atividade anterior','sem-data':'Data a confirmar'}[statusOf(x)],'gp-ensino-periodo'));
      }
    }
    const reset = make('button','Limpar filtros');reset.type='button';controls.append(reset);
    const status=make('p',null,'gp-acervo-status');status.setAttribute('role','status');controls.append(status);
    const empty=make('p','Nenhum resultado. Experimente outros termos ou limpe os filtros.','gp-acervo-vazio');empty.hidden=true;pagination.before(empty);
    const nav=make('nav',null,'gp-noticias-paginacao');nav.setAttribute('aria-label','Paginação do acervo');
    const buttons=make('div',null,'gp-noticias-paginacao-botoes');nav.append(buttons);pagination.append(nav);
    let page=1;
    function render(moveFocus=false) {
      const words=norm(search.value).split(/\s+/).filter(Boolean);
      const matches=meta.filter(x=>(!category.value||x.category===category.value)&&(!year.value||x.year===year.value)&&(!period||!period.value||statusOf(x)===period.value)&&words.every(w=>x.text.includes(w)));
      const total=Math.max(1,Math.ceil(matches.length/limit));page=Math.min(page,total);
      const start=(page-1)*limit;
      const showing=new Set(matches.slice(start,start+limit).map(x=>x.el));
      for(const x of meta)x.el.hidden=!showing.has(x.el);
      status.textContent=matches.length?'Exibindo '+(start+1)+'–'+Math.min(matches.length,start+limit)+' de '+matches.length+(teaching?' atividades.':' notícias.'):'Nenhum resultado encontrado.';
      empty.hidden=matches.length!==0;
      pagination.hidden=total<=1;
      buttons.replaceChildren();
      function add(label,next,kind,disabled=false){
        const button=make('button',label,'gp-noticias-pagina-btn gp-noticias-pagina-btn--'+kind);button.type='button';button.disabled=disabled;
        if(kind==='number'&&next===page){button.classList.add('is-current');button.setAttribute('aria-current','page');}
        button.setAttribute('aria-label',kind==='number'?'Página '+next+' de '+total:kind==='prev'?'Página anterior':'Próxima página');
        button.addEventListener('click',()=>{page=next;render(true);});buttons.append(button);
      }
      if(total>1){
        add('‹ Anterior',page-1,'prev',page===1);
        const nums=[...new Set([1,total,page-1,page,page+1])].filter(n=>n>=1&&n<=total).sort((a,b)=>a-b);
        let prev=0;
        for(const n of nums){if(n-prev>1){const dots=make('span','…');dots.setAttribute('aria-hidden','true');buttons.append(dots);}add(String(n),n,'number');prev=n;}
        add('Próxima ›',page+1,'next',page===total);
      }
      if(moveFocus){buttons.querySelector('[aria-current="page"]')?.focus({preventScroll:true});controls.scrollIntoView({block:'start',behavior:'auto'});}
    }
    const refresh=()=>{page=1;render();};
    search.addEventListener('input',refresh);
    for(const control of [category,year,period].filter(Boolean))control.addEventListener('change',refresh);
    reset.addEventListener('click',()=>{search.value='';category.value='';year.value='';if(period)period.value='';refresh();search.focus();});
    controls.hidden=false;render();
  }
  function start(){
    document.querySelectorAll('[data-gp-acervo]').forEach(init);
    const current=location.pathname.split('/').pop()||'index.html';
    const aliases={ 'projetos.html':'linhas.html','teses.html':'linhas.html','publicacoes.html':'linhas.html','pesquisa.html':'linhas.html','noticia.html':'noticias.html','conteudos.html':'biblioteca.html','ciencia-sociedade.html':'biblioteca.html' };
    const target=aliases[current]||current;
    for(const a of document.querySelectorAll('#quarto-header .navbar a[href]')){
      const href=new URL(a.href,location.href);
      if(href.origin!==location.origin||href.pathname.split('/').pop()!==target)continue;
      if(a.classList.contains('nav-link')||a.classList.contains('dropdown-item')){
        if(current===target)a.setAttribute('aria-current','page');
        a.classList.add('gp-nav-atual');
        a.closest('.dropdown')?.querySelector('.dropdown-toggle')?.classList.add('gp-nav-atual');
      }
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
