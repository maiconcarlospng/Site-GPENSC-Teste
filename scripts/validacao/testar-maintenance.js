const assert=require('node:assert/strict');
global.window={};require('../../admin/maintenance.js');
const {quality,searchRecords,validateVersion}=window.GPENSCMaintenance;
const collections=[{name:'equipe',file:'data/equipe.yml',label:'Equipe',fields:[{name:'itens',widget:'list',fields:[{name:'nome'},{name:'categoria'},{name:'lattes'},{name:'situacao_vinculo'}]}]},{name:'linhas',file:'data/linhas.yml',fields:[]}];
const contents={'data/equipe.yml':{itens:[{nome:'Joana',categoria:'Pesquisadores',linhas_ids:['X']},{nome:'Maria',situacao_vinculo:'Egresso'}]},'data/linhas.yml':{itens:[{id:'L1'}]}};
const result=quality(collections,contents,new Date('2026-11-27'));
assert.equal(result.filter(x=>x.type==='Lattes').length,2);
assert.equal(result.filter(x=>x.type==='Foto').length,1);
assert.equal(result.filter(x=>x.type==='Vínculo').length,1);
assert.equal(searchRecords(collections,contents,'JOANA').length,1);
assert.equal(searchRecords(collections,contents,'').length,0);
assert.equal(validateVersion(collections[0],{itens:[{nome:'Joana'}]}),true);
assert.throws(()=>validateVersion(collections[0],{itens:[{nome:'Joana',campo_obsoleto:true}]}));
assert.throws(()=>validateVersion(collections[0],{itens:'inválido'}));
assert.throws(()=>validateVersion(collections[0],{desconhecido:true}));
console.log('Central de manutenção: verificações aprovadas.');
const {githubLogin,canManageGitHub}=window.GPENSCMaintenance;
assert.equal(githubLogin('@pessoa-ufop'),'pessoa-ufop');
for(const name of ['../foo','a--b','a-','-a','a/b','a b',''])assert.equal(githubLogin(name),'');
const repository={owner:{login:'owner',type:'User'},permissions:{admin:true}};
assert.equal(canManageGitHub(repository,{login:'OWNER'},'github'),true);
assert.equal(canManageGitHub(repository,{login:'editor'},'github'),false);
assert.equal(canManageGitHub(repository,{login:'owner'},'access-code'),false);
assert.equal(canManageGitHub({...repository,permissions:{push:true}},{login:'owner'},'github'),false);
console.log('Acessos GitHub: verificações aprovadas.');

const {commitAuthor,authorMarkup}=window.GPENSCMaintenance;
const person=commitAuthor({author:{login:'pessoa-ufop',avatar_url:'https://avatars.githubusercontent.com/u/123?v=4'},commit:{author:{name:'Nome'}}});
assert.equal(person.name,'pessoa-ufop');assert.equal(person.profile,'https://github.com/pessoa-ufop');assert.equal(person.avatar,'https://avatars.githubusercontent.com/u/123?v=4');
assert.equal(commitAuthor({commit:{author:{name:'Autor sem conta vinculada'}}}).name,'Autor sem conta vinculada');
assert.equal(commitAuthor({author:{avatar_url:'javascript:alert(1)'}}).avatar,'');
assert.equal(authorMarkup(person,v=>String(v)).includes('<img'),true);
assert.equal(authorMarkup(commitAuthor({}),v=>String(v)).includes('gp-author-initial'),true);
console.log('Autoria GitHub: verificações aprovadas.');
const {reviewMonths,reviewDue,recordKey,changedFields,calendarRows}=window.GPENSCMaintenance;
assert.equal(reviewMonths({},{}),12);
assert.equal(reviewMonths({},{prazo_revisao_meses:6}),6);
for(const invalid of [0,61,1.5,'x'])assert.equal(reviewMonths({},{prazo_revisao_meses:invalid}),12);
assert.equal(reviewDue('2026-06-14',6,new Date(2026,11,14)),true);
assert.equal(reviewDue('2026-06-15',6,new Date(2026,11,14)),false);
assert.equal(reviewDue('2026-08-31',6,new Date(2027,1,28)),true);
assert.equal(reviewDue('',12,new Date(2026,11,14)),true);
assert.equal(reviewDue('2027-01-01',12,new Date(2026,11,14)),true);
assert.equal(recordKey({id:'PR1',titulo:'Título antigo'}),recordKey({id:'PR1',titulo:'Novo título'}));
assert.deepEqual(changedFields({nome:'Maria',email:'a'},{nome:'Maria',email:'b'}),['email']);
assert.deepEqual(changedFields(undefined,{nome:'Maria'}),['nome']);
assert.equal(calendarRows([{name:'planejamento',file:'data/planejamento.yml',label:'Planejamento'}],{'data/planejamento.yml':{itens:[{titulo:'Ação',data:'2026-12-15'}]}})[0].date,'2026-12-15');
console.log('Revisão periódica, identificação de registros e calendário: verificações aprovadas.');

