/* Navegação pública: dados já publicados pelo Quarto; sem API ou coleta externa. */
(() => {
  'use strict';
  if (location.pathname.endsWith('/multimidia.html') && location.hash === '#videos') {
    location.replace('noticias.html?videos=1');
    return;
  }
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  // Os campos originais mantêm seus eventos. No celular a busca fica sempre à vista.
  const compact=matchMedia('(max-width: 767px)');
  function groupFilters(box,theses=false){
    if(!box||box.dataset.gpGroup)return;
    const fields=theses?[box]:Array.from(box.querySelectorAll(':scope > label')).slice(1);
    if(!fields.length)return;
    box.dataset.gpGroup='1';
    const panel=make('details',null,'gp-filter-panel');
    const summary=make('summary',theses?'Filtros por coluna':'Mais filtros');
    panel.append(summary);
    const anchor=document.createComment('Filtros');
    fields[0].before(anchor);
    function adapt(){
      if(compact.matches){
        anchor.after(panel);
        panel.append(...fields);
      }else{
        anchor.after(...fields);
        panel.remove();
      }
    }
    function count(){
      const n=fields.filter(f=>Array.from(f.querySelectorAll('select')).some(s=>s.value)).length;
      const used=theses?Array.from(box.querySelectorAll('select')).filter(s=>s.value).length:n;
      summary.textContent=(theses?'Filtros por coluna':'Mais filtros')+(used?' ('+used+')':'');
    }
    box.addEventListener('change',count);
    box.addEventListener('click',()=>requestAnimationFrame(count));
    compact.addEventListener('change',adapt);
    adapt();
  }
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
      status.classList.toggle('visually-hidden',matches.length>0);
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
    groupFilters(controls);controls.hidden=false;render();
  }

  async function initNews(root){
    const controls=root.querySelector('.gp-acervo-controles');
    const results=root.querySelector('.gp-acervo-resultados');
    const original=root.querySelector('.gp-acervo-categorias');
    if(!controls||!results||!original)return;
    // O acervo categorizado e suas URLs continuam disponíveis mesmo sem JavaScript.
    // Só o índice textual é carregado; não há centenas de imagens ocultas.
    let entries;
    try {
      const response=await fetch('indice-noticias.json',{cache:'no-cache'});
      if(!response.ok)throw new Error('Índice indisponível');
      entries=await response.json();
      if(!Array.isArray(entries)||!entries.length)return;
    }catch{
      const note=make('p','A busca está temporariamente indisponível. Consulte as categorias abaixo.','gp-acervo-status');
      original.before(note);return;
    }
    let videos = new URLSearchParams(location.search).get('videos') === '1';
    const allEntries=entries.filter(x=>x&&typeof x.title==='string'&&typeof x.href==='string').map(x=>({...x,text:norm([x.title,x.summary,x.content,x.category].join(' '))}));
    if(!allEntries.length)return;
    const meta=allEntries.filter(x=>!x.videoOnly);
    const search=make('input');search.type='search';search.placeholder='Título ou palavra-chave';
    function label(name,el){const wrap=make('label');wrap.append(make('span',name),el);controls.append(wrap);}
    function select(name,values,all){const el=make('select');for(const [v,t] of [['',all],...values.map(v=>[v,v])]){const o=make('option',t);o.value=v;el.append(o);}label(name,el);return el;}
    label('Buscar',search);
    const category=select('Categoria',[...new Set(allEntries.filter(x=>videos?x.video:!x.videoOnly).map(x=>x.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR')),'Todas');
    const year=select('Ano',[...new Set(allEntries.map(x=>String((videos?x.video?.date:x.date)||'').slice(0,4)).filter(Boolean))].sort().reverse(),'Todos');
    const clear=make('button','Limpar filtros');clear.type='button';controls.append(clear);
    const status=make('p',null,'gp-acervo-status');status.setAttribute('role','status');controls.append(status);
    const clips=allEntries.filter(x=>x.video).map(x=>({...x,...x.video,
      text:norm([x.video.title,x.video.summary,x.category].join(' '))}))
      .sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    let page=1;
    function render(focus=false){
      const words=norm(search.value).split(/\s+/).filter(Boolean);
      const active=videos||words.length>0||category.value||year.value;
      original.hidden=!!active;results.hidden=!active;results.replaceChildren();
      if(!active){status.textContent='';status.classList.add('visually-hidden');return;}
      const matches=(videos?clips:meta).filter(x=>(!category.value||x.category===category.value)&&(!year.value||String(x.date||'').startsWith(year.value))&&words.every(w=>x.text.includes(w)));
      const total=Math.max(1,Math.ceil(matches.length/12));page=Math.min(page,total);const start=(page-1)*12;
      status.classList.toggle('visually-hidden',matches.length>0);
      status.textContent=matches.length?'Exibindo '+(start+1)+'–'+Math.min(matches.length,start+12)+' de '+matches.length+' notícias.':'Nenhum resultado encontrado.';
      if(videos)status.textContent=matches.length?status.textContent.replace('notícias.',matches.length===1?'vídeo.':'vídeos.'):'Nenhum vídeo encontrado.';
      if(!matches.length){results.append(make('p','Experimente outros termos ou limpe os filtros.','gp-acervo-vazio'));return;}
      const list=make('div',null,'gp-noticias-resultados-lista');results.append(list);
      for(const x of matches.slice(start,start+12)){
        const item=make('article',null,'gp-noticia-resultado');
        const heading=make('h3');const link=make('a',x.title);
        // Os links são relativos e gerados pelo finalizador, nunca executados como HTML.
        if(/^(?:noticia-[a-z0-9-]+|registro-[A-Za-z0-9_-]+)\.html$/.test(x.href)||/^noticia\.html#[A-Za-z0-9_-]+$/.test(x.href))link.href=x.href;
        if(videos && x.videoOnly && /^https?:\/\//i.test(x.href)){
          link.href=x.href;link.target='_blank';link.rel='noopener noreferrer';
        }
        if(videos && x.image){
          const src=String(x.image).replace(/^\/img\//,'img/');
          if(/^(img\/|https:\/\/)/i.test(src)){
            const image=make('img');image.alt='';image.loading='lazy';
            image.style.cssText='width:96px;max-width:100%;height:auto';
            image.onerror=()=>image.remove();image.src=src;item.append(image);
          }
        }
        heading.append(link);
        const parts=[x.category];if(/^\d{4}-\d{2}-\d{2}$/.test(x.date||''))parts.push(x.date.split('-').reverse().join('/'));
        item.append(make('p',parts.filter(Boolean).join(' · '),'gp-noticia-resultado-meta'),heading);
        if(x.summary)item.append(make('p',x.summary));
        list.append(item);
      }
      if(total>1){
        const nav=make('nav',null,'gp-noticias-paginacao');nav.setAttribute('aria-label','Páginas dos resultados');
        const buttons=make('div',null,'gp-noticias-paginacao-botoes');nav.append(buttons);results.append(nav);
        function add(t,n,k,disabled=false){const btn=make('button',t,'gp-noticias-pagina-btn');btn.type='button';btn.disabled=disabled;if(k==='number'&&n===page){btn.classList.add('is-current');btn.setAttribute('aria-current','page');}btn.setAttribute('aria-label',k==='number'?'Página '+n+' de '+total:k==='prev'?'Página anterior':'Próxima página');btn.addEventListener('click',()=>{page=n;render(true);});buttons.append(btn);}
        add('‹ Anterior',page-1,'prev',page===1);
        let prev=0;for(const n of [...new Set([1,total,page-1,page,page+1])].filter(n=>n>=1&&n<=total).sort((a,b)=>a-b)){if(n-prev>1){const dots=make('span','…');dots.setAttribute('aria-hidden','true');buttons.append(dots);}add(String(n),n,'number');prev=n;}
        add('Próxima ›',page+1,'next',page===total);
        if(focus){buttons.querySelector('[aria-current=page]')?.focus({preventScroll:true});controls.scrollIntoView({block:'start'});}
      }
    }
    const refresh=()=>{page=1;render();};
    search.addEventListener('input',refresh);category.addEventListener('change',refresh);year.addEventListener('change',refresh);
    clear.addEventListener('click',()=>{
      if(videos){
        videos=false;
        const url=new URL(location.href);
        url.searchParams.delete('videos');
        history.replaceState(history.state,'',url);
        for(const [el,values] of [[category,meta.map(x=>x.category)],[year,meta.map(x=>String(x.date||'').slice(0,4))]]){
          el.length=1;
          const unique=[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
          for(const v of (el===year?unique.reverse():unique))el.add(new Option(v,v));
        }
      }
      search.value='';category.value='';year.value='';refresh();search.focus();});
    groupFilters(controls);controls.hidden=false;render();
  }
  // A tabela original continua disponível sem JavaScript.
  function researchDirectory(table,rows){
    const projects=!!document.getElementById('projetos') && table.matches('.gp-tabela-projetos');
    const page=table.closest(projects?'.pagina-projetos':'.linhas-pesquisa-page');
    if(!page||!rows.length)return;
    const list=make('div',null,'gp-lines');
    const entries=rows.map(row=>{
      const [main,...fields]=row.cells;
      const item=make('details'),heading=make('summary');
      item.id=row.id;
      const title=make('strong',main.querySelector('strong').textContent,'gp-line-title');
      const groups=make('div',null,'gp-line-groups');
      for(const cell of fields){
        if(!cell.textContent.trim()||cell.textContent.trim()==='—'||cell.querySelector('.gp-tabela-auxiliar'))continue;
        const label=cell.dataset.label;
        const group=make('div');
        group.append(make('strong',label),...cell.childNodes);
        groups.append(group);
      }
      heading.append(title);
      item.append(heading,...main.querySelectorAll('p'),groups);
      if(!groups.children.length&&!main.querySelector('p'))groups.append(fields[0].textContent);
      list.append(item);
      return item;
    });
    table.closest('.gp-tabela-rolagem').replaceWith(list);
    const intro=page.querySelector('.gp-tabela-introducao');
    if(intro)page.append(intro);
    return entries;
  }
  function tableSearch(table) {
    const rows=Array.from(table.querySelectorAll('tbody tr'));
    if(!rows.length||rows.length<2&&!table.closest('.linhas-pesquisa-page')&&!document.getElementById('projetos'))return;
    const index=rows.map(row=>norm(Array.from(row.cells,c=>c.textContent).join(' ')));
    const bar=make('div',null,'gp-table-search');
    const field=make('input');
    field.type='search';
    field.placeholder='Tema, título ou nome';
    field.setAttribute('aria-label','Filtrar tabela por tema, título ou nome');
    const count=make('span');
    count.setAttribute('role','status');
    const clear=make('button','Limpar');
    clear.type='button';
    bar.append(field,clear,count);
    (table.closest('.gp-tabela-rolagem')||table).before(bar);
    const entries=researchDirectory(table,rows);
    if(entries)bar.classList.add('gp-directory-search');
    const displayed=entries||rows;
    function filter(){
      const words=norm(field.value).split(/\s+/).filter(Boolean);
      let total=0;
      displayed.forEach((row,i)=>{
        row.hidden=!words.every(word=>index[i].includes(word));
        if(!row.hidden)total++;
        if(entries)row.open=words.length>0&&!row.hidden;
      });
      count.classList.toggle('visually-hidden',total>0);
      count.textContent=total?(entries?'':total+' de '+rows.length):'Nenhum resultado';
      clear.disabled=!field.value;
    }
    field.addEventListener('input',filter);
    clear.addEventListener('click',()=>{field.value='';filter();field.focus()});
    function revealTarget(){
      if(entries){
        const entry=entries.find(item=>item.matches(':target'));
        if(!entry)return;
        if(entry.hidden){field.value='';filter()}
        entry.open=true;
        entry.scrollIntoView();
        return;
      }
      const target=table.querySelector(':target');
      if(!target?.closest('tr[hidden]'))return;
      field.value='';
      filter();
      target.scrollIntoView();
    }
    window.addEventListener('hashchange',revealTarget);
    filter();
    if(entries)revealTarget();
  }
  function sectionLinks(page){
    const groups=[
      ['Pesquisa',{linhas:'Linhas',projetos:'Projetos',publicacoes:'Publicações',teses:'Teses e dissertações',arvore:'Árvore do conhecimento'}],
      ['O GPENSC',{grupo:'Quem somos',historia:'História',parcerias:'Parcerias'}],
      ['Divulgação científica',{conteudos:'Visão geral',biblioteca:'Biblioteca',multimidia:'Podcasts','ciencia-sociedade':'Ciência para a sociedade',resultados:'Resultados'}]
    ];
    const header=document.querySelector('main .gp-illustrated-lead, main .gp-thesis-hero') || document.getElementById('title-block-header');
    if(!header||page==='arvore.html')return;
    for(const [title,links] of groups){
      if(!Object.hasOwn(links,page.replace(/\.html$/,'')))continue;
      const nav=make('nav',null,'gp-section-links');
      nav.setAttribute('aria-label',title);
      for(const [key,name] of Object.entries(links)){
        const a=make('a',name);
        const brief={teses:'Teses',arvore:'Árvore','ciencia-sociedade':'Ciência e sociedade'}[key];
        if(brief){
          a.textContent='';
          a.append(make('span',name,'gp-link-long'),make('span',brief,'gp-link-short'));
          a.setAttribute('aria-label',name);
        }
        a.href=key+'.html';
        if(page===key+'.html')a.setAttribute('aria-current','page');
        nav.append(a);
      }
      header.after(nav);
    }
  }
  // Índice local de páginas públicas. Funciona sem serviços de pesquisa externos.
  function pageFinder(current){
    const nav=document.querySelector('#quarto-header .navbar-container');
    if(!nav||!window.HTMLDialogElement||document.getElementById('gp-finder'))return;
    const groups=[
      ['O GPENSC',[
        ['index','Página inicial','início home'],['grupo','Quem somos','equipe integrantes pesquisadores egressos'],
        ['historia','Nossa história'],['parcerias','Parcerias nacionais e internacionais','colaboração mapa']]],
      ['Pesquisa',[
        ['pesquisa','Pesquisa'],['linhas','Linhas de pesquisa'],['projetos','Projetos de pesquisa'],
        ['arvore','Árvore do conhecimento','conexões 3D vínculos'],['arvore.html#2d','Árvore em 2D','mapa conexões'],
        ['publicacoes','Publicações','artigos periódicos'],['teses','Teses e dissertações','defesas mestrado doutorado']]],
      ['Formação',[
        ['extensao','Extensão'],['ensino','Ensino','aulas cursos workshops']]],
      ['Divulgação científica',[
        ['conteudos','Divulgação científica'],['biblioteca','Biblioteca','livros cartilhas materiais educativos'],
        ['multimidia','Podcasts','multimídia áudio'],['ciencia-sociedade','Ciência para a sociedade','impacto social'],
        ['resultados','Resultados de pesquisas']]],
      ['Informações',[
        ['noticias','Notícias','instagram vídeos'],['agenda','Agenda','calendário eventos'],['contato','Contato','e-mail endereço']]]
    ];
    const trigger=make('button',null,'gp-find-trigger');
    trigger.type='button';trigger.title='Encontrar página';
    trigger.setAttribute('aria-label',trigger.title);
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>';
    nav.append(trigger);
    const dialog=make('dialog');dialog.id='gp-finder';
    const heading=make('div',null,'gp-find-head');
    const label=make('label','Encontrar página');
    label.id='gp-find-title';label.htmlFor='gp-find-input';
    dialog.setAttribute('aria-labelledby',label.id);
    const close=make('button','Fechar');close.type='button';
    heading.append(label,close);
    const field=make('input');field.type='search';field.id=label.htmlFor;
    field.placeholder='Ex. equipe, artigos, agenda';field.autocomplete='off';
    const status=make('p');status.setAttribute('role','status');
    const results=make('div',null,'gp-find-results');
    dialog.append(heading,field,status,results);
    document.body.append(dialog);
    function refresh(){
      const words=norm(field.value).split(/\s+/).filter(Boolean);
      const content=document.createDocumentFragment();
      let count=0;
      for(const [title,links] of groups){
        const block=make('section');
        block.append(make('h2',title));
        for(const [slug,name,keywords=''] of links){
          const key=norm([title,name,keywords,slug].join(' '));
          if(!words.every(w=>key.includes(w)))continue;
          const a=make('a',name);
          a.href=slug.includes('#')?slug:slug+'.html';
          if(current===slug+'.html'&&(slug!=='arvore'||location.hash!=='#2d')||slug==='arvore.html#2d'&&current==='arvore.html'&&location.hash==='#2d')a.setAttribute('aria-current','page');
          block.append(a);count++;
        }
        if(block.childElementCount>1)content.append(block);
      }
      results.replaceChildren(content);results.scrollTop=0;
      status.classList.toggle('visually-hidden',count>0);
      status.textContent=count?(count===1?'1 página':count+' opções'):'Nenhuma página encontrada. Tente outro termo.';
    }
    trigger.onclick=()=>{field.value='';refresh();dialog.showModal();field.focus()};
    close.onclick=()=>dialog.close();
    dialog.onclose=()=>trigger.focus({preventScroll:true});
    field.oninput=refresh;
    field.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'){e.preventDefault();dialog.close();return}
      const first=results.querySelector('a');
      if(e.key==='Enter'&&first){e.preventDefault();first.click()}
      if(e.key==='ArrowDown'&&first){e.preventDefault();first.focus()}
    };
    results.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      const links=Array.from(results.querySelectorAll('a'));
      const i=links.indexOf(e.target)+(e.key==='ArrowUp'?-1:1);
      (i<0?field:links[i])?.focus();
    };
    results.onclick=e=>{
      const a=e.target.closest('a');
      if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;
      dialog.close();
      if(a.pathname.endsWith('/arvore.html')&&location.pathname===a.pathname){
        if(!a.hash){
          e.preventDefault();
          if(location.hash)location.hash='';
          else document.querySelector('.gp-mode[aria-label="Ver árvore 3D"]')?.click();
          return;
        }
        e.preventDefault();
        if(location.hash!=='#2d')location.hash='2d';
        else document.querySelector('.gp-mode[aria-label="Ver mapa 2D"]')?.click();
      }
    };
  }
  function readingOrder(){
    const skip=document.querySelector('body > #quarto-skip-link');
    if(skip){
      const nav=make('nav');
      nav.setAttribute('aria-label','Atalho para o conteúdo');
      skip.before(nav);
      nav.append(skip);
    }
    document.querySelectorAll('.gp-acervo-categorias .gp-noticias-paginacao').forEach((nav,i)=>{
      const title=nav.parentElement.querySelector('.gp-noticias-categoria-titulo')?.textContent.trim();
      nav.setAttribute('aria-label','Páginas de notícias · '+(title||'Seção '+(i+1)));
    });
    document.querySelectorAll('.parcerias-logo-imagem').forEach(img=>{
      const label=img.parentElement.querySelector('.gp-parceria-nome');
      if(!label?.textContent.trim())return;
      img.alt='';
      const missing=()=>{img.hidden=true;img.style.setProperty('display','none','important')};
      img.addEventListener('error',missing,{once:true});
      if(img.complete&&!img.naturalWidth)missing();
    });
    // DataTables recria o cabeçalho de medição ao ordenar e filtrar.
    function prepareTable(table){
      const scroll=table.closest('.dataTables_scrollBody');
      if(!scroll)return;
      // Traduz também o cabeçalho que o DataTables recria ao filtrar.
      scroll.parentElement.querySelectorAll('input[placeholder="All"]').forEach(input=>{
        input.placeholder='Todos';
        const i=input.closest('td,th')?.cellIndex;
        const title=scroll.parentElement.querySelectorAll('.dataTables_scrollHead thead tr:first-child th')[i]?.textContent.trim();
        if(title)input.setAttribute('aria-label','Filtrar por '+title);
      });
      groupFilters(table.closest('.dataTables_wrapper')?.querySelector('.gp-thesis-filters'),true);
      scroll.tabIndex=0;
      scroll.setAttribute('role','region');
      scroll.setAttribute('aria-label','Tabela com rolagem horizontal');
      const headings=scroll.parentElement.querySelectorAll('.dataTables_scrollHead thead th');
      table.querySelectorAll('thead th').forEach((th,i)=>{
        const name=headings[i]?.textContent.trim();
        if(!name||!th.querySelector('.dataTables_sizing')||th.querySelector(':scope > .visually-hidden'))return;
        const label=make('span',name,'visually-hidden');
        th.append(label);
      });
    }
    document.querySelectorAll('.dataTables_scrollBody > table').forEach(prepareTable);
    if(window.jQuery)window.jQuery(document).on('init.dt draw.dt column-sizing.dt',(_,settings)=>{
      if(settings?.nTable)prepareTable(settings.nTable);
    });
  }
  // A tabela continua sendo a fonte dos dados, da busca e da exportação.
  function mobileRecords(){
    const $=window.jQuery;
    if(!$?.fn.dataTable)return;
    const narrow=matchMedia('(max-width: 767px)');
    function install(table){
      const scroll=table.closest('.dataTables_scroll');
      if(!scroll||scroll.dataset.gpCards)return;
      scroll.dataset.gpCards='1';
      const api=$(table).DataTable();
      const labels=api.columns().header().toArray().map(th=>th.textContent.trim());
      const switcher=make('button','Ver tabela completa','gp-view-switch');
      switcher.type='button';
      const list=make('div',null,'gp-records');
      scroll.before(switcher,list);
      // Publicações já oferece cartões com DOI, resumo e referência acima da tabela.
      const publications=!!document.getElementById('gp-obras');
      let full=false;
      function draw(){
        if(publications||!narrow.matches||full)return;
        list.replaceChildren();
        for(const row of table.tBodies[0].rows){
          const card=make('dl');
          Array.from(row.cells).forEach((cell,i)=>{
            if(cell.colSpan>1){card.append(make('dt','Resultados'),make('dd',cell.textContent));return;}
            const value=make('dd');
            const link=cell.querySelector('a[href]');
            const text=cell.textContent.trim();
            if(link)value.append(link.cloneNode(true));
            else if(/^https?:\/\/\S+$/i.test(text)){
              const a=make('a','Abrir link');a.href=text;value.append(a);
            }else value.textContent=text||'—';
            card.append(make('dt',labels[i]),value);
          });
          list.append(card);
        }
      }
      function update(){
        const cards=narrow.matches&&!full;
        scroll.classList.toggle('gp-table-folded',cards);
        switcher.hidden=!narrow.matches;
        switcher.textContent=cards?'Ver tabela completa':publications?'Ocultar tabela':'Ver cartões';
        if(publications){
          const wrapper=api.table().container();
          wrapper.classList.toggle('gp-export-only',cards);
        }
        list.hidden=publications||!cards;
        if(cards)draw();
        else api.columns.adjust();
      }
      $(table).on('draw.dt',draw);
      switcher.onclick=()=>{full=!full;update()};
      narrow.addEventListener('change',update);
      update();
    }
    $(document).on('init.dt',(_,s)=>install(s.nTable));
    document.querySelectorAll('.datatables .dataTables_scrollBody > table').forEach(install);
  }
  function mobileLists(){
    const narrow=matchMedia('(max-width: 767px)');
    function shorten(group,selector,count,label){
      const items=Array.from(group.querySelectorAll(selector));
      if(items.length<=count)return;
      const button=make('button',null,'gp-view-switch');
      button.type='button';
      group.after(button);
      let open=false;
      function render(){
        button.hidden=!narrow.matches;
        button.setAttribute('aria-expanded',String(open));
        button.textContent=open?'Mostrar menos':'Ver mais '+label+' ('+(items.length-count)+')';
        items.slice(count).forEach(el=>el.classList.toggle('gp-compact-hidden',narrow.matches&&!open));
      }
      button.onclick=()=>{
        open=!open;render();
        const target=open?items[count]:items[0];
        target.scrollIntoView({block:'start'});
        target.tabIndex=-1;target.focus({preventScroll:true});
      };
      narrow.addEventListener('change',render);
      render();
    }
    document.querySelectorAll('#gp-acervo-noticias .gp-acervo-categorias .cartoes').forEach(el=>shorten(el,':scope > .nt',2,'notícias'));
    if(location.pathname.endsWith('/biblioteca.html'))
      document.querySelectorAll('main .gp-acervo').forEach(el=>shorten(el,':scope > .gp-acervo-card',4,'materiais'));
  }
  function mobileMenu(){
    const toggle=document.querySelector('#quarto-header .navbar-toggler');
    const menu=document.getElementById('navbarCollapse');
    if(!toggle||!menu)return;
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||!toggle.offsetWidth||toggle.getAttribute('aria-expanded')!=='true'||menu.querySelector('.dropdown-menu.show'))return;
      e.preventDefault();
      toggle.click();
      toggle.focus({preventScroll:true});
    },true);
  }
  function start(){
    mobileMenu();mobileLists();mobileRecords();
    readingOrder();
    document.querySelectorAll('table.gp-tabela-dados').forEach(tableSearch);
    document.querySelectorAll('.nt-corpo > h4, .cartao-data + h4').forEach(h=>{
      h.setAttribute('aria-level','3');
    });
    const news=document.getElementById('gp-acervo-noticias');if(news)initNews(news);
    document.querySelectorAll('[data-gp-acervo]').forEach(init);
    const current=location.pathname.split('/').pop()||'index.html';
    sectionLinks(current);
    pageFinder(current);
    document.querySelectorAll('.contato-card h3, body:has(#resultados) .gp-resultado-card h3').forEach(h=>{
      if(!document.querySelector('main h2'))h.setAttribute('aria-level','2');
    });
    const aliases={ 'projetos.html':'linhas.html','teses.html':'linhas.html','publicacoes.html':'linhas.html','pesquisa.html':'linhas.html','noticia.html':'noticias.html','conteudos.html':'biblioteca.html','ciencia-sociedade.html':'biblioteca.html' };
    const target=aliases[current]||current;
    for(const a of document.querySelectorAll('#quarto-header .navbar a[href]')){
      if(a.classList.contains('dropdown-toggle')||(a.getAttribute('href')||'').startsWith('#'))continue;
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
