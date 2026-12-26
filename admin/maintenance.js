/* Maintenance tools for the GPENSC editorial workspace. */
(() => {
'use strict';
const clean=v=>String(v??'').trim();
const norm=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const isBlank=v=>!clean(v);
const isHttp=v=>/^https?:\/\/[^\s]+$/i.test(clean(v));
const isAlumni=x=>[x.categoria,x.situacao_vinculo,x.papel].some(v=>/egresso|ex-integrante/.test(norm(v)));
const isoDate=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?'Data não informada':d.toLocaleString('pt-BR')};
const clone=x=>JSON.parse(JSON.stringify(x));
function reviewMonths(c,data){const n=Number(data?.prazo_revisao_meses);return Number.isInteger(n)&&n>=1&&n<=60?n:12}
function reviewDue(value,months,now=new Date()){
  const v=Object.prototype.toString.call(value)==='[object Date]'&&!Number.isNaN(value.getTime())?value.toISOString().slice(0,10):clean(value).slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return true;
  const d=new Date(v+'T00:00:00');
  if(Number.isNaN(d.getTime())||localDay(d)!==v||d>now)return true;
  const y=d.getFullYear(),m=d.getMonth()+months,day=d.getDate();
  const target=new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()));
  return target<=now;
}
function localDay(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function reviewSections(collections){return collections.filter(c=>['equipe','projetos','parcerias','materiais'].includes(c.name)||c.name.startsWith('cfg_'))}
function recordKey(x){if(!x)return '';if(clean(x.id))return 'id:'+norm(x.id);if(clean(x.sigla))return 'sigla:'+norm(x.sigla);return [norm(x.nome||x.titulo||x.autor||x.episodio||x.arquivo),clean(x.data||x.ano),norm(x.autores)].join('|')}
function changedFields(a,b){return [...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].filter(k=>JSON.stringify(a?.[k])!==JSON.stringify(b?.[k]))}
function calendarRows(collections,contents){return collections.filter(c=>['eventos','planejamento'].includes(c.name)).flatMap(c=>(contents[c.file]?.itens||[]).map((x,index)=>({collection:c.name,index,title:x.titulo||'Sem título',date:clean(x.data).slice(0,10),status:x.situacao||x.tipo||'',owner:x.responsavel||'',label:c.label})))}
function quality(collections,contents,now=new Date()){
  const out=[];
  const byName=name=>collections.find(c=>c.name===name);
  const items=c=>Array.isArray(contents[c?.file]?.itens)?contents[c.file].itens:[];
  const lineIds=new Set(items(byName('linhas')).map(x=>clean(x.id)).filter(Boolean));
  const projectIds=new Set(items(byName('projetos')).map(x=>clean(x.id)).filter(Boolean));
  const push=(c,index,type,label,level='revisar')=>out.push({collection:c.name,index,type,label,level});
  for(const c of collections){
    const schema=c.fields?.find(f=>f.widget==='list'&&Array.isArray(f.fields))?.fields||[];
    if(!schema.length)continue;
    const rows=items(c);
    rows.forEach((x,i)=>{
      if(!x||typeof x!=='object')return;
      const name=x.nome||x.titulo||x.autor||x.codigo||'Registro '+(i+1);
      for(const f of schema){
        const v=x[f.name];
        if(f.required!==false&&(v==null||v===''||(Array.isArray(v)&&!v.length)))push(c,i,'Obrigatório',name+' · '+(f.label||f.name)+' ausente','erro');
        if(typeof v==='string'&&v.trim()&&Array.isArray(f.pattern)&&f.pattern[0]){try{if(!new RegExp(f.pattern[0]).test(v))push(c,i,'Formato',name+' · '+(f.label||f.name)+' inválido','erro')}catch{}}
      }
      if(c.name==='equipe'){
        if(!isAlumni(x)){
          if(isBlank(x.email))push(c,i,'E-mail',name+' · sem e-mail');
          if(isBlank(x.foto))push(c,i,'Foto',name+' · sem foto');

        }
        if(reviewDue(x.revisado_em,reviewMonths(c,contents[c.file]),now))push(c,i,'Revisão anual',name+' · revisão periódica pendente');
        if(isBlank(x.lattes))push(c,i,'Lattes',name+' · sem Lattes');
        else if(!isHttp(x.lattes))push(c,i,'Lattes',name+' · endereço de Lattes inválido','erro');
      }
      for(const [field,set] of [['linhas_ids',lineIds],['projetos_ids',projectIds]]){
        if(Array.isArray(x[field]))for(const id of x[field])if(clean(id)&&!set.has(clean(id)))push(c,i,'Vínculo',name+' · referência inexistente: '+id,'erro');
      }
      if(c.name==='eventos'&&/^\d{4}-\d{2}-\d{2}$/.test(clean(x.data))&&clean(x.data)<now.toLocaleDateString('sv-SE'))push(c,i,'Evento passado',name+' · evento encerrado','informativo');
    });
  }
  return out;
}
function searchRecords(collections,contents,query){
  const term=norm(query);if(!term)return [];
  const out=[];
  for(const c of collections){
    const items=contents[c.file]?.itens;
    if(!Array.isArray(items))continue;
    items.forEach((x,index)=>{if(x&&norm(JSON.stringify(x)).includes(term))out.push({collection:c.name,index,title:x.nome||x.titulo||x.autor||x.episodio||'Registro '+(index+1),label:c.label})});
  }
  return out;
}
function validateVersion(c,old){
  if(!old||typeof old!=='object'||Array.isArray(old))throw Error('Formato de dados inválido.');
  const schema=c.fields||[],allowed=new Set(schema.map(x=>x.name));
  if(Object.keys(old).some(k=>!allowed.has(k)))throw Error('A versão contém campos incompatíveis com a configuração atual.');
  const list=schema.find(x=>Array.isArray(x.fields)&&x.widget==='list');
  if(list){const known=new Set([...list.fields.map(x=>x.name),'atualizado_em','legenda_instagram','metodo_importacao']);if(!Array.isArray(old[list.name])||old[list.name].some(x=>!x||typeof x!=='object'||Object.keys(x).some(k=>!known.has(k))))throw Error('A estrutura antiga é incompatível com o editor atual. Consulte o histórico no GitHub.')}
  return true;
}
function githubLogin(value){const login=clean(value).replace(/^@/,'');return /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(login)?login:''}
function canManageGitHub(repository,user,mode){
  return mode==='github'&&repository?.permissions?.admin===true&&!!user?.login&&(repository.owner?.type!=='User'||norm(repository.owner.login)===norm(user.login));
}
function commitAuthor(commit){
  const account=commit?.author;
  const login=clean(account?.login);
  const name=login||clean(commit?.commit?.author?.name)||'Autor não identificado';
  const avatar=clean(account?.avatar_url);
  const safeAvatar=/^https:\/\/avatars\.githubusercontent\.com\/[^\s\\]+$/i.test(avatar)?avatar:'';
  return {name,login,avatar:safeAvatar,profile:githubLogin(login)?'https://github.com/'+encodeURIComponent(login):''};
}
function authorMarkup(author,esc){
  const name=author?.name||'Autor não identificado';
  const initial=Array.from(name)[0]?.toUpperCase()||'?';
  const face=author?.avatar?'<span class="gp-author-avatar"><img src="'+esc(author.avatar)+'" alt="" width="28" height="28" loading="lazy" referrerpolicy="no-referrer"></span>':'<span class="gp-author-avatar gp-author-initial" aria-hidden="true">'+esc(initial)+'</span>';
  const label=author?.profile?'<a href="'+esc(author.profile)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+'</a>':esc(name);
  return '<span class="gp-commit-author">'+face+'<span>'+label+'</span></span>';
}
function open(ctx){
  const {root,state,repo,branch,api,esc,toast,batch,openCollection,editItem,stage,review}=ctx;
  const tabs={quality:'Qualidade dos dados',editorial:'Revisão de conteúdos',calendar:'Calendário editorial',links:'Links externos',recordhistory:'Histórico por registro',search:'Busca global',deploy:'Publicações',history:'Histórico e versões',backup:'Backup',access:'Acessos GitHub',help:'Ajuda'};
  const mode=ctx.mode||'editorial';
  const editorial=['editorial','quality','calendar','recordhistory','links','search'];
  const technical=['deploy','history','backup','access'];
  const allowed=mode==='technical'?technical:mode==='help'?['help']:editorial;
  const title=mode==='technical'?'Manutenção técnica':mode==='help'?'Ajuda e manuais':'Gestão editorial';
  const subtitle=mode==='technical'?'Acompanhe a publicação do site, os acessos e as versões de segurança.':mode==='help'?'Consulte orientações de uso e documentação do GPENSC.':'Revise informações, organize o calendário e encontre o conteúdo do grupo.';
  const prefix='/repos/'+repo;
  const gh='https://github.com/'+repo;
  const icons={editorial:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 13l2 2 4-5"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',links:'<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m3 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2"/>',recordhistory:'<path d="M3 12a9 9 0 1 1 3 7M3 4v8h8m1-5v6l4 2"/>',
    quality:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 13l2 2 4-5"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    deploy:'<path d="M4 17a4 4 0 0 1 1-8 7 7 0 0 1 13-1 4.5 4.5 0 0 1 0 9M12 21V10m-4 4 4-4 4 4"/>',
    history:'<path d="M3 12a9 9 0 1 1 3 7M3 4v8h8m1-5v5l4 2"/>',
    backup:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v6c0 4 16 4 16 0v-6"/>',
    access:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4m4-10v6m-3-3h6"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01"/>',
    review:'<path d="M4 20h16M6 15l10-10 3 3L9 18H6z"/>'
  };
  const icon=name=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
  const descriptions={editorial:'Conferência e prazos',calendar:'Agenda e planejamento',links:'Relatório periódico',recordhistory:'Campos alterados e autoria',quality:'Erros, revisões e avisos',search:'Localizar conteúdo',deploy:'Status do site',history:'Alterações e recuperação',backup:'Cópias de segurança',access:'Equipe autorizada',help:'Manual de utilização'};
  const issuesAtOpen=quality(state.collections,state.contents);
  const pending=issuesAtOpen.filter(x=>x.level!=='informativo').length;
  const errors=issuesAtOpen.filter(x=>x.level==='erro').length;
  const drafts=batch.count();
  const metric=(type,label,value,detail,action)=>'<button type="button" class="maintenance-metric" data-maint-jump="'+action+'"><span class="maintenance-metric-icon">'+icon(type)+'</span><span class="maintenance-metric-label">'+esc(label)+'</span><strong'+(type==='deploy'?' id="maint-deploy-status"':'')+'>'+esc(value)+'</strong><small'+(type==='deploy'?' id="maint-deploy-detail"':'')+'>'+esc(detail)+'</small></button>';
  const overview=mode==='technical'?metric('deploy','Última publicação','Consultando…','GitHub Actions','deploy'):mode==='editorial'?metric('quality','Alertas de qualidade',pending,(errors===1?'1 erro':errors+' erros')+' · '+(pending-errors)+(pending-errors===1?' revisão':' revisões'),'quality')+metric('review','Fila de revisão',drafts,drafts?'Alterações locais':'Nenhuma alteração pendente','review'):'';
  root.innerHTML='<div class="maintenance-shell gp-maint-'+mode+'"><header class="maintenance-hero"><div><h1>'+esc(title)+'</h1><p>'+esc(subtitle)+'</p></div></header>'+(overview?'<div class="maintenance-overview" aria-label="Resumo">'+overview+'</div>':'')+'<div class="maintenance-workspace"><nav class="maintenance-tabs" aria-label="'+esc(title)+'"><div class="maintenance-nav-label">Ferramentas</div>'+allowed.map(k=>'<button type="button" data-maint-tab="'+k+'" class="maintenance-tab"><span class="maintenance-tab-icon">'+icon(k)+'</span><span class="maintenance-tab-copy"><strong>'+esc(tabs[k])+'</strong><small>'+esc(descriptions[k])+'</small></span></button>').join('')+(mode==='editorial'?'<button type="button" id="maint-plan" class="maintenance-tab"><span class="maintenance-tab-icon">'+icon('calendar')+'</span><span class="maintenance-tab-copy"><strong>Planejamento semestral</strong><small>Pautas e responsáveis</small></span></button>':'')+'</nav><section class="maintenance-panel" id="maintenance-panel"></section></div></div>';
  root.querySelector('#maint-plan')?.addEventListener('click',()=>ctx.onPlan?.());
  const nav=root.querySelector('.maintenance-tabs');
  const menu=document.createElement('button');
  menu.type='button';menu.className='secondary-button gp-tool-switch';
  nav.id='gp-tool-list';
  menu.setAttribute('aria-controls',nav.id);
  menu.setAttribute('aria-expanded','false');
  menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'));
  nav.before(menu);
  nav.addEventListener('keydown',event=>{
    if(event.key==='Escape' && menu.offsetWidth){menu.setAttribute('aria-expanded','false');menu.focus()}
  });
  const panel=root.querySelector('#maintenance-panel');
  let epoch=0;
  const active=()=>panel.isConnected&&state.view==='maintenance';
  const link=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
  const externalIcon='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 5h6v6m0-6-9 9M10 5H5v14h14v-5"/></svg>';
  const actionLink=(url,label)=>'<a class="maintenance-toolbar-button" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(label)+'</span>'+externalIcon+'</a>';
  const actionBar=(label,url,externalLabel,id='maint-refresh')=>'<div class="maintenance-controls maintenance-toolbar"><button type="button" class="maintenance-toolbar-button" id="'+esc(id)+'"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg><span>'+esc(label)+'</span></button><a class="maintenance-toolbar-button" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(externalLabel)+'</span><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 5h6v6m0-6-9 9M10 5H5v14h14v-5"/></svg></a></div>';
  const error=(e,more='')=>'<div class="maintenance-message"><strong>Não foi possível carregar.</strong><p>'+esc(e.message||e)+'</p>'+more+'</div>';
  const busy=()=>{panel.innerHTML='<div class="maintenance-loading" role="status"><span></span> Consultando dados…</div>'};
  const record=(name,index)=>{
    const i=state.collections.findIndex(c=>c.name===name);if(i<0)return;
    openCollection(i,'');if(state.active===i&&state.view==='collection'&&Number.isInteger(index)&&index>=0&&!['galeria','galeria_home'].includes(name))editItem(index);
  };
  const bindRecords=()=>panel.querySelectorAll('[data-maint-record]').forEach(b=>b.onclick=()=>record(b.dataset.maintRecord,Number(b.dataset.recordIndex)));
  async function get(path){
    if(state.authMode!=='access-code')return api(prefix+path);
    // Repositório público: não transmitir o token do Worker a outro domínio.
    const response=await fetch('https://api.github.com'+prefix+path,{headers:{Accept:'application/vnd.github+json'}});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw Object.assign(Error(data.message||'Consulta pública indisponível.'),{status:response.status});
    return data;
  }
  const deployLabels={success:'Publicado',failure:'Falhou',cancelled:'Cancelado',in_progress:'Em andamento',queued:'Na fila',skipped:'Ignorado',timed_out:'Tempo excedido'};
  function updateDeployMetric(row){
    const status=root.querySelector('#maint-deploy-status'),detail=root.querySelector('#maint-deploy-detail');
    if(!status||!detail||!active())return;
    const value=row?.conclusion||row?.status||'';
    status.setAttribute("data-status",value);
    status.textContent=deployLabels[value]||value||'Sem execução';
    status.dataset.status=value;
    detail.textContent=row?.created_at?isoDate(row.created_at):'GitHub Actions';
  }
  async function refreshDeployMetric(){
    try{const data=await get('/actions/workflows/publish.yml/runs?per_page=1&branch='+encodeURIComponent(branch));updateDeployMetric(data.workflow_runs?.[0])}
    catch{const status=root.querySelector('#maint-deploy-status'),detail=root.querySelector('#maint-deploy-detail');if(active()&&status&&detail){status.removeAttribute('data-status');status.textContent='Indisponível';detail.textContent='Consulte Publicações'}}
  }
  function qualityPage(){
    const issues=quality(state.collections,state.contents);
    const collections=new Map(state.collections.map(c=>[c.name,c.label]));
    panel.innerHTML='<h2>Qualidade do conteúdo</h2><p>Um registro pode ter vários alertas. Foto, e-mail e Lattes não bloqueiam a publicação. Selecione Informativos para consultar eventos antigos.</p><div class="maintenance-stats">'+[['Erros de dados',issues.filter(x=>x.level==='erro').length,'erro'],['Revisões sugeridas',issues.filter(x=>x.level==='revisar').length,'revisar'],['Informativos',issues.filter(x=>x.level==='informativo').length,'informativo']].map(([a,b,level])=>'<div data-level="'+level+'"><small>'+a+'</small><strong>'+b+'</strong></div>').join('')+'</div><div class="maintenance-controls maintenance-filters"><label>Prioridade <select id="maint-level"><option value="pendentes">Erros e revisões</option><option value="">Todas</option><option value="erro">Erros</option><option value="revisar">Revisões</option><option value="informativo">Informativos</option></select></label><label>Tipo <select id="maint-kind"><option value="">Todos</option>'+[...new Set(issues.map(x=>x.type))].sort().map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></label><label>Seção <select id="maint-col"><option value="">Todas</option>'+[...new Set(issues.map(x=>x.collection))].map(x=>'<option value="'+esc(x)+'">'+esc(collections.get(x)||x)+'</option>').join('')+'</select></label><label>Buscar <input type="search" id="maint-query" placeholder="Nome ou título"></label></div><div id="maint-results"></div>';
    let limit=40;
    const render=()=>{
      const level=panel.querySelector('#maint-level').value,kind=panel.querySelector('#maint-kind').value,col=panel.querySelector('#maint-col').value,q=norm(panel.querySelector('#maint-query').value);
      const matches=issues.filter(x=>(!level||(level==='pendentes'?x.level!=='informativo':x.level===level))&&(!kind||x.type===kind)&&(!col||x.collection===col)&&(!q||norm(x.label).includes(q)));
      panel.querySelector('#maint-results').innerHTML='<p role="status">'+matches.length+(matches.length===1?' ocorrência':' ocorrências')+'</p><div class="maintenance-list">'+matches.slice(0,limit).map(x=>'<article class="maintenance-issue" data-level="'+esc(x.level)+'"><div><small><span class="maintenance-level" data-level="'+esc(x.level)+'">'+esc({erro:'Erro',revisar:'Revisar',informativo:'Informativo'}[x.level]||x.level)+'</span> '+esc(x.type)+' · '+esc(collections.get(x.collection)||x.collection)+'</small><strong>'+esc(x.label)+'</strong></div><button type="button" class="small-button" data-maint-record="'+esc(x.collection)+'" data-record-index="'+x.index+'">Abrir</button></article>').join('')+'</div>'+(!matches.length?'<div class="maintenance-empty">Nenhuma pendência corresponde aos filtros.</div>':'')+(matches.length>limit?'<button class="secondary-button" id="maint-more">Mostrar mais</button>':'');
      bindRecords();panel.querySelector('#maint-more')?.addEventListener('click',()=>{limit+=40;render()});
    };
    panel.querySelectorAll('select,input').forEach(el=>el.addEventListener(el.tagName==='INPUT'?'input':'change',()=>{limit=40;render()}));render();
  }

  function editorialPage(){
    const sections=reviewSections(state.collections), chosen=new Set();
    panel.innerHTML='<h2>Revisão de conteúdos</h2><p>Registre a conferência humana, por item ou em lote. O prazo padrão é de 12 meses; a data não comprova automaticamente a exatidão do conteúdo. Todas as mudanças entram na fila.</p><div class="maintenance-controls maintenance-filters"><label>Seção<select id="ed-section">'+sections.map(c=>'<option value="'+esc(c.name)+'" title="'+esc(c.label)+'">'+esc(({projetos:'Projetos',equipe:'Equipe',materiais:'Materiais educativos',parcerias:'Parcerias'})[c.name]||c.label)+'</option>').join('')+'</select></label><label>Prazo (meses)<input type="number" id="ed-months" min="1" max="60" step="1"></label><button type="button" class="secondary-button" id="ed-policy">Salvar prazo na fila</button></div><div class="maintenance-controls maintenance-filters"><label>Buscar<input type="search" id="ed-query"></label><label>Situação<select id="ed-status"><option value="pending">Pendentes</option><option value="all">Todos</option><option value="done">Revisados</option></select></label></div><div class="maintenance-controls"><label><input type="checkbox" id="ed-all"> Selecionar resultados</label><button type="button" class="secondary-button" id="ed-clear">Limpar seleção</button><span id="ed-count" role="status"></span></div><div id="ed-list" class="maintenance-list"></div><div class="maintenance-controls"><button type="button" class="primary-button" id="ed-save">Registrar revisão</button><button type="button" class="secondary-button" id="ed-publish">Revisar e publicar</button></div>';
    const el=k=>panel.querySelector('#ed-'+k), current=()=>sections.find(c=>c.name===el('section').value);
    const data=()=>state.contents[current().file]||{};
    const institutional=()=>current().name.startsWith('cfg_');
    function rows(){return institutional()?[{index:-1,x:{nome:current().label,revisado_em:data().revisado_em}}]:(data().itens||[]).map((x,index)=>({index,x})).filter(r=>r.x&&(!ctx.summaryRecords||ctx.summaryRecords(current()).includes(r.x)))}
    function filtered(){const status=el('status').value,q=norm(el('query').value);return rows().filter(r=>(!q||norm(JSON.stringify(r.x)).includes(q))&&(status==='all'||reviewDue(r.x.revisado_em,reviewMonths(current(),data()))===(status==='pending')))}
    function update(){const a=filtered(),n=a.filter(r=>chosen.has(r.index)).length;el('all').checked=!!a.length&&n===a.length;el('all').indeterminate=n>0&&n<a.length;el('all').disabled=!a.length;el('count').textContent=chosen.size+' selecionados · '+a.length+' resultados'+(chosen.size>n?' · '+(chosen.size-n)+' fora do filtro':'');el('save').disabled=!chosen.size;el('save').textContent='Registrar revisão ('+chosen.size+')';el('list').querySelectorAll('[data-ed-check]').forEach(x=>x.checked=chosen.has(Number(x.dataset.edCheck)))}
    function draw(){const a=filtered();el('list').innerHTML=a.map(({x,index})=>'<article><label class="gp-editorial-choice"><input type="checkbox" data-ed-check="'+index+'"><span><strong>'+esc(x.nome||x.titulo||x.sigla||'Registro '+(index+1))+'</strong><small>'+(reviewDue(x.revisado_em,reviewMonths(current(),data()))?'Pendente':'Revisado')+' · '+esc(x.revisado_em||'Sem data')+'</small></span></label><button type="button" class="small-button" data-ed-open="'+index+'">Conferir conteúdo</button></article>').join('')||'<p>Nenhum registro neste filtro.</p>';update()}
    function reset(){chosen.clear();el('months').value=reviewMonths(current(),data());draw()}
    el('section').onchange=()=>{if(chosen.size&&!confirm('Trocar de seção e limpar a seleção atual?')){el('section').value=previous;return}previous=el('section').value;reset()};let previous=el('section').value;
    el('query').oninput=draw;el('status').onchange=draw;el('clear').onclick=()=>{chosen.clear();update()};
    el('all').onchange=()=>{for(const r of filtered())if(el('all').checked)chosen.add(r.index);else chosen.delete(r.index);update()};
    el('list').onchange=e=>{if(!e.target.matches('[data-ed-check]'))return;const i=Number(e.target.dataset.edCheck);if(e.target.checked)chosen.add(i);else chosen.delete(i);update()};
    el('list').onclick=e=>{const b=e.target.closest('[data-ed-open]');if(!b)return;if(chosen.size&&!confirm('Abrir o conteúdo e descartar a seleção atual?'))return;record(current().name,Number(b.dataset.edOpen))};
    el('policy').onclick=async()=>{const n=Number(el('months').value);if(!Number.isInteger(n)||n<1||n>60){toast('Informe de 1 a 60 meses.',true);return}const b=el('policy');b.disabled=true;try{await stage(current(),{...data(),prazo_revisao_meses:n});toast('Prazo preparado na fila.');draw()}catch(e){toast(e.message,true)}finally{b.disabled=false}};
    el('save').onclick=async()=>{if(!chosen.size||!confirm('Confirma a conferência dos '+chosen.size+' registros selecionados?'))return;const c=current(),d=data(),date=localDay(),count=chosen.size;el('save').disabled=true;try{await stage(c,institutional()?{...d,revisado_em:date}:{...d,itens:d.itens.map((x,i)=>chosen.has(i)?{...x,revisado_em:date}:x)});chosen.clear();toast(count+' revisões na fila.');draw()}catch(e){toast(e.message,true);update()}};
    el('publish').onclick=review;reset();
  }
  function calendarPage(){
    const rows=calendarRows(state.collections,state.contents),today=new Date();let year=today.getFullYear(),month=today.getMonth();
    panel.innerHTML='<h2>Calendário editorial</h2><p>Agenda institucional e ações do planejamento semestral, incluindo rascunhos. Selecione um registro para editar sua data ou situação.</p><div class="maintenance-controls"><button type="button" class="secondary-button" id="cal-prev">Mês anterior</button><strong id="cal-month" aria-live="polite"></strong><button type="button" class="secondary-button" id="cal-next">Próximo mês</button><button type="button" class="secondary-button" id="cal-today">Hoje</button><label>Tipo<select id="cal-type"><option value="">Todos</option><option value="eventos">Agenda</option><option value="planejamento">Planejamento</option></select></label></div><div id="cal-grid" class="gp-calendar"></div><h3>Registros do mês</h3><div id="cal-list" class="maintenance-list"></div><details><summary>Sem data definida</summary><div id="cal-undated" class="maintenance-list"></div></details>';
    const el=k=>panel.querySelector('#cal-'+k);
    const markup=r=>'<article><div><small>'+esc(r.date||'Sem data')+' · '+esc(r.label)+' · '+esc(r.status)+'</small><strong>'+esc(r.title)+'</strong>'+(r.owner?'<small>'+esc(r.owner)+'</small>':'')+'</div><button type="button" class="small-button" data-maint-record="'+esc(r.collection)+'" data-record-index="'+r.index+'">Abrir</button></article>';
    function draw(){const prefix=year+'-'+String(month+1).padStart(2,'0'),type=el('type').value,a=rows.filter(r=>!type||r.collection===type),dated=a.filter(r=>r.date.startsWith(prefix+'-')).sort((x,y)=>x.date.localeCompare(y.date));el('month').textContent=new Date(year,month,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});const offset=new Date(year,month,1).getDay(),last=new Date(year,month+1,0).getDate();el('grid').innerHTML=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d=>'<strong>'+d+'</strong>').join('')+'<span></span>'.repeat(offset)+Array.from({length:last},(_,i)=>{const day=i+1,d=prefix+'-'+String(day).padStart(2,'0'),n=dated.filter(r=>r.date===d).length;return '<button type="button" data-cal-day="'+d+'"'+(n?'':' disabled')+(d===localDay()?' aria-current="date"':'')+'><span>'+day+'</span>'+(n?'<small>'+n+' item'+(n===1?'':'s')+'</small>':'')+'</button>'}).join('');el('list').innerHTML=dated.map(markup).join('')||'<p>Nenhum registro neste mês.</p>';el('undated').innerHTML=a.filter(r=>!/^\d{4}-\d{2}-\d{2}$/.test(r.date)).map(markup).join('')||'<p>Nenhum registro sem data.</p>';bindRecords();el('grid').querySelectorAll('[data-cal-day]').forEach(b=>b.onclick=()=>{el('list').innerHTML=dated.filter(r=>r.date===b.dataset.calDay).map(markup).join('');bindRecords()})}
    function move(n){const d=new Date(year,month+n,1);year=d.getFullYear();month=d.getMonth();draw()}
    el('prev').onclick=()=>move(-1);el('next').onclick=()=>move(1);el('today').onclick=()=>{year=today.getFullYear();month=today.getMonth();draw()};el('type').onchange=draw;draw();
  }
  async function linksPage(id){
    busy();try{let raw=await get('/contents/relatorio-links.json?ref=editorial-auditoria');if((!raw.content||raw.encoding==='none')&&raw.sha)raw=await get('/git/blobs/'+raw.sha);if(!active()||id!==epoch)return;const report=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));const rows=Array.isArray(report.links)?report.links:[];panel.innerHTML='<h2>Links externos</h2><p>Última verificação automática: '+esc(isoDate(report.checked_at))+'. 404/410 são possíveis links quebrados; bloqueios, limites e falhas de rede exigem conferência manual. A auditoria verifica dados publicados, não rascunhos.</p>'+actionBar('Atualizar relatório',gh+'/actions/workflows/auditar-links.yml','Executar auditoria no GitHub')+'<div class="maintenance-controls maintenance-filters"><label>Status<select id="link-status"><option value="issues">Pendências</option><option value="">Todos</option><option value="quebrado">Possível quebrado</option><option value="revisar">Conferir manualmente</option><option value="ok">Respondendo</option></select></label><label>Buscar<input type="search" id="link-query"></label></div><div id="link-list" class="maintenance-list"></div>';const draw=()=>{const status=panel.querySelector('#link-status').value,q=norm(panel.querySelector('#link-query').value);const matches=rows.filter(r=>(!status||status==='issues'&&r.status!=='ok'||r.status===status)&&(!q||norm(JSON.stringify(r)).includes(q)));panel.querySelector('#link-list').innerHTML='<p role="status">'+matches.length+' de '+rows.length+' URLs</p>'+matches.slice(0,250).map(r=>'<article><div><small>'+esc(r.status)+' · '+esc(r.code||r.detail||'')+'</small><strong>'+esc(r.url)+'</strong><small>'+esc((r.sources||[]).slice(0,6).join(' · '))+'</small></div>'+(/^https?:\/\//i.test(r.url)?link(r.url,'Conferir'):'')+'</article>').join('')+(matches.length>250?'<p>Refine a busca para ver os demais.</p>':'')};panel.querySelector('#maint-refresh').onclick=()=>linksPage(++epoch);panel.querySelector('#link-status').onchange=draw;panel.querySelector('#link-query').oninput=draw;draw()}catch(e){if(active()&&id===epoch)panel.innerHTML='<h2>Links externos</h2><p>O relatório ainda não está disponível. A primeira execução deve concluir antes da consulta.</p>'+actionLink(gh+'/actions/workflows/auditar-links.yml','Abrir auditoria no GitHub')+'<p>'+esc(e.message)+'</p>'}
  }
  function recordHistoryPage(){
    const sections=state.collections.filter(c=>Array.isArray(state.contents[c.file]?.itens)||c.name.startsWith('cfg_'));
    panel.innerHTML='<h2>Histórico por registro</h2><p>Compara as versões publicadas do arquivo no GitHub. Identificadores e nomes/títulos iguais permitem relacionar registros; renomeações sem ID podem aparecer como inclusão ou remoção. O código compartilhado não identifica a pessoa individualmente.</p><div class="maintenance-controls maintenance-filters"><label>Seção<select id="rh-section">'+sections.map(c=>'<option value="'+esc(c.name)+'">'+esc(c.label)+'</option>').join('')+'</select></label><label>Buscar<input type="search" id="rh-query"></label><label>Registro<select id="rh-record"></select></label><button type="button" class="secondary-button" id="rh-run">Consultar histórico</button></div><div id="rh-output" class="maintenance-list" aria-live="polite"></div>';
    const el=k=>panel.querySelector('#rh-'+k),current=()=>sections.find(c=>c.name===el('section').value);let candidates=[],request=0;
    function populate(){request++;const c=current(),rows=state.remoteContents?.[c.file]?.itens||state.contents[c.file]?.itens;const q=norm(el('query').value);candidates=Array.isArray(rows)?rows.filter(x=>x&&norm(JSON.stringify(x)).includes(q)).slice(0,250):[{nome:c.label}];el('record').innerHTML=candidates.map((x,i)=>'<option value="'+i+'">'+esc(x.nome||x.titulo||x.sigla||x.arquivo||'Registro '+(i+1))+'</option>').join('');el('run').disabled=!candidates.length;el('output').innerHTML=''}
    async function snapshot(c,ref){try{const r=await get('/contents/'+c.file+'?ref='+encodeURIComponent(ref));let content=r.content;if((!content||r.encoding==='none')&&r.sha){const b=await get('/git/blobs/'+r.sha);content=b.content}if(typeof content!=='string')throw Error('Versão indisponível');return window.jsyaml.load(new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g,'')),x=>x.charCodeAt(0))))||{}}catch(e){if(e.status===404||/not found/i.test(e.message))return {};throw e}}
    el('section').onchange=()=>{el('query').value='';populate()};el('query').oninput=populate;
    el('run').onclick=async()=>{const c=current(),candidate=candidates[Number(el('record').value)],id=++request,tabEpoch=epoch,out=el('output');if(!candidate)return;const key=recordKey(candidate),institutional=c.name.startsWith('cfg_');if(!institutional&&candidates.filter(x=>recordKey(x)===key).length>1){out.textContent='Identidade ambígua. Consulte o histórico completo do arquivo.';return}out.textContent='Consultando até 12 alterações publicadas…';const button=el('run');button.disabled=true;try{const commits=await get('/commits?path='+encodeURIComponent(c.file)+'&sha='+encodeURIComponent(branch)+'&per_page=13');const versions=await Promise.all(commits.map(x=>snapshot(c,x.sha)));if(!active()||epoch!==tabEpoch||request!==id)return;const pick=d=>{if(institutional)return d;const a=(d.itens||[]).filter(x=>recordKey(x)===key);if(a.length>1)throw Error('Há registros com identificação ambígua em uma versão histórica.');return a[0]};const entries=[];for(let i=0;i<versions.length-1;i++){const a=pick(versions[i+1]),b=pick(versions[i]),fields=changedFields(a,b);if(!fields.length)continue;const commit=commits[i];entries.push('<article><div><div class="gp-history-byline">'+authorMarkup(commitAuthor(commit),esc)+'<time>'+esc(isoDate(commit.commit?.author?.date))+'</time></div><strong>'+esc(!a?'Inclusão':!b?'Remoção':'Alteração')+'</strong><details><summary>'+esc(fields.join(', '))+'</summary>'+fields.map(k=>'<p><strong>'+esc(k)+'</strong><br>Antes: '+esc(JSON.stringify(a?.[k])??'—')+'<br>Depois: '+esc(JSON.stringify(b?.[k])??'—')+'</p>').join('')+'</details></div>'+link(gh+'/commit/'+commit.sha,'Ver commit')+'</article>')}out.innerHTML=entries.join('')||'<p>Nenhuma alteração identificada nas versões comparadas.</p>';out.insertAdjacentHTML('beforeend','<p>Limite: 12 comparações recentes; consulte o histórico integral para versões anteriores.</p>')}catch(e){if(active()&&epoch===tabEpoch&&request===id)out.textContent=e.message}finally{if(request===id)button.disabled=false}};
    populate();
  }

  function searchPage(){
    panel.innerHTML='<h2>Busca global</h2><p>Pesquise integrantes, notícias, projetos, publicações, informações institucionais e nomes de arquivos do repositório.</p><div class="maintenance-controls maintenance-filters"><label>Buscar conteúdo<input type="search" id="maint-global" placeholder="Digite pelo menos 2 caracteres"></label><label>Seção<select id="maint-search-section"><option value="">Todas</option><option value="files">Arquivos e mídia</option>'+state.collections.map(c=>'<option value="'+esc(c.name)+'">'+esc(c.label)+'</option>').join('')+'</select></label></div><div id="maint-results" aria-live="polite"></div>';
    const input=panel.querySelector('#maint-global'),section=panel.querySelector('#maint-search-section'),out=panel.querySelector('#maint-results');let files=null,failed='',loading=false;
    async function loadFiles(){if(files||loading)return;loading=true;try{const b=await get('/branches/'+encodeURIComponent(branch)),sha=b.commit?.commit?.tree?.sha;if(!sha)throw Error('Árvore indisponível');const tree=await get('/git/trees/'+sha+'?recursive=1');if(tree.truncated)throw Error('Lista de arquivos truncada');files=(tree.tree||[]).filter(x=>x.type==='blob'&&/^(img|docs)\//.test(x.path)).map(x=>x.path)}catch(e){failed=e.message}finally{loading=false;if(active()&&input.isConnected)draw()}}
    function draw(){const q=norm(input.value),scope=section.value;if(q.length<2){out.textContent='Digite pelo menos 2 caracteres.';return}let matches=searchRecords(state.collections,state.contents,q);for(const c of state.collections){const d=state.contents[c.file];if(!Array.isArray(d?.itens)&&d&&norm(JSON.stringify(d)).includes(q))matches.push({collection:c.name,index:-1,title:c.label,label:'Informações institucionais'})}if(scope)matches=scope==='files'?[]:matches.filter(x=>x.collection===scope);const media=!scope||scope==='files'?(files||[]).filter(x=>norm(x).includes(q)):[];out.innerHTML='<p>'+matches.length+' registro(s) · '+media.length+' arquivo(s)'+((!scope||scope==='files')&&loading?' · buscando arquivos…':'')+'</p><div class="maintenance-list">'+matches.slice(0,100).map(x=>'<article><div><small>'+esc(x.label)+'</small><strong>'+esc(x.title)+'</strong></div><button type="button" class="small-button" data-maint-record="'+esc(x.collection)+'" data-record-index="'+x.index+'">Abrir</button></article>').join('')+media.slice(0,100).map(p=>'<article><div><small>Arquivo publicado</small><strong>'+esc(p)+'</strong></div>'+link(gh+'/blob/'+encodeURIComponent(branch)+'/'+p.split('/').map(encodeURIComponent).join('/'),'Ver arquivo')+'</article>').join('')+'</div>'+((matches.length>100||media.length>100)?'<p>Refine a busca para visualizar os demais resultados.</p>':'')+(failed&&(!scope||scope==='files')?'<p>Busca de arquivos indisponível: '+esc(failed)+'</p>':'');bindRecords();if((!scope||scope==='files')&&!files&&!failed&&!loading){loadFiles();draw()}}
    input.oninput=draw;section.onchange=draw;input.value=ctx.query||'';input.focus();draw();
  }
  async function deployPage(id){
    busy();
    try{
      const data=await get('/actions/workflows/publish.yml/runs?per_page=15&branch='+encodeURIComponent(branch));
      if(!active()||id!==epoch)return;
      const labels={success:'Publicado com sucesso',failure:'Falhou',cancelled:'Cancelado',in_progress:'Em andamento',queued:'Na fila',skipped:'Ignorado',timed_out:'Tempo excedido'};
      const rows=data.workflow_runs||[];
      updateDeployMetric(rows[0]);
      panel.innerHTML='<h2>Publicações do site</h2><p>Status real das últimas execuções do fluxo de publicação. Um commit salvo não significa que o site já foi atualizado.</p>'+actionBar('Atualizar status',gh+'/actions','Abrir GitHub Actions')+'<div class="maintenance-list">'+rows.map(x=>'<article><div><small>'+esc(isoDate(x.created_at))+' · '+esc(String(x.head_sha||'').slice(0,7))+'</small><strong>'+esc(x.display_title||x.name||'Publicação')+'</strong><span class="maintenance-status" data-status="'+esc(x.conclusion||x.status)+'">'+esc(labels[x.conclusion||x.status]||x.status)+'</span></div>'+actionLink(x.html_url,'Ver detalhes')+'</article>').join('')+'</div>';
      panel.querySelector('#maint-refresh').onclick=()=>deployPage(++epoch);
    }catch(e){if(active()&&id===epoch)panel.innerHTML=error(e,actionLink(gh+'/actions','Consultar publicação no GitHub'))}
  }
  async function historyPage(id){
    busy();
    try{
      const commits=await get('/commits?path=data&per_page=15&sha='+encodeURIComponent(branch));
      if(!active()||id!==epoch)return;
      panel.innerHTML='<h2>Histórico de conteúdo</h2><p>Últimos 15 commits que alteraram os dados, incluindo edições e exclusões. O acesso compartilhado identifica a conta de serviço, não o colaborador individual.</p>'+actionBar('Atualizar histórico',gh+'/commits/'+branch+'/data','Histórico completo no GitHub')+'<div class="maintenance-list maintenance-timeline">'+commits.map(x=>'<article><div><div class="gp-history-byline">'+authorMarkup(commitAuthor(x),esc)+'<time datetime="'+esc(x.commit?.author?.date||'')+'">'+esc(isoDate(x.commit?.author?.date))+'</time></div><strong>'+esc(String(x.commit?.message||'').split('\n')[0])+'</strong><small>'+esc(x.sha.slice(0,7))+'</small></div><button class="small-button" data-maint-commit="'+esc(x.sha)+'">Ver arquivos</button></article>').join('')+'</div><div id="maint-version"></div>';
      panel.querySelector('#maint-refresh').onclick=()=>historyPage(++epoch);
      panel.querySelectorAll('[data-maint-commit]').forEach(b=>b.onclick=()=>versionDetails(b.dataset.maintCommit,id));
    }catch(e){if(active()&&id===epoch)panel.innerHTML=error(e,actionLink(gh+'/commits/'+branch+'/data','Consultar histórico no GitHub'))}
  }
  let versionEpoch=0;
  async function versionDetails(sha,id){
    const slot=panel.querySelector('#maint-version'),request=++versionEpoch;if(!slot)return;
    slot.innerHTML='<p>Carregando arquivos alterados…</p>';
    try{
      const commit=await get('/commits/'+sha);
      if(!active()||id!==epoch||request!==versionEpoch)return;
      const changed=(commit.files||[]).filter(f=>state.collections.some(c=>c.file===f.filename));
      const parent=commit.parents?.[0]?.sha;
      slot.innerHTML='<h3>Arquivos alterados · '+esc(sha.slice(0,7))+'</h3><div class="gp-history-byline">'+authorMarkup(commitAuthor(commit),esc)+'<time datetime="'+esc(commit.commit?.author?.date||'')+'">'+esc(isoDate(commit.commit?.author?.date))+'</time></div><p>Para desfazer uma alteração, escolha a versão anterior de um arquivo. Isso prepara um rascunho, não publica diretamente.</p><div class="maintenance-controls maintenance-toolbar maintenance-toolbar-single">'+actionLink(commit.html_url,'Ver diferenças completas no GitHub')+'</div><div class="maintenance-list">'+changed.map((f,i)=>'<article><div><strong>'+esc(state.collections.find(c=>c.file===f.filename)?.label||f.filename)+'</strong><small>'+esc(f.filename)+' · +'+f.additions+' / −'+f.deletions+'</small></div><div class="maintenance-actions">'+(f.status!=='removed'?'<button class="small-button" data-version-index="'+i+'" data-version-ref="'+sha+'">Usar esta versão</button>':'')+(parent&&f.status!=='added'&&f.status!=='renamed'?'<button class="small-button" data-version-index="'+i+'" data-version-ref="'+parent+'">Usar versão anterior</button>':'')+'</div></article>').join('')+'</div>';
      slot.querySelectorAll('[data-version-ref]').forEach(b=>b.onclick=()=>restoreVersion(changed[Number(b.dataset.versionIndex)].filename,b.dataset.versionRef,b,id,request));
      slot.scrollIntoView({block:'nearest'});
    }catch(e){if(active()&&id===epoch&&request===versionEpoch)slot.innerHTML=error(e)}
  }
  async function restoreVersion(path,ref,button,id,request){
    if(!/^[a-f0-9]{40}$/i.test(ref))return;
    const c=state.collections.find(x=>x.file===path);
    if(!c||!/^data\/[\w./-]+\.ya?ml$/i.test(path))return;
    button.disabled=true;
    try{
      // Read the historical file at an immutable public commit, never sending credentials.
      const response=await fetch('https://raw.githubusercontent.com/'+repo+'/'+ref+'/'+path.split('/').map(encodeURIComponent).join('/'));
      if(!response.ok)throw Error('Versão não disponível.');
      const old=jsyaml.load(await response.text());
      if(!active()||id!==epoch||request!==versionEpoch)return;
      validateVersion(c,old);
      const current=state.contents[path];
      if(JSON.stringify(current)===JSON.stringify(old)){toast('Esta versão é igual aos dados atuais.');return}
      const oldCount=Array.isArray(old.itens)?old.itens.length:null,currentCount=Array.isArray(current?.itens)?current.itens.length:null;
      const details=oldCount===null?'':(' Registros: '+currentCount+' atuais → '+oldCount+' na versão selecionada.');
      if(!confirm('Restaurar o arquivo inteiro de '+c.label+' na versão '+ref.slice(0,7)+'?'+details+' Isso pode substituir edições locais e alterar vínculos. A alteração irá para a fila de revisão.'))return;
      await stage(c,clone(old));toast('Versão preparada na fila de revisão.');review();
    }catch(e){toast(e.message,true)}finally{button.disabled=false}
  }
  function backupPage(){
    panel.innerHTML='<h2>Backup de conteúdo</h2><p>Baixe uma cópia dos arquivos de dados carregados no painel. A exportação JSON não inclui senhas, tokens, imagens nem o código do site. Para recuperar conteúdo publicado, use Histórico e versões ou um backup JSON por seção. Para uma cópia completa dos arquivos versionados, baixe o repositório.</p><div class="maintenance-list"><article><div><strong>Dados publicados carregados</strong><small>Snapshot dos dados remotos, sem alterações locais.</small></div><button class="secondary-button" id="maint-backup-remote">Baixar JSON</button></article><article><div><strong>Dados com rascunhos</strong><small>Inclui alterações locais de conteúdo, mas não arquivos de mídia pendentes.</small></div><button class="secondary-button" id="maint-backup-local">Baixar JSON</button></article><article><div><strong>Repositório completo</strong><small>Código e arquivos versionados, sem histórico Git completo nem segredos externos.</small></div>'+actionLink(gh+'/archive/refs/heads/'+encodeURIComponent(branch)+'.zip','Baixar ZIP')+'</article></div><h3>Recuperar backup JSON</h3><p>Escolha um backup desta central e uma seção. A recuperação será preparada na fila, sem publicar diretamente.</p><div class="maintenance-controls maintenance-form-row maintenance-backup-form"><label>Backup<input type="file" id="maint-backup-file" accept=".json,application/json"></label><label>Seção<select id="maint-backup-section" disabled><option value="">Selecione o backup</option></select></label><button class="secondary-button" id="maint-backup-restore" disabled>Preparar recuperação</button></div><div id="maint-backup-info" role="status"></div>';
    function download(kind){
      const source=kind==='remote'?state.remoteContents:state.contents;
      if(!source||!Object.keys(source).length){toast('Nenhum conteúdo carregado para exportar.',true);return}
      const files={};for(const c of state.collections)if(/^data\/[\w./-]+\.ya?ml$/i.test(c.file)&&Object.hasOwn(source,c.file))files[c.file]=source[c.file];
      const date=new Date().toISOString();
      const blob=new Blob([JSON.stringify({format:'gpensc-content-backup-v1',createdAt:date,repo,branch,kind,files},null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='GPENSC-backup-'+kind+'-'+date.slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    panel.querySelector('#maint-backup-remote').onclick=()=>download('remote');panel.querySelector('#maint-backup-local').onclick=()=>download('local');
    const fileInput=panel.querySelector('#maint-backup-file'),section=panel.querySelector('#maint-backup-section'),restore=panel.querySelector('#maint-backup-restore'),info=panel.querySelector('#maint-backup-info');
    let backup=null,allowed=[];
    function showSelection(){
      restore.disabled=true;const c=allowed[Number(section.value)];
      if(!backup||section.value===''||!c)return;
      try{
        const data=backup.files[c.file];validateVersion(c,data);
        const current=state.contents[c.file];
        if(JSON.stringify(current)===JSON.stringify(data)){info.textContent='Esta seção já corresponde ao backup.';return}
        const counts=Array.isArray(data.itens)?' Registros atuais: '+(current?.itens?.length||0)+'; backup: '+data.itens.length+'.':'';
        info.textContent='Backup de '+isoDate(backup.createdAt)+'.'+counts+' A seção inteira será substituída na fila.';
        restore.disabled=false;
      }catch(e){info.textContent=e.message}
    }
    fileInput.onchange=async()=>{
      backup=null;allowed=[];section.disabled=true;restore.disabled=true;section.innerHTML='<option value="">Selecione a seção</option>';info.textContent='';
      const file=fileInput.files?.[0];if(!file)return;
      try{
        if(file.size>50*1024*1024)throw Error('O backup excede 50 MB.');
        const data=JSON.parse(await file.text());
        if(!active()||!fileInput.isConnected||fileInput.files?.[0]!==file)return;
        if(data?.format!=='gpensc-content-backup-v1'||data.repo!==repo||data.branch!==branch||!data.files||typeof data.files!=='object'||Array.isArray(data.files))throw Error('Backup incompatível com este site.');
        allowed=state.collections.filter(c=>/^data\/[\w./-]+\.ya?ml$/i.test(c.file)&&Object.hasOwn(data.files,c.file));
        if(!allowed.length)throw Error('Nenhuma coleção compatível encontrada.');
        backup=data;section.innerHTML='<option value="">Selecione a seção</option>'+allowed.map((c,i)=>'<option value="'+i+'">'+esc(c.label)+'</option>').join('');section.disabled=false;
        info.textContent=allowed.length+' seção(ões) disponíveis no backup.';
      }catch(e){if(active()&&fileInput.isConnected&&fileInput.files?.[0]===file)info.textContent=e.message}
    };
    section.onchange=showSelection;
    restore.onclick=async()=>{
      if(restore.disabled||!backup||section.value==='')return;
      const c=allowed[Number(section.value)],data=backup.files[c.file];
      if(!confirm('Substituir o conteúdo inteiro de '+c.label+' pelo backup escolhido? Isso pode substituir rascunhos locais e afetar vínculos. A mudança será enviada para a fila de revisão.'))return;
      restore.disabled=true;
      try{validateVersion(c,data);await stage(c,clone(data));toast('Recuperação preparada na fila de revisão.');review()}catch(e){toast(e.message,true);showSelection()}
    };

  }
  async function accessPage(id){
    if(state.authMode!=='github'){
      panel.innerHTML='<h2>Acessos pelo GitHub</h2><p>Entre com uma conta GitHub autorizada para administrar os acessos da equipe.</p><div class="maintenance-controls maintenance-toolbar maintenance-toolbar-single">'+actionLink(gh+'/settings/access','Configurações de acesso no GitHub')+'</div>';
      return;
    }
    busy();
    const session=state.token;
    const stillHere=()=>active()&&id===epoch&&state.authMode==='github'&&state.token===session;
    try{
      const repository=await api(prefix);
      if(!stillHere())return;
      const owner=repository.owner?.login||repo.split('/')[0];
      if(!canManageGitHub(repository,state.user,state.authMode)){
        panel.innerHTML='<h2>Acessos pelo GitHub</h2><p>A administração de acessos exige permissão no repositório do GPENSC. Solicite à coordenação a revisão do seu acesso.</p><div class="maintenance-controls maintenance-toolbar maintenance-toolbar-single">'+actionLink(gh,'Abrir repositório')+'</div>';
        return;
      }
      async function pages(path){
        const result=[];
        for(let page=1;page<=30;page++){
          const chunk=await api(prefix+path+(path.includes('?')?'&':'?')+'per_page=100&page='+page);
          if(!Array.isArray(chunk))throw Error('Resposta de acesso inválida.');
          result.push(...chunk);
          if(chunk.length<100)return result;
        }
        throw Error('Lista muito extensa. Consulte a configuração de acesso no GitHub.');
      }
      const [members,invitations]=await Promise.all([pages('/collaborators?affiliation=direct'),pages('/invitations')]);
      if(!stillHere())return;
      const current=members.filter(x=>norm(x.login)!==norm(owner));
      const permission=x=>x.permissions?.admin?'Administrador':x.permissions?.push?'Colaborador · escrita':x.permissions?.pull?'Leitura':(x.role_name||'Permissão definida no GitHub');
      const avatar=x=>'<span class="maintenance-status">'+esc(permission(x))+'</span>';
      panel.innerHTML='<h2>Gerenciamento de acessos</h2><p>Convide ou remova colaboradores diretos do repositório do GPENSC. Cada pessoa entra com sua conta GitHub. O convite concede permissão de escrita no repositório, incluindo o código e os conteúdos do site. Para revisar os acessos por equipe, use as configurações do GitHub.</p>'+actionBar('Atualizar lista',gh+'/settings/access','Configurações oficiais do GitHub','maint-access-refresh')+'<form id="maint-invite"><h3>Convidar integrante</h3><div class="maintenance-controls maintenance-form-row maintenance-invite-form"><label>Usuário do GitHub<input id="maint-login" type="text" placeholder="@usuario" autocomplete="off" autocapitalize="none" required maxlength="40"></label><button class="primary-button" type="submit">Enviar convite</button></div><p>A pessoa convidada deve aceitar o convite no GitHub antes de editar o site.</p></form><h3>Acessos diretos</h3><div class="maintenance-list"><article><div><strong>'+esc(owner)+'</strong><small>Proprietário do repositório</small></div><span>Protegido</span></article>'+current.map(x=>'<article><div><strong>'+link('https://github.com/'+encodeURIComponent(x.login),x.login)+'</strong>'+avatar(x)+'</div>'+ (norm(x.login)===norm(state.user?.login)?'<span>Você</span>':'<button class="small-button danger-button" data-maint-remove="'+esc(x.login)+'">Remover acesso</button>')+'</article>').join('')+'</div><h3>Convites pendentes ('+invitations.length+')</h3><div class="maintenance-list">'+(invitations.length?invitations.map(x=>'<article><div><strong>'+esc(x.invitee?.login||x.email||'Convite pendente')+'</strong><small>Enviado em '+esc(isoDate(x.created_at))+'</small></div><button class="small-button danger-button" data-maint-cancel="'+esc(x.id)+'">Cancelar convite</button></article>').join(''):'<p>Nenhum convite pendente.</p>')+'</div><p id="maint-access-status" role="status"></p>';
      const status=panel.querySelector('#maint-access-status');
      let changing=false;
      async function mutate(path,options,message){
        if(changing||!stillHere())return;
        changing=true;
        const controls=[...panel.querySelectorAll('button,input')];
        controls.forEach(el=>el.disabled=true);status.textContent='Confirmando permissões no GitHub…';
        try{
          const fresh=await api(prefix);
          if(!stillHere())return;
          if(!canManageGitHub(fresh,state.user,state.authMode))throw Error('Sua conta não pode mais administrar os acessos.');
          await api(prefix+path,options);
          if(!stillHere())return;
          toast(message);accessPage(++epoch);
        }catch(e){if(stillHere()){status.textContent=e.message;toast(e.message,true)}}
        finally{changing=false;controls.forEach(el=>el.disabled=false)}
      }
      panel.querySelector('#maint-access-refresh').onclick=()=>accessPage(++epoch);
      panel.querySelector('#maint-invite').onsubmit=async e=>{
        e.preventDefault();
        const login=githubLogin(panel.querySelector('#maint-login').value);
        if(!login){status.textContent='Informe um nome de usuário válido do GitHub.';return}
        if(norm(login)===norm(owner)||current.some(x=>norm(x.login)===norm(login))){status.textContent='Essa conta já possui acesso.';return}
        if(invitations.some(x=>norm(x.invitee?.login)===norm(login))){status.textContent='Essa conta já tem um convite pendente.';return}
        if(!confirm('Convidar @'+login+' para colaborar no repositório? A pessoa terá acesso de escrita ao código e ao conteúdo do site.'))return;
        await mutate('/collaborators/'+encodeURIComponent(login),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({permission:'push'})},'Solicitação de convite enviada ao GitHub.');
      };
      panel.querySelectorAll('[data-maint-remove]').forEach(b=>b.onclick=()=>{
        const login=githubLogin(b.dataset.maintRemove);
        if(!login||norm(login)===norm(owner)||norm(login)===norm(state.user?.login))return;
        if(confirm('Remover o acesso de @'+login+' ao repositório? A pessoa não poderá mais publicar usando essa conta.'))mutate('/collaborators/'+encodeURIComponent(login),{method:'DELETE'},'Acesso removido no GitHub.');
      });
      panel.querySelectorAll('[data-maint-cancel]').forEach(b=>b.onclick=()=>{
        const invitation=b.dataset.maintCancel;if(!/^\d+$/.test(invitation))return;
        if(confirm('Cancelar este convite pendente?'))mutate('/invitations/'+invitation,{method:'DELETE'},'Convite cancelado.');
      });
    }catch(e){if(stillHere())panel.innerHTML=error(e,actionLink(gh+'/settings/access','Gerenciar acessos diretamente no GitHub'))}
  }
  function helpPage(){
    const entries=[
      ['Como editar e publicar?','Abra Conteúdos, escolha a seção e edite um registro. Adicione à fila, revise as mudanças e publique. Confira o resultado em Publicações.'],
      ['Como atualizar uma planilha?','Exporte o Excel, mantenha os identificadores originais e complete os campos. Importe em Atualizar e adicionar. Células vazias preservam dados existentes. Revise a prévia.'],
      ['Como resolver conflitos?','Se outra pessoa alterou a mesma coleção, preserve as informações necessárias, revise a versão atual e reaplique a edição. Não force uma publicação.'],
      ['Como restaurar uma versão?','Abra Histórico e versões, selecione o commit e o arquivo, escolha a versão e revise a fila. A restauração afeta o arquivo inteiro e deve ser conferida antes de publicar.'],
      ['Como proteger os acessos?','Use Acessos GitHub em Manutenção técnica para convidar ou remover colaboradores. Somente o proprietário ou administrador autorizado pode gerenciar esses acessos. O código compartilhado é separado e não identifica cada colaborador.'],
      ['O que contém o backup?','O JSON guarda dados de conteúdo carregados; o ZIP guarda os arquivos versionados do repositório. Mídia local pendente e segredos de serviços externos não são incluídos.'],
      ['Como preparar uma revisão anual?','Em Gestão editorial, abra Revisão de conteúdos, selecione a seção e os registros conferidos. Confira os dados, registre a revisão e publique.']
    ];
    panel.innerHTML='<h2>Manual rápido de manutenção</h2><p>Orientações para a equipe editorial do GPENSC.</p>'+entries.map(([q,a])=>'<details class="maintenance-help"><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>').join('')+'<div class="maintenance-controls maintenance-toolbar maintenance-toolbar-single">'+actionLink(gh+'/blob/'+branch+'/docs/COMO-EDITAR.md','Manual de edição')+actionLink(gh+'/blob/'+branch+'/docs/operacao-do-painel.md','Operação do painel')+actionLink(gh+'/blob/'+branch+'/docs/portabilidade.md','Portabilidade institucional')+actionLink(gh+'/issues','Registro de problemas técnicos no GitHub')+'</div>';
  }
  function select(tab){
    if(!allowed.includes(tab))tab=allowed[0];
    const id=++epoch;
    panel.dataset.tab=tab;
    menu.textContent='Ferramentas · '+tabs[tab];
    if(menu.offsetWidth && nav.contains(document.activeElement))menu.focus({preventScroll:true});
    menu.setAttribute('aria-expanded','false');
    root.querySelectorAll('[data-maint-tab]').forEach(b=>{const on=b.dataset.maintTab===tab;b.setAttribute('aria-pressed',String(on));b.classList.toggle('is-active',on)});
    ({quality:qualityPage,editorial:editorialPage,calendar:calendarPage,links:()=>linksPage(id),recordhistory:recordHistoryPage,search:searchPage,deploy:()=>deployPage(id),history:()=>historyPage(id),backup:backupPage,access:()=>accessPage(id),help:helpPage}[tab]||qualityPage)();
  }
  root.querySelectorAll('[data-maint-tab]').forEach(b=>b.onclick=()=>select(b.dataset.maintTab));root.querySelectorAll('[data-maint-jump]').forEach(b=>b.onclick=()=>{const target=b.dataset.maintJump;if(target==='review')review();else select(target)});select(ctx.tab||allowed[0]);if(mode==='technical'&&ctx.tab!=='deploy')refreshDeployMetric();
}
window.GPENSCMaintenance={open,reviewMonths,reviewDue,recordKey,changedFields,calendarRows,quality,searchRecords,validateVersion,githubLogin,canManageGitHub,commitAuthor,authorMarkup};
})();