// Testa o modelo da navegação com dados de exemplo, sem alterar os cadastros.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../../admin/app.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../../admin/app.html'),'utf8');
const start=app.indexOf('const NAV_GROUPS='),end=app.indexOf('function contentAreaBars',start);
assert.ok(start>=0&&end>start,'Modelo de navegação encontrado');
const names=['noticias','equipe','galeria','linhas','projetos','publicacoes','defesas','materiais','livros','noar','videos','impactos','eventos','galeria_home','linha_tempo','parcerias','planejamento','cfg_identidade','outra_colecao'];
const button={};
const nav={scrollTop:0,contains:()=>false,querySelector:()=>button,querySelectorAll:()=>[],innerHTML:''};
const stored=new Map();
const state={view:'summary',active:null,user:{login:'teste'},collections:names.map(name=>({name,label:name})),authMode:'github'};
const context={state,REPO:'teste/gpensc',collectionScope:'',document:{activeElement:null},localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)},$:q=>q==='#collection-nav'?nav:{dispatchEvent(){}},Event:class{},adminArt:()=>'',esc:s=>String(s),isConfigCollection:c=>c.name.startsWith('cfg_'),scopeTitle:s=>s||'',batch:{updateUI(){}},toast(){}};
vm.createContext(context);
vm.runInContext(app.slice(start,end),context);
vm.runInContext('renderNav()',context);
for(const name of names.filter(n=>!n.startsWith('cfg_')&&n!=='planejamento'))assert.ok(nav.innerHTML.includes('data-index="'+names.indexOf(name)+'"'),'Coleção acessível: '+name);
for(const id of ['equipe','pesquisa','divulgacao','institucional'])assert.ok(nav.innerHTML.includes('data-nav-group="'+id+'"'));
assert.ok(nav.innerHTML.includes('data-scope="extensao"'));
assert.ok(nav.innerHTML.includes('data-scope="ensino"'));
assert.ok(nav.innerHTML.includes('Gestão editorial')&&nav.innerHTML.includes('Manutenção técnica'));
assert.ok(nav.innerHTML.includes('data-settings-home'));
assert.ok(!nav.innerHTML.includes('data-index="'+names.indexOf('cfg_identidade')+'"'));
vm.runInContext("navigationPrefs().favorites.push('noticias');rememberCollection(state.collections[0]);renderNav()",context);
assert.ok(nav.innerHTML.includes('Favoritos'));
assert.equal(vm.runInContext('navigationPrefs().last',context),'noticias');
assert.ok(stored.size>0);
for(const id of ['nav-global-search','top-global-search','mobile-collection-search'])assert.ok(html.includes('id="'+id+'"'));
assert.ok(app.includes('contextualEditorHelp(c)+fields'));
console.log('Navegação editorial: cobertura das coleções, grupos, favoritos e busca aprovados.');

// Datas YAML podem chegar como Date ou como texto. Datas inexistentes nunca comprovam revisão.
assert.equal(reviewDue(new Date('2026-12-01T00:00:00Z'),12,new Date(2026,11,14)),false);
assert.equal(reviewDue('2026-02-30',12,new Date(2026,11,14)),true);
assert.equal(reviewDue('2026-13-01',12,new Date(2026,11,14)),true);

