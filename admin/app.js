(() => {
'use strict';
const REPO='maiconcarlospng/Site-GPENSC-Teste';
const BRANCH='main';
const WORKER='https://sveltia-cms-auth.maicon-carlos.workers.dev';
const ACCESS_WORKER='https://gpensc-admin-access.maicon-carlos.workers.dev';
const API='https://api.github.com';
const $=s=>document.querySelector(s);
const state={token:sessionStorage.getItem('gpen_admin_token')||'',authMode:sessionStorage.getItem('gpen_admin_auth_mode')||'github',user:null,config:null,collections:[],active:null,contents:{},sha:{},editing:null,activity:[],activityLoaded:false,activityPromise:null,activityError:'',view:'summary',mediaFiles:[],mediaLoading:false,mediaError:''};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=(message,error=false)=>{const el=document.createElement('div');el.className='toast'+(error?' error':'');el.textContent=message;$('#toast-root').append(el);setTimeout(()=>el.remove(),3800)};
const apiHeaders=()=>({'Authorization':'Bearer '+state.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'});
// Prazo finito para consultas, incluindo a leitura da resposta.
async function readJsonWithTimeout(url,options={},timeout=30000){
  const controller=new AbortController(), caller=options.signal;
  const abort=()=>controller.abort();
  if(caller?.aborted)abort();else caller?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,timeout);
  try{
    const response=await fetch(url,{...options,signal:controller.signal});
    const data=await response.json().catch(error=>{if(controller.signal.aborted)throw error;return {}});
    return {response,data};
  }catch(error){
    if(controller.signal.aborted&&!caller?.aborted)throw new Error('A consulta excedeu o tempo de espera. Confira a conexão e tente novamente.');
    throw error;
  }finally{clearTimeout(timer);caller?.removeEventListener('abort',abort)}
}
async function api(path,options={}){
  const viaAccessCode=state.authMode==='access-code';
  const url=viaAccessCode?ACCESS_WORKER+'/github?path='+encodeURIComponent(path):API+path;
  const headers=viaAccessCode
    ?{'Authorization':'Bearer '+state.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(options.headers||{})}
    :{...apiHeaders(),...(options.headers||{})};
  // Escritas não são repetidas nem abortadas automaticamente: podem ter sido aceitas.
  const reading=!options.method||['GET','HEAD'].includes(options.method.toUpperCase());
  let r,data;
  if(reading){const result=await readJsonWithTimeout(url,{...options,headers});r=result.response;data=result.data}
  else{r=await fetch(url,{...options,headers});data=await r.json().catch(()=>({}))}
  if(!r.ok){const error=new Error(data.message||data.error||'Falha ao comunicar com o GitHub.');error.status=r.status;throw error;}
  return data;
}
let batch;
const CODE_DRAFT_SESSION='gpen_admin_code_draft_session';
function setLoginStatus(message='',kind='info'){
  const status=$('#login-status');status.textContent=message;status.dataset.kind=kind;
}
function showAccessCode(visible=false){
  const input=$('#access-code'),toggle=$('#login-code-toggle');
  input.type=visible?'text':'password';
  if(toggle){toggle.textContent=visible?'Ocultar':'Mostrar';toggle.setAttribute('aria-label',visible?'Ocultar código':'Mostrar código')}
}
function setLoginLoading(loading){
  const actions=$('#login-actions'),indicator=$('#login-loading');
  $('#login-view .login-card').dataset.loading=String(loading);
  if(actions)actions.hidden=loading;
  if(indicator)indicator.hidden=!loading;
  if(loading){showAccessCode(false);setLoginStatus()}
}
async function loginWithCode(){
  const code=$('#access-code').value.trim();
  const button=$('#token-login-button');
  if(button.disabled||loadingSession||$('#login-button').disabled)return;
  if(!code){setLoginStatus('Informe o código de acesso.','error');$('#access-code').setAttribute('aria-invalid','true');$('#access-code').focus();return}
  button.disabled=true;button.textContent='Verificando…';
  $('#access-code').removeAttribute('aria-invalid');showAccessCode(false);setLoginStatus('Validando o código de acesso…');
  try{
    const {response,data}=await readJsonWithTimeout(ACCESS_WORKER+'/token/login',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({code})});
    if(response.status===404||response.status>=500)throw new Error('A entrada por código está indisponível. Use o GitHub se tiver acesso ou avise a coordenação.');
    if(!response.ok||!data.token){const error=new Error(data.error||'Não foi possível validar o código. Confira o código fornecido pela coordenação.');error.status=response.status;throw error}
    state.token=data.token;state.authMode='access-code';
    sessionStorage.setItem(CODE_DRAFT_SESSION,crypto.randomUUID());
    sessionStorage.setItem('gpen_admin_token',state.token);
    sessionStorage.setItem('gpen_admin_auth_mode',state.authMode);
    $('#access-code').value='';
    await initialize();
  }catch(error){
    setLoginStatus(error instanceof TypeError
      ?'Não foi possível conectar ao serviço de acesso por código. Verifique a conexão ou entre com o GitHub se tiver acesso.'
      :error.message||'Falha ao validar o código.','error');
    if(error.status===401||error.status===403||error.status===400)$('#access-code').setAttribute('aria-invalid','true');
  }finally{button.disabled=false;button.textContent='Entrar com código'}
}
function login(){
  if(loadingSession||$('#login-button').disabled||$('#token-login-button').disabled)return;
  const workerOrigin=new URL(WORKER).origin;
  const url=WORKER+'/auth?provider=github&site_id='+encodeURIComponent(location.hostname)+'&scope=repo';
  const popup=window.open(url,'gpen-github-auth','width=620,height=720,menubar=no,toolbar=no');
  if(!popup){setLoginStatus('Permita a abertura da janela de autenticação no navegador e tente novamente.','error');return}
  setLoginStatus('Aguardando autorização do GitHub…');
  const button=$('#login-button');
  button.disabled=true;
  let finished=false;
  const finish=()=>{if(finished)return;finished=true;button.disabled=false;clearTimeout(timeout);clearInterval(watch);window.removeEventListener('message',listener)};
  const watch=setInterval(()=>{if(popup.closed){finish();setLoginStatus('Janela de autenticação fechada. Tente novamente.','error')}},1000);
  const timeout=setTimeout(()=>{
    finish();
    setLoginStatus('A autenticação não foi concluída. Feche a janela de autorização e tente novamente.','error');
  },180000);
  function listener(event){
    if(event.origin!==workerOrigin||event.source!==popup)return;
    const msg=String(event.data||'');
    // O Worker inicia um handshake: a janela principal precisa responder
    // para que o callback envie o token de volta com segurança.
    if(msg==='authorizing:github'){
      popup.postMessage('authorizing:github',workerOrigin);
      return;
    }
    if(!msg.startsWith('authorization:github:'))return;
    finish();
    try{
      const parts=msg.split(':');
      const result=JSON.parse(parts.slice(3).join(':'));
      if(parts[2]!=='success'||!result.token)throw new Error(result.error||'Autorização não concluída.');
      state.token=result.token;
      state.authMode='github';
      sessionStorage.setItem('gpen_admin_token',state.token);
      sessionStorage.setItem('gpen_admin_auth_mode',state.authMode);
      popup.close();
      initialize();
    }catch(e){
      setLoginStatus(e.message,'error');
      toast(e.message,true);
    }
  }
  window.addEventListener('message',listener);
}
let loadingSession=false;
async function initialize(){
  if(loadingSession)return;
  loadingSession=true;
  const retry=$('#retry-loading');
  if(retry)retry.hidden=true;
  setLoginLoading(true);
  try{
    const user=state.authMode==='access-code'
      ?{name:'Acesso por código',login:'Colaborador'}
      :await api('/user');
    const repository=state.authMode==='github'?await api('/repos/'+REPO):null;
    if(repository){
      if(!repository.permissions?.push&&!repository.permissions?.admin){
        const denied=new Error('Sua conta do GitHub não possui acesso de escrita ao repositório. Solicite um convite à coordenação e aceite-o antes de entrar.');
        denied.accessDenied=true;throw denied;
      }
    }
    state.user=user;
    let scope='github:'+(user.id||user.login.toLowerCase());
    if(state.authMode==='access-code'){
      const session=sessionStorage.getItem(CODE_DRAFT_SESSION)||crypto.randomUUID();
      sessionStorage.setItem(CODE_DRAFT_SESSION,session);
      scope='code:'+session;
    }
    batch=window.GPENSCBatchQueue.create({state,api,repo:REPO,branch:BRANCH,scope,
      canRecoverLegacy:repository?.permissions?.admin===true,toast});
    await loadConfig();
    await loadAll();
    $('#user-name').textContent=user.name||user.login||'Colaborador';
    $('#login-view').hidden=true;
    $('#workspace').hidden=false;
    renderNav();
    renderHome();
    loadMediaFiles();
  }catch(error){
    const expired=error.status===401;
    if(expired||error.accessDenied){
      state.token='';
      state.authMode='github';
      sessionStorage.removeItem('gpen_admin_token');
      sessionStorage.removeItem('gpen_admin_auth_mode');
    }
    $('#workspace').hidden=true;
    $('#login-view').hidden=false;
    setLoginStatus(expired
      ?'Sua sessão expirou. Entre novamente.'
      :'Não foi possível carregar os dados: '+(error.message||'falha de conexão')+'.','error');
    if(retry)retry.hidden=expired||error.accessDenied||!state.token;
    toast(error.accessDenied?error.message:expired?'Entre novamente para continuar.':'Falha no carregamento. Sua sessão foi preservada.',true);
  }finally{
    loadingSession=false;setLoginLoading(false);
  }
}
async function loadConfig(){const r=await api('/repos/'+REPO+'/contents/admin/config.yml?ref='+BRANCH);state.sha['admin/config.yml']=r.sha;const raw=decodeURIComponent(escape(atob(r.content.replace(/\n/g,''))));state.config=jsyaml.load(raw);for(const group of state.config.collections||[])for(const file of group.files||[])for(const f of file.fields||[])if(f.name==='itens'&&f.fields)f.fields=f.fields.filter(k=>!['atualizado_em','legenda_instagram','metodo_importacao','rota','rota_anterior'].includes(k.name));state.collections=(state.config.collections||[]).flatMap(group=>(group.files||[]).map(file=>({...file,groupName:group.label,group:group.name})))}
async function readFile(path){
  const r=await api('/repos/'+REPO+'/contents/'+path+'?ref='+BRANCH);
  let encoded=r.content;
  if(r.encoding==='none'){
    const blobPath='/repos/'+REPO+'/git/blobs/'+r.sha;
    if(state.authMode==='access-code'){
      const {response,data}=await readJsonWithTimeout(API+blobPath,{headers:{Accept:'application/vnd.github+json'}});
      if(!response.ok)throw new Error('Falha ao abrir o arquivo público '+path);
      encoded=data.content;
    }else{
      encoded=(await api(blobPath)).content;
    }
  }
  if(typeof encoded!=='string')throw new Error('Conteúdo indisponível: '+path);
  const data=jsyaml.load(decodeURIComponent(escape(atob(encoded.replace(/\n/g,'')))))||{itens:[]};
  return {data,sha:r.sha};
}
let refreshingData=false;
async function loadAll(){
  if(refreshingData)throw new Error('Uma atualização dos dados já está em andamento.');
  refreshingData=true;
  try{
    // Conteúdo e SHA são trocados juntos, só quando todas as consultas terminarem.
    const list=state.collections.slice(),results=new Array(list.length);
    let cursor=0,failed=false;
    async function loadNext(){
      while(!failed&&cursor<list.length){
        const index=cursor++,item=list[index];
        try{results[index]={file:item.file,...await readFile(item.file)}}
        catch(error){failed=true;throw Object.assign(new Error('Falha ao carregar '+item.label+': '+error.message),{status:error.status})}
      }
    }
    const settled=await Promise.allSettled(Array.from({length:Math.min(4,list.length)},()=>loadNext()));
    const failure=settled.find(r=>r.status==='rejected');
    if(failure)throw failure.reason;
    const contents={...state.contents},sha={...state.sha};
    for(const result of results){contents[result.file]=result.data;sha[result.file]=result.sha}
    state.contents=contents;state.sha=sha;
    batch.afterLoad();
  }finally{refreshingData=false}
}
function listField(entry){return (entry?.fields||[]).find(field=>field.widget==='list'&&Array.isArray(field.fields))}
function listKey(entry){return listField(entry)?.name||'itens'}
function entryList(entry){const key=listKey(entry);return Array.isArray(state.contents[entry?.file]?.[key])?state.contents[entry.file][key]:[]}
function isExampleRecord(item){
  return Object.entries(item||{}).some(([key,value])=>{
    if(typeof value!=='string')return false;
    const text=value.trim();
    return /\[EXEMPLO\]|\[NOME\]|\[SOBRENOME|\[PERIÓDICO\]|\[EVENTO\]|\[Agência\/Edital\]|\[Nome\]|20XX/i.test(text)
      || (/^ano$/i.test(key)&&text!==''&&!/^\d{4}$/.test(text))
      || /^(Conte aqui|Registre encontros|Destaque projetos|Acrescente aqui)/i.test(text);
  });
}
function summaryRecords(entry){return entryList(entry).filter(item=>item&&!isExampleRecord(item))}
function isConfigCollection(entry){return entry?.group==='configuracoes'||String(entry?.file||'').startsWith('data/configuracoes/')}
function isGalleryCollection(entry){return ['galeria','galeria_home'].includes(entry?.name)||['data/galeria.yml','data/galeria_home.yml'].includes(entry?.file)}
function collectionSummary(entry){const count=summaryRecords(entry).length,examples=entryList(entry).length-count;return isConfigCollection(entry)?'Configuração institucional':count+' registros de conteúdo'+(examples?' · '+examples+' exemplos para revisão':'')}
function titleOf(item){return item.titulo||item.nome||item.episodio||item.codigo||item.autor||'Registro sem título'}
/* Ilustrações SVG do acervo institucional: menu, atalhos e conteúdos.
   Todos os caminhos são fixos e apontam para arquivos já publicados pelo site. */
const ADMIN_ART={
  eventos:'agenda',noticias:'noticias',projetos:'projetos',linhas:'linhas',
  equipe:'sobre',galeria:'sobre',galeria_home:'home-circuito',linha_tempo:'historia',
  parcerias:'parcerias',apoio:'parcerias',
  publicacoes:'publicacoes',defesas:'teses',
  materiais:'materiais',videos:'videos',livros:'livros',noar:'podcasts',
  impactos:'impacto',planejamento:'gestao'
};
const AREA_ART={
  'Página inicial':'home-circuito','Quem somos':'sobre','Nossa história':'historia',
  'Parcerias nacionais e internacionais':'parcerias','Pesquisa':'home-pesquisa','Extensão':'home-extensao',
  'Ensino':'home-ensino','Divulgação científica':'divulgacao','Agenda':'agenda',
  'Notícias':'noticias','Gestão editorial':'gestao','Outros conteúdos':'materiais'
};
/* Ícones funcionais de traço fino. O acervo SVG institucional permanece
   disponível ao site público; no painel os ícones não competem com o conteúdo. */
const EDITOR_ICONS={
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h6M7 12h10M7 16h10M16 8h1"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M17 15a5 5 0 0 1 4 5"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  folderOpen:'<path d="M3 8V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v2"/><path d="M4 20h15l3-9H7z"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  settings:'<path d="M4 7h16M4 17h16M9 4v6M15 14v6"/>',
  history:'<path d="M3 12a9 9 0 1 0 3-6.7M3 3v5h5M12 7v5l4 2"/>',
  book:'<path d="M12 7c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1zM12 7v14"/>',
  academic:'<path d="m2 9 10-5 10 5-10 5zM6 12v5c4 3 8 3 12 0v-5M22 9v7"/>',
  file:'<path d="M6 2h8l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM14 2v6h5M8 13h7M8 17h7"/>',
  network:'<circle cx="12" cy="4" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M11 6 6 17M13 6l5 11M7 19h10"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 0 0 18M12 3a15 15 0 0 1 0 18"/>',
  media:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9 6 3-6 3z"/>',
  mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
  chart:'<path d="M4 20V4M4 20h17M8 16l4-5 4 2 4-7"/>',
  publication:'<path d="M7 3h10v18H7a3 3 0 0 1 0-6h10M7 3a3 3 0 0 0-3 3v12"/>',
  extension:'<path d="M4 13 12 4l8 9M6 11v10h12V11M9 21v-6h6v6"/>',
  check:'<path d="M8 6h13M8 12h13M8 18h13M2 6l2 2 3-4M2 12l2 2 3-4M2 18l2 2 3-4"/>',
  handshake:'<path d="m2 9 4-4 5 2 2-1 5 2 4 4-6 7-4-2-4 1-6-6zM8 12l4 3M11 9l3 2"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'
};
const EDITOR_ICON_BY_SECTION={
  admin:'settings',planejamento:'check',
  eventos:'calendar',noticias:'news',projetos:'folder',linhas:'network',
  equipe:'users',galeria:'image',galeria_home:'image',linha_tempo:'history',
  parcerias:'handshake',apoio:'handshake',
  publicacoes:'publication',defesas:'academic',
  materiais:'folderOpen',videos:'media',livros:'book',noar:'mic',
  impactos:'chart',home:'home',
  'Página inicial':'home','Quem somos':'users','Nossa história':'history',
  'Parcerias nacionais e internacionais':'handshake','Pesquisa':'network','Extensão':'extension',
  'Ensino':'academic','Divulgação científica':'media','Agenda':'calendar',
  'Notícias':'news','Gestão editorial':'check','Outros conteúdos':'folder'
};
function adminArt(name,cls='admin-nav-art'){
  const type=EDITOR_ICON_BY_SECTION[name]||'file';
  return '<svg class="'+cls+'" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+EDITOR_ICONS[type]+'</svg>';
}
const SITE_AREAS=[
  {title:'Página inicial',names:['galeria_home']},
  {title:'Quem somos',names:['equipe','galeria']},
  {title:'Nossa história',names:['linha_tempo']},
  {title:'Parcerias nacionais e internacionais',names:['parcerias','apoio']},
  {title:'Pesquisa',names:['linhas','projetos','publicacoes','defesas']},
  {title:'Extensão',names:[],shortcut:{name:'projetos',scope:'extensao',label:'Projetos de extensão'}},
  {title:'Ensino',names:[],shortcut:{name:'eventos',scope:'ensino',label:'Workshops, palestras, cursos e simpósios'}},
  {title:'Divulgação científica',names:['materiais','videos','livros','noar','impactos']},
  {title:'Agenda',names:['eventos']},
  {title:'Notícias',names:['noticias']},
  {title:'Gestão editorial',names:['planejamento']}
];
function siteArea(entry){
  if(isConfigCollection(entry))return 'Configurações';
  return SITE_AREAS.find(area=>area.names.includes(entry?.name))?.title||'Outros conteúdos';
}
const SITE_PAGES={
  equipe:'grupo.html#equipe',linha_tempo:'historia.html#historia',galeria:'grupo.html#gp-sobre-fotos',galeria_home:'index.html',
  parcerias:'parcerias.html',apoio:'parcerias.html',
  linhas:'linhas.html',projetos:'projetos.html',publicacoes:'publicacoes.html',defesas:'teses.html',
  impactos:'ciencia-sociedade.html#impacto',materiais:'biblioteca.html#materiais',
  videos:'noticias.html?videos=1',livros:'biblioteca.html#livros',
  noar:'multimidia.html#podcasts',noticias:'noticias.html',
  eventos:'agenda.html'
};
const TEACHING_EVENT_TYPES=['Workshop','Palestra','Curso','Oficina','Seminário','Simpósio','Aula aberta'];
let collectionScope='';
function inCollectionScope(item,scope){
  return scope==='extensao'?item.tipo==='Extensão':scope==='ensino'?TEACHING_EVENT_TYPES.includes(item.tipo):true;
}
function scopeTitle(scope){return scope==='extensao'?'Projetos de extensão':scope==='ensino'?'Atividades de ensino':''}
function sitePage(entry){return '../'+(collectionScope==='extensao'&&entry?.name==='projetos'?'extensao.html':collectionScope==='ensino'&&entry?.name==='eventos'?'ensino.html':SITE_PAGES[entry?.name]||'index.html')}

const NAV_GROUPS=[
 {id:'noticias',label:'Notícias',icon:'noticias',items:['noticias']},
 {id:'equipe',label:'Equipe',icon:'equipe',items:['equipe','galeria']},
 {id:'pesquisa',label:'Pesquisa',icon:'linhas',items:['linhas','projetos','publicacoes','defesas']},
 {id:'extensao',label:'Extensão',icon:'Extensão',items:[],shortcut:{name:'projetos',scope:'extensao',label:'Projetos de extensão'}},
 {id:'ensino',label:'Ensino',icon:'Ensino',items:[],shortcut:{name:'eventos',scope:'ensino',label:'Atividades de ensino'}},
 {id:'divulgacao',label:'Divulgação científica',icon:'materiais',items:['materiais','livros','noar','videos','impactos']},
 {id:'agenda',label:'Agenda',icon:'eventos',items:['eventos']},
 {id:'institucional',label:'Institucional',icon:'parcerias',items:['galeria_home','linha_tempo','parcerias','apoio']}
];
const NAV_LABELS={equipe:'Integrantes e egressos',galeria:'Galeria do grupo',galeria_home:'Galeria da página inicial',projetos:'Projetos de pesquisa e extensão',defesas:'Teses e dissertações',materiais:'Materiais educativos e anuários',noar:'Podcasts',planejamento:'Planejamento semestral',parcerias:'Parcerias nacionais e internacionais'};
const EDITORIAL_TABS=['editorial','quality','calendar','recordhistory','links','search'];
const TECH_TABS=['deploy','history','backup','access'];
function navigationKey(){return 'gpensc-nav-v1:'+REPO+':'+(state.authMode==='access-code'?'codigo':state.user?.id||state.user?.login||'local')}
function navigationPrefs(){
  if(!state.navPrefs){try{const p=JSON.parse(localStorage.getItem(navigationKey())||'{}');state.navPrefs={expanded:Array.isArray(p.expanded)?p.expanded.filter(x=>typeof x==='string'):[],favorites:Array.isArray(p.favorites)?p.favorites.filter(x=>typeof x==='string').slice(0,12):[],last:typeof p.last==='string'?p.last:''}}catch{state.navPrefs={expanded:[],favorites:[],last:''}}}
  return state.navPrefs;
}
function persistNavigation(){try{localStorage.setItem(navigationKey(),JSON.stringify(navigationPrefs()))}catch{}}
function rememberCollection(c,scope=''){if(!c)return;navigationPrefs().last=c.name+(scope?':'+scope:'');persistNavigation()}
function openRemembered(key){const [name,scope]=String(key).split(':');const i=state.collections.findIndex(c=>c.name===name);if(i>=0)openCollection(i,scope||'')}
function navFavoriteKey(c,scope=''){return c.name+(scope?':'+scope:'')}
function favoriteControl(c,scope=''){
  const key=navFavoriteKey(c,scope),on=navigationPrefs().favorites.includes(key);
  return '<button type="button" class="gp-nav-favorite" data-favorite="'+esc(key)+'" aria-pressed="'+on+'" aria-label="'+(on?'Remover dos favoritos':'Adicionar aos favoritos')+'">'+(on?'★':'☆')+'</button>';
}
function setFavoriteEditing(open){
  const button=$('#edit-favorites');
  $('#collection-nav').classList.toggle('editing-favorites',open);
  if(!button)return;
  button.setAttribute('aria-expanded',String(open));
  button.textContent=open?'Concluir edição':'Editar favoritos';
}
function renderNav(){
  const nav=$('#collection-nav'),scroll=nav.scrollTop,prefs=navigationPrefs();
  const focused=document.activeElement,focusAttrs=nav.contains(focused)?[...focused.attributes].filter(a=>['data-index','data-scope','data-nav-group','data-favorite','data-nav-action','data-summary','data-review','data-settings-home','data-media-home','data-maintenance'].includes(a.name)).map(a=>[a.name,a.value]):[];
  const entries=state.collections.map((c,i)=>({c,i})),find=name=>entries.find(x=>x.c.name===name);
  const direct=({c,i},scope='',label='',favorite=true)=>{
    const selected=state.active===i&&(collectionScope||'')===scope&&['collection','team-review','config'].includes(state.view);
    const title=label||NAV_LABELS[c.name]||c.label;
    return '<div class="gp-nav-row"><button type="button" data-index="'+i+'" data-scope="'+esc(scope)+'" class="gp-nav-link '+(selected?'active':'')+'"><span class="admin-nav-label">'+adminArt(scope==='extensao'?'Extensão':scope==='ensino'?'Ensino':c.name)+'<span>'+esc(title)+'</span></span></button>'+(favorite?favoriteControl(c,scope):'')+'</div>';
  };
  const group=(id,label,icon,inner,active)=>{
    const open=active||prefs.expanded.includes(id);
    return '<section class="menu-section menu-section-content gp-nav-group" data-nav-section="'+esc(id)+'"><button type="button" class="gp-nav-toggle" data-nav-group="'+esc(id)+'" aria-expanded="'+open+'" aria-controls="gp-nav-'+esc(id)+'"><span class="admin-nav-label">'+adminArt(icon)+'<span>'+esc(label)+'</span></span><svg class="gp-nav-chevron" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div id="gp-nav-'+esc(id)+'" class="menu-section-items gp-nav-children"'+(open?'':' hidden')+'>'+inner+'</div></section>';
  };
  const content=NAV_GROUPS.map(g=>{
    const list=g.items.map(find).filter(Boolean),shortcut=g.shortcut&&find(g.shortcut.name);
    if(!list.length&&!shortcut)return '';
    if(list.length===1&&!shortcut)return direct(list[0],'',g.label);
    if(!list.length&&shortcut)return direct(shortcut,g.shortcut.scope,g.label);
    return group(g.id,g.label,g.icon,list.map(x=>direct(x)).join('')+(shortcut?direct(shortcut,g.shortcut.scope,g.shortcut.label):''),list.some(x=>x.i===state.active&&!collectionScope));
  }).join('');
  const assigned=new Set(NAV_GROUPS.flatMap(g=>g.items).concat('planejamento'));
  const extra=entries.filter(x=>!isConfigCollection(x.c)&&!assigned.has(x.c.name));
  const favoriteRows=prefs.favorites.map(key=>{const [name,scope]=key.split(':');const x=find(name);return x?direct(x,scope||'',scopeTitle(scope)||NAV_LABELS[name]||x.c.label):''}).join('');
  const action=(id,label,icon,active=false)=>'<button type="button" data-nav-action="'+id+'" class="summary-nav-item '+(active?'active':'')+'"><span class="admin-nav-label">'+adminArt(icon)+'<span>'+esc(label)+'</span></span></button>';
  const mode=state.maintenanceMode||'editorial';
  nav.innerHTML='<button type="button" data-summary class="summary-nav-item '+(state.view==='summary'?'active':'')+'"><span class="admin-nav-label">'+adminArt('home')+'<span>Visão geral</span></span></button>'+
    '<button type="button" data-review class="summary-nav-item batch-sidebar-link '+(state.view==='review'?'active':'')+'"><span class="admin-nav-label">'+adminArt('planejamento')+'<span>Revisar e publicar</span></span><span class="nav-count" data-batch-count>0</span></button>'+
    '<button id="edit-favorites" type="button" aria-controls="collection-nav" aria-expanded="false">Editar favoritos</button>'+
    (favoriteRows?'<div class="gp-nav-caption">Favoritos</div><div class="gp-nav-favorites">'+favoriteRows+'</div>':'')+
    '<div class="gp-nav-caption">Conteúdos</div>'+content+
    (extra.length?group('outros','Outros conteúdos','materiais',extra.map(x=>direct(x)).join(''),extra.some(x=>x.i===state.active)):'')+
    '<button type="button" data-media-home class="summary-nav-item '+(state.view==='media'?'active':'')+'"><span class="admin-nav-label">'+adminArt('galeria')+'<span>Biblioteca de mídia</span></span></button>'+
    '<div class="gp-nav-caption">Gestão</div>'+
    action('editorial','Gestão editorial','planejamento',(state.view==='maintenance'&&mode==='editorial')||(state.view==='collection'&&state.collections[state.active]?.name==='planejamento'))+
    '<button type="button" data-settings-home class="summary-nav-item '+(['settings','config'].includes(state.view)?'active':'')+'"><span class="admin-nav-label">'+adminArt('admin')+'<span>Configurações</span></span></button>'+
    '<button type="button" data-maintenance class="summary-nav-item '+(state.view==='maintenance'&&mode==='technical'?'active':'')+'"><span class="admin-nav-label">'+adminArt('admin')+'<span>Manutenção técnica</span></span></button>'+
    action('help','Ajuda e manuais','admin',state.view==='maintenance'&&mode==='help');
  if(nav.classList?.contains('editing-favorites'))setFavoriteEditing(true);
  nav.querySelector('#edit-favorites').onclick=()=>setFavoriteEditing(!nav.classList.contains('editing-favorites'));
  nav.querySelector('[data-summary]').onclick=()=>renderHome();
  nav.querySelector('[data-review]').onclick=()=>openPendingReview();
  nav.querySelector('[data-settings-home]').onclick=()=>openSettingsHub();
  nav.querySelector('[data-maintenance]').onclick=()=>openMaintenance('deploy');
  nav.querySelector('[data-media-home]').onclick=()=>openMediaLibrary();
  nav.querySelectorAll('[data-nav-action]').forEach(b=>b.onclick=()=>openMaintenance(b.dataset.navAction));
  nav.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>openCollection(Number(b.dataset.index),b.dataset.scope||''));
  nav.querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>{
    const key=b.dataset.favorite;
    if(prefs.favorites.includes(key))prefs.favorites=prefs.favorites.filter(x=>x!==key);
    else if(prefs.favorites.length<12)prefs.favorites.push(key);else{toast('Limite de 12 favoritos.',true);return}
    persistNavigation();renderNav();
  });
  nav.querySelectorAll('[data-nav-group]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.navGroup,child=document.getElementById('gp-nav-'+id),open=b.getAttribute('aria-expanded')!=='true';
    b.setAttribute('aria-expanded',String(open));child.hidden=!open;
    prefs.expanded=open?[...new Set([...prefs.expanded,id])]:prefs.expanded.filter(x=>x!==id);persistNavigation();
  });
  $('#mobile-collection-search').dispatchEvent(new Event('input'));
  if(focusAttrs.length)[...nav.querySelectorAll('button')].find(b=>focusAttrs.every(([k,v])=>b.getAttribute(k)===v))?.focus({preventScroll:true});
  nav.scrollTop=scroll;
  nav.querySelectorAll('button.active').forEach(b=>b.setAttribute('aria-current','page'));
  batch.updateUI();
}
function contentAreaBars(items){
  if(!items.length)return '<p class="content-area-empty">Nenhum conteúdo cadastrado.</p>';
  const max=items[0].value;
  const format=new Intl.NumberFormat('pt-BR');
  return '<ul class="content-area-bars">'+items.map(({label,value})=>
    '<li><div class="content-area-row"><span>'+esc(label)+'</span><strong>'+format.format(value)+'</strong></div>'+
    '<div class="content-area-track" aria-hidden="true"><span style="width:'+(100*value/max).toFixed(2)+'%"></span></div></li>'
  ).join('')+'</ul>';
}
function activityDate(value){
  const date=new Date(value);
  if(Number.isNaN(date.getTime()))return 'Data não informada';
  return new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(date);
}
function renderRecentActivity(){
  const host=$('#recent-activity');
  if(!host)return;
  if(state.activityError){
    host.innerHTML='<div class="activity-empty">Não foi possível carregar o histórico agora. Use “Atualizar dados” para tentar novamente.</div>';
    return;
  }
  if(!state.activityLoaded){
    host.innerHTML='<div class="activity-empty"><span class="activity-loader"></span> Consultando o histórico do repositório…</div>';
    return;
  }
  if(!state.activity.length){
    host.innerHTML='<div class="activity-empty">Nenhum registro novo no histórico recente.</div>';
    return;
  }
  host.innerHTML='<ol class="activity-list">'+state.activity.map(item=>
    '<li class="activity-entry"><span class="activity-marker" aria-hidden="true"></span><div class="activity-entry-main">'+
    '<div class="activity-entry-top"><strong>'+esc(item.title)+'</strong><time datetime="'+esc(item.date)+'">'+esc(activityDate(item.date))+'</time></div>'+
    '<p>'+esc(item.collections.join(', '))+'</p>'+
    '<div class="activity-entry-meta"><span class="activity-added">+'+item.added+' '+(item.added===1?'registro':'registros')+'</span><span class="gp-activity-byline">por '+window.GPENSCMaintenance.authorMarkup(item.author,esc)+'</span></div>'+
    '</div><a class="activity-commit-link" href="'+esc(item.url)+'" target="_blank" rel="noopener" aria-label="Ver alteração no GitHub">Ver commit ↗</a></li>'
  ).join('')+'</ol>';
}
async function loadRecentActivity(force=false){
  if(state.activityPromise)return state.activityPromise;
  if(state.activityLoaded&&!force){renderRecentActivity();return}
  state.activityError='';
  state.activityLoaded=false;
  renderRecentActivity();
  state.activityPromise=(async()=>{
    try{
      const commits=await api('/repos/'+REPO+'/commits?path=data&per_page=15');
      const details=await Promise.all((Array.isArray(commits)?commits:[]).slice(0,12).map(async commit=>{
        try{return await api('/repos/'+REPO+'/commits/'+commit.sha)}
        catch(error){return null}
      }));
      const activity=[];
      for(const detail of details){
        if(!detail?.files?.length)continue;
        const additionsByFile=[];
        for(const file of detail.files){
          if(!file.filename.startsWith('data/')||!/\.(yml|yaml)$/i.test(file.filename))continue;
          const patch=String(file.patch||'').split('\n');
          const addedRecords=patch.filter(line=>/^\+\s+-\s+/.test(line)).length;
          const removedRecords=patch.filter(line=>/^-\s+-\s+/.test(line)).length;
          const netAdds=Math.max(0,addedRecords-removedRecords);
          if(netAdds>0){
            const collection=state.collections.find(item=>item.file===file.filename);
            additionsByFile.push({label:collection?.label||file.filename.replace(/^data\//,''),count:netAdds});
          }
        }
        const added=additionsByFile.reduce((sum,item)=>sum+item.count,0);
        if(!added)continue;
        activity.push({
          title:String(detail.commit?.message||'Novos registros adicionados').split('\n')[0],
          added,
          collections:additionsByFile.map(item=>item.label),
          author:window.GPENSCMaintenance.commitAuthor(detail),
          date:detail.commit?.author?.date||detail.commit?.committer?.date||'',
          url:detail.html_url||'#'
        });
      }
      state.activity=activity.slice(0,6);
      state.activityLoaded=true;
    }catch(error){
      state.activityError=error.message||'Erro ao consultar commits';
    }finally{
      state.activityPromise=null;
      renderRecentActivity();
    }
  })();
  return state.activityPromise;
}
function contentCountsByArea(){
  const areas=new Map();
  state.collections.filter(item=>!isConfigCollection(item)).forEach(item=>{
    const area=siteArea(item);
    const count=summaryRecords(item).length;
    if(count)areas.set(area,(areas.get(area)||0)+count);
  });
  return [...areas].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label,'pt-BR'));
}

function cleanDoi(x){return String(x||'').trim().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i,'')}
function validLattes(x){
 return /^https?:\/\/(?:lattes\.cnpq\.br\/\d{16}\/?(?:[?#]\S*)?|buscatextual\.cnpq\.br\/buscatextual\/visualizacv\.do\?(?:[^#\s]*&)?id=[a-z0-9]{6,20}(?:[&#]\S*)?)$/i.test(String(x).trim())
}
function reviewIssues(c,x,seen,i){
 const issues=[], norm=v=>String(v??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
 const fields=c.fields?.find(f=>f.widget==='list'&&f.fields)?.fields||[];
 for(const f of fields)if(f.required!==false&&!norm(x[f.name]))issues.push('Falta '+(f.label||f.name));
 if(c.name==='noticias'&&x.revisao_importacao==='Pendente')issues.push('Revisar texto importado do Instagram');
 if(x.lattes&&!validLattes(x.lattes))issues.push('Confira o endereço Lattes');
 const doi=cleanDoi(x.doi);
 if(doi&&!/^10\.\d{4,9}\/\S+$/i.test(doi))issues.push('Confira o DOI');
 const title=norm(x.titulo||x.nome);
 const keys=[doi&&'doi:'+norm(doi),x.id&&'id:'+norm(x.id),title&&'nome:'+title+'|'+norm(x.data||x.ano),x.lattes&&'lattes:'+norm(x.lattes)];
 for(const k of keys.filter(Boolean)){
  if(seen.has(k))issues.push('Possível duplicata do registro '+(seen.get(k)+1));else seen.set(k,i)
 }
 return [...new Set(issues)]
}
function editorialReport(){
 const rows=[];
 state.collections.forEach((c,index)=>{
  if(isConfigCollection(c))return;
  const seen=new Map();
  entryList(c).forEach((x,i)=>{
   if(!x||isExampleRecord(x))return;
   const issues=reviewIssues(c,x,seen,i);
   if(issues.length)rows.push({index,i,label:c.label,title:x.titulo||x.nome||x.arquivo||'Registro '+(i+1),issues})
  })
 });
 const box=document.createElement('details');
 box.className='panel-card gp-report';
 box.innerHTML='<summary>Registros a conferir ('+rows.length+')</summary><p>Cada registro aparece uma vez, mesmo com vários alertas. Para o Lattes, conferimos apenas o formato do endereço e do identificador.</p><input type="search" aria-label="Filtrar pendências" placeholder="Nome, seção ou problema"><div class="gp-issues"></div>';
 const list=box.lastElementChild;
 const draw=()=>{
  const q=box.querySelector('input').value.toLowerCase();
  list.replaceChildren();
  for(const row of rows){
   const label=row.label+' · '+row.title+' — '+row.issues.join(' · ');
   if(!label.toLowerCase().includes(q))continue;
   const b=document.createElement('button');b.type='button';b.className='secondary-button';b.textContent=label;
   b.onclick=()=>{openCollection(row.index);if(!isGalleryCollection(state.collections[row.index]))editItem(row.i)};
   list.append(b)
  }
  if(!list.children.length)list.textContent='Nenhuma pendência encontrada.'
 };
 box.ontoggle=()=>{if(box.open)draw();else issueButton.focus({preventScroll:true})};box.querySelector('input').oninput=draw;
 const issueButton=$('#gp-issue-count');
 issueButton.querySelector('strong').textContent=rows.length;
 issueButton.classList.toggle('has-issues',rows.length>0);
 box.id='gp-report-panel';
 $('#gp-metrics').after(box);
 issueButton.onclick=()=>{
   box.open=true;
   box.querySelector('input').focus({preventScroll:true});
   box.scrollIntoView({block:'start',behavior:'instant'});
 };
}
async function compressPhoto(file){
 if(!file||file.size<300000||file.size>20*1024*1024||!['image/jpeg','image/png'].includes(file.type))return file;
 let bitmap;
 try{
  if(file.type==='image/png'&&new TextDecoder().decode(await file.slice(0,65536).arrayBuffer()).includes('acTL'))return file;
  bitmap=await createImageBitmap(file);
  const factor=Math.min(1,2200/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(done=>canvas.toBlob(done,file.type,.86));
  if(blob&&blob.size<file.size&&blob.type===file.type)return new File([blob],file.name,{type:file.type})
 }catch{}finally{bitmap?.close()}
 return file
}
function editorialTools(form,c){
 const tools=document.createElement('section');tools.className='gp-review-tools';
 if(c.name==='planejamento'){
   const warning=document.createElement('p');
   warning.textContent='O planejamento não aparece nas páginas do site. Ao publicar, os dados ficam no repositório público. Não inclua informações confidenciais.';
   tools.append(warning);
 }
 if(c.name==='videos'){
   const note=document.createElement('p');
   const news=state.contents['data/noticias.yml']?.itens||[];
   const updateLink=()=>{
     const url=form.elements.namedItem('url').value.trim().replace(/\/+$/,'');
     const linked=url&&news.find(n=>String(n.url||'').trim().replace(/\/+$/,'')===url);
     note.textContent=linked?'Notícia vinculada: '+linked.titulo:'O vídeo aparecerá na busca de vídeos com acesso direto ao link informado.';
   };
   form.elements.namedItem('url').addEventListener('input',updateLink);
   updateLink();tools.append(note);
 }
 const status=document.createElement('p');status.className='gp-review-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const actions=document.createElement('div');actions.className='gp-review-actions';
 const preview=document.createElement('article');
 const field=k=>form.elements.namedItem(k);
 const val=k=>field(k)?.value?.trim()||'';
 const action=(name,handler)=>{const b=document.createElement('button');b.type='button';b.className='secondary-button';b.textContent=name;b.onclick=handler;actions.append(b)};
 if(state.editing.original.atualizado_em){const date=document.createElement('small');date.textContent='Última edição registrada: '+new Date(state.editing.original.atualizado_em).toLocaleString('pt-BR');tools.append(date)}
 if(c.name==='noticias'){
  const original=state.editing.original;
  if(Object.hasOwn(original,'legenda_instagram')){
   const details=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('p');
   summary.textContent='Legenda original do Instagram';body.textContent=original.legenda_instagram||'Publicação sem legenda.';
   body.style.whiteSpace='pre-wrap';details.append(summary,body);tools.append(details);
   action('Comparar original e notícia',()=>{
    preview.replaceChildren();
    const heading=document.createElement('h3');heading.textContent='Conferência editorial';preview.append(heading);
    const grid=document.createElement('div');grid.className='gp-instagram-compare';
    for(const [label,content] of [['Legenda original',original.legenda_instagram||'Sem legenda.'],['Texto atual',[val('titulo'),val('resumo'),val('conteudo')].filter(Boolean).join('\n\n')]]){
     const section=document.createElement('section'),h=document.createElement('h4'),p=document.createElement('p');h.textContent=label;p.textContent=content;section.append(h,p);grid.append(section)
    }
    preview.append(grid);preview.scrollIntoView({block:'nearest'})
   });
   action('Confirmar revisão do texto',()=>{
    if(!confirm('Você conferiu título, resumo e conteúdo com a publicação original?'))return;
    const el=field('revisao_importacao');if(!el)return;el.value='Revisado';el.dispatchEvent(new Event('change',{bubbles:true}));toast('Revisão marcada. Adicione à fila para salvar.')
   });
  }
  let objectUrl;
  action('Pré-visualizar notícia',()=>{
   if(objectUrl)URL.revokeObjectURL(objectUrl);
   preview.replaceChildren();
   const add=(tag,t)=>{const el=document.createElement(tag);el.textContent=t;preview.append(el)};
   add('small',[val('categoria'),val('data')].filter(Boolean).join(' · '));
   add('h2',val('titulo')||'Sem título');
   const input=form.querySelector('[data-upload-for="imagem"]'),file=input&&selectedPhotos(input)[0];
   let src=val('imagem');
   if(file)src=objectUrl=URL.createObjectURL(file);
   else if(/^\/?img\//.test(src))src=mediaFileUrl(src);
   if(/^(https:\/\/|blob:)/.test(src)){const img=new Image();img.alt=val('alt_imagem')||'Imagem sem descrição';img.referrerPolicy='no-referrer';img.src=src;preview.append(img)}
   add('p',val('resumo'));if(val('conteudo')!==val('resumo'))add('p',val('conteudo'));
   if(val('url'))add('small',val('url'));
   preview.scrollIntoView({block:'nearest'})
  })
 }
 if(field('orcid'))action('Consultar ORCID',()=>{
  const id=val('orcid').toUpperCase();
  if(!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id)){status.textContent='Confira o identificador ORCID.';return}
  window.open('https://orcid.org/'+id,'_blank','noopener,noreferrer')
 });
 if(field('lattes'))action('Conferir Lattes',()=>{
  status.textContent=validLattes(val('lattes'))?'Formato válido. Confirme o perfil na página do CNPq.':'Confira o link do currículo Lattes.';
  if(validLattes(val('lattes')))window.open(val('lattes'),'_blank','noopener,noreferrer')
 });
 if(field('doi'))action('Consultar DOI no Crossref',async()=>{
  const doi=cleanDoi(val('doi'));
  if(!/^10\.\d{4,9}\/\S+$/i.test(doi)){status.textContent='Informe um DOI válido.';return}
  status.textContent='Consultando Crossref…';
  try{
   const r=await fetch('https://api.crossref.org/works/'+encodeURIComponent(doi),{signal:AbortSignal.timeout(12000)});
   if(!r.ok)throw Error();
   const m=(await r.json()).message;
   if(!form.isConnected||cleanDoi(val('doi'))!==doi)return;
   const authors=m.author||[],title=m.title?.[0]||'';
   const values={titulo:title,ano:m.published?.['date-parts']?.[0]?.[0],veiculo:m['container-title']?.[0],autores:authors.map(a=>a.name||[a.family?.toUpperCase(),a.given].filter(Boolean).join(', ')).join('; '),orcids:authors.map(a=>a.ORCID?.split('/').pop()).filter(Boolean).join('; '),url:m.URL};
   status.textContent='DOI encontrado: '+title+'. Confira os dados antes de publicar.';
   if(confirm('Crossref: '+title+'\n'+(values.autores||'')+'\nPreencher apenas os campos vazios?')){
    for(const [k,v] of Object.entries(values))if(v&&field(k)&&!val(k)){field(k).value=v;field(k).dispatchEvent(new Event('input',{bubbles:true}))}
   }
  }catch{status.textContent='Não foi possível confirmar no Crossref. Confira o DOI no site da editora.'}
 });
 const update=()=>{
  const record=Object.fromEntries(new FormData(form)),seen=new Map();
  entryList(c).forEach((x,i)=>{if(i!==state.editing.index&&x)reviewIssues(c,x,seen,i)});
  if(form.querySelector('[data-upload-for="imagem"]')?.files.length)record.imagem='upload';
  const issues=reviewIssues(c,record,seen,-1);status.classList.toggle('is-error',issues.length>0);status.classList.toggle('is-ok',issues.length===0);status.textContent=issues.length?'⚠ '+issues.join(' · '):'✓ Nenhuma pendência identificada.'
 };
 tools.append(actions,status,preview);form.querySelector('.modal-body').append(tools);
 form.addEventListener('change',update);update()
}
function teamReviewMonths(){const c=state.collections.find(x=>x.name==='equipe');return window.GPENSCMaintenance.reviewMonths(c,state.contents[c?.file])}
function profileReviewPending(person){return window.GPENSCMaintenance.reviewDue(person.revisado_em,teamReviewMonths())}
function openTeamReview(){
  if(!canLeaveCurrentEditor())return;
  const index=state.collections.findIndex(c=>c.name==='equipe');
  if(index<0)return;
  const c=state.collections[index],items=entryList(c);
  const rows=items.map((person,i)=>({person,i})).filter(r=>r.person&&!isExampleRecord(r.person));
  const category=p=>p.situacao_vinculo==='Egresso'||p.categoria==='Egressos'?'Egressos':p.categoria||'Sem categoria';
  const categories=[...new Set(rows.map(r=>category(r.person)))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const selected=new Set();
  state.view='team-review';state.active=index;collectionScope='';updateMobileTabs();renderNav();
  $('#page-crumb').textContent='Revisão da equipe';
  const root=$('#page-content');
  root.innerHTML='<div class="page-heading collection-heading"><div><h1>Revisão da equipe</h1><p>Confira os dados dos perfis selecionados antes de registrar a revisão. Para ativos, confira foto, e-mail e Lattes; para egressos, confira o Lattes.</p></div><button type="button" class="secondary-button" id="team-review-back">Voltar à equipe</button></div>'+
  '<section class="panel-card gp-team-review"><div class="gp-team-filters"><label>Buscar nome<input type="search" id="team-review-search" placeholder="Nome da pessoa"></label><label>Categoria<select id="team-review-category"><option value="">Todas</option>'+categories.map(k=>'<option value="'+esc(k)+'">'+esc(k)+'</option>').join('')+'</select></label><label>Situação<select id="team-review-status"><option value="pending">Revisão pendente</option><option value="all">Todos os perfis</option><option value="reviewed">Revisados dentro do prazo</option></select></label></div>'+
  '<div class="gp-team-actions"><label><input type="checkbox" id="team-review-all"> Selecionar todos os resultados</label><button type="button" class="secondary-button" id="team-review-clear">Limpar seleção</button><span id="team-review-count" role="status"></span></div>'+
  '<div id="team-review-list" class="gp-team-list"></div><div class="gp-team-actions"><button type="button" class="primary-button" id="team-review-save" disabled>Registrar revisão (0)</button><button type="button" class="secondary-button" id="team-review-publish">Revisar e publicar</button></div><p>O registro é uma declaração de conferência, não uma validação automática dos dados. A data só é publicada após confirmar a fila.</p></section>';
  const find=id=>root.querySelector('#team-review-'+id);
  const normal=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const visible=()=>rows.filter(({person})=>normal(person.nome).includes(normal(find('search').value))&&(!find('category').value||category(person)===find('category').value)&&(find('status').value==='all'||profileReviewPending(person)===(find('status').value==='pending')));
  function update(){
    const filtered=visible(),all=find('all'),n=filtered.filter(r=>selected.has(r.i)).length;
    all.checked=!!filtered.length&&n===filtered.length;all.indeterminate=n>0&&n<filtered.length;all.disabled=!filtered.length;
    find('count').textContent=selected.size+' selecionados · '+filtered.length+' resultados'+(selected.size>n?' · '+(selected.size-n)+' fora do filtro':'');
    find('save').disabled=!selected.size;find('save').textContent='Registrar revisão ('+selected.size+')';find('clear').disabled=!selected.size;
    find('list').querySelectorAll('[data-team-review]').forEach(el=>el.checked=selected.has(Number(el.dataset.teamReview)));
  }
  function draw(){
    const list=find('list'),filtered=visible();
    list.innerHTML=filtered.map(({person:p,i})=>'<article class="gp-team-row"><label class="gp-team-person"><input type="checkbox" data-team-review="'+i+'"><span><strong>'+esc(p.nome)+'</strong><small>'+esc(category(p))+' · '+(profileReviewPending(p)?'Revisão pendente':'Revisado em '+esc(String(p.revisado_em).slice(0,10).split('-').reverse().join('/')))+'</small></span></label><div class="gp-team-links">'+(validLattes(p.lattes)?'<a href="'+esc(p.lattes)+'" target="_blank" rel="noopener noreferrer">Lattes</a>':'<small>Lattes não informado ou formato a conferir</small>')+(category(p)!=='Egressos'?'<small>'+esc(p.email||'E-mail não informado')+' · '+(p.foto?'Foto cadastrada':'Sem foto')+'</small>':'')+'<button type="button" class="small-button" data-team-edit="'+i+'">Editar perfil</button></div></article>').join('')||'<p>Nenhum perfil neste filtro.</p>';
    update();
  }
  find('list').addEventListener('change',e=>{if(!e.target.matches('[data-team-review]'))return;const i=Number(e.target.dataset.teamReview);if(e.target.checked)selected.add(i);else selected.delete(i);update()});
  find('list').addEventListener('click',e=>{const button=e.target.closest('[data-team-edit]');if(!button)return;if(selected.size&&!confirm('A seleção atual será descartada ao abrir o perfil. Continuar?'))return;openCollection(index);if(state.view==='collection')editItem(Number(button.dataset.teamEdit))});
  find('all').onchange=()=>{for(const r of visible())if(find('all').checked)selected.add(r.i);else selected.delete(r.i);update()};
  find('clear').onclick=()=>{selected.clear();update()};
  find('search').oninput=draw;find('category').onchange=draw;find('status').onchange=draw;
  find('back').onclick=()=>openCollection(index);
  find('publish').onclick=()=>openPendingReview();
  find('save').onclick=async()=>{
    if(!selected.size||!confirm('Você confirma que conferiu os dados dos '+selected.size+' perfis selecionados? A revisão será adicionada à fila, sem publicação automática.'))return;
    const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    const count=selected.size;
    find('save').disabled=true;
    try{
      await saveCollection(c,{...state.contents[c.file],[listKey(c)]:items.map((p,i)=>selected.has(i)?{...p,revisado_em:date}:p)});
      toast(count+' revisões registradas na fila. Confira em Revisar e publicar.');
      openTeamReview();
    }catch(error){toast(error.message,true);update()}
  };
  draw();
}
function editorialOverview(total){
  const records=name=>{
    const section=state.collections.find(c=>c.name===name);
    return section?summaryRecords(section):[];
  };
  const profiles=records('equipe').filter(profileReviewPending).length;
  const actions=records('planejamento').filter(item=>item.situacao!=='Publicado').length;
  const metric=(id,icon,label,value,note)=>'<button type="button" id="'+id+'">'+
    '<span>'+adminArt(icon,'metric-icon')+label+'</span><strong>'+value+'</strong><small>'+note+'</small></button>';
  return '<section id="gp-metrics" aria-label="Indicadores e revisão">'+
    metric('gp-total','noticias','Registros',total,batch.count()?'Inclui rascunhos':'Ver resumo')+
    metric('gp-issue-count','planejamento','Registros a conferir','…','Ver detalhes')+
    metric('team-review-open','equipe','Perfis a revisar',profiles,'Prazo de '+teamReviewMonths()+' meses')+
    metric('gp-plan','eventos','Ações em aberto',actions,'Ver planejamento')+'</section>';
}
function quickActionsMarkup(){
  const actions=[
    ['noticias','Notícias'],['equipe','Equipe'],['eventos','Agenda'],['projetos','Projetos'],
    ['defesas','Teses e dissertações'],['parcerias','Parcerias'],['linhas','Linhas de pesquisa'],
    ['materiais','Materiais educativos']
  ];
  const rows=actions.map(([key,title])=>{
    const entry=state.collections.find(c=>c.name===key);
    if(!entry)return '';
    const count=summaryRecords(entry).length;
    return '<button type="button" data-quick="'+key+'">'+adminArt(key,'desk-icon')+
      '<span>'+title+'</span><span class="desk-total" aria-label="'+count+' registros">'+count+
      '</span><span aria-hidden="true" class="desk-arrow">›</span></button>';
  }).join('');
  return '<section class="desk-card desk-index" aria-label="Acesso rápido"><header><h2>Conteúdos</h2><span>Registros</span></header>'+
    rows+'</section>';
}
function dashboardTools(){
  const tool=(id,icon,label)=>'<button type="button" id="'+id+'">'+adminArt(icon,'desk-icon')+
      '<span>'+label+'</span><span aria-hidden="true" class="desk-arrow">›</span></button>';
  return '<section class="desk-card desk-tools"><header><h2>Ferramentas</h2></header>'+
    tool('editorial-review-open','planejamento','Revisar conteúdos e prazos')+
    tool('editorial-calendar-open','eventos','Calendário editorial')+
    tool('admin-media-open','galeria','Biblioteca de mídia')+
    tool('admin-settings-open','admin','Configurações do site')+
    tool('maintenance-open','admin','Manutenção técnica')+'</section>';
}
function dashboardActions(){
  const choices=[['noticias','Notícia'],['eventos','Evento'],['equipe','Integrante'],['projetos','Projeto']];
  const options=choices.filter(([key])=>state.collections.some(c=>c.name===key&&listField(c)));
  return '<div class="gp-start">'+
    (options.length?'<button type="button" class="primary-button" id="gp-create" aria-expanded="false" aria-controls="gp-choices"><span aria-hidden="true">+</span> Novo registro</button>':'')+
    '</div><div hidden id="gp-choices" role="group" aria-label="Escolha o tipo de registro">'+
    options.map(([key,label])=>'<button type="button" class="secondary-button" data-create="'+key+'">'+adminArt(key,'gp-create-icon')+label+'</button>').join('')+'</div>';
}
function bindDashboardActions(){
  const trigger=$('#gp-create'), choices=$('#gp-choices');
  if(!trigger)return;
  const actions=$('.dashboard-intro .collection-tools');
  if(actions){
    actions.append(trigger);
    $('.gp-start')?.remove();
  }
  trigger.onclick=()=>{
    choices.hidden=!choices.hidden;
    trigger.setAttribute('aria-expanded',String(!choices.hidden));
  };
  choices.onkeydown=event=>{
    if(event.key==='Escape'){trigger.click();trigger.focus()}
  };
  choices.querySelectorAll('[data-create]').forEach(button=>button.onclick=()=>{
    const index=state.collections.findIndex(c=>c.name===button.dataset.create);
    if(index>=0 && openCollection(index)!==false)$('#new-item')?.click();
  });
}
function renderHome(){
  if(!canLeaveCurrentEditor())return false;closeMobileMenu();
  state.view='summary';
  state.active=null;
  updateMobileTabs();
  $('#page-crumb').textContent='Visão geral';
  renderNav();
  const count=names=>state.collections.filter(c=>names.includes(c.name)).reduce((n,c)=>n+summaryRecords(c).length,0);
  const stats=[
    [batch.count()?'Registros na prévia':'Registros cadastrados',state.collections.filter(c=>!isConfigCollection(c)).reduce((n,c)=>n+summaryRecords(c).length,0),batch.count()?'Inclui rascunhos locais, ainda não publicados':''],
    ['Integrantes',count(['equipe']),'Equipe e colaboradores'],
    ['Projetos',count(['projetos']),'Pesquisa e extensão'],
    ['Notícias e eventos',count(['noticias','eventos']),'Comunicação do grupo']
  ];
  const last=navigationPrefs().last;
  const recent=state.collections.find(c=>c.name===last.split(':')[0]);
  const resume=recent?'<button type="button" id="resume-section" class="secondary-button">Continuar em '+esc(scopeTitle(last.split(':')[1])||NAV_LABELS[recent.name]||recent.label.replace(/^\d+\s*[·.-]\s*/,''))+'</button>':'';
  $('#page-content').innerHTML=
    '<div class="page-heading dashboard-intro"><div><h1>Conteúdo do site</h1><p>Os rascunhos ficam neste navegador até a publicação.</p></div><div class="collection-tools"><button class="secondary-button" id="refresh-button"  title="Atualizar dados">Atualizar dados</button></div></div>'+
    batch.banner()+dashboardActions()+(resume?'<div class="gp-continue">'+resume+'</div>':'')+editorialOverview(stats[0][1])+
    '<details class="panel-card gp-summary-counts"><summary>Resumo dos registros</summary><div class="stats-grid">'+
      stats.map(item=>'<article class="stat-card"><span>'+esc(item[0])+'</span><strong>'+item[1]+'</strong>'+(item[2]?'<small>'+esc(item[2])+'</small>':'')+'</article>').join('')+
    '</div></details><div class="gp-desk">'+quickActionsMarkup()+
    '<div class="desk-side">'+dashboardTools()+
    '<section class="desk-card desk-history"><header><h2>Adições recentes</h2><button type="button" id="refresh-activity" title="Atualizar histórico">Atualizar</button></header>'+
    '<div id="recent-activity" aria-live="polite"></div></section></div></div>';
  editorialReport();
  $('.gp-summary-counts').ontoggle=event=>{if(!event.target.open)$('#gp-total').focus({preventScroll:true})};
  $('#gp-total').onclick=()=>{
    const panel=$('.gp-summary-counts');
    panel.open=true;
    panel.querySelector('summary').focus({preventScroll:true});
    panel.scrollIntoView({block:'start',behavior:'instant'});
  };
  $('#gp-plan').onclick=()=>{
    const index=state.collections.findIndex(c=>c.name==='planejamento');
    if(index>=0)openCollection(index);else openMaintenance('calendar');
  };
  $('#team-review-open')?.addEventListener('click',openTeamReview);
  $('#editorial-review-open')?.addEventListener('click',()=>openMaintenance('editorial'));
  $('#editorial-calendar-open')?.addEventListener('click',()=>openMaintenance('calendar'));
  document.querySelectorAll('[data-editorial]').forEach(button=>button.onclick=()=>{const index=state.collections.findIndex(c=>c.name===button.dataset.editorial);if(index>=0)openCollection(index)});
   document.querySelectorAll('[data-quick]').forEach(button=>button.onclick=()=>{const index=state.collections.findIndex(c=>c.name===button.dataset.quick);if(index>=0)openCollection(index)});
  $('#maintenance-open')?.addEventListener('click',()=>openMaintenance('deploy'));
  $('#resume-section')?.addEventListener('click',()=>openRemembered(last));
  bindDashboardActions();
  $('#admin-settings-open')?.addEventListener('click',openSettingsHub);
  $('#admin-media-open')?.addEventListener('click',()=>openMediaLibrary());
  $('#page-content').querySelector('[data-batch-review]')?.addEventListener('click',openPendingReview);
  batch.updateUI();
  $('#refresh-button').onclick=async()=>{
    const button=$('#refresh-button');
    const originalView=state.view;
    button.disabled=true;button.textContent='Atualizando…';
    try{
      await loadAll();
      state.activityLoaded=false;state.activityError='';state.activity=[];
      renderNav();if(state.view===originalView)renderHome();
      toast('Resumo e histórico atualizados.');
    }catch(error){toast(error.message,true)}
    finally{button.disabled=false;button.textContent='Atualizar dados'}
  };
  $('#refresh-activity').onclick=async()=>{
    const button=$('#refresh-activity');
    button.disabled=true;button.textContent='Consultando…';
    await loadRecentActivity(true);
    button.disabled=false;button.textContent='Atualizar';
  };
  renderRecentActivity();
  loadRecentActivity();
}
async function followPublication(sha){
  const label=document.createElement('p');label.className='batch-notice';
  label.setAttribute('role','status');
  const link=document.createElement('a');link.href='https://github.com/'+REPO+'/actions/workflows/publish.yml';
  link.textContent='Acompanhar publicação';link.target='_blank';link.rel='noopener';
  const status=message=>label.replaceChildren(message+' ',link);
  $('#page-content').prepend(label);
  status('Alterações enviadas. Aguardando a publicação no site.');
  for(let i=0;i<48&&label.isConnected;i++){
    await new Promise(resolve=>setTimeout(resolve,15000));
    if(!label.isConnected)return;
    try{
      const uri='/repos/'+REPO+'/actions/workflows/publish.yml/runs?event=push&head_sha='+encodeURIComponent(sha);
      const runs=state.authMode==='github'?await api(uri):(await readJsonWithTimeout(API+uri,{})).data;
      if(!runs?.workflow_runs)break;
      const run=runs.workflow_runs.find(row=>row.head_sha===sha);
      if(!run)continue;
      if(run.status!=='completed'){status('Compilação em andamento.');continue}
      status(run.conclusion==='success'?'Site publicado com sucesso.':'Publicação não confirmada. Confira a execução no GitHub.');
      return;
    }catch{break}
  }
  status('Envio registrado. Confira o estado da publicação no GitHub.');
}
function openPendingReview(){
  if(!canLeaveCurrentEditor())return false;closeMobileMenu();
  state.view='review';state.active=null;updateMobileTabs();renderNav();
  $('#page-crumb').textContent='Revisar e publicar';
  batch.renderReview($('#page-content'),{
    changed:()=>{renderNav();batch.updateUI()},
    finished:async(result)=>{
      try{await loadAll()}catch(error){toast('Alterações enviadas. Falha ao recarregar os dados: '+error.message,true);openPendingReview();return}
      state.activityLoaded=false;state.activity=[];state.activityError='';
      renderNav();renderHome();
      if(result?.sha)followPublication(result.sha);
    }
  });
  batch.updateUI();
}
/* A ordenação reorganiza apenas a exibição; os índices originais de edição
   e exclusão continuam intactos, independentemente da posição do registro. */
function initializeCollectionSorting(collection,items,fields){
  const selector=$('#record-sort');
  if(!selector)return;
  const dateFields=(fields||[]).filter(f=>/^(data|date|ano|revisado_em|publicado_em|inicio|fim|data_.*|.*_data)$/i.test(f.name));
  const keys=(fields||[]).filter(f=>!['object','list','image','file','boolean','markdown'].includes(f.widget));
  const categoryField=keys.find(f=>['categoria','tipo','status','situacao','área','area'].includes(f.name.toLowerCase()))?.name;
  const options=[
    ['original','Ordem cadastrada'],
    ['title-asc','Título ou nome (A–Z)'],
    ['title-desc','Título ou nome (Z–A)'],
    ...(dateFields.length?[['date-desc','Data (mais recentes)'],['date-asc','Data (mais antigos)']]:[]),
    ...(categoryField?[['category-asc','Categoria / tipo (A–Z)'],['category-desc','Categoria / tipo (Z–A)']]:[]),
    ...keys.filter(f=>f.name!==categoryField&&!dateFields.some(d=>d.name===f.name)&&!['titulo','nome'].includes(f.name)).flatMap(f=>[
      ['field:'+f.name,'Por '+(f.label||f.name)+' (A–Z)'],
      ['field-desc:'+f.name,'Por '+(f.label||f.name)+' (Z–A)']
    ])
  ];
  selector.innerHTML=options.map(([key,label])=>'<option value="'+esc(key)+'">'+esc(label)+'</option>').join('');
  state.collectionSort=state.collectionSort||{};
  const saved=state.collectionSort[collection.name]||'original';
  selector.value=options.some(x=>x[0]===saved)?saved:'original';
  const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const textCompare=(a,b)=>norm(a).localeCompare(norm(b),'pt-BR',{numeric:true,sensitivity:'base'});
  const parsedDate=value=>{
    const str=String(value??'').trim();
    if(!str)return -Infinity;
    const br=str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if(br)return Number(br[3])*10000+Number(br[2])*100+Number(br[1]);
    const iso=str.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
    if(iso)return Number(iso[1])*10000+Number(iso[2])*100+Number(iso[3]||1);
    const year=str.match(/^(\d{4})$/);
    if(year)return Number(year[1])*10000+101;
    return -Infinity;
  };
  const defaultDateField=dateFields[0]?.name;
  function apply(){
    const choice=selector.value;
    state.collectionSort[collection.name]=choice;
    const order=items.map((item,i)=>({item,i}));
    order.sort((a,b)=>{
      if(choice==='original')return a.i-b.i;
      let cmp=0;
      if(choice==='title-asc')cmp=textCompare(titleOf(a.item),titleOf(b.item));
      else if(choice==='title-desc')cmp=textCompare(titleOf(b.item),titleOf(a.item));
      else if(choice==='date-desc')cmp=parsedDate(b.item[defaultDateField])-parsedDate(a.item[defaultDateField]);
      else if(choice==='date-asc')cmp=parsedDate(a.item[defaultDateField])-parsedDate(b.item[defaultDateField]);
      else if(choice==='category-asc')cmp=textCompare(a.item[categoryField],b.item[categoryField]);
      else if(choice==='category-desc')cmp=textCompare(b.item[categoryField],a.item[categoryField]);
      else if(choice.startsWith('field:'))cmp=textCompare(a.item[choice.slice(6)],b.item[choice.slice(6)]);
      else if(choice.startsWith('field-desc:'))cmp=textCompare(b.item[choice.slice(11)],a.item[choice.slice(11)]);
      return (Number.isFinite(cmp)?cmp:0)||a.i-b.i;
    });
    const parentTable=$('#page-content .data-table tbody');
    const parentMobile=$('#page-content .mobile-record-list');
    for(const parent of [parentTable,parentMobile]){
      if(!parent)continue;
      const rows=new Map(Array.from(parent.children).map(row=>[Number(row.querySelector('[data-edit]')?.dataset.edit),row]));
      const fragment=document.createDocumentFragment();
      order.forEach(x=>{const node=rows.get(x.i);if(node)fragment.append(node)});
      parent.append(fragment);
    }
  }
  selector.addEventListener('change',apply);
  apply();
}

function recordText(value){
  // Preserva siglas numeradas e datas em textos corridos, sem alterar os dados.
  return esc(String(value)).replace(/\b(?:[A-Za-z]{2,10}-\d{1,4}|\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\b/g,
    token=>'<span class="record-compact">'+token+'</span>');
}
function displayValue(field,value){
  if(field.widget==='datetime'||field.widget==='date'||field.name==='data'){
    const date=String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(date)return date[3]+'/'+date[2]+'/'+date[1];
  }
  return String(value??'—');
}
function bindRecordSearch(items,columns){
  const input=$('#record-search'), count=$('#search-count');
  const category=$('.collection-heading .eyebrow');
  if(category && category.textContent===$('.collection-heading h1')?.textContent)category.hidden=true;
  const normalize=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  const rows=items.map(()=>[]);
  $('#page-content').querySelectorAll('[data-edit]').forEach(button=>{
    const index=Number(button.dataset.edit), row=button.closest('tr,.record-card');
    if(!row||!rows[index])return;
    rows[index].push(row);
    const label=titleOf(items[index])||'registro '+(index+1);
    button.setAttribute('aria-label','Editar '+label);
    row.querySelector('[data-delete]')?.setAttribute('aria-label','Excluir '+label);
  });
  const entries=items.map((item,i)=>({
    elements:rows[i],visible:inCollectionScope(item,collectionScope),
    text:normalize(Object.values(item).map(v=>typeof v==='object'?JSON.stringify(v):v).join(' ')+' '+columns.map(f=>displayValue(f,item[f.name])).join(' '))
  }));
  const empty=document.createElement('div');
  empty.className='gp-no-match';
  empty.innerHTML='<p>Nenhum registro corresponde à busca nesta seção.</p><button type="button" class="secondary-button">Limpar busca</button>';
  empty.hidden=true;
  input.closest('.collection-search').after(empty);
  empty.querySelector('button').onclick=()=>{input.value='';filter();input.focus()};
  const pager=document.createElement('nav');
  pager.className='gp-pager';
  pager.setAttribute('aria-label','Páginas de registros');
  pager.innerHTML='<label>Por página <select aria-label="Registros por página"><option>20</option><option>50</option><option>100</option><option value="all">Todos</option></select></label>'+
    '<span role="status"></span><div><button type="button" aria-label="Página anterior">‹</button><button type="button" aria-label="Próxima página">›</button></div>';
  empty.after(pager);
  const [prev,next]=pager.querySelectorAll('button');
  const size=pager.querySelector('select');
  let page=0;
  function filter(reset=true){
    if(reset)page=0;
    const term=normalize(input.value);
    // A tabela é a fonte da ordem nas duas apresentações, inclusive no celular.
    const ordered=Array.from(document.querySelectorAll('#page-content .data-table tbody [data-edit]'),
      button=>entries[Number(button.dataset.edit)]);
    const words=term.split(/\s+/).filter(Boolean);
    const matches=ordered.filter(entry=>entry.visible&&words.every(word=>entry.text.includes(word)));
    const total=matches.length;
    const limit=size.value==='all'?Math.max(1,total):Number(size.value);
    const first=page*limit;
    const shown=new Set(matches.slice(first,first+limit));
    entries.forEach(entry=>entry.elements.forEach(el=>{el.hidden=!shown.has(entry)}));
    pager.hidden=total<=20;
    prev.disabled=page===0;
    next.disabled=first+limit>=total;
    pager.querySelector('span').textContent=(first+1)+'–'+Math.min(first+limit,total)+' de '+total;
    empty.hidden=!(term && !total && entries.length);
    count.textContent=term?(total===1?'1 registro encontrado':total+' registros encontrados'):'';
  }
  prev.onclick=()=>{page--;filter(false);if(prev.disabled)next.focus()};
  next.onclick=()=>{page++;filter(false);if(next.disabled)prev.focus()};
  size.onchange=()=>filter();
  input.oninput=()=>filter();
  $('#record-sort').addEventListener('change',()=>filter());
  filter();
}
function reviewMarker(c,item){
  if(isExampleRecord(item))return '';
  const pending=(c.name==='noticias' && item.revisao_importacao==='Pendente') ||
    (c.name==='equipe' && profileReviewPending(item));
  if(pending)return '<span class="gp-review-flag">A revisar</span>';
  if(c.name==='noticias' && item.revisao_importacao==='Revisado')return '<span class="gp-review-flag checked">Revisado</span>';
  return '';
}
function collectionControls(c){
  const root=$('#page-content'), tools=root.querySelector('.collection-tools');
  root.querySelector('h1').insertAdjacentHTML('afterbegin',adminArt(collectionScope==='ensino'?'Ensino':collectionScope==='extensao'?'Extensão':c.name,'gp-section-icon'));
  const extra=document.createElement('div');
  extra.id='extra-actions';
  for(const child of [...tools.children])if(child.id!=='new-item')extra.append(child);
  function disclosure(label,target){
    const button=document.createElement('button');
    button.type='button';
    button.className='secondary-button gp-disclosure';
    button.textContent=label;
    button.setAttribute('aria-controls',target.id);
    button.setAttribute('aria-expanded','false');
    button.onclick=()=>button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
    target.addEventListener('keydown',event=>{
      if(event.key==='Escape' && button.offsetWidth){
        event.stopPropagation();button.setAttribute('aria-expanded','false');button.focus();
      }
    });
    return button;
  }
  if(extra.childElementCount)tools.append(disclosure('Mais ações',extra),extra);
  const sort=root.querySelector('.collection-sort-control');
  sort.id='sort-options';
  const toggle=disclosure('Ordenar',sort);
  toggle.id='sort-toggle';
  sort.before(toggle);
  const order=$('#record-sort');
  function syncOrder(){toggle.textContent=order.value==='original'?'Ordenar':'Ordenação ativa';toggle.setAttribute('aria-label',toggle.textContent+' · '+order.selectedOptions[0].textContent)}
  order.addEventListener('change',syncOrder);syncOrder();
}
function recordCell(field,item,marker=''){
  const value=displayValue(field,item[field.name]);
  const compact=/^(?:\d{4}(?:-\d{2}-\d{2})?|\d{2}\/\d{2}\/\d{4}|[A-Z0-9_-]{1,10})$/i.test(value);
  const style=compact?'record-compact':/\S{25}/.test(value)?'record-long':'record-text';
  return '<td class="'+style+'">'+recordText(value)+marker+'</td>';
}
function openCollection(index,scope){if(!canLeaveCurrentEditor())return false;closeMobileMenu();collectionScope=scope??(state.active===index?collectionScope:'');state.view='collection';state.active=index;updateMobileTabs();const c=state.collections[index];rememberCollection(c,collectionScope);if(isConfigCollection(c)){openConfigCollection(index);return}if(isGalleryCollection(c)){openGalleryCollection(index);return}renderNav();$('#page-crumb').textContent=scopeTitle(collectionScope)||c.label;const items=entryList(c);const visibleItems=items.filter(item=>inCollectionScope(item,collectionScope));const real=visibleItems.filter(item=>!isExampleRecord(item)).length;const examples=visibleItems.length-real;const fields=(c.fields||[]).find(f=>f.widget==='list'&&Array.isArray(f.fields))?.fields||[];const columns=fields.filter(f=>!['object','list'].includes(f.widget)).slice(0,3);const titleIndex=columns.findIndex(f=>['titulo','nome'].includes(f.name));if(titleIndex>0)columns.unshift(...columns.splice(titleIndex,1));const table=items.length?'<div class="table-wrap"><table class="data-table"><thead><tr>'+columns.map(f=>'<th>'+esc(f.label||f.name)+'</th>').join('')+'<th>Ações</th></tr></thead><tbody>'+items.map((item,i)=>'<tr>'+columns.map((f,k)=>recordCell(f,item,k===0?reviewMarker(c,item):'')).join('')+'<td><div class="row-actions"><button class="small-button" data-edit="'+i+'">Editar</button><button class="small-button danger-button" data-delete="'+i+'">Excluir</button></div></td></tr>').join('')+'</tbody></table></div>':'<div class="panel-card empty-state">Nenhum registro cadastrado nesta seção. Você pode começar adicionando o primeiro.</div>';const mobile=items.length?'<div class="mobile-record-list">'+items.map((item,i)=>'<article class="record-card"><div class="record-card-heading"><strong>'+recordText(titleOf(item))+reviewMarker(c,item)+'</strong><span>'+(isExampleRecord(item)?'Exemplo para revisão':'Registro '+(i+1))+'</span></div><div class="record-card-meta">'+columns.filter(f=>f.name!=='titulo'&&f.name!=='nome').slice(0,2).map(f=>'<div><small>'+esc(f.label||f.name)+'</small><span>'+recordText(displayValue(f,item[f.name]))+'</span></div>').join('')+'</div><div class="record-card-actions"><button class="small-button" data-edit="'+i+'" aria-label="Editar '+esc(titleOf(item))+'">Editar</button><button class="small-button danger-button" data-delete="'+i+'" aria-label="Excluir '+esc(titleOf(item))+'">Excluir</button></div></article>').join('')+'</div>':'';const canBatch=Array.isArray(fields)&&fields.length>0;$('#page-content').innerHTML='<div class="page-heading collection-heading"><div><span class="eyebrow">'+esc(collectionScope==='extensao'?'Extensão':collectionScope==='ensino'?'Ensino':siteArea(c))+'</span><h1>'+esc(scopeTitle(collectionScope)||c.label)+'</h1><p>'+real+(real===1?' registro':' registros')+(examples?' · '+examples+' exemplos para revisão':'')+'.</p>'+(collectionScope?'<p>Esta lista usa o cadastro compartilhado. O Excel respeita a seção selecionada.</p>':c.name==='linhas'?'<p>Os vínculos são editados em Equipe, Projetos, Publicações e Teses. A Árvore do Conhecimento é atualizada a partir desses dados. <a href="../arvore.html" target="_blank" rel="noopener noreferrer">Ver árvore</a></p>':'')+'</div><div class="collection-tools">'+(canBatch?'<button class="secondary-button" id="export-xlsx">Exportar Excel</button><button class="secondary-button" id="import-xlsx">Importar planilha</button>':'')+(c.name==='planejamento'?'':'<a class="secondary-button collection-site-link" href="'+esc(sitePage(c))+'" target="_blank" rel="noopener noreferrer">Ver página no site</a>')+'<button class="primary-button" id="new-item">Adicionar registro</button></div></div>'+'<div class="collection-search"><label for="record-search">Buscar nesta seção</label><input id="record-search" type="search" placeholder="Pesquisar…"><p id="search-count" role="status"></p><div class="collection-sort-control"><label for="record-sort">Ordenar registros</label><select id="record-sort" aria-label="Ordenar registros desta seção"></select></div></div>'+table+mobile;if(c.name==='equipe'){const b=document.createElement('button');b.type='button';b.className='secondary-button';b.textContent='Revisar perfis em lote';b.onclick=openTeamReview;$('#page-content .collection-tools').prepend(b)}initializeCollectionSorting(c,items,fields);bindRecordSearch(items,columns);collectionControls(c);$('#new-item').onclick=()=>editItem(null);if(canBatch){$('#export-xlsx').onclick=()=>exportExcel(c,fields);$('#import-xlsx').onclick=()=>openExcelImport(c,fields)}$('#page-content').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editItem(Number(b.dataset.edit)));$('#page-content').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteItem(Number(b.dataset.delete)))}


function openMaintenance(tab='editorial',query=''){
  if(!canLeaveCurrentEditor())return false;closeMobileMenu();
  state.view='maintenance';state.active=null;collectionScope='';state.maintenanceMode=TECH_TABS.includes(tab)?'technical':tab==='help'?'help':'editorial';updateMobileTabs();renderNav();
  $('#page-crumb').textContent=state.maintenanceMode==='technical'?'Manutenção técnica':state.maintenanceMode==='help'?'Ajuda e manuais':'Gestão editorial';
  window.GPENSCMaintenance.open({root:$('#page-content'),state,repo:REPO,branch:BRANCH,api,esc,toast,batch,entryList,summaryRecords,titleOf,openCollection,editItem,stage:saveCollection,review:openPendingReview,tab,query,mode:state.maintenanceMode,onPlan:()=>openRemembered('planejamento')});
  const area=$('#maintenance-panel');
  if(area){
    area.tabIndex=-1;
    const reveal=()=>{
      if(!mobileLayout.matches||!area.isConnected)return;
      area.scrollIntoView({block:'start',behavior:'instant'});
      area.focus({preventScroll:true});
    };
    $('#page-content').querySelectorAll('[data-maint-tab],[data-maint-jump]').forEach(button=>{
      button.setAttribute('aria-controls',area.id);
      button.addEventListener('click',()=>requestAnimationFrame(reveal));
    });
    if(!['editorial','deploy','help'].includes(tab)&&!query)requestAnimationFrame(reveal);
  }
  if(tab==='search' && query)requestAnimationFrame(()=>{
    const input=$('#maint-global');
    if(input && input.value===query)$('#maintenance-panel')?.scrollIntoView({block:'start',behavior:'instant'});
  });
}
function openSettingsHub(){
  if(!canLeaveCurrentEditor())return false;closeMobileMenu();
  state.view='settings';
  state.active=null;
  updateMobileTabs();
  renderNav();
  $('#page-crumb').textContent='Configurações do site';
  const descriptions={
    cfg_identidade:'Nome do grupo, instituição e unidade.',
    cfg_vinculos:'Links para UFOP, Escola de Nutrição, PPGSN e CNPq.',
    cfg_institucional:'Resumo, histórico, missão, visão e objetivos.',
    cfg_home:'Títulos, avisos e chamadas da página inicial.',
    cfg_quem_somos:'Títulos e chamadas da apresentação do grupo.',
    cfg_pesquisa_extensao:'Textos introdutórios de pesquisa, ensino e extensão.',
    cfg_agenda:'Apresentação e rótulos da agenda.',
    cfg_contato:'E-mail, telefone e redes sociais.',
    cfg_endereco:'Endereço e tópicos exibidos na página de contato.',
    cfg_visibilidade:'Controle das seções exibidas no site.',
    cfg_rodape:'Texto de direitos autorais e informações do rodapé.'
  };
  const cards=state.collections.map((c,i)=>({c,i})).filter(({c})=>isConfigCollection(c));
  const groups=[
    ['O grupo',['cfg_identidade','cfg_vinculos','cfg_institucional']],
    ['Páginas',['cfg_home','cfg_quem_somos','cfg_pesquisa_extensao','cfg_agenda']],
    ['Contato e redes',['cfg_contato','cfg_endereco']],
    ['Exibição do site',['cfg_visibilidade','cfg_rodape']]
  ];
  const assigned=new Set(groups.flatMap(([,names])=>names));
  groups.push(['Outras configurações',cards.map(({c})=>c.name).filter(name=>!assigned.has(name))]);
  const setting=({c,i})=>'<button type="button" class="settings-hub-card" data-setting-index="'+i+'">'+
    '<span class="settings-hub-copy"><strong>'+esc(c.label.replace(/^\d+\s*[·.-]\s*/,''))+'</strong>'+
    (descriptions[c.name]?'<small>'+esc(descriptions[c.name])+'</small>':'')+'</span></button>';
  $('#page-content').innerHTML=
    '<div class="page-heading"><h1>Configurações do site</h1></div>'+
    '<div class="gp-settings-sections">'+groups.map(([title,names])=>{
      const entries=cards.filter(({c})=>names.includes(c.name));
      return entries.length?'<section><h2>'+esc(title)+'</h2><div>'+entries.map(setting).join('')+'</div></section>':'';
    }).join('')+'</div>';
  $('#page-content').querySelectorAll('[data-setting-index]').forEach(button=>{
    const index=Number(button.dataset.settingIndex);
    button.addEventListener('click',()=>openCollection(index));
  });
}
function renderConfigControl(field,value,attribute='data-config-field'){
  const name=esc(field.name),label=esc(field.label||field.name),hint=field.hint?'<small>'+esc(field.hint)+'</small>':'';
  const required=field.required!==false?'required':'';
  let control='';
  if(field.widget==='boolean'){
    control='<label class="config-toggle"><input type="checkbox" '+attribute+'="'+name+'" '+(value?'checked':'')+'><span>'+(value?'Ativado':'Desativado')+'</span></label>';
  }else if(field.widget==='text'||field.widget==='markdown'){
    control='<textarea '+attribute+'="'+name+'" '+required+'>'+esc(value??'')+'</textarea>';
  }else if(field.widget==='select'){
    const options=(field.options||[]).map(option=>'<option value="'+esc(option)+'" '+(String(option)===String(value??'')?'selected':'')+'>'+esc(option)+'</option>').join('');
    control='<select '+attribute+'="'+name+'" '+required+'><option value="">Selecione…</option>'+options+'</select>';
  }else{
    const type=field.widget==='number'?'number':['date','datetime'].includes(field.widget)?'date':'text';
    if(type==='date'&&value instanceof Date)value=value.toISOString().slice(0,10);
    const limits=type==='number'?['min','max'].filter(k=>Number.isFinite(field[k])).map(k=>' '+k+'="'+field[k]+'"').join(''):'';
    const pattern=Array.isArray(field.pattern)&&field.pattern[0]?' pattern="'+esc(field.pattern[0])+'"':'';
    control='<input type="'+type+'" '+attribute+'="'+name+'" value="'+esc(value??'')+'" '+required+limits+pattern+'>';
  }
  return '<div class="field'+(['text','markdown'].includes(field.widget)?' full':'')+'"><label>'+label+(field.required!==false?' *':'')+'</label>'+control+hint+'</div>';
}
function renderConfigListRow(field,item={}){
  const controls=(field.fields||[]).map(child=>renderConfigControl(child,item[child.name],'data-config-subfield')).join('');
  return '<div class="config-list-row" data-config-list-row><div class="config-list-row-fields">'+controls+'</div><button type="button" class="small-button danger-button" data-remove-config-row>Remover</button></div>';
}
function renderConfigField(field,value){
  if(field.widget!=='list'||!Array.isArray(field.fields))return renderConfigControl(field,value);
  const rows=Array.isArray(value)?value:[];
  return '<div class="field full config-list-field"><div class="config-list-heading"><label>'+esc(field.label||field.name)+'</label><button type="button" class="secondary-button" data-add-config-row="'+esc(field.name)+'">Adicionar item</button></div><div class="config-list-rows" data-config-list="'+esc(field.name)+'">'+rows.map(item=>renderConfigListRow(field,item)).join('')+'</div>'+(field.hint?'<small>'+esc(field.hint)+'</small>':'')+'</div>';
}
function openConfigCollection(index){
  state.view='config';
  state.active=index;
  const c=state.collections[index];
  const fields=Array.isArray(c.fields)?c.fields:[];
  const current=state.contents[c.file]&&typeof state.contents[c.file]==='object'?state.contents[c.file]:{};
  renderNav();
  $('#page-crumb').textContent=c.label;
  if(!fields.length){
    $('#page-content').innerHTML='<div class="panel-card empty-state">Esta configuração ainda não possui campos definidos no esquema do painel.</div>';
    return;
  }
  $('#page-content').innerHTML=
    '<div class="page-heading collection-heading"><div><span class="eyebrow">CONFIGURAÇÕES DO SITE</span><h1>'+esc(c.label)+'</h1><p>Revise as alterações antes de adicioná-las à fila de publicação.</p></div><button type="button" class="secondary-button" id="back-to-summary">Voltar às configurações</button></div>'+
    '<form id="config-form" class="config-form"><div class="panel-card"><div class="config-fields">'+layoutFields(fields,[...(CONFIG_LAYOUTS[c.name]||[]),['Revisão periódica','prazo_revisao_meses revisado_em']],field=>renderConfigField(field,current[field.name]??field.default),'h2')+'</div></div>'+
    '<div class="config-actions"><span>As alterações ficam guardadas neste dispositivo até a revisão e publicação.</span><button type="submit" class="primary-button" id="save-config">Adicionar à fila</button></div></form>';
  $('#back-to-summary').onclick=openSettingsHub;
  const form=$('#config-form');
  form.dataset.collection=c.name;
  setupFieldNavigation(form);
  form.addEventListener('change',event=>{
    form.dataset.dirty='true';
    const input=event.target;
    if(input.matches('.config-toggle input'))input.nextElementSibling.textContent=input.checked?'Ativado':'Desativado';
  });
  form.addEventListener('input',()=>{form.dataset.dirty='true'});
  form.addEventListener('change',()=>{form.dataset.dirty='true'});
  form.addEventListener('click',event=>{
    const add=event.target.closest('[data-add-config-row]');
    if(add){
      const field=fields.find(item=>item.name===add.dataset.addConfigRow);
      const list=form.querySelector('[data-config-list="'+add.dataset.addConfigRow+'"]');
      if(field&&list){list.insertAdjacentHTML('beforeend',renderConfigListRow(field,{}));form.dataset.dirty='true';}
      return;
    }
    const remove=event.target.closest('[data-remove-config-row]');
    if(remove){remove.closest('[data-config-list-row]')?.remove();form.dataset.dirty='true';}
  });
  form.onsubmit=event=>saveConfigCollection(event,index,fields);
}
async function saveConfigCollection(event,index,fields){
  event.preventDefault();
  const form=event.currentTarget;
  if(form.dataset.saving==='true'||!form.reportValidity())return;
  const c=state.collections[index];
  const updated={...(state.contents[c.file]||{})};
  for(const field of fields){
    if(field.widget==='list'&&Array.isArray(field.fields)){
      const list=form.querySelector('[data-config-list="'+field.name+'"]');
      const rows=list?[...list.querySelectorAll('[data-config-list-row]')]:[];
      const values=[];
      for(const row of rows){
        const item={};
        for(const child of field.fields){
          const input=row.querySelector('[data-config-subfield="'+child.name+'"]');
          const value=!input?'':child.widget==='boolean'?input.checked:input.value;
          if(child.required&&(value===''||value===null||value===undefined)){
            toast('Preencha '+(child.label||child.name)+' em todos os itens.',true);
            input?.focus();
            return;
          }
          if(Array.isArray(child.pattern)&&child.pattern[0]&&value!==''&&!new RegExp(child.pattern[0]).test(String(value))){
            toast('Confira o formato de '+(child.label||child.name)+' em um dos itens.',true);
            input?.focus();
            return;
          }
          item[child.name]=value;
        }
        values.push(item);
      }
      updated[field.name]=values;
      continue;
    }
    const input=form.querySelector('[data-config-field="'+field.name+'"]');
    if(!input)continue;
    let value=field.widget==='boolean'?input.checked:input.value;
    if(field.widget==='number'&&value!==''){
      value=Number(value);
      if(!Number.isFinite(value)||value<field.min||value>field.max||(field.value_type==='int'&&!Number.isInteger(value))){
        toast('Confira o intervalo de '+field.label,true);input.focus();return;
      }
    }
    if(field.required!==false&&String(value??'').trim()===''){
      toast('Preencha o campo '+(field.label||field.name)+'.',true);
      input.focus();
      return;
    }
    if(Array.isArray(field.pattern)&&field.pattern[0]&&value!==''&&!new RegExp(field.pattern[0]).test(String(value))){
      toast('Confira o formato do campo '+(field.label||field.name)+'.',true);
      input.focus();
      return;
    }
    updated[field.name]=value;
  }
  const button=form.querySelector('#save-config');
  button.disabled=true;
  button.textContent='Preparando rascunho…';
  form.dataset.saving='true';
  try{
    await saveCollection(c,updated);
    openConfigCollection(index);
    toast('Configuração adicionada à fila de revisão.');
  }catch(error){
    delete form.dataset.saving;
    button.disabled=false;
    button.textContent='Tentar novamente';
    toast(error.message,true);
  }
}


function galleryPreviewUrl(path){
  const value=String(path||'');
  if(batch.assets()[value.replace(/^\/+/, '')])return '../img/ilustracoes/gestao.svg';
  if(/^https?:\/\//i.test(value))return value;
  return '../'+value.replace(/^\/+/,'');
}
function galleryHomeFields(item){
  const type=String(item?.tipo||'foto').toLowerCase()==='evento'?'evento':'foto';
  return '<div class="field"><label>Formato na página inicial</label><select data-gallery-type>'+
      '<option value="foto"'+(type==='foto'?' selected':'')+'>Fotografia normal</option>'+
      '<option value="evento"'+(type==='evento'?' selected':'')+'>Card de evento</option></select></div>'+
    '<div class="field full"><label>Título do evento</label><input type="text" data-gallery-title value="'+esc(item?.titulo||'')+'" placeholder="Ex.: Simpósio do GPENSC (opcional)"></div>'+
    '<div class="field full"><label>Link para o evento</label><input type="text" data-gallery-url value="'+esc(item?.url||'')+'" placeholder="https://... ou evento.html"><small>O link só ficará clicável quando o formato for Card de evento.</small></div>';
}
function openGalleryCollection(index){
  state.view='collection';
  state.active=index;
  const c=state.collections[index];
  const items=entryList(c);
  const homeGallery=c.name==='galeria_home';
  renderNav();
  $('#page-crumb').textContent=c.label;
  $('#page-content').innerHTML=
    '<div class="page-heading collection-heading"><div><span class="eyebrow">'+esc(siteArea(c))+'</span><h1>'+esc(c.label)+'</h1><p>'+items.length+(items.length===1?' foto cadastrada. ':' fotos cadastradas. ')+(homeGallery?'Para vincular uma imagem a um evento, escolha Evento e informe o link.':'Estas fotos aparecem apenas em Quem somos.')+'</p></div><button type="button" class="secondary-button" id="gallery-back">Painel de resumo</button></div>'+ 
    '<div class="gallery-sort-bar"><label for="gallery-sort">Ordenar fotos na visualização</label><select id="gallery-sort"><option value="original">Sequência da galeria</option><option value="caption">Legenda (A–Z)</option><option value="caption-desc">Legenda (Z–A)</option><option value="file">Nome do arquivo (A–Z)</option><option value="file-desc">Nome do arquivo (Z–A)</option></select><p>Esta ordenação é apenas visual e não altera a sequência publicada das fotos.</p></div>'+
    '<form id="gallery-form" class="gallery-form"><div class="gallery-photo-grid">'+items.map((item,i)=>
      '<article class="gallery-photo-card" data-gallery-row data-index="'+i+'"><div class="gallery-photo-preview"><img src="'+esc(galleryPreviewUrl(item.arquivo))+'" alt="'+esc(item.legenda||'Foto da galeria')+'" loading="lazy"><span>Foto '+(i+1)+'</span></div>'+
      '<div class="gallery-photo-fields">'+(item.atualizado_em?'<small>Última edição: '+esc(new Date(item.atualizado_em).toLocaleString('pt-BR'))+'</small>':'')+'<div class="field full"><label>Legenda e descrição da foto</label><input type="text" data-gallery-caption value="'+esc(item.legenda||'')+'" placeholder="Descreva a foto (opcional)"></div>'+
      (homeGallery?galleryHomeFields(item):'')+
      '<div class="field"><label>Foco horizontal (%)</label><input type="number" data-gallery-focus-x min="0" max="100" step="1" value="'+esc(item.foco_x??'')+'" placeholder="50"></div>'+
      '<div class="field"><label>Foco vertical (%)</label><input type="number" data-gallery-focus-y min="0" max="100" step="1" value="'+esc(item.foco_y??'')+'" placeholder="50"></div>'+
      '<div class="field full"><label>Substituir imagem</label><input type="file" data-gallery-replace accept="image/*"><button type="button" class="small-button photo-crop-action" data-photo-crop="gallery" data-photo-source="'+esc(item.arquivo||'')+'">Recortar foto</button></div></div>'+
      '<button type="button" class="small-button danger-button" data-gallery-remove>Remover foto</button></article>'
    ).join('')+'</div>'+
    '<div class="panel-card gallery-add-card"><div><h2>Adicionar novas fotos</h2><p>Selecione uma ou várias imagens. Elas ficarão na fila e serão enviadas apenas quando você publicar.</p></div><div class="field full"><label for="gallery-add-files">Selecionar imagens</label><input id="gallery-add-files" type="file" accept="image/*" multiple><div class="gallery-crop-files"></div></div></div>'+
    '<div class="config-actions"><span>As imagens e legendas serão publicadas apenas depois da revisão da fila.</span><button type="submit" class="primary-button" id="save-gallery">Adicionar galeria à fila</button></div></form>';
  $('#gallery-back').onclick=renderHome;
  const gallerySort=$('#gallery-sort');
  gallerySort.addEventListener('change',()=>{
    const grid=$('#gallery-form .gallery-photo-grid');
    const rows=[...grid.querySelectorAll('[data-gallery-row]')];
    const order=gallerySort.value;
    const collator=new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});
    const caption=row=>row.querySelector('[data-gallery-caption]')?.value||'';
    const filename=row=>entryList(c)[Number(row.dataset.index)]?.arquivo||'';
    rows.sort((a,b)=>{
      let comparison=0;
      if(order==='caption')comparison=collator.compare(caption(a),caption(b));
      if(order==='caption-desc')comparison=collator.compare(caption(b),caption(a));
      if(order==='file')comparison=collator.compare(filename(a),filename(b));
      if(order==='file-desc')comparison=collator.compare(filename(b),filename(a));
      return comparison||Number(a.dataset.index)-Number(b.dataset.index);
    });
    rows.forEach(row=>grid.append(row));
  });
  const form=$('#gallery-form');
  form.dataset.collection=c.name;
  const addition=form.querySelector('.gallery-add-card');
  addition.querySelector('h2').textContent=homeGallery?'Adicionar à página inicial':'Adicionar à galeria do grupo';
  form.prepend(addition);
  for(const row of form.querySelectorAll('[data-gallery-row]')){
    const controls=row.querySelector('.gallery-photo-fields');
    for(const [i,field] of Array.from(controls.querySelectorAll('.field')).entries()){
      const control=field.querySelector('input,select');
      if(control){
        control.id='gallery-'+row.dataset.index+'-'+i;
        field.querySelector('label').htmlFor=control.id;
      }
    }
    const focus=controls.querySelector('[data-gallery-focus-x]').closest('.field');
    const group=document.createElement('details');
    group.className='gp-photo-position';
    group.innerHTML='<summary>Posição da imagem</summary>';
    focus.before(group);
    group.append(focus,controls.querySelector('[data-gallery-focus-y]').closest('.field'));
    for(const control of group.querySelectorAll('input'))control.addEventListener('invalid',()=>{group.open=true});
    if(homeGallery){
      const type=controls.querySelector('[data-gallery-type]');
      const title=controls.querySelector('[data-gallery-title]');
      const url=controls.querySelector('[data-gallery-url]');
      const sync=()=>{
        const hide=type.value!=='evento'&&!title.value&&!url.value;
        title.closest('.field').hidden=hide;
        url.closest('.field').hidden=hide;
      };
      type.addEventListener('change',sync);
      sync();
    }
  }
  form.addEventListener('input',()=>{form.dataset.dirty='true'});
  form.addEventListener('change',()=>{form.dataset.dirty='true'});
  form.addEventListener('click',event=>{
    const remove=event.target.closest('[data-gallery-remove]');
    if(remove){remove.closest('[data-gallery-row]')?.remove();form.dataset.dirty='true';}
  });
  const galleryFiles=$('#gallery-add-files');
  galleryFiles.addEventListener('change',()=>{
    form.querySelector('.gallery-crop-files').innerHTML=[...galleryFiles.files].map((file,i)=>
      '<button type="button" class="small-button photo-crop-action" data-photo-crop="gallery" data-photo-index="'+i+'">Recortar '+esc(file.name)+'</button>'
    ).join('');
  });
  form.onsubmit=event=>saveGalleryCollection(event,index);
}
async function saveGalleryCollection(event,index){
  event.preventDefault();
  const form=event.currentTarget;
  if(form.dataset.saving==='true')return;
  const c=state.collections[index];
  const button=form.querySelector('#save-gallery');
  const originals=entryList(c);
  const updated=[];
  button.disabled=true;
  button.textContent='Preparando imagens…';
  form.dataset.saving='true';
  try{
    // Salva a sequência original, mesmo que o usuário tenha ordenado a exibição.
    const galleryRows=[...form.querySelectorAll('[data-gallery-row]')]
      .sort((a,b)=>Number(a.dataset.index)-Number(b.dataset.index));
    for(const row of galleryRows){
      const old=originals[Number(row.dataset.index)]||{};
      const item={...old};
      const replacement=selectedPhotos(row.querySelector('[data-gallery-replace]'))[0];
      if(replacement){item.arquivo='/'+await uploadImage(replacement,c.name==='galeria_home'?'img/galeria-home':'img/galeria');if(/-recorte\.(webp|png)$/i.test(replacement.name))delete item.zoom;}
      const caption=row.querySelector('[data-gallery-caption]')?.value??'';
      item.legenda=caption;
      if(c.name==='galeria_home'){
        const tipo=row.querySelector('[data-gallery-type]')?.value||'foto';
        const titulo=String(row.querySelector('[data-gallery-title]')?.value||'').trim();
        const link=String(row.querySelector('[data-gallery-url]')?.value||'').trim();
        if(link&&!/^(https?:\/\/|\/(?!\/)|[a-z\d][a-z\d/_-]*\.html(?:[?#].*)?$)/i.test(link))throw new Error('Informe um link válido, iniciado por https:// ou uma página interna .html.');
        item.tipo=tipo;
        if(titulo)item.titulo=titulo;else delete item.titulo;
        if(link)item.url=link;else delete item.url;
      }
      const focusX=row.querySelector('[data-gallery-focus-x]')?.value??'';
      const focusY=row.querySelector('[data-gallery-focus-y]')?.value??'';
      for(const [key,value] of [['foco_x',focusX],['foco_y',focusY]]){
        if(value==='')delete item[key];
        else{
          const number=Number(value);
          if(!Number.isFinite(number)||number<0||number>100)throw new Error('Os pontos de foco devem estar entre 0 e 100.');
          item[key]=number;
        }
      }
      updated.push(item);
    }
    const additions=selectedPhotos(form.querySelector('#gallery-add-files'));
    for(const file of additions){
      const path=await uploadImage(file,c.name==='galeria_home'?'img/galeria-home':'img/galeria');
      updated.push({arquivo:'/'+path,legenda:'',...(c.name==='galeria_home'?{tipo:'foto'}:{})});
    }
    button.textContent='Preparando galeria…';
    await saveCollection(c,{...state.contents[c.file],itens:updated});
    openGalleryCollection(index);
    toast('Galeria preparada com '+updated.length+(updated.length===1?' foto.':' fotos.'));
  }catch(error){
    delete form.dataset.saving;
    button.disabled=false;
    button.textContent='Tentar novamente';
    toast(error.message,true);
  }
}

document.addEventListener('keydown',event=>{
  const modal=document.querySelector('#modal-root .modal');if(!modal)return;
  if(event.key==='Escape'&&!$('.photo-crop-dialog[open]')&&!modal.dataset.saving){closeModal();return}
  if(event.key!=='Tab')return;
  if(modal.id==='entry-form'&&window.matchMedia('(min-width:1450px)').matches)return;
  const nodes=[...modal.querySelectorAll('button,input,select,textarea,a[href]')].filter(n=>!n.disabled&&n.offsetParent!==null);
  const first=nodes[0],last=nodes[nodes.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
});
const MEDIA_EXTENSIONS=new Set(['png','jpg','jpeg','webp','gif','svg','avif','ico','pdf','mp4','webm','mov','mp3','wav','ogg','doc','docx','ppt','pptx','xls','xlsx']);
const MEDIA_ACCEPT='.png,.jpg,.jpeg,.webp,.gif,.svg,.avif,.ico,.pdf,.mp4,.webm,.mov,.mp3,.wav,.ogg,.doc,.docx,.ppt,.pptx,.xls,.xlsx';
function mediaExtension(path){return String(path||'').split('.').pop().toLowerCase()}
function mediaCategory(path){
  const ext=mediaExtension(path);
  if(['png','jpg','jpeg','webp','gif','svg','avif','ico'].includes(ext))return 'image';
  if(['mp4','webm','mov','mp3','wav','ogg'].includes(ext))return 'audiovisual';
  return 'document';
}
function mediaSize(bytes){
  const value=Number(bytes||0);
  if(value<1024)return value+' B';
  if(value<1024*1024)return (value/1024).toFixed(1)+' KB';
  return (value/(1024*1024)).toFixed(1)+' MB';
}
// Resolve a raiz pública tanto em /admin/ como em /projeto/admin/.
function mediaFileUrl(path){
  const root=new URL('../',window.location.href);
  const file=String(path).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  return new URL(file,root).href;
}

const MEDIA_ALL_FOLDERS='__all__';
const MEDIA_DEFAULT_FOLDER='img/materiais';
const MEDIA_PAGE_SIZE=48;
function mediaParentFolder(path){
  const parts=String(path||'').split('/');
  return parts.length>1?parts.slice(0,-1).join('/'):'img';
}
function mediaFolderLabel(path){
  const special={
    img:'Biblioteca de imagens',
    'img/instagram-acervo':'Acervo do Instagram',
    'img/ilustracoes':'Ilustrações',
    'img/galeria':'Galeria · Quem somos',
    'img/galeria-home':'Galeria · Página inicial',
    'img/equipe':'Equipe e integrantes',
    'img/noticias':'Capas de notícias',
    'img/pesquisas':'Pesquisas',
    'img/marcas':'Marcas e projetos',
    'img/materiais':'Materiais enviados'
  };
  if(path===MEDIA_ALL_FOLDERS)return 'Todos os materiais';
  return special[path]||String(path).split('/').pop().replace(/[-_]/g,' ').replace(/^./,s=>s.toUpperCase());
}
function mediaFolderPaths(){
  const found=new Set(['img',MEDIA_DEFAULT_FOLDER]);
  (state.mediaFiles||[]).forEach(item=>{
    const parts=mediaParentFolder(item.path).split('/');
    for(let i=1;i<=parts.length;i++)found.add(parts.slice(0,i).join('/'));
  });
  return [...found].sort((a,b)=>a.localeCompare(b,'pt-BR',{sensitivity:'base'}));
}
function mediaInFolder(path,folder){
  return folder===MEDIA_ALL_FOLDERS||path.startsWith(folder+'/');
}
function mediaFolderCount(folder){
  return state.mediaFiles.filter(file=>mediaInFolder(file.path,folder)).length;
}
function mediaCanRemove(path,currentLinks){
  // Sem bloqueio genérico por pasta: a exclusão depende dos vínculos reais.
  // Arquivos do Instagram também são verificados pelos cadastros de Notícias.
  const codeReferences=window.GPENSC_STATIC_MEDIA_REFERENCES;
  if(!codeReferences || !/^img\//.test(path))return false;
  if(codeReferences.has(path))return false;
  return !(currentLinks||mediaReferences(state.contents)).has(path);
}
function mediaFolderIcon(){
  return '<svg xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
}
function selectMediaFolder(folder){
  if(folder!==MEDIA_ALL_FOLDERS&&!mediaFolderPaths().includes(folder))return;
  state.mediaFolder=folder;
  state.mediaPage=1;
  const search=$('#media-search');
  if(search)search.value='';
  if(folder!=='img'&&folder!==MEDIA_ALL_FOLDERS)state.mediaUploadFolder=folder;
  renderMediaFiles();
}
function openMediaLibrary(){
  if(!canLeaveCurrentEditor())return false;closeMobileMenu();
  state.view='media';state.active=null;updateMobileTabs();renderNav();
  state.mediaFolder=state.mediaFolder||(mobileLayout.matches?MEDIA_ALL_FOLDERS:'img');
  state.mediaUploadFolder=state.mediaUploadFolder||MEDIA_DEFAULT_FOLDER;
  state.mediaPage=state.mediaPage||1;
  state.mediaView=state.mediaView||'grid';
  state.mediaSort=state.mediaSort||'name';
  state.mediaSelection=state.mediaSelection||new Set();
  $('#page-crumb').textContent='Biblioteca de mídia';
  $('#page-content').innerHTML=[
    '<div class="page-heading media-page-heading"><div><h1>Biblioteca de mídia</h1></div>',
    '<div class="media-page-actions"><input id="media-upload-new" type="file" multiple accept="'+MEDIA_ACCEPT+'" hidden><button type="button" class="secondary-button" id="media-refresh">Atualizar</button><button type="button" class="primary-button" id="media-add">Adicionar arquivos</button></div></div>',
    '<div class="media-library-shell">',
    '<aside class="media-folder-panel" aria-label="Pastas do site"><details class="media-folder-details"'+(!mobileLayout.matches?' open':'')+'><summary>Pastas</summary><nav id="media-folder-nav" class="media-folder-nav" aria-label="Navegar por pastas"></nav><p class="media-folder-note">As pastas são as mesmas do repositório. Organizar a visualização não altera os endereços das imagens.</p></details></aside>',
    '<section class="media-browser" aria-label="Arquivos da pasta">',
    '<div class="media-browser-top"><nav id="media-breadcrumb" class="media-breadcrumb" aria-label="Caminho da pasta"></nav><div class="media-view-switch" role="group" aria-label="Exibição de arquivos"><button type="button" data-media-view="grid" aria-label="Exibir em grade">Grade</button><button type="button" data-media-view="list" aria-label="Exibir em lista">Lista</button></div></div>',
    '<div class="media-toolbar">',
    '<div class="media-filter media-filter-search"><label for="media-search">Buscar</label><input id="media-search" type="search" placeholder="Buscar arquivos em todas as pastas" autocomplete="off"></div>',
    '<details class="media-filter-options"><summary>Filtros e ordenação</summary><div class="media-filter-fields">',
    '<div class="media-filter"><label for="media-type">Tipo</label><select id="media-type"><option value="all">Todos</option><option value="image">Imagens</option><option value="document">Documentos</option><option value="audiovisual">Áudio e vídeo</option></select></div>',
    '<div class="media-filter"><label for="media-usage">Vínculo</label><select id="media-usage"><option value="all">Todos</option><option value="linked">Em uso</option><option value="draft">Em rascunho</option><option value="unlinked">Sem vínculo detectado</option></select></div>',
    '<div class="media-filter"><label for="media-sort">Ordenar</label><select id="media-sort"><option value="name">Nome (A–Z)</option><option value="name-desc">Nome (Z–A)</option><option value="size">Tamanho (maior primeiro)</option><option value="size-asc">Tamanho (menor primeiro)</option><option value="type">Tipo / extensão</option><option value="folder">Pasta (A–Z)</option><option value="folder-desc">Pasta (Z–A)</option><option value="usage">Arquivos em uso primeiro</option></select></div>',
    '<div class="media-filter media-filter-destination"><label for="media-upload-folder">Pasta para novos uploads</label><select id="media-upload-folder"></select></div>',
    '</div><p class="media-usage-note">Somente arquivos sem uso confirmado podem entrar na fila de exclusão.</p></details></div>',
    '<div class="media-browser-heading"><div><h2 id="media-folder-title">Arquivos</h2><p id="media-status" role="status" aria-live="polite"></p></div><span class="media-browser-path" id="media-current-path"></span></div>',
    '<div id="media-subfolders" class="media-folder-tiles"></div>',
    '<div class="media-bulk-bar"><label class="media-select-page" for="media-select-page"><input type="checkbox" id="media-select-page"><span>Selecionar esta página</span></label><span id="media-select-status" role="status">Nenhum material selecionado</span><button type="button" class="media-clear-selection" id="media-clear-selection" disabled>Limpar seleção</button><button type="button" class="secondary-button media-danger-action" id="media-delete-selected" disabled>Remover selecionados</button></div>',
    '<div id="media-grid" class="media-grid" aria-live="polite"></div>',
    '<nav id="media-pagination" class="media-pagination" aria-label="Páginas de arquivos"></nav>',
    '</section></div>'
  ].join('');
  $('#media-sort').value=state.mediaSort;
  $('#media-delete-selected').onclick=async()=>{
    const paths=[...state.mediaSelection];
    if(paths.length)await queueMaterialsRemoval(paths);
  };
  $('#media-clear-selection').onclick=()=>{state.mediaSelection.clear();renderMediaFiles()};
  $('#media-select-page').addEventListener('change',event=>{
    const activeLinks=mediaReferences(state.contents);
    (state.mediaCurrentPageFiles||[]).forEach(file=>{
      if(!mediaCanRemove(file.path,activeLinks)||batch.assets()[file.path]?.action==='remover')return;
      if(event.target.checked)state.mediaSelection.add(file.path);
      else state.mediaSelection.delete(file.path);
    });
    renderMediaFiles();
  });
  for(const id of ['media-search','media-type','media-usage','media-sort']){
    const element=$('#'+id);
    element.addEventListener(id==='media-search'?'input':'change',()=>{
      state.mediaPage=1;
      if(id==='media-sort')state.mediaSort=element.value;
      renderMediaFiles();
    });
  }
  $('#media-upload-folder').addEventListener('change',event=>{state.mediaUploadFolder=event.target.value});
  $('#media-refresh').addEventListener('click',()=>loadMediaFiles());
  $('#media-add').addEventListener('click',()=>$('#media-upload-new').click());
  $('#media-upload-new').addEventListener('change',async event=>{
    const input=event.currentTarget;
    const files=[...input.files];
    if(!files.length)return;
    const button=$('#media-add');
    const destination=state.mediaUploadFolder||MEDIA_DEFAULT_FOLDER;
    button.disabled=true;input.disabled=true;
    let added=0;const errors=[];
    try{
      for(const [index,file] of files.entries()){
        button.textContent='Preparando '+(index+1)+' de '+files.length+'…';
        try{await stageNewMaterial(file,destination);added++}
        catch(error){errors.push(file.name+': '+error.message)}
      }
      if(added)toast(added+' material(is) preparado(s) na pasta '+destination+'. Revise a fila.');
      if(errors.length)alert('Alguns arquivos não foram adicionados à fila:\n\n'+errors.join('\n'));
    }finally{
      input.value='';input.disabled=false;button.disabled=false;button.textContent='Adicionar arquivos';
    }
  });
  if(!state.mediaFiles.length)loadMediaFiles();else renderMediaFiles();
}
async function loadMediaFiles(){
  if(state.mediaLoading)return;
  state.mediaLoading=true;state.mediaError='';
  renderNav();
  const status=$('#media-status'),grid=$('#media-grid');
  if(status)status.textContent='Atualizando a lista…';
  if(grid)grid.innerHTML='<div class="panel-card empty-state">Lendo os materiais do repositório…</div>';
  try{
    // A relação de arquivos é pública. O proxy por código restringe a API de escrita;
    // use leitura pública sem credenciais para exibir a biblioteca em ambos os logins.
    const mediaApi=state.authMode==='access-code'?async path=>{
      const {response,data:publicData}=await readJsonWithTimeout(API+path,{headers:{'Accept':'application/vnd.github+json'}});
      const result=publicData;
      if(!response.ok)throw new Error(result.message||'Falha ao listar arquivos públicos.');
      return result;
    }:api;
    const branch=await mediaApi('/repos/'+REPO+'/branches/'+encodeURIComponent(BRANCH));
    const treeSha=branch.commit?.commit?.tree?.sha;
    if(!treeSha)throw new Error('Não foi possível localizar a árvore atual do repositório.');
    const tree=await mediaApi('/repos/'+REPO+'/git/trees/'+treeSha+'?recursive=1');
    if(tree.truncated)throw new Error('A lista de arquivos do repositório foi truncada; atualize a página e tente novamente.');
    state.mediaFiles=(tree.tree||[]).filter(file=>{
      if(file.type!=='blob'||!String(file.path).startsWith('img/'))return false;
      return MEDIA_EXTENSIONS.has(mediaExtension(file.path));
    }).map(file=>({path:file.path,sha:file.sha,size:file.size||0,category:mediaCategory(file.path)}))
      .sort((a,b)=>a.path.localeCompare(b.path,'pt-BR',{sensitivity:'base'}));
  }catch(error){state.mediaError=error.message||'Falha ao listar materiais.'}
  finally{state.mediaLoading=false}
  const statusEl=$('#media-status');
  if(statusEl)statusEl.textContent=state.mediaError?state.mediaError:state.mediaFiles.length+' arquivos em img/';
  renderMediaFiles();
  renderNav();
}
function mediaReferences(contents){
  const index=new Map();
  const base=new URL('../',location.href);
  const visit=(value,label)=>{
    if(value&&typeof value==='object'){
      Object.values(value).forEach(child=>visit(child,label));
      return;
    }
    if(typeof value!=='string')return;
    const source=value.trim();
    let path;
    try{
      if(/^https?:\/\//i.test(source)){
        const url=new URL(source);
        if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
        path=url.pathname.slice(base.pathname.length);
      }else{
        path=source.split(/[?#]/,1)[0].replace(/^(?:\.\/|\/)+/,'');
      }
      path=decodeURIComponent(path);
    }catch{return}
    if(!path.startsWith('img/'))return;
    if(!index.has(path))index.set(path,new Set());
    index.get(path).add(label);
  };
  state.collections.forEach(section=>visit(contents[section.file],section.label));
  return index;
}
function renderMediaFiles(){
  const grid=$('#media-grid');if(!grid)return;
  state.mediaSelection=state.mediaSelection||new Set();
  state.mediaFolder=state.mediaFolder||(mobileLayout.matches?MEDIA_ALL_FOLDERS:'img');
  const allFolders=mediaFolderPaths();
  if(state.mediaFolder!==MEDIA_ALL_FOLDERS&&!allFolders.includes(state.mediaFolder))state.mediaFolder='img';
  if(!allFolders.includes(state.mediaUploadFolder))state.mediaUploadFolder=MEDIA_DEFAULT_FOLDER;

  const folderNav=$('#media-folder-nav');
  if(folderNav){
    folderNav.innerHTML=[
      '<button type="button" class="media-folder-nav-item'+(state.mediaFolder===MEDIA_ALL_FOLDERS?' is-active':'')+'" data-media-folder="'+MEDIA_ALL_FOLDERS+'" aria-current="'+(state.mediaFolder===MEDIA_ALL_FOLDERS?'page':'false')+'"><span class="media-folder-nav-glyph">▦</span><span>Todos os arquivos</span><small>'+state.mediaFiles.length+'</small></button>',
      '<button type="button" class="media-folder-nav-item'+(state.mediaFolder==='img'?' is-active':'')+'" data-media-folder="img" aria-current="'+(state.mediaFolder==='img'?'page':'false')+'"><span class="media-folder-nav-glyph">'+mediaFolderIcon()+'</span><span>Explorar pastas</span><small>'+state.mediaFiles.length+'</small></button>',
      allFolders.filter(path=>path!=='img').map(path=>{
        const depth=path.split('/').length-2;
        return '<button type="button" class="media-folder-nav-item media-folder-nav-child'+(state.mediaFolder===path?' is-active':'')+'" style="--media-depth:'+depth+'" data-media-folder="'+esc(path)+'" aria-current="'+(state.mediaFolder===path?'page':'false')+'" title="'+esc(path)+'"><span class="media-folder-nav-glyph">'+mediaFolderIcon()+'</span><span>'+esc(mediaFolderLabel(path))+'</span><small>'+mediaFolderCount(path)+'</small></button>';
      }).join('')
    ].join('');
    folderNav.querySelectorAll('[data-media-folder]').forEach(button=>button.onclick=()=>{
      selectMediaFolder(button.dataset.mediaFolder);
      if(mobileLayout.matches)folderNav.closest('details').open=false;
    });
  }
  const uploadSelect=$('#media-upload-folder');
  if(uploadSelect){
    uploadSelect.innerHTML=allFolders.filter(p=>p!=='img').map(path=>
      '<option value="'+esc(path)+'">'+esc(mediaFolderLabel(path))+' · '+esc(path)+'</option>'
    ).join('');
    uploadSelect.value=state.mediaUploadFolder;
  }
  const breadcrumb=$('#media-breadcrumb');
  if(breadcrumb){
    const parts=state.mediaFolder===MEDIA_ALL_FOLDERS?[]:state.mediaFolder.split('/');
    const steps=state.mediaFolder===MEDIA_ALL_FOLDERS?'<span aria-current="page">Todos os arquivos</span>':parts.map((_,i)=>{
      const value=parts.slice(0,i+1).join('/');
      return i===parts.length-1?'<span aria-current="page">'+esc(mediaFolderLabel(value))+'</span>':'<button type="button" data-media-folder="'+esc(value)+'">'+esc(mediaFolderLabel(value))+'</button><span class="media-crumb-separator" aria-hidden="true">/</span>';
    }).join('');
    breadcrumb.innerHTML='<button type="button" data-media-folder="img">Pastas</button><span class="media-crumb-separator" aria-hidden="true">/</span>'+steps;
    breadcrumb.querySelectorAll('[data-media-folder]').forEach(button=>button.onclick=()=>selectMediaFolder(button.dataset.mediaFolder));
  }
  const title=$('#media-folder-title');
  const currentPath=$('#media-current-path');
  if(title)title.textContent=state.mediaFolder===MEDIA_ALL_FOLDERS?'Todos os materiais':mediaFolderLabel(state.mediaFolder);
  if(currentPath)currentPath.textContent=state.mediaFolder===MEDIA_ALL_FOLDERS?'Biblioteca completa':state.mediaFolder+'/';
  const viewSwitch=$('.media-view-switch');
  if(viewSwitch){
    viewSwitch.querySelectorAll('[data-media-view]').forEach(button=>{
      const selected=button.dataset.mediaView===(state.mediaView||'grid');
      button.classList.toggle('is-active',selected);
      button.setAttribute('aria-pressed',String(selected));
      button.onclick=()=>{state.mediaView=button.dataset.mediaView;renderMediaFiles()};
    });
  }

  const foldersEl=$('#media-subfolders');
  const rawSearch=String($('#media-search')?.value||'').trim();
  const term=rawSearch.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const type=$('#media-type')?.value||'all';
  const usage=$('#media-usage')?.value||'all';
  const sort=$('#media-sort')?.value||state.mediaSort||'name';
  const pendingAssets=batch.assets();
  const linked=mediaReferences(state.remoteContents||state.contents);
  const drafts=mediaReferences(state.contents);
  const codeRefs=window.GPENSC_STATIC_MEDIA_REFERENCES||new Set();
  const fileUsage=path=>(codeRefs.has(path)||linked.has(path))?'linked':drafts.has(path)?'draft':'unlinked';
  const usageLabels={linked:'Em uso',draft:'Em rascunho',unlinked:'Sem vínculo confirmado'};
  if(foldersEl){
    const subfolders=(term||state.mediaFolder===MEDIA_ALL_FOLDERS)?[]:allFolders.filter(path=>
      path!=='img'&&mediaParentFolder(path)===state.mediaFolder
    );
    foldersEl.innerHTML=subfolders.map(path=>
      '<button type="button" class="media-folder-tile" data-media-folder="'+esc(path)+'"><span class="media-folder-tile-icon">'+mediaFolderIcon()+'</span><span class="media-folder-tile-text"><strong>'+esc(mediaFolderLabel(path))+'</strong><small>'+mediaFolderCount(path)+' arquivo(s)</small></span><span class="media-folder-tile-arrow" aria-hidden="true">›</span></button>'
    ).join('');
    foldersEl.hidden=!subfolders.length;
    foldersEl.querySelectorAll('[data-media-folder]').forEach(button=>button.onclick=()=>selectMediaFolder(button.dataset.mediaFolder));
  }
  const matchesFilter=file=>{
    if(!term&&state.mediaFolder!==MEDIA_ALL_FOLDERS&&mediaParentFolder(file.path)!==state.mediaFolder)return false;
    if(term&&!file.path.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(term))return false;
    if(type!=='all'&&file.category!==type)return false;
    if(usage!=='all'&&fileUsage(file.path)!==usage)return false;
    return true;
  };
  const files=state.mediaFiles.filter(matchesFilter);
  const byName=(a,b)=>a.path.split('/').pop().localeCompare(b.path.split('/').pop(),'pt-BR',{sensitivity:'base',numeric:true})||a.path.localeCompare(b.path,'pt-BR');
  files.sort((a,b)=>{
    if(sort==='name-desc')return byName(b,a);
    if(sort==='size')return b.size-a.size||byName(a,b);
    if(sort==='size-asc')return a.size-b.size||byName(a,b);
    if(sort==='type')return mediaExtension(a.path).localeCompare(mediaExtension(b.path),'pt-BR')||byName(a,b);
    if(sort==='folder')return mediaParentFolder(a.path).localeCompare(mediaParentFolder(b.path),'pt-BR')||byName(a,b);
    if(sort==='folder-desc')return mediaParentFolder(b.path).localeCompare(mediaParentFolder(a.path),'pt-BR')||byName(a,b);
    if(sort==='usage')return ({linked:0,draft:1,unlinked:2}[fileUsage(a.path)]-({linked:0,draft:1,unlinked:2}[fileUsage(b.path)]))||byName(a,b);
    return byName(a,b);
  });
  const totalPages=Math.max(1,Math.ceil(files.length/MEDIA_PAGE_SIZE));
  state.mediaPage=Math.min(Math.max(1,state.mediaPage||1),totalPages);
  const firstIndex=(state.mediaPage-1)*MEDIA_PAGE_SIZE;
  const pageFiles=files.slice(firstIndex,firstIndex+MEDIA_PAGE_SIZE);
  state.mediaCurrentPageFiles=pageFiles;
  const status=$('#media-status');
  if(status)status.textContent=state.mediaLoading?'Atualizando…':state.mediaError?state.mediaError:files.length?('Exibindo '+(firstIndex+1)+'–'+(firstIndex+pageFiles.length)+' de '+files.length+' arquivos'+(term?' encontrados em todas as pastas':'')):('Nenhum arquivo'+(term?' encontrado na busca':' nesta pasta com os filtros atuais'));
  if(state.mediaLoading){grid.innerHTML='<div class="panel-card empty-state">Lendo os materiais do repositório…</div>';return}
  if(state.mediaError){grid.innerHTML='<div class="panel-card empty-state">'+esc(state.mediaError)+'</div>';return}

  function updateSelectionBar(){
    const size=state.mediaSelection.size;
    const bulk=$('#media-delete-selected');
    if(bulk){bulk.disabled=!size;bulk.textContent=size?'Preparar exclusão ('+size+')':'Remover selecionados'}
    const clear=$('#media-clear-selection');
    if(clear)clear.disabled=!size;
    const selectionText=$('#media-select-status');
    if(selectionText)selectionText.textContent=size?size+' arquivo(s) selecionado(s) · alterações só após revisar e publicar':'Nenhum arquivo selecionado';
    const allCheckbox=$('#media-select-page');
    const eligible=pageFiles.filter(file=>mediaCanRemove(file.path,drafts)&&pendingAssets[file.path]?.action!=='remover');
    const selected=eligible.filter(file=>state.mediaSelection.has(file.path)).length;
    if(allCheckbox){
      allCheckbox.disabled=!eligible.length;
      allCheckbox.checked=eligible.length>0&&selected===eligible.length;
      allCheckbox.indeterminate=selected>0&&selected<eligible.length;
    }
  }
  updateSelectionBar();
  if(!files.length){
    grid.innerHTML='<div class="media-empty-state"><strong>Nenhum arquivo encontrado</strong><p>Escolha outra pasta ou ajuste a busca e os filtros.</p></div>';
  }else{
    grid.className='media-grid'+(state.mediaView==='list'?' is-list':'');
    grid.innerHTML=pageFiles.map(file=>{
      const name=file.path.split('/').pop(),ext=mediaExtension(name).toUpperCase(),kind=file.category;
      const removing=pendingAssets[file.path]?.action==='remover';
      const canRemove=mediaCanRemove(file.path,drafts);
      const selected=state.mediaSelection.has(file.path);
      const status=fileUsage(file.path);
      const references=linked.get(file.path)||drafts.get(file.path);
      const destination=esc(mediaFileUrl(file.path));
      const preview=kind==='image'
        ?'<img src="'+destination+'" alt="'+esc(name)+'" loading="lazy" decoding="async" onerror="this.style.display=\'none\'">'
        :'<span class="media-file-placeholder"><strong>'+esc(ext)+'</strong><small>'+(kind==='audiovisual'?'Áudio ou vídeo':'Documento')+'</small></span>';
      const reason=codeRefs.has(file.path)?'Recurso utilizado no layout do site':references?[...references].join(' · '):'';
      const badgeText=usageLabels[status];
      const badge='<span class="media-usage-badge media-usage-'+status+'">'+badgeText+'</span>';
      const details=reason?'<small class="media-usage-sections" title="Vínculos identificados">'+esc(reason)+'</small>':'';
      const chooser=canRemove&&!removing
        ?'<label class="media-card-select" title="Selecionar '+esc(name)+'"><input type="checkbox" data-media-select="'+esc(file.path)+'" aria-label="Selecionar '+esc(name)+'"'+(selected?' checked':'')+'><span aria-hidden="true">✓</span></label>'
        :'<span class="media-card-linked">'+(removing?'Exclusão na fila':'Em uso')+'</span>';
      return '<article class="media-card'+(selected?' is-selected':'')+(removing?' media-card-removing':'')+'" data-media-path="'+esc(file.path)+'">'+
        '<div class="media-card-preview"><a class="media-card-thumb" href="'+destination+'" target="_blank" rel="noopener noreferrer" aria-label="Visualizar '+esc(name)+'">'+preview+'</a>'+chooser+'</div>'+
        '<div class="media-card-body"><div class="media-card-meta"><span class="media-extension">'+esc(ext)+'</span><span class="media-size">'+mediaSize(file.size)+'</span></div>'+
        '<strong class="media-name" title="'+esc(file.path)+'">'+esc(name)+'</strong><small class="media-path">'+esc(mediaParentFolder(file.path))+'/</small>'+badge+details+
        '<div class="media-card-actions"><a href="'+destination+'" target="_blank" rel="noopener noreferrer">Abrir</a><button type="button" data-media-copy="'+esc(file.path)+'">Copiar link</button>'+(kind==='image'&&!removing?'<button type="button" data-media-crop="'+esc(file.path)+'">Recortar cópia</button>':'')+'</div>'+
        '<div class="media-remove-actions">'+(removing?'<button type="button" class="secondary-button" data-media-undo-delete="'+esc(file.path)+'">Desfazer exclusão</button>':'<label class="media-replace">Substituir<input type="file" accept=".'+mediaExtension(name)+'" data-media-replace="'+esc(file.path)+'"></label><button type="button" class="media-remove-single" data-media-delete="'+esc(file.path)+'"'+(canRemove?'':' disabled title="Material ainda vinculado ao site"')+'>Remover</button>')+'</div>'+
        '</div></article>';
    }).join('');
    grid.querySelectorAll('[data-media-select]').forEach(check=>check.addEventListener('change',()=>{
      if(check.checked)state.mediaSelection.add(check.dataset.mediaSelect);
      else state.mediaSelection.delete(check.dataset.mediaSelect);
      check.closest('.media-card')?.classList.toggle('is-selected',check.checked);
      updateSelectionBar();
    }));
    grid.querySelectorAll('[data-media-delete]').forEach(btn=>btn.onclick=()=>queueMaterialsRemoval([btn.dataset.mediaDelete]));
    grid.querySelectorAll('[data-media-undo-delete]').forEach(btn=>btn.onclick=async()=>{
      if(await batch.deleteAsset(btn.dataset.mediaUndoDelete)){
        state.mediaSelection.delete(btn.dataset.mediaUndoDelete);
        renderMediaFiles();toast('Exclusão retirada da fila.');
      }
    });
    grid.querySelectorAll('[data-media-copy]').forEach(button=>button.addEventListener('click',async()=>{
      try{
        await navigator.clipboard.writeText(mediaFileUrl(button.dataset.mediaCopy));
        toast('Link público copiado.');
      }catch(error){toast('Não foi possível copiar o link neste navegador.',true)}
    }));
    grid.querySelectorAll('[data-media-crop]').forEach(button=>button.onclick=async()=>{
      try{
        const result=await window.GPENSCPhotoCrop.edit(mediaFileUrl(button.dataset.mediaCrop),'wide');
        if(result&&button.isConnected)await saveMediaFile(result,null,button);
      }catch(error){toast(error.message,true)}
    });
    grid.querySelectorAll('[data-media-replace]').forEach(input=>input.addEventListener('change',async event=>{
      const file=event.target.files?.[0];if(!file)return;
      await saveMediaFile(file,input.dataset.mediaReplace,event.target);event.target.value='';
    }));
  }
  const pager=$('#media-pagination');
  if(pager){
    if(totalPages<2){pager.innerHTML='';pager.hidden=true;}
    else{
      pager.hidden=false;
      const current=state.mediaPage;
      const numbers=new Set([1,totalPages,current-1,current,current+1]);
      if(current<=3)[2,3,4].forEach(n=>numbers.add(n));
      if(current>=totalPages-2)[totalPages-3,totalPages-2,totalPages-1].forEach(n=>numbers.add(n));
      const pages=[...numbers].filter(n=>n>=1&&n<=totalPages).sort((a,b)=>a-b);
      let last=0;
      const buttons=pages.map(n=>{
        const gap=n-last>1?'<span class="media-page-ellipsis" aria-hidden="true">…</span>':'';
        last=n;
        return gap+'<button type="button" data-media-page="'+n+'" class="'+(n===current?'is-current':'')+'"'+(n===current?' aria-current="page"':'')+' aria-label="Página '+n+'">'+n+'</button>';
      }).join('');
      pager.innerHTML='<button type="button" data-media-page="'+(current-1)+'"'+(current===1?' disabled':'')+'>Anterior</button>'+buttons+'<button type="button" data-media-page="'+(current+1)+'"'+(current===totalPages?' disabled':'')+'>Próxima</button><span class="media-page-status">Página '+current+' de '+totalPages+'</span>';
      pager.querySelectorAll('[data-media-page]').forEach(button=>button.onclick=()=>{
        state.mediaPage=Number(button.dataset.mediaPage);
        renderMediaFiles();
        const reduceMotion=document.documentElement.dataset.adminMotion==='reduce'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        $('#media-grid')?.scrollIntoView({behavior:reduceMotion?'instant':'smooth',block:'start'});
      });
    }
  }
}
async function queueMaterialsRemoval(paths){
  if(!Array.isArray(paths)||!paths.length)return;
  const selected=[...new Set(paths)].map(path=>state.mediaFiles.find(file=>file.path===path)).filter(Boolean);
  if(!selected.length)return;
  const sample=selected.slice(0,4).map(item=>'• '+item.path).join('\n');
  const details=sample+(selected.length>4?'\n... e mais '+(selected.length-4)+' arquivo(s)':'');
  if(!confirm('Preparar para exclusão '+selected.length+' material(is)?\n\n'+details+
    '\n\nEles só serão removidos após você clicar em “Revisar e publicar”. Confira antes se são usados nas páginas.'))return;
  let success=0,errors=[];
  for(const file of selected){
    try{
      await batch.stageDeletion(file.path,file.sha,file.size);
      state.mediaSelection?.delete(file.path);success++;
    }catch(error){errors.push(file.path+': '+(error.message||'falha ao preparar exclusão'))}
  }
  renderMediaFiles();
  if(success)toast(success+' material(is) preparado(s) para exclusão. Revise a fila.');
  if(errors.length){
    toast(errors.length+' material(is) não puderam ser removidos. Confira os vínculos encontrados.',true);
    const msg=errors.slice(0,6).join('\n')+(errors.length>6?'\n...':'');
    alert('Alguns arquivos ainda estão vinculados ao site:\n'+msg);
  }
}
function validateMaterial(file){
  if(!MEDIA_EXTENSIONS.has(mediaExtension(file.name)))throw new Error('Formato de arquivo não permitido.');
  if(!file.size)throw new Error('O arquivo está vazio.');
  if(file.size>20*1024*1024)throw new Error('O arquivo deve ter até 20 MB.');
}
async function stageNewMaterial(file, folder=state.mediaUploadFolder||MEDIA_DEFAULT_FOLDER){
  validateMaterial(file);
  file=await compressPhoto(file);
  const safe=file.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]/g,'-');
  const path=mediaFolderPaths().includes(folder)&&folder!=='img'&&/^img\/[A-Za-z0-9_/-]+$/.test(folder)?folder:MEDIA_DEFAULT_FOLDER;
  return batch.stageMedia(file,path+'/'+crypto.randomUUID()+'-'+safe);
}
async function saveMediaFile(file,replacePath,sourceElement){
  const extension=mediaExtension(file.name);
  try{validateMaterial(file)}catch(error){toast(error.message,true);return}
  if(replacePath&&extension!==mediaExtension(replacePath)){toast('Para manter os vínculos do site, use a mesma extensão do arquivo original.',true);return}
  if(replacePath&&!confirm('Preparar a substituição do material “'+replacePath+'” sem publicar agora?'))return;
  const current=replacePath?state.mediaFiles.find(item=>item.path===replacePath):null;
  const button=sourceElement||$('#media-add');
  if(button){button.disabled=true;button.dataset.originalLabel=button.tagName==='INPUT'?'':button.textContent;if(button.tagName!=='INPUT')button.textContent='Preparando…'}
  try{
    if(replacePath)await batch.stageMedia(await compressPhoto(file),replacePath,current?.sha);
    else await stageNewMaterial(file);
    toast('Material adicionado à fila. Nenhuma mídia foi publicada.');
    batch.updateUI();
  }catch(error){toast(error.message||'Falha ao preparar o material.',true)}
  finally{if(button){button.disabled=false;if(button.tagName!=='INPUT')button.textContent=button.dataset.originalLabel||'Adicionar materiais'}}
}
function defaultItem(fields){const item={};fields.forEach(f=>{if(f.widget==='list')item[f.name]=[];else if(f.widget==='object')item[f.name]=defaultItem(f.fields||[]);else if(f.widget==='boolean')item[f.name]=false;else item[f.name]=''});return item}
const EDITOR_GUIDANCE={
 livros:'Use os dados da edição consultada. Confira a ordem dos autores e a capa correspondente.',
 linha_tempo:'Informe o ano do acontecimento. A linha do tempo organiza os registros por ano.',
 impactos:'Descreva quem participou da ação e diferencie o que foi feito dos resultados observados.',
 noticias:'Escreva um título objetivo, um resumo curto e confira o texto e a fonte. Se a notícia veio do Instagram, compare com a legenda original.',
 equipe:'Confira nome, vínculo, e-mail, foto e Lattes. Nos egressos, mantenha o Lattes e a situação do vínculo. Não preencha dados não confirmados.',
 projetos:'Informe apenas dados confirmados. Os integrantes e os vínculos podem ser completados depois, quando estiverem disponíveis.',
 linhas:'Mantenha o identificador da linha. Os vínculos alimentam as páginas de pesquisa e a Árvore do Conhecimento.',
 publicacoes:'Confira autoria, ano, título, periódico e DOI ou link da publicação original.',
 defesas:'Confira título, autoria, data e o vínculo com a linha de pesquisa.',
 eventos:'Confira data, tipo, local e link. Eventos de ensino também aparecem na área de Ensino.',
 materiais:'Informe título, público, formato e link do material. Use fotos e arquivos autorizados.',
 parcerias:'Confira o nome, a sigla, o país e o site oficial da instituição.',
 videos:'Use a URL da notícia relacionada ou o link direto do vídeo. A busca de vídeos usa o título, a descrição e a capa desta ficha.',
 planejamento:'O repositório é público. Registre apenas pautas que possam ser divulgadas.',
 noar:'Confira título, episódio e endereço de acesso ao podcast.'
};
function contextualEditorHelp(c){return '<details class="gp-form-help field full"><summary>Orientações</summary><p>'+esc(EDITOR_GUIDANCE[c.name]||'Preencha os campos obrigatórios e confira as informações antes de adicionar à fila.')+'</p><p>Os campos com asterisco são obrigatórios. A edição só aparece no site depois da publicação.</p><a href="https://github.com/'+esc(REPO)+'/blob/'+esc(BRANCH)+'/docs/COMO-EDITAR.md" target="_blank" rel="noopener noreferrer">Manual de edição</a></details>'}
// Controles de navegação sem nome de campo: não fazem parte dos dados salvos.
function setupFieldNavigation(form){
  const body=form.querySelector('.modal-body,.config-fields');
  if(!body)return;
  const fields=[];
  for(const field of body.querySelectorAll(':scope > .field')){
    const label=field.querySelector('legend,label');
    const control=field.querySelector('input:not([type=hidden]),textarea,select,button');
    if(!label||!control||field.hidden)continue;
    if(label.tagName==='LABEL'&&!label.htmlFor&&!label.contains(control)){
      if(!control.id)control.id=form.id+'-control-'+fields.length;
      label.htmlFor=control.id;
    }
    fields.push({field,control,label:label.textContent.trim()});
  }
  if(fields.length>=7){
    const bar=document.createElement('div');
    bar.className='gp-field-jump';
    const picker=document.createElement('select');
    picker.setAttribute('aria-label','Ir para um campo deste formulário');
    picker.add(new Option('Ir para um campo…',''));
    let group=picker;
    for(const child of body.children){
      if(child.classList.contains('gp-field-section')){
        group=document.createElement('optgroup');
        group.label=child.textContent;
        picker.append(group);
      }
      const i=fields.findIndex(row=>row.field===child);
      if(i!==-1)group.append(new Option(fields[i].label,String(i)));
    }
    picker.oninput=e=>e.stopPropagation();
    picker.onchange=e=>{
      e.stopPropagation();
      const target=fields[picker.value];
      if(!target)return;
      picker.value='';
      const details=target.field.closest('details');
      if(details)details.open=true;
      target.field.scrollIntoView({block:'center',behavior:'instant'});
      target.control.focus({preventScroll:true});
    };
    bar.append(picker);
    const help=body.querySelector('.gp-form-help');
    if(help)bar.append(help);
    body.prepend(bar);
  }
  for(const group of form.querySelectorAll('.relation-options')){
    const options=Array.from(group.querySelectorAll('input[type=checkbox]'));
    if(!options.length)continue;
    const list=group.querySelector('div');
    const tools=document.createElement('section');
    tools.className='gp-links-filter';
    const count=document.createElement('span');
    count.setAttribute('role','status');
    const filter=document.createElement('input');
    filter.type='search';
    filter.placeholder='Filtrar por nome ou código';
    filter.setAttribute('aria-label','Filtrar '+group.querySelector('legend').textContent);
    const selected=document.createElement('button');
    selected.type='button';
    selected.textContent='Só marcados';
    selected.setAttribute('aria-pressed','false');
    const choices=options.map(box=>({box,row:box.closest('label'),key:normalizeHeader(box.closest('label').textContent+' '+box.value)}));
    function refresh(){
      const term=normalizeHeader(filter.value);
      const only=selected.getAttribute('aria-pressed')==='true';
      let total=0,visible=0;
      for(const {box,row,key} of choices){
        if(box.checked)total++;
        row.hidden=(only&&!box.checked)||!key.includes(term);
        if(!row.hidden)visible++;
      }
      count.textContent=total+' de '+choices.length+(total===1?' selecionado':' selecionados')+(!visible?' · Nenhuma opção neste filtro':'');
      list.hidden=!visible;
    }
    filter.oninput=e=>{e.stopPropagation();refresh();list.scrollTop=0};
    filter.onchange=e=>e.stopPropagation();
    filter.onkeydown=e=>{
      if(e.key==='Enter')e.preventDefault();
      if(e.key==='Escape'&&filter.value){e.stopPropagation();e.preventDefault();filter.value='';refresh()}
    };
    selected.onclick=()=>{
      selected.setAttribute('aria-pressed',String(selected.getAttribute('aria-pressed')!=='true'));
      refresh();list.scrollTop=0;
    };
    list.addEventListener('change',e=>{
      refresh();
      if(e.target.closest('label')?.hidden)selected.focus({preventScroll:true});
    });
    tools.append(filter,selected,count);
    list.before(tools);
    refresh();
  }
}
// Cada linha contém um campo largo ou um par. A gravação continua usando o esquema original.
const ENTRY_LAYOUTS={
 noticias:['notícia', ['Texto da notícia','titulo','data categoria','resumo','conteudo'],['Fonte e publicação','url','imagem','alt_imagem','revisao_importacao']],
 eventos:['evento', ['Agenda','titulo','data tipo'],['Participação','local','url']],
 ensino:['atividade de ensino',['Atividade','titulo','tipo data'],['Local e acesso','local','url']],
 linhas:['linha de pesquisa',['Identificação da linha','nome','id'],['Temas de pesquisa','descricao','palavras_chave']],
 projetos:['projeto',['Identificação','titulo','nome_curto id','tipo situacao'],['Pesquisa','linha_id','resumo','financiamento'],['Equipe e período','coordenador','integrantes','inicio fim'],['Divulgação','url','imagem','revisado_em']],
 extensao:['projeto de extensão',['Ação de extensão','titulo','nome_curto id','tipo situacao','resumo'],['Equipe e duração','coordenador','integrantes','inicio fim'],['Vínculo e apoio','linha_id','financiamento'],['Divulgação','url','imagem','revisado_em']],
 publicacoes:['publicação',['Referência','titulo','tipo ano','autores','veiculo','abnt'],['Acesso e identificação','doi aberto','url','orcids'],['Vínculos de pesquisa','linha_id','projeto_id'],['Divulgação científica','resumo_publico','aplicacao','fonte_divulgacao']],
 livros:['livro',['Obra','titulo','autores','editora ano'],['Acesso e capa','url','imagem']],
 defesas:['tese ou dissertação',['Trabalho acadêmico','titulo','nivel etapa','data'],['Autoria e orientação','autor','orientador'],['Vínculos e acesso','linha_id','projeto_id','url']],
 equipe:['integrante',['Identificação e vínculo','nome','categoria situacao_vinculo','revisado_em'],['Atuação e formação','papel papel_personalizado','formacao'],['Contato e currículo','email','lattes orcid','foto'],['Vínculos de pesquisa','linhas_ids','projetos_ids']],
 linha_tempo:['marco histórico',['Acontecimento','ano','titulo','descricao'],['Registro original','imagem','url']],
 videos:['vídeo',['Vídeo','titulo','url','data'],['Apresentação','descricao','imagem']],
 noar:['episódio de podcast',['Episódio','titulo','programa episodio','convidado data'],['Áudio e divulgação','link','imagem','obs']],
 parcerias:['parceria',['Instituição','nome','sigla url','logo'],['Localização','pais uf','cidade','latitude longitude'],['Conferência','revisado_em']],
 materiais:['material educativo',['Material','titulo','tipo data','publico','resumo'],['Acesso e divulgação','url','imagem','revisado_em']],
 impactos:['relato de impacto',['Ação','titulo','data','publico','parceiros'],['Resultados e evidências','resumo','resultado','url']],
 planejamento:['ação do planejamento',['Ação prevista','titulo','responsavel situacao','semestre data'],['Detalhes da pauta','resumo','fonte']]
};
const CONFIG_LAYOUTS={
 cfg_identidade:[['Grupo','sigla','nome_completo'],['Vínculo institucional','instituicao','unidade departamento']],
 cfg_vinculos:[['Universidade','link_ufop','link_escola','link_ppgsn'],['Diretório de pesquisa','link_dgp']],
 cfg_institucional:[['Apresentação','resumo','historico'],['Missão e visão','missao','visao'],['Objetivos','objetivo1','objetivo2','objetivo3','objetivo4']],
 cfg_home:[['Seções da página inicial','titulo_home_pesquisas titulo_home_noticias','titulo_home_agenda botao_sobre']],
 cfg_quem_somos:[['Apresentação','titulo_missao titulo_visao','titulo_objetivos titulo_vinculos'],['Equipe','titulo_equipe','texto_aviso_equipe_titulo','texto_aviso_equipe'],['Chamada e diretório','texto_cta_sobre','botao_dgp']],
 cfg_pesquisa_extensao:[['Pesquisa','intro_projetos'],['Extensão','intro_extensao']],
 cfg_agenda:[['Texto de abertura','intro_agenda'],['Seções e navegação','titulo_proximos_eventos titulo_eventos_sem_data','botao_eventos_anteriores']],
 cfg_contato:[['Canais de contato','email telefone','instagram instagram_user','youtube spotify'],['Página de contato','intro_contato','titulo_email titulo_telefone','titulo_instagram titulo_localizacao'],['Botões','botao_enviar_email botao_instagram','botao_mapa']],
 cfg_endereco:[['Localização','endereco_completo'],['Informações de acesso','topicos_endereco']],
 cfg_visibilidade:[['Atividades','mostrar_agenda mostrar_extensao'],['Pesquisa e produção','mostrar_linhas mostrar_projetos','mostrar_publicacoes mostrar_teses','mostrar_livros'],['Comunicação','mostrar_noticias mostrar_videos','mostrar_contato']],
 cfg_rodape:[['Créditos do site','copyright']]
};
function layoutFields(schema,sections,render,heading='h3'){
  const unused=new Map(schema.map(field=>[field.name,field]));
  const chunks=[];
  function section(title,rows){
    const content=[];
    for(const row of rows){
      const fields=row.split(' ').map(key=>unused.get(key)).filter(Boolean);
      for(const field of fields){
        unused.delete(field.name);
        const markup=render(field);
        content.push(markup.replace(/^<div class="field(?=[ "])/,fields.length===1?'<div class="field gp-wide-field':'<div class="field gp-half-field'));
      }
    }
    if(content.length)chunks.push('<'+heading+' class="gp-field-section">'+esc(title)+'</'+heading+'>'+content.join(''));
  }
  for(const [title,...rows] of sections)section(title,rows);
  // Admitir novos campos do painel sem exigir atualização imediata do desenho.
  section('Outros dados',Array.from(unused.keys()));
  return chunks.join('');
}
function entryLayout(c){
  if(c.name==='eventos'&&collectionScope==='ensino')return ENTRY_LAYOUTS.ensino;
  if(c.name==='projetos'&&collectionScope==='extensao')return ENTRY_LAYOUTS.extensao;
  return ENTRY_LAYOUTS[c.name]||[c.label];
}
function setupEntryImages(form){
  for(const file of form.querySelectorAll('input[data-upload-for][accept="image/*"]')){
    const path=form.elements.namedItem(file.dataset.uploadFor);
    const field=file.closest('.field');
    if(!path||!field)continue;
    field.classList.add('gp-image-field');
    const image=document.createElement('img');
    image.alt='Prévia de '+field.querySelector('label').textContent.replace('*','').trim();
    image.referrerPolicy='no-referrer';
    image.className='gp-image-preview';
    image.hidden=true;
    image.onload=()=>{image.hidden=false};
    image.onerror=()=>{image.hidden=true};
    field.append(image);
    async function update(){
      const selected=selectedPhotos(file)[0];
      image.hidden=true;
      image.removeAttribute('src');
      if(selected){
        try{
          const preview=await window.GPENSCPhotoCrop.readPhoto(selected);
          if(selectedPhotos(file)[0]===selected&&form.isConnected)image.src=preview;
        }catch{/* A validação do arquivo continua no envio. */}
      }else{
        const src=publicPhotoSource(path.value.trim());
        if(src&&new URL(src).origin===location.origin)image.src=src;
      }
    }
    file.addEventListener('change',update);
    file.addEventListener('imagecropped',update);
    path.addEventListener('change',update);
    update();
  }
}

function editItem(index){if(!canLeaveCurrentEditor())return;const c=state.collections[state.active];const schema=(c.fields||[]).find(f=>f.widget==='list'&&Array.isArray(f.fields))?.fields||[];const original=index===null?defaultItem(schema):structuredClone(entryList(c)[index]);if(index===null&&collectionScope==='extensao'&&c.name==='projetos')original.tipo='Extensão';if(index===null&&collectionScope==='ensino'&&c.name==='eventos')original.tipo='Workshop';state.editing={index,original};const [kind,...sections]=entryLayout(c);
const title=(index===null?'Cadastrar ':'Editar ')+kind;
const fields=layoutFields(schema,sections,f=>renderField(collectionScope==='ensino'&&c.name==='eventos'&&f.name==='tipo'?{...f,options:TEACHING_EVENT_TYPES,required:true}:collectionScope==='extensao'&&c.name==='projetos'&&f.name==='tipo'?{...f,options:['Extensão'],required:true}:f,original[f.name]));$('#modal-root').innerHTML='<div class="modal-backdrop"><form class="modal" id="entry-form" role="dialog" aria-modal="true" aria-labelledby="gp-entry-name"><div class="modal-head"><h2 id="gp-entry-name">'+esc(title)+'</h2><button type="button" class="small-button" id="close-modal">Fechar</button></div><div class="modal-body">'+contextualEditorHelp(c)+fields+'</div><div class="gp-editor-discard" id="editor-discard" role="group" aria-labelledby="editor-discard-title" hidden><strong id="editor-discard-title">Descartar alterações não salvas?</strong><p>As mudanças neste formulário serão perdidas. O conteúdo publicado e os rascunhos já adicionados à fila não serão alterados.</p><div><button type="button" class="secondary-button" id="editor-continue">Continuar editando</button><button type="button" class="danger-button" id="editor-discard-confirm">Descartar alterações</button></div></div><div class="modal-foot"><span class="eyebrow">RASCUNHO LOCAL · AINDA NÃO PUBLICADO</span><div><button type="button" class="secondary-button" id="cancel-modal">Cancelar</button><button type="submit" class="primary-button" id="save-entry">Adicionar à fila</button></div></div></form></div>';$('#close-modal').onclick=$('#cancel-modal').onclick=()=>closeModal();$('#entry-form').onsubmit=e=>saveEntry(e,schema);const form=$('#entry-form');form.dataset.collection=c.name;editorialTools(form,c);setupEntryImages(form);setupFieldNavigation(form);if(c.name==='parcerias')setupPartnerLocation(form);form.setAttribute('aria-modal',String(window.matchMedia('(max-width:1449px)').matches));form.dataset.dirty='false';form.dataset.initialFingerprint=editorFingerprint(form);form.addEventListener('input',()=>{form.dataset.dirty='true'});form.addEventListener('change',()=>{form.dataset.dirty='true'});$('#editor-continue').onclick=()=>{$('#editor-discard').hidden=true;$('#close-modal').focus({preventScroll:true})};$('#editor-discard-confirm').onclick=()=>{if(form.dataset.saving!=='true')closeModal(true)};document.body.classList.add('editor-open');form.querySelector('input,select,textarea,button')?.focus()}
function setupPartnerLocation(form) {
  const latitude = form.elements.namedItem('latitude');
  const longitude = form.elements.namedItem('longitude');
  if (!latitude || !longitude) return;
  const latitudeField = latitude.closest('.field');
  const longitudeField = longitude.closest('.field');
  const panel = document.createElement('div');
  panel.className = 'field full';
  panel.innerHTML = `<label for="partner-place">Localização no mapa</label>
    <input id="partner-place" type="search" placeholder="Nome da instituição, endereço ou cidade">
    <small>Deixe a busca em branco para usar o nome e a cidade do cadastro.</small>
    <button type="button" class="secondary-button" data-find>Buscar localização</button>
    <div data-results></div>
    <small role="status" data-status></small>
    <small>Busca por Photon · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></small>
    <details><summary>Coordenadas (opcional)</summary></details>`;
  latitudeField.before(panel);
  panel.querySelector('details').append(latitudeField, longitudeField);
  const search = panel.querySelector('input');
  const button = panel.querySelector('[data-find]');
  const status = panel.querySelector('[data-status]');
  const results = panel.querySelector('[data-results]');
  if (latitude.value && longitude.value) status.textContent = 'Esta instituição já tem localização cadastrada.';
  function selectPlace(label, lat, lon) {
    latitude.value = String(lat);
    longitude.value = String(lon);
    latitude.dispatchEvent(new Event('change', { bubbles: true }));
    results.replaceChildren();
    status.textContent = 'Local selecionado: ' + label;
  }
  async function findPlaces() {
    if (button.disabled) return;
    const query = search.value.trim() || ['nome', 'cidade'].map(key => form.elements.namedItem(key)?.value.trim()).filter(Boolean).join(', ');
    results.replaceChildren();
    if (!query) {
      status.textContent = 'Digite o nome da instituição, um endereço ou uma cidade.';
      search.focus();
      return;
    }
    button.disabled = true;
    status.textContent = 'Buscando locais…';
    try {
      const url = new URL('https://photon.komoot.io/api/');
      url.search = new URLSearchParams({ q: query, limit: '5' });
      const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error();
      const { features } = await response.json();
      for (const place of features) {
        if (place.geometry?.type !== 'Point') continue;
        const [lon, lat] = place.geometry.coordinates;
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
        const p = place.properties || {};
        const label = [...new Set([p.name, [p.street, p.housenumber].filter(Boolean).join(' '), p.district, p.city, p.state, p.country].filter(Boolean))].join(', ');
        if (!label) continue;
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.className = 'small-button';
        choice.textContent = label;
        choice.onclick = () => selectPlace(label, lat, lon);
        results.append(choice);
      }
      status.textContent = results.childElementCount ? 'Selecione o local correspondente.' : 'Nenhum local encontrado. Tente o endereço do campus ou o nome da cidade.';
    } catch {
      status.textContent = 'A busca está indisponível. Tente novamente em instantes.';
    } finally {
      button.disabled = false;
    }
  }
  button.onclick = findPlaces;
  search.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      findPlaces();
    }
  });
}
function photoCropFormat(field){
  const collection=state.collections[state.active]?.name;
  return field.name==='foto'?'portrait':collection==='livros'?'book':collection==='videos'?'video':'wide';
}
function publicPhotoSource(path){
  if(!path)return '';
  try{
    const value=/^https?:\/\//i.test(path)?path:'../'+path.replace(/^\/+/,'');
    const url=new URL(value,location.href);
    return ['http:','https:'].includes(url.protocol)?url.href:'';
  }catch{return ''}
}
async function cropInputPhoto(input,index,original,format){
  const crop=window.GPENSCPhotoCrop;
  if(!crop){toast('A ferramenta de recorte não carregou. Atualize a página e tente novamente.',true);return}
  const source=input.files[index]||crop.files(input)[index]||publicPhotoSource(original);
  if(!source){toast('Selecione uma imagem primeiro.',true);input.focus();return}
  try{
    const result=await crop.edit(source,format);
    if(result&&input.isConnected){crop.replace(input,index,result);toast('Recorte aplicado ao formulário.')}
  }catch(error){toast(error.message,true)}
}
function selectedPhotos(input){return window.GPENSCPhotoCrop?.files(input)||[...(input?.files||[])]}
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-photo-crop]');
  if(!button)return;
  const field=button.closest('.field');
  const input=field?.querySelector('input[type=file]');
  if(!input||input.disabled||input.closest('form')?.dataset.saving==='true')return;
  const original=field.querySelector('input[type=text]')?.value??button.dataset.photoSource;
  await cropInputPhoto(input,Number(button.dataset.photoIndex||0),original,button.dataset.photoCrop);
});
document.addEventListener('imagecropped',async event=>{
  const form=event.target.closest('form');
  if(form)form.dataset.dirty='true';
  const row=event.target.closest('[data-gallery-row]');
  if(!row)return;
  row.querySelectorAll('[data-gallery-focus-x],[data-gallery-focus-y]').forEach(control=>control.value='');
  const image=row.querySelector('.gallery-photo-preview img');
  const file=selectedPhotos(event.target)[0];
  try{
    const preview=await window.GPENSCPhotoCrop.readPhoto(file);
    if(image.isConnected&&selectedPhotos(event.target)[0]===file)image.src=preview;
  }catch(error){toast('O recorte foi preparado. Não foi possível atualizar a miniatura.',true)}
});
function renderField(f,value){
  const name=esc(f.name),label=esc(f.label||f.name),full=['text','list','object','markdown'].includes(f.widget)||f.name==='titulo'?' full':'';
  const required=f.required!==false?' required':'',id='entry-'+name;
  let input='';
  if(f.widget==='select'||f.widget==='relation'){
    let options=f.options||[];
    if(f.widget==='relation'){
      const rel=state.collections.find(c=>c.group===f.collection&&c.name===f.file);
      const key=f.value_field?.split('.').pop()||'id',display=f.display_fields?.[0]?.split('.').pop()||'nome';
      options=entryList(rel||{file:''}).map(item=>({label:item[display],value:item[key]}));
    }
    const selected=f.multiple?(Array.isArray(value)?value:String(value||'').split(/[|,;]/).map(x=>x.trim()).filter(Boolean)):[String(value??'')];
    const known=options.map(o=>String(typeof o==='object'?o.value:o));
    selected.filter(v=>v&&!known.includes(String(v))).forEach(v=>options=[...options,{value:v,label:v+' (valor existente)'}]);
    if(f.widget==='relation'&&f.multiple){
      const checked=new Set(selected.map(v=>String(v).trim()));
      const choices=new Map();
      for(const option of options){
        const key=String(option.value??'').trim();
        if(key&&!choices.has(key))choices.set(key,option.label||key);
      }
      const boxes=Array.from(choices,([key,title])=>
        '<label><input type="checkbox" name="'+name+'" value="'+esc(key)+'"'+
        (checked.has(key)?' checked':'')+'><span>'+esc(title)+'</span></label>').join('');
      return '<div class="field full"><fieldset class="relation-options" id="'+id+'"><legend>'+label+
        '</legend><small>'+esc(f.hint||'Marque todas as opções aplicáveis.')+'</small><div>'+
        (boxes||'Nenhuma opção cadastrada.')+'</div></fieldset></div>';
    }
    input='<select id="'+id+'" name="'+name+'"'+required+(f.multiple?' multiple size="6"':'')+'>'+(!f.multiple?'<option value="">Selecione…</option>':'')+options.map(o=>{const v=typeof o==='object'?o.value:o,l=typeof o==='object'?o.label:o;return '<option value="'+esc(v)+'" '+(selected.map(String).includes(String(v))?'selected':'')+'>'+esc(l)+'</option>'}).join('')+'</select>';
  }else if(['text','markdown','list','object'].includes(f.widget)){
    const v=['list','object'].includes(f.widget)?JSON.stringify(value??(f.widget==='list'?[]:{}),null,2):value??'';
    input='<textarea id="'+id+'" name="'+name+'"'+required+'>'+esc(v)+'</textarea>';
  }else if(f.widget==='boolean'){
    input='<select id="'+id+'" name="'+name+'"><option value="false" '+(!value?'selected':'')+'>Não</option><option value="true" '+(value?'selected':'')+'>Sim</option></select>';
  }else if(f.widget==='image'||f.widget==='file'){
    input='<input id="'+id+'" type="text" name="'+name+'" value="'+esc(value||'')+'" placeholder="Caminho ou URL do arquivo"><input type="file" aria-label="Enviar '+label+'" data-upload-for="'+name+'"'+(f.widget==='image'?' accept="image/*"':'')+'>'+(f.widget==='image'?'<button type="button" class="small-button photo-crop-action" data-photo-crop="'+photoCropFormat(f)+'">Recortar foto</button>':'');
  }else{
    const type=['date','datetime'].includes(f.widget)?'date':f.widget==='number'?'number':'text';
    input='<input id="'+id+'" type="'+type+'" name="'+name+'" value="'+esc(value??'')+'"'+required+'>';
  }
  return '<div class="field'+full+'"><label for="'+id+'">'+label+(f.required!==false?' *':'')+'</label>'+input+(f.hint?'<small>'+esc(f.hint)+'</small>':'')+'</div>';
}
async function saveEntry(event,schema){event.preventDefault();const form=event.currentTarget;if(form.dataset.saving)return;const item={...state.editing.original};
const values=new FormData(form);
for(const f of schema){
  if(f.widget==='relation'&&f.multiple){
    item[f.name]=values.getAll(f.name);
    continue;
  }
  const el=form.elements.namedItem(f.name);if(!el)continue;let value=f.multiple?[...el.selectedOptions].map(o=>o.value):el.value;if(Array.isArray(f.pattern)&&value&&!new RegExp(f.pattern[0]).test(String(value))){toast(f.pattern[1]||'Confira '+f.label,true);el.focus();return}if(f.widget==='number'&&value!=='')value=Number(value);if(f.widget==='boolean')value=value==='true';if(['list','object'].includes(f.widget)){try{value=JSON.parse(value);if(f.widget==='list'?!Array.isArray(value):!value||typeof value!=='object'||Array.isArray(value))throw new Error('Tipo inválido')}catch(e){toast('O campo '+(f.label||f.name)+' precisa conter JSON válido.',true);return}}if((f.widget==='image'||f.widget==='file')&&f.required!==false&&!value&&!selectedPhotos(form.querySelector('[data-upload-for="'+f.name+'"]')).length){toast('Selecione um arquivo ou preencha '+f.label+'.',true);el.focus();return}if(value!==''||f.required||Object.prototype.hasOwnProperty.call(item,f.name))item[f.name]=value}const seen=new Map(),collection=state.collections[state.active];
 entryList(collection).forEach((r,i)=>{if(r&&i!==state.editing.index)reviewIssues(collection,r,seen,i)});
 if(collection.name==='noticias'&&!item.rota){
   Object.assign(item,newsRoutes(state.editing.index===null?null:state.editing.original));
 }
 const alerts=reviewIssues(collection,item,seen,-1).filter(a=>/duplicata|Lattes|DOI/.test(a));
 if(alerts.length&&!confirm(alerts.join('\n')+'\nContinuar mesmo assim?'))return;
 form.dataset.saving='true';const saveButton=form.querySelector('[type=submit]');saveButton.disabled=true;saveButton.textContent='Preparando…';const unlock=()=>{delete form.dataset.saving;saveButton.disabled=false;saveButton.textContent='Adicionar à fila'};const uploads=form.querySelectorAll('[data-upload-for]');for(const input of uploads){const file=selectedPhotos(input)[0];if(!file)continue;try{const path=await uploadImage(file);item[input.dataset.uploadFor]=path}catch(e){unlock();toast(e.message,true);return}}const c=state.collections[state.active];const list=entryList(c).slice();if(state.editing.index===null)list.push(item);else list[state.editing.index]=item;try{await saveCollection(c,{...state.contents[c.file],[listKey(c)]:list});closeModal(true);openCollection(state.active);renderNav();toast('Registro adicionado à fila de revisão.')}catch(error){unlock();toast(error.message,true)}}

function normalizeHeader(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
function excelCell(value){if(value instanceof Date&&!isNaN(value))return value.toISOString().slice(0,10);return value??''}
const EXCEL_KEYS={
  equipe:['nome'],linhas:['id'],projetos:['id'],noticias:['data','titulo'],eventos:['data','titulo'],
  publicacoes:['ano','titulo','autores'],livros:['ano','titulo'],defesas:['data','autor','titulo'],
  videos:['url'],parcerias:['sigla'],linha_tempo:['ano','titulo'],
  galeria_home:['arquivo'],noar:['titulo','programa'],materiais:['titulo'],
  impactos:['titulo'],planejamento:['titulo','data']
};
const EXCEL_OPTIONAL_KEYS={publicacoes:['autores'],noar:['programa'],planejamento:['data']};
function excelIdentity(c,item){
  const keys=EXCEL_KEYS[c.name]||[];
  const optional=EXCEL_OPTIONAL_KEYS[c.name]||[];
  const values=keys.map(k=>String(item[k]??'').trim().normalize('NFC').toLocaleLowerCase('pt-BR'));
  if(!keys.length||keys.some((k,i)=>!optional.includes(k)&&!values[i]))return '';
  return JSON.stringify(values);
}
function excelSame(a,b){return JSON.stringify(a??'')===JSON.stringify(b??'')||((typeof a==='string'||typeof a==='number')&&(typeof b==='string'||typeof b==='number')&&String(a)===String(b))}
function excelBlank(v){return v===undefined||v===null||v===''}
function exportExcel(c,fields){
  if(!window.XLSX){toast('A biblioteca de planilhas ainda não carregou. Atualize a página.',true);return}
  const rows=entryList(c).filter(item=>inCollectionScope(item,collectionScope)).map(item=>Object.fromEntries(fields.map(f=>[f.label||f.name,((f.multiple||['list','object'].includes(f.widget))&&item[f.name]!=null)?JSON.stringify(item[f.name]):(item[f.name]??'')])));
  const headers=fields.map(f=>f.label||f.name);
  const ws=XLSX.utils.json_to_sheet(rows,{header:headers});
  ws['!cols']=headers.map(label=>({wch:Math.min(38,Math.max(16,label.length+2))}));
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Registros');
  const notes=[['Como importar com segurança'],['Atualizar e adicionar é o modo padrão.'],['Identificação: '+(EXCEL_KEYS[c.name]||[]).map(k=>fields.find(f=>f.name===k)?.label||k).join(' + ')],['Não altere os campos de identificação. Se precisar renomear um registro existente, use o editor do painel.'],['Células vazias não apagam dados existentes. Para limpar um campo, use o editor do painel.'],['Campos de lista podem usar JSON; para limpar uma lista, use [].'],['Revise e publique as alterações pelo painel.']];
  const instructions=XLSX.utils.aoa_to_sheet(notes);instructions['!cols']=[{wch:105}];XLSX.utils.book_append_sheet(wb,instructions,'Instruções');
  XLSX.writeFile(wb,'GPENSC-'+c.name+(collectionScope?'-'+collectionScope:'')+'.xlsx');toast('Planilha exportada.');
}
function excelParse(c,fields,rows,scope){
  const issues=[],patches=[];
  const headers=Object.keys(rows[0]||{});
  const mapping={};
  for(const f of fields){
    const candidates=[normalizeHeader(f.name),normalizeHeader(f.label||f.name)];
    const matches=headers.filter(h=>candidates.includes(normalizeHeader(h)));
    if(matches.length>1)issues.push('Colunas repetidas para '+(f.label||f.name)+'.');
    mapping[f.name]=matches[0]||null;
  }
  const keys=EXCEL_KEYS[c.name]||[];
  if(!keys.length)issues.push('Esta coleção não possui uma chave de identificação segura.');
  for(const k of keys)if(!mapping[k]&&!(EXCEL_OPTIONAL_KEYS[c.name]||[]).includes(k))issues.push('Falta a coluna de identificação: '+(fields.find(f=>f.name===k)?.label||k)+'.');
  rows.forEach((row,i)=>{
    const line=i+2,patch={};
    for(const f of fields){
      const h=mapping[f.name];if(!h)continue;
      let v=excelCell(row[h]);if(typeof v==='string')v=v.trim();
      if(excelBlank(v))continue; // Preserve blanks and unmapped fields when updating.
      try{
        if(['date','datetime'].includes(f.widget)&&typeof v==='number'){
          const d=XLSX.SSF.parse_date_code(v);if(!d)throw Error('data inválida');
          v=[d.y,String(d.m).padStart(2,'0'),String(d.d).padStart(2,'0')].join('-');
        }else if(f.multiple||['list','object'].includes(f.widget)){
          if(typeof v==='string'){
            if(f.multiple&&!v.startsWith('[')&&!v.startsWith('"'))v=v.split(/[|,;]/).map(x=>x.trim()).filter(Boolean);
            else v=JSON.parse(v);
          }
          if(f.multiple&&typeof v==='string')v=v.split(/[|,;]/).map(x=>x.trim()).filter(Boolean);
          if((f.multiple||f.widget==='list')?!Array.isArray(v):!v||typeof v!=='object'||Array.isArray(v))throw Error('lista ou objeto inválido');
        }else if(f.widget==='boolean'){
          const b=normalizeHeader(v);
          if(!['true','false','sim','nao','1','0'].includes(b))throw Error('use Sim/Não ou TRUE/FALSE');
          v=['true','sim','1'].includes(b);
        }else if(f.widget==='number'){
          v=Number(String(v).replace(',','.'));if(!Number.isFinite(v))throw Error('número inválido');
          if((f.min!=null&&v<f.min)||(f.max!=null&&v>f.max))throw Error('valor fora do intervalo permitido');
        }else v=String(v);
        if(Array.isArray(f.pattern)&&f.pattern[0]&&!new RegExp(f.pattern[0]).test(String(v)))throw Error(f.pattern[1]||'formato inválido');
        if(f.widget==='select'&&f.options?.length&&!f.options.some(o=>String(typeof o==='object'?o.value:o)===String(v)))throw Error('opção não reconhecida');
        patch[f.name]=v;
      }catch(error){issues.push('Linha '+line+' · '+(f.label||f.name)+': '+error.message+'.')}
    }
    if(!Object.keys(patch).length)return;
    if(scope==='extensao'&&excelBlank(patch.tipo))patch.tipo='Extensão';
    if(scope&&patch.tipo&&!inCollectionScope(patch,scope))issues.push('Linha '+line+': tipo fora da seção selecionada.');
    if(!excelIdentity(c,patch))issues.push('Linha '+line+': preencha os campos de identificação.');
    patches.push({patch,line});
  });
  return {patches,issues,mapping};
}
function excelPlan(c,fields,current,parsed,mode,scope){
  const issues=[...parsed.issues],changes=[],seen=new Set(),index=new Map();
  const counts={add:0,update:0,skip:0,remove:0};
  const next=current.slice();
  current.forEach((item,i)=>{const key=excelIdentity(c,item);if(key){if(!index.has(key))index.set(key,[]);index.get(key).push(i)}});
  const retained=new Set();
  const keyFields=EXCEL_KEYS[c.name]||[];
  for(const {patch,line} of parsed.patches){
    const key=excelIdentity(c,patch);if(!key)continue;
    if(seen.has(key)){issues.push('Linha '+line+': identificação repetida na planilha.');continue}
    seen.add(key);
    const hits=index.get(key)||[];
    if(hits.length>1){issues.push('Linha '+line+': há mais de um registro com essa identificação no painel. Resolva a duplicidade antes de importar.');continue}
    const old=hits.length?current[hits[0]]:null;
    if(old&&scope&&!inCollectionScope(old,scope)){issues.push('Linha '+line+': o registro pertence a outra seção.');continue}
    if(old&&mode==='add'){counts.skip++;changes.push({kind:'Ignorado',name:titleOf(old),fields:[]});retained.add(hits[0]);continue}
    if(old){
      retained.add(hits[0]);
      const updated={...old},changed=[];
      for(const [k,v] of Object.entries(patch)){
        if(keyFields.includes(k))continue; // identity fields remain stable.
        if(!excelSame(old[k],v)){updated[k]=v;changed.push(fields.find(f=>f.name===k)?.label||k)}
      }
      if(scope&&!inCollectionScope(updated,scope)){issues.push('Linha '+line+': tipo fora da seção selecionada.');continue}
      next[hits[0]]=updated;
      if(changed.length){counts.update++;changes.push({kind:'Atualizado',name:titleOf(old),fields:changed})}
      else{counts.skip++;changes.push({kind:'Sem alteração',name:titleOf(old),fields:[]})}
    }else{
      const item={};
      for(const f of fields)if(f.default!==undefined)item[f.name]=structuredClone(f.default);
      Object.assign(item,patch);
      for(const f of fields)if(f.required!==false&&(excelBlank(item[f.name])||(Array.isArray(item[f.name])&&!item[f.name].length)))issues.push('Linha '+line+': falta preencher '+(f.label||f.name)+' para um novo registro.');
      if(scope&&!inCollectionScope(item,scope))issues.push('Linha '+line+': selecione um tipo válido para esta seção.');
      if(c.name==='projetos'&&current.some(p=>String(p.titulo||'').trim().toLocaleLowerCase('pt-BR')===String(item.titulo||'').trim().toLocaleLowerCase('pt-BR')))issues.push('Linha '+line+': título de projeto já cadastrado com outro ID. Corrija o ID na planilha.');
      next.push(item);counts.add++;changes.push({kind:'Adicionado',name:titleOf(item),fields:[]});
    }
  }
  let result=next;
  if(mode==='replace'){
    if(scope||['linhas','projetos'].includes(c.name))issues.push('Substituição total indisponível nesta coleção ou vista, para preservar vínculos e registros de outras áreas.');
    if(!parsed.patches.length)issues.push('Não é permitido substituir por uma planilha vazia.');
    result=next.filter((item,i)=>i>=current.length||retained.has(i));
    current.forEach((item,i)=>{if(!retained.has(i)){counts.remove++;changes.push({kind:'Excluído',name:titleOf(item),fields:[]})}});
  }
  if(c.name==='projetos'){
    const titles=new Set();
    for(const item of result){const key=String(item.titulo||'').trim().toLocaleLowerCase('pt-BR');if(!key)continue;if(titles.has(key))issues.push('Há projetos com títulos repetidos na lista resultante: '+item.titulo+'.');titles.add(key)}
  }
  return {result,issues,counts,changes};
}
function openExcelImport(c,fields){
  if(!canLeaveCurrentEditor())return;
  if(!window.XLSX){toast('A biblioteca de planilhas ainda não carregou. Atualize a página.',true);return}
  const scope=collectionScope,allowReplace=!scope&&!['linhas','projetos'].includes(c.name);
  const keys=(EXCEL_KEYS[c.name]||[]).map(k=>fields.find(f=>f.name===k)?.label||k).join(' + ');
  $('#modal-root').innerHTML='<div class="modal-backdrop"><section class="modal excel-modal" role="dialog" aria-modal="true" aria-label="Importar planilha Excel"><div class="modal-head"><div><span class="eyebrow">IMPORTAÇÃO EM LOTE</span><h2>Importar planilha Excel</h2></div><button type="button" class="small-button" id="close-excel">Fechar</button></div><div class="modal-body excel-body"><div class="excel-intro"><strong>Atualize os registros sem duplicar.</strong><p>Use a planilha exportada ou um arquivo .xlsx, .xls ou .csv. Identificação: <strong>'+esc(keys||'indisponível')+'</strong>. Não altere esses campos para atualizar um registro existente. Células vazias preservam os dados atuais. Para limpar um campo ou renomear uma identificação, use o editor individual.</p></div><div class="field full"><label for="excel-mode">Modo de importação</label><select id="excel-mode"><option value="upsert">Atualizar e adicionar (recomendado)</option><option value="add">Somente adicionar novos</option>'+(allowReplace?'<option value="replace">Substituir a coleção inteira</option>':'')+'</select><small id="excel-mode-hint"></small></div><div class="field full"><label for="excel-file">Selecionar planilha</label><input id="excel-file" type="file" accept=".xlsx,.xls,.csv"></div><div id="excel-preview" class="excel-preview" aria-live="polite"><p>Selecione um arquivo para conferir a prévia.</p></div></div><div class="modal-foot"><span class="eyebrow">RASCUNHO LOCAL · REVISE ANTES DE PUBLICAR</span><div><button type="button" class="secondary-button" id="cancel-excel">Cancelar</button><button type="button" class="primary-button" id="confirm-excel" disabled>Adicionar à fila</button></div></div></section></div>';
  $('#close-excel').onclick=$('#cancel-excel').onclick=()=>closeModal();
  const fileInput=$('#excel-file'),modeInput=$('#excel-mode'),button=$('#confirm-excel'),preview=$('#excel-preview');
  let parsed=null,plan=null,snapshot='';
  function render(){
    const mode=modeInput.value;
    $('#excel-mode-hint').textContent=mode==='replace'?'Atenção: registros ausentes da planilha serão excluídos. Exige confirmação.':mode==='add'?'Registros já cadastrados são ignorados.':'Atualiza os campos preenchidos e acrescenta os novos, sem excluir registros.';
    button.disabled=true;plan=null;
    if(!parsed)return;
    const current=entryList(c);snapshot=JSON.stringify(current);
    plan=excelPlan(c,fields,current,parsed,mode,scope);
    const n=plan.counts;
    const changed=n.add+n.update+n.remove;
    const examples=plan.changes.filter(x=>x.kind!=='Sem alteração'&&x.kind!=='Ignorado');
    preview.innerHTML='<div class="excel-summary"><strong>'+parsed.patches.length+' linhas encontradas</strong><span>'+n.add+' novos · '+n.update+' atualizados · '+n.skip+' ignorados/sem alteração · '+n.remove+' excluídos</span></div>'+
      (plan.issues.length?'<div class="excel-errors"><strong>Corrija antes de importar:</strong><ul>'+plan.issues.slice(0,16).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+(plan.issues.length>16?'<small>e mais '+(plan.issues.length-16)+' ocorrência(s).</small>':'')+'</div>':'<p class="excel-ready">'+(changed?'Prévia validada. Nenhuma mudança será publicada automaticamente.':'Nenhuma alteração necessária.')+'</p>')+
      (examples.length?'<details open><summary>Conferir mudanças ('+examples.length+')</summary><ul>'+examples.slice(0,60).map(x=>'<li><strong>'+esc(x.kind)+':</strong> '+esc(x.name)+(x.fields.length?' · '+esc(x.fields.join(', ')):'')+'</li>').join('')+'</ul>'+(examples.length>60?'<small>Mais '+(examples.length-60)+' alterações serão incluídas na fila.</small>':'')+'</details>':'');
    button.disabled=!!plan.issues.length||!changed;
  }
  modeInput.onchange=render;render();
  fileInput.onchange=async()=>{
    parsed=null;plan=null;button.disabled=true;preview.textContent='Lendo planilha…';
    const file=fileInput.files?.[0];if(!file){preview.textContent='Selecione um arquivo.';return}
    try{
      const data=await file.arrayBuffer();if(!fileInput.isConnected||fileInput.files?.[0]!==file)return;
      const csv=/\.csv$/i.test(file.name);
      let input=data;
      if(csv){
        try{input=new TextDecoder('utf-8',{fatal:true}).decode(data)}
        catch{input=new TextDecoder('windows-1252').decode(data)}
      }
      const wb=XLSX.read(input,{type:csv?'string':'array',cellDates:true,raw:csv});
      const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:true});
      if(!rows.length)throw Error('A planilha está vazia ou não possui cabeçalho.');
      parsed=excelParse(c,fields,rows,scope);render();
    }catch(error){if(!fileInput.isConnected||fileInput.files?.[0]!==file)return;preview.innerHTML='<div class="excel-errors">'+esc(error.message)+'</div>';parsed=null;plan=null}
  };
  button.onclick=async()=>{
    if(!plan||button.disabled||plan.issues.length)return;
    if(JSON.stringify(entryList(c))!==snapshot){render();toast('Os registros mudaram. Confira a nova prévia.',true);return}
    if(modeInput.value==='replace'&&!confirm('Substituir toda a coleção? '+plan.counts.remove+' registro(s) serão excluídos da fila de conteúdo. Confirme somente se a planilha estiver completa.'))return;
    const selected=plan;button.disabled=true;button.textContent='Preparando…';fileInput.disabled=true;modeInput.disabled=true;
    const modal=button.closest('.modal');modal.dataset.saving='true';
    try{
      await saveCollection(c,{...state.contents[c.file],[listKey(c)]:selected.result});
      closeModal(true);openCollection(state.active);renderNav();
      toast(selected.counts.add+' novos, '+selected.counts.update+' atualizados e '+selected.counts.remove+' excluídos na fila de revisão.');
    }catch(error){delete modal.dataset.saving;fileInput.disabled=false;modeInput.disabled=false;button.textContent='Adicionar à fila';render();toast(error.message,true)}
  };
}
// Preserve o endereço publicado na primeira edição de um registro antigo.
function newsRoutes(previous){
  if(!previous)return {rota:'noticia-'+crypto.randomUUID()};
  if(previous.rota)return {rota:previous.rota,...(previous.rota_anterior?{rota_anterior:previous.rota_anterior}:{})};
  const archived=String(previous.imagem||'').match(/^\/?img\/instagram-acervo\/([A-Za-z0-9_-]+)\.webp$/);
  if(archived)return {rota:'registro-'+archived[1]};
  const ascii=String(previous.titulo||'').normalize('NFKD').replace(/[^\x00-\x7F]/g,'');
  const slug=value=>'noticia-'+(value.replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,160)||'noticia');
  return {rota:slug(ascii.toLowerCase()),rota_anterior:slug(ascii)};
}
async function saveCollection(c,content){
 if(c.name==='noticias'&&Array.isArray(content.itens)){
   const existing=new Map(entryList(c).map(x=>[excelIdentity(c,x),x]));
   const used=new Set();
   content={...content,itens:content.itens.map(item=>{
     const old=existing.get(excelIdentity(c,item));
     const routes=newsRoutes(item.rota?item:old);
     if(used.has(routes.rota))throw new Error('Dois registros têm o mesmo endereço de notícia. Confira as duplicatas antes de publicar.');
     used.add(routes.rota);
     if(!item.rota&&old&&old.imagem===item.imagem&&old.titulo===item.titulo)return item;
     return {...item,...routes};
   })};
 }
 if(!isConfigCollection(c)&&Array.isArray(content.itens)){
  const before=new Set(entryList(c).map(x=>JSON.stringify(x)));
  const now=new Date().toISOString();
  content={...content,itens:content.itens.map(x=>before.has(JSON.stringify(x))?x:{...x,atualizado_em:now})};
 }
 return batch.stage(c,content)
}
async function uploadImage(file,folder=null){
  file=await compressPhoto(file);
  if(!folder)return batch.stageMedia(file);
  if(!['img/galeria','img/galeria-home'].includes(folder))throw new Error('Pasta de galeria inválida.');
  const safe=file.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]/g,'-');
  const path=folder+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'-'+safe;
  return batch.stageMedia(file,path);
}
async function deleteItem(index){if(!canLeaveCurrentEditor())return;if(!confirm('Mover esta exclusão para a fila? O site não mudará até você publicar.'))return;const c=state.collections[state.active];const items=entryList(c).slice();items.splice(index,1);try{await saveCollection(c,{...state.contents[c.file],[listKey(c)]:items});openCollection(state.active);renderNav();toast('Exclusão adicionada à fila de revisão.')}catch(e){toast(e.message,true)}}
function editorFingerprint(form){
  return JSON.stringify(Array.from(form.elements||[]).filter(el=>el.name&&!['button','submit','reset'].includes(el.type)).map(el=>[
    el.name,el.type,el.type==='file'?Array.from(el.files||[]).map(file=>[file.name,file.size,file.lastModified]):
      el.type==='checkbox'||el.type==='radio'?el.checked:el.multiple?Array.from(el.selectedOptions||[]).map(option=>option.value):el.value
  ]));
}
function editorHasChanges(form){
  return !!form&&(form.dataset.dirty==='true'||(typeof form.dataset.initialFingerprint==='string'&&editorFingerprint(form)!==form.dataset.initialFingerprint));
}
function closeModal(force=false){
  const form=$('#entry-form');
  const modal=$('#modal-root .modal');
  if(!force&&modal?.dataset.saving==='true'){toast('A importação ainda está sendo gravada.',true);return false;}
  if(!force&&form?.dataset.saving==='true')return false;
  if(!force&&editorHasChanges(form)){
    const warning=$('#editor-discard');
    if(warning){warning.hidden=false;$('#editor-continue')?.focus({preventScroll:true});return false}
    if(!confirm('Existem alterações não salvas. Deseja descartá-las?'))return false;
  }
  $('#modal-root').innerHTML='';
  document.body.classList.remove('editor-open');
  $('#new-item')?.focus();
  return true;
}
function canLeaveCurrentEditor(){
  if(refreshingData){toast('Aguarde a atualização dos dados antes de abrir outro conteúdo.',true);return false;}
  if(batch.isPublishing()){toast('Aguarde o envio das alterações.',true);return false;}
  if($('#entry-form'))return closeModal();
  if($('#modal-root .excel-modal'))return closeModal();
  const form=$('#config-form')||$('#gallery-form');
  if(form?.dataset.saving==='true'){toast('O salvamento ainda está em andamento.',true);return false;}
  if(form?.dataset.dirty==='true'&&!confirm('Existem alterações não salvas. Deseja descartá-las?'))return false;
  return true;
}
window.addEventListener('beforeunload',event=>{
  const form=$('#entry-form')||$('#config-form')||$('#gallery-form');
  if(batch?.isPublishing()||editorHasChanges(form)){event.preventDefault();event.returnValue='';}
});
$('#login-button').addEventListener('click',login);
$('#pending-trigger').addEventListener('click',openPendingReview);
$('#token-login-button').addEventListener('click',loginWithCode);
$('#login-code-toggle')?.addEventListener('click',()=>showAccessCode($('#access-code').type==='password'));
$('#access-code').addEventListener('input',()=>{$('#access-code').removeAttribute('aria-invalid')});
$('#retry-loading')?.addEventListener('click',()=>initialize());
$('#access-code').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();loginWithCode()}});
const mobileLayout=matchMedia('(max-width:900px), (hover:none) and (pointer:coarse) and (max-width:1100px)');
let mobileMenuInvoker=null;
const desktopToggle=$('#gp-sidebar-toggle');
function setSidebar(collapsed){
  $('#workspace').classList.toggle('gp-wide',collapsed);
  desktopToggle.setAttribute('aria-expanded',String(!collapsed));
  desktopToggle.title=collapsed?'Mostrar menu lateral':'Recolher menu lateral';
  desktopToggle.setAttribute('aria-label',desktopToggle.title);
}
desktopToggle.onclick=()=>setSidebar(!$('#workspace').classList.contains('gp-wide'));
mobileLayout.addEventListener('change',()=>setSidebar(false));
let lastScreen='';
function updateMobileTabs(){
  const screen=[state.view,state.active,collectionScope,state.view==='maintenance'?state.maintenanceMode:''].join(':');
  if(lastScreen!==screen){
    lastScreen=screen;
    window.scrollTo({top:0,behavior:'instant'});
  }
  const menuOpen=$('.sidebar').classList.contains('mobile-open');
  $('#mobile-sections').setAttribute('aria-expanded',String(menuOpen));
  for(const [id,current] of [['#mobile-home',state.view==='summary'],['#mobile-review',state.view==='review']]){
    const button=$(id);if(!button)continue;
    button.classList.toggle('active',current);
    if(current)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
}
function closeMobileMenu(){
  const side=$('.sidebar');
  if(!side.classList.contains('mobile-open'))return;
  const restoreFocus=side.contains(document.activeElement)||document.activeElement===document.body;
  setFavoriteEditing(false);
  side.classList.remove('mobile-open');
  document.body.classList.remove('mobile-menu-open');
  $('.main-area').inert=false;
  $('#page-content').inert=false;
  const filter=$('#mobile-collection-search');if(filter){filter.value='';filter.dispatchEvent(new Event('input'))}
  updateMobileTabs();
  if(restoreFocus&&mobileLayout.matches)(mobileMenuInvoker||$('#mobile-sections')).focus({preventScroll:true});
  mobileMenuInvoker=null;
}
$('.brand').addEventListener('click',event=>{event.preventDefault();renderHome()});
$('#mobile-menu-close').addEventListener('click',closeMobileMenu);
$('#mobile-collection-search').addEventListener('input',event=>{
  const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const term=normalize(event.target.value.trim()),nav=$('#collection-nav');
  nav.querySelectorAll('.gp-nav-row').forEach(row=>{const parent=row.closest('.gp-nav-group');const heading=parent?.querySelector('[data-nav-group]')?.textContent||'';row.hidden=!!term&&!normalize(row.querySelector('[data-index]')?.textContent+' '+heading).includes(term)});
  nav.querySelectorAll('.gp-nav-group').forEach(section=>{
    const b=section.querySelector('[data-nav-group]'),children=section.querySelector('.gp-nav-children');
    section.hidden=!!term&&![...children.querySelectorAll('.gp-nav-row')].some(row=>!row.hidden);
    const active=!!children.querySelector('.active'),open=!!term||active||navigationPrefs().expanded.includes(b.dataset.navGroup);
    children.hidden=!open;b.setAttribute('aria-expanded',String(open));
  });
  nav.querySelectorAll('.summary-nav-item').forEach(b=>b.hidden=!!term&&!normalize(b.textContent).includes(term));
  nav.querySelectorAll('.gp-nav-caption').forEach(el=>el.hidden=!!term);
  // A busca do menu inclui destinos que normalmente ficam dentro de outra aba.
  let results=nav.querySelector('.gp-nav-results');
  if(!results){
    results=document.createElement('div');
    results.className='gp-nav-results';
    nav.append(results);
  }
  results.replaceChildren();
  results.hidden=!term;
  if(!term)return;
  const matches=label=>normalize(label).includes(term);
  const add=(label,open)=>{
    const button=document.createElement('button');
    button.type='button';button.className='gp-nav-link';button.textContent=label;
    button.onclick=open;results.append(button);
  };
  state.collections.forEach((c,index)=>{
    if(isConfigCollection(c)&&matches(c.label))add(c.label,()=>openCollection(index,''));
    if(c.name==='planejamento'&&matches('Planejamento semestral'))add('Planejamento semestral',()=>openCollection(index,''));
  });
  for(const [tab,label] of Object.entries({
    quality:'Qualidade dos dados',calendar:'Calendário editorial',links:'Links externos',
    recordhistory:'Histórico por registro',search:'Busca global',deploy:'Publicações do site',
    history:'Histórico e versões',backup:'Backup',access:'Acessos GitHub'
  }))if(matches(label))add(label,()=>openMaintenance(tab));
  if(!results.childElementCount&&!nav.querySelector('.gp-nav-row:not([hidden]),.summary-nav-item:not([hidden])')){
    const empty=document.createElement('p');
    empty.setAttribute('role','status');
    empty.textContent='Nenhuma seção encontrada.';
    results.append(empty);
    add('Buscar nos registros',launchGlobalSearch);
  }
  nav.scrollTop=0;
});
function launchGlobalSearch(){const q=$('#mobile-collection-search').value.trim();openMaintenance('search',q)}
$('#mobile-collection-search').addEventListener('keydown',event=>{
  if(event.key==='Escape'&&event.target.value){
    event.preventDefault();event.stopPropagation();event.target.value='';event.target.dispatchEvent(new Event('input'));
  }else if(event.key==='Enter'){
    event.preventDefault();
    const matches=[...document.querySelectorAll('#collection-nav :is([data-index],.summary-nav-item,.gp-nav-results button)')].filter(b=>b.getClientRects().length);
    if(event.target.value.trim()&&matches.length===1)matches[0].click();else launchGlobalSearch();
  }
});
$('#nav-global-search')?.addEventListener('click',launchGlobalSearch);
$('.gp-header-search').onsubmit=event=>{
  event.preventDefault();
  const input=$('#gp-find-text');
  openMaintenance('search',input.value.trim());
  if(state.view==='maintenance')input.value='';
};
$('#top-global-search')?.addEventListener('click',()=>openMaintenance('search'));
function toggleMobileMenu(event){
  const side=$('.sidebar');
  if(side.classList.contains('mobile-open')){closeMobileMenu();return}
  if(!mobileLayout.matches)return;
  mobileMenuInvoker=event?.currentTarget||$('#mobile-sections');
  side.classList.add('mobile-open');
  document.body.classList.add('mobile-menu-open');
  $('.main-area').inert=true;
  $('#mobile-menu-close').focus({preventScroll:true});
  updateMobileTabs();
}
$('#mobile-sections').addEventListener('click',toggleMobileMenu);
$('#mobile-home').addEventListener('click',()=>{if(renderHome()!==false)window.scrollTo(0,0)});
$('#mobile-review').addEventListener('click',()=>{if(openPendingReview()!==false)window.scrollTo(0,0)});
mobileLayout.addEventListener?.('change',event=>{if(!event.matches)closeMobileMenu();updateMobileTabs()});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('.photo-crop-dialog[open]'))closeMobileMenu()});
$('#logout-button').addEventListener('click',async()=>{
  if(!canLeaveCurrentEditor())return;
  if(state.authMode==='access-code'&&batch.count()){
    if(!confirm('Ainda há rascunhos nesta sessão por código. Descartar os rascunhos e sair?'))return;
    try{await batch.clearAll()}catch(error){toast(error.message,true);return}
  }
  sessionStorage.removeItem(CODE_DRAFT_SESSION);
  sessionStorage.removeItem('gpen_admin_token');
  sessionStorage.removeItem('gpen_admin_auth_mode');
  sessionStorage.setItem('gpen_admin_signed_out','1');
  location.reload();
});
if(sessionStorage.getItem('gpen_admin_signed_out')){
  sessionStorage.removeItem('gpen_admin_signed_out');
  setLoginStatus('Sessão encerrada.');
}

// Keep full-screen editors inside the visible area when the mobile keyboard opens.
function updateVisibleViewport(){
  const viewport=window.visualViewport;
  document.documentElement.style.setProperty('--admin-visible-height',(viewport?viewport.height:window.innerHeight)+'px');
  document.documentElement.style.setProperty('--admin-visible-top',(viewport?viewport.offsetTop:0)+'px');
}
updateVisibleViewport();
window.visualViewport?.addEventListener('resize',updateVisibleViewport);
window.visualViewport?.addEventListener('scroll',updateVisibleViewport);
window.addEventListener('resize',()=>{
  updateVisibleViewport();
  if(!mobileLayout.matches&&document.body.classList.contains('mobile-menu-open'))closeMobileMenu();
});
if(state.token)initialize();
})();