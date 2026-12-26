// Auditoria móvel isolada: nunca envia credenciais nem alterações ao GitHub.
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),http=require('http'),yaml=require('js-yaml');
const root=process.cwd(),report=[];
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,'');
 const file=path.resolve(root,name);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
function log(width,test,ok,details){const r={width,test,ok,details};report.push(r);console.log('MOBILE_QA '+JSON.stringify(r))}
const config=yaml.load(fs.readFileSync('admin/config.yml','utf8'));
const collections=config.collections.flatMap(g=>g.files||[]);
const contents={};
for(const c of collections){
 const data=fs.existsSync(c.file)?yaml.load(fs.readFileSync(c.file,'utf8')):{itens:[]};
 contents[c.file]=data||{itens:[]};
}
function mockFile(file,data){return {sha:'mock-'+file,encoding:'base64',content:Buffer.from(yaml.dump(data),'utf8').toString('base64')}}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+'/admin/app.html';
 fs.mkdirSync('mobile-qa',{recursive:true});
 try{
 for(const width of [320,390,430,786,980]){
 const context=await browser.newContext({viewport:{width,height:width===786?1390:width===980?844:780},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 let errors=[],writes=0;
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url()),p=u.pathname;
  if(u.hostname==='127.0.0.1')return route.continue();
  if(u.hostname==='cdn.jsdelivr.net'){
   if(p.includes('js-yaml'))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'node_modules','js-yaml','dist','js-yaml.min.js'),'utf8')});
   if(p.includes('xlsx'))return route.fulfill({contentType:'text/javascript',body:'window.XLSX={}'});
  }
  if(u.hostname==='api.github.com'){
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'authorization,accept,x-github-api-version,content-type'}});
   if(route.request().method()!=='GET'){writes++;return route.abort()}
   const base='/repos/'+config.backend.repo;
   let body={};
   if(p==='/user')body={id:1,name:'Auditoria móvel',login:'qa-local'};
   else if(p===base)body={permissions:{push:true,admin:true},owner:{login:'qa-local'}};
   else if(p===base+'/contents/admin/config.yml')body=mockFile('config',config);
   else if(p.startsWith(base+'/contents/')){const file=decodeURIComponent(p.slice((base+'/contents/').length));body=mockFile(file,contents[file]||{itens:[]})}
   else if(p.includes('/branches/'))body={commit:{commit:{tree:{sha:'mock-tree'}}}};
   else if(p.includes('/git/trees/'))body={truncated:false,tree:['img/logo_gpensc.png','img/ufop-logo.jpg'].map(path=>({type:'blob',path,sha:'mock-'+path,size:3000}))};
   else if(p.includes('/commits'))body=[];
   else if(p.includes('/actions/runs'))body={workflow_runs:[]};
   return route.fulfill({json:body,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,accept,x-github-api-version,content-type'}});
  }
  return route.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const click=async sel=>{await page.locator(sel).first().click({timeout:3500});await page.waitForTimeout(120)};
 const visible=async sel=>page.locator(sel).first().isVisible();
 const inspect=async name=>{
  const m=await page.evaluate(()=>{
   const w=document.documentElement.clientWidth;
   const candidates=[...document.querySelectorAll('#login-view button,#workspace button,#workspace input:not([type=checkbox]):not([type=radio]):not([type=hidden]),#workspace select,#modal-root button,#modal-root input:not([type=checkbox]):not([type=radio])')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]')});
   const clipped=candidates.filter(e=>{const r=e.getBoundingClientRect();return r.left < -2 || r.right>w+2}).map(e=>({text:(e.innerText||e.getAttribute('aria-label')||e.id||e.name||'').trim().slice(0,55),x:Math.round(e.getBoundingClientRect().x),w:Math.round(e.getBoundingClientRect().width)}));
   const small=candidates.filter(e=>{const r=e.getBoundingClientRect();return r.width<44||r.height<44}).map(e=>({text:(e.innerText||e.getAttribute('aria-label')||e.id||'').trim().slice(0,45),w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)}));
   return {viewport:w,scroll:document.documentElement.scrollWidth,clipped:clipped.slice(0,10),small:small.slice(0,12)};
  });
  log(width,name,m.scroll<=m.viewport+2&&m.clipped.length===0,m);
  await page.screenshot({path:'mobile-qa/'+width+'-'+name+'.png'}).catch(()=>{});
 };
 const attempt=async(name,fn)=>{try{await fn()}catch(e){log(width,name,false,String(e.message).slice(0,250))}};
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('#access-code').waitFor({state:'visible'});
 await inspect('login');
 await attempt('mostrar-ocultar',async()=>{
  await page.locator('#access-code').fill('teste-local');
  await click('#login-code-toggle');const a=await page.locator('#access-code').getAttribute('type');
  await click('#login-code-toggle');const b=await page.locator('#access-code').getAttribute('type');
  await page.locator('#access-code').fill('');log(width,'mostrar-ocultar',a==='text'&&b==='password',{a,b});
 });
 await page.evaluate(()=>{sessionStorage.setItem('gpen_admin_token','qa-local-only');sessionStorage.setItem('gpen_admin_auth_mode','github')});
 await page.reload({waitUntil:'domcontentloaded'});
 try{await page.locator('#workspace').waitFor({state:'visible',timeout:15000})}catch(e){log(width,'inicializacao',false,errors);await context.close();continue}
 await inspect('inicio');
 const layout=await page.evaluate(()=>{
  const gap=document.querySelector('.gp-start').getBoundingClientRect().top-document.querySelector('.dashboard-intro h1').getBoundingClientRect().bottom;
  const links=[...document.querySelectorAll('.mobile-dock > *')].map(el=>el.id||el.getAttribute('href'));
  return {gap,links};
 });
 log(width,'inicio-compacto',layout.gap>=0&&layout.gap<180,layout);
 log(width,'atalhos',layout.links.join(',')==='mobile-home,mobile-review,../'&&await visible('#mobile-sections'),layout);
 await attempt('menu',async()=>{
  await click('#mobile-sections');await inspect('menu');
  log(width,'menu-aberto',await page.locator('#admin-sidebar').evaluate(e=>e.classList.contains('mobile-open')),{dockOculto:!(await visible('.mobile-dock'))});
  await click('#mobile-menu-close');
  log(width,'menu-fechado',!(await page.locator('#admin-sidebar').evaluate(e=>e.classList.contains('mobile-open'))),{dockVisivel:await visible('.mobile-dock')});
 });
 await attempt('noticias',async()=>{
  await click('#mobile-sections');
  await click('#collection-nav [data-index="'+collections.findIndex(c=>c.name==='noticias')+'"]');
  await inspect('noticias');
  const actions='[aria-controls="extra-actions"]';
  log(width,'acoes-recolhidas',await visible(actions)&&!await visible('#export-xlsx'),{});
  await click(actions);await inspect('mais-acoes');
  log(width,'acoes-disponiveis',await visible('#import-xlsx')&&await visible('#export-xlsx'),{});
  await click(actions);
  await click('#sort-toggle');
  await page.locator('#record-sort').selectOption('title-asc');
  await inspect('ordenacao');
  await page.locator('#record-sort').selectOption('original');
  await click('#sort-toggle');
  log(width,'ordenacao-recolhida',!await visible('#record-sort')&&await visible('#record-search'),{});
  const input=page.locator('#record-search');await input.fill('nutrição');await input.fill('');
  const edit=page.locator('[data-edit]:visible').first();if(await edit.count()){
   await edit.click();await inspect('editor');
   await page.locator('#entry-form [name="titulo"]').fill('Teste local não publicado');
   await click('#close-modal');
   const shown=await visible('#editor-discard');log(width,'confirmacao-descarte',shown,{aviso:shown});
   if(shown){await inspect('descarte');await click('#editor-continue');log(width,'continuar-edicao',await visible('#entry-form'),{});await click('#close-modal');await click('#editor-discard-confirm')}
   log(width,'editor-fechado',!(await visible('#entry-form')),{});
  }
 });
 await attempt('revisar',async()=>{await click('#mobile-review');await inspect('fila');log(width,'fila-vazia',await page.locator('#batch-publish-all').isDisabled(),{})});
 await attempt('aparencia',async()=>{await click('#admin-settings-trigger');await inspect('aparencia');await page.locator('#pref-font').check();await click('#admin-preferences-done');await inspect('fonte-maior');await click('#admin-settings-trigger');await page.locator('#pref-font').uncheck();await click('#admin-preferences-done')});
 await attempt('equipe',async()=>{await click('#mobile-home');await click('#team-review-open');await inspect('equipe')});
 await attempt('ferramentas',async()=>{
  await click('#mobile-sections');await click('[data-nav-action="editorial"]');
  await click('.gp-tool-switch');await inspect('ferramentas-abertas');
  await click('[data-maint-tab="calendar"]');
  log(width,'calendario',await visible('#maintenance-panel[data-tab="calendar"]')&&!await visible('#gp-tool-list'),{});
 });
 log(width,'javascript-e-escritas',errors.length===0&&writes===0,{errors:errors.slice(0,10),writes});
 await context.close();
 }
 const failed=report.filter(item=>!item.ok);
 if(failed.length){
  console.error('Verificações reprovadas:',failed.map(item=>item.width+'px '+item.test));
  process.exitCode=1;
 }
 }finally{await browser.close();server.close();fs.writeFileSync('mobile-qa/report.json',JSON.stringify(report,null,2))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