// O menu superior é único e a barra inferior mantém três atalhos.
for(const id of ['mobile-home','mobile-review','mobile-sections']){
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'Destino móvel único: '+id);
  assert.ok(app.includes("$('#"+id+"').addEventListener"),'Ação móvel conectada: '+id);
}
assert.ok(html.includes('class="mobile-dock"'));
assert.ok(!html.includes('mobile-dock-menu'));
assert.ok(html.includes('grid-template-columns:repeat(3,minmax(0,1fr))'));
assert.ok(html.includes('(hover:none) and (pointer:coarse) and (max-width:1100px)'));
assert.ok(app.includes("$('.main-area').inert=true")&&app.includes("$('.main-area').inert=false"));
console.log('Estrutura móvel: navegação, responsividade e controle de foco conferidos.');

// Verifica os controles do login sem autenticar nem enviar credenciais.
for(const id of ['access-code','login-code-toggle','login-actions','login-loading','login-status']){
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'Elemento de login: '+id);
}
const loginStart=app.indexOf('function setLoginStatus('),loginEnd=app.indexOf('async function loginWithCode()',loginStart);
const fields={'#login-status':{dataset:{}},'#access-code':{type:'password'},'#login-code-toggle':{setAttribute(k,v){this[k]=v}},'#login-actions':{},'#login-loading':{},'#login-view .login-card':{dataset:{}}};
const loginContext=vm.createContext({$:key=>fields[key]});
vm.runInContext(app.slice(loginStart,loginEnd),loginContext);
vm.runInContext('showAccessCode(true)',loginContext);
assert.equal(fields['#access-code'].type,'text');
vm.runInContext('setLoginLoading(true)',loginContext);
assert.equal(fields['#access-code'].type,'password');
assert.equal(fields['#login-actions'].hidden,true);
assert.equal(fields['#login-loading'].hidden,false);
vm.runInContext("setLoginLoading(false);setLoginStatus('Confira o código','error')",loginContext);
assert.equal(fields['#login-actions'].hidden,false);
assert.equal(fields['#login-loading'].hidden,true);
assert.equal(fields['#login-status'].dataset.kind,'error');
console.log('Interface de autenticação: estados e visibilidade do código verificados.');

// Regressões: o menu não confirma descarte antes da navegação; cada destino
// só fecha o menu se o editor autorizar a saída.
const navStart=app.indexOf('function toggleMobileMenu('),navEnd=app.indexOf("$('#mobile-sections').addEventListener('click',toggleMobileMenu)",navStart);
assert.ok(navStart>=0&&navEnd>navStart);
assert.ok(!app.slice(navStart,navEnd).includes('canLeaveCurrentEditor()'));
for(const name of ['renderHome','openPendingReview','openCollection','openSettingsHub','openMaintenance','openMediaLibrary']){
 const pos=app.indexOf('function '+name+'(');
 assert.ok(pos>=0);
 assert.ok(app.slice(pos,pos+240).includes('if(!canLeaveCurrentEditor())return false;closeMobileMenu();'),name+' respeita cancelamento');
}
assert.ok(app.includes('const result=publicData;')&&!app.includes('publicData.catch'));

// Simula atualização concorrente sem acessar o GitHub e sem modificar registros.
(async()=>{
 const start=app.indexOf('let refreshingData=false;'),end=app.indexOf('function listField(',start);
 assert.ok(start>=0&&end>start);
 const oldContents={'a':{itens:[{nome:'Original'}]},'b':{}},oldSha={a:'old-a',b:'old-b'};
 const fakeState={collections:[{file:'a',label:'A'},{file:'b',label:'B'}],contents:oldContents,sha:oldSha};
 let finishA,finishB,after=0;
 const mock=vm.createContext({state:fakeState,batch:{afterLoad(){after++}},readFile:p=>new Promise((resolve,reject)=>{if(p==='a')finishA={resolve,reject};else finishB={resolve,reject}})});
 vm.runInContext(app.slice(start,end),mock);
 const pending=vm.runInContext('loadAll()',mock);
 assert.equal(vm.runInContext('refreshingData',mock),true);
 await assert.rejects(vm.runInContext('loadAll()',mock),/andamento/);
 finishA.resolve({data:{itens:[]},sha:'new-a'});finishB.reject(Error('falha simulada'));
 await assert.rejects(pending,/falha simulada/);
 assert.equal(fakeState.contents,oldContents);assert.equal(fakeState.sha,oldSha);
 assert.equal(after,0);assert.equal(vm.runInContext('refreshingData',mock),false);
 const success=vm.runInContext('loadAll()',mock);
 finishA.resolve({data:{itens:[]},sha:'new-a'});finishB.resolve({data:{itens:[]},sha:'new-b'});
 await success;
 assert.equal(fakeState.sha.a,'new-a');assert.equal(fakeState.sha.b,'new-b');
 assert.equal(after,1);assert.equal(vm.runInContext('refreshingData',mock),false);
 // Timeout test: fetch em memória que só encerra ao receber abort.
 const timeoutStart=app.indexOf('async function readJsonWithTimeout('),timeoutEnd=app.indexOf('async function api(',timeoutStart);
 const timeoutContext=vm.createContext({AbortController,setTimeout,clearTimeout,fetch:(_url,opts)=>new Promise((_resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}))});
 vm.runInContext(app.slice(timeoutStart,timeoutEnd),timeoutContext);
 await assert.rejects(vm.runInContext("readJsonWithTimeout('mock',{},5)",timeoutContext),/tempo de espera/);
 console.log('Proteção de navegação, atualização atômica dos dados e timeout: testes aprovados.');
})().catch(error=>{console.error(error);process.exitCode=1});

// Publicação e recuperação: API e armazenamento isolados em memória.
// Nenhum acesso à rede, nenhuma gravação nos cadastros reais.
(async()=>{
  const queueCode=fs.readFileSync(path.join(__dirname,'../../admin/lote-edicoes.js'),'utf8');
  const file='data/teste-auditoria.yml',entry={file,label:'Coleção de teste'};
  const original={itens:[{id:'T1',titulo:'Original'}]},edited={itens:[{id:'T1',titulo:'Revisado'}]};
  function fixture(mode='github',conflict=false){
    const store=new Map(),calls=[],win={};
    const storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
    let head='head-1';
    const state={authMode:mode,collections:[entry],contents:{[file]:original},sha:{[file]:'sha-old'}};
    const api=async(p,opts={})=>{
      const method=opts.method||'GET';calls.push({p,method,body:opts.body?JSON.parse(opts.body):null});
      if(p.includes('/contents/')&&method==='GET')return {sha:conflict?'sha-conflict':'sha-old'};
      if(p.includes('/contents/')&&method==='PUT')return {content:{sha:'sha-new'}};
      if(p.endsWith('/git/ref/heads/main'))return {object:{sha:head}};
      if(p.endsWith('/git/commits/head-1'))return {tree:{sha:'tree-old'}};
      if(p.endsWith('/git/trees')&&method==='POST')return {sha:'tree-new',tree:[{path:file,type:'blob',sha:'sha-new'}]};
      if(p.endsWith('/git/commits')&&method==='POST')return {sha:'head-2'};
      if(p.endsWith('/git/refs/heads/main')&&method==='PATCH'){head='head-2';return {object:{sha:head}}}
      throw Error('Requisição não prevista no teste: '+method+' '+p);
    };
    const context=vm.createContext({window:win,localStorage:storage,sessionStorage:storage,document:{getElementById:()=>null,querySelectorAll:()=>[]},jsyaml:{dump:JSON.stringify},btoa:v=>Buffer.from(v,'binary').toString('base64'),unescape,encodeURIComponent});
    vm.runInContext(queueCode,context);
    const create=()=>win.GPENSCBatchQueue.create({state,api,repo:'teste/isolado',branch:'main',scope:'teste',toast:()=>{}});
    const queue=create();queue.afterLoad();
    return {queue,create,state,calls};
  }
  const a=fixture();
  a.queue.stage(entry,edited);assert.equal(a.queue.count(),1);
  a.state.contents={[file]:original};const recovered=a.create();recovered.afterLoad();
  assert.equal(recovered.count(),1);assert.equal(recovered.items()[file].content.itens[0].titulo,'Revisado');
  // Uma restauração validada entra como rascunho, sem qualquer escrita remota.
  assert.equal(validateVersion({fields:[{name:'itens',widget:'list',fields:[{name:'id'},{name:'titulo'}]}]},original),true);
  a.queue.removeDraft(file);assert.equal(a.queue.count(),0);
  assert.equal(a.state.contents[file].itens[0].titulo,'Original');assert.equal(a.calls.length,0);
  a.queue.stage(entry,edited);
  await a.queue.publish();
  assert.equal(a.queue.count(),0);assert.equal(a.state.sha[file],'sha-new');
  assert.equal(a.calls.filter(c=>c.method==='PATCH').length,1);
  assert.equal(a.calls.find(c=>c.method==='PATCH').body.force,false);
  const b=fixture('github',true);b.queue.stage(entry,edited);
  await assert.rejects(b.queue.publish(),/Conflito/);
  assert.equal(b.queue.count(),1);assert.equal(b.calls.filter(c=>c.method!=='GET').length,0);
  const c=fixture('access-code');c.queue.stage(entry,edited);await c.queue.publish();
  assert.equal(c.queue.count(),0);assert.equal(c.state.sha[file],'sha-new');
  assert.equal(c.calls.filter(x=>x.method==='PUT').length,1);
  console.log('Fila local, publicação GitHub e por código, bloqueio de conflitos e recuperação: testes isolados aprovados.');
})().catch(error=>{console.error(error);process.exitCode=1});

// Descarte explícito: mudanças feitas sem evento de input também são detectadas.
{
 const start=app.indexOf('function editorFingerprint('),end=app.indexOf('function canLeaveCurrentEditor()',start);
 assert.ok(start>=0&&end>start);
 const field={name:'titulo',type:'text',value:'Original'},form={elements:[field],dataset:{dirty:'false'}};
 const warning={hidden:true},button={focus(){this.focused=true}},root={innerHTML:'editor'},modal={dataset:{}};
 const nodes={'#entry-form':form,'#modal-root .modal':modal,'#editor-discard':warning,'#editor-continue':button,'#modal-root':root};
 const ctx=vm.createContext({$:key=>nodes[key]||null,document:{body:{classList:{remove(){}}}},confirm:()=>{throw Error('Não deve usar diálogo nativo')},toast(){}});
 vm.runInContext(app.slice(start,end),ctx);
 form.dataset.initialFingerprint=vm.runInContext('editorFingerprint($("#entry-form"))',ctx);
 assert.equal(vm.runInContext('editorHasChanges($("#entry-form"))',ctx),false);
 field.value='Alterado';
 assert.equal(vm.runInContext('closeModal()',ctx),false);
 assert.equal(warning.hidden,false);assert.equal(root.innerHTML,'editor');assert.equal(button.focused,true);
 assert.equal(vm.runInContext('closeModal(true)',ctx),true);assert.equal(root.innerHTML,'');
 console.log('Descarte explícito e detecção de alterações nos campos: aprovados.');
}

// A descrição de imagem é opcional. A revisão do texto importado continua independente.
const reviewContext=vm.createContext({});
vm.runInContext(app.slice(app.indexOf('function cleanDoi('),app.indexOf('function editorialReport(')),reviewContext);
const checkRecord=(name,item)=>Array.from(reviewContext.reviewIssues({name},item,new Map(),0));
assert.deepEqual(checkRecord('noticias',{imagem:'foto.jpg',url:'https://www.instagram.com/p/exemplo/'}),[]);
assert.deepEqual(checkRecord('galeria',{arquivo:'foto.jpg'}),[]);
assert.deepEqual(checkRecord('noticias',{imagem:'foto.jpg',revisao_importacao:'Pendente'}),['Revisar texto importado do Instagram']);
