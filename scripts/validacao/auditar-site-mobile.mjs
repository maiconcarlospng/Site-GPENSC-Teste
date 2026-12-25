import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from 'playwright';
// Testar a interface distribuída em render-published, sem publicar ou enviar dados.
async function checkCurrentPage(page,file,result) {
  const issue=message=>result.issues.push(message);
  if(file==='agenda.html'){
    await page.locator('.gp-ag-weekday').first().waitFor();
    const days=await page.locator('.gp-ag-weekday').evaluateAll(nodes=>nodes.map(el=>({
      width:el.clientWidth, text:el.scrollWidth, height:el.clientHeight,
      line:parseFloat(getComputedStyle(el).lineHeight), padding:parseFloat(getComputedStyle(el).paddingBottom)+parseFloat(getComputedStyle(el).paddingTop)
    })));
    if(days.length!==7||days.some(d=>d.text>d.width+1||d.height>d.line+d.padding+2))issue('Dias da semana cortados ou em duas linhas');
  }
  if(file==='multimidia.html'){
    const clipped=await page.locator('.gp-episodio-corpo h3').evaluateAll(nodes=>nodes.some(el=>el.scrollWidth>el.clientWidth+1));
    if(clipped)issue('Título de episódio cortado');
  }
  if(file==='arvore.html'){
    await page.locator('#gp49.gp49-ready #gp49-search').waitFor();
    const mode=page.locator('#gp49 .gp-mode');
    if(await mode.isVisible()){
      await mode.click();
      await page.locator('.gp-plane .gp-bough:visible').first().waitFor();
      await mode.click();
    }else{
      await page.locator('.gp-plane .gp-bough:visible').first().waitFor();
      result.tree='2D';
    }
  }
  if(['teses.html','publicacoes.html'].includes(file)&&await page.locator('.datatables').count()){
    const toggle=page.locator('.datatables .gp-view-switch').first();
    await toggle.waitFor();
    if(file==='teses.html')await page.locator('.gp-records dl').first().waitFor();
    else await page.locator('.buttons-csv').first().waitFor();
    await toggle.click();
    await page.locator('.dataTables_scrollBody').first().waitFor();
    await toggle.click();
  }
  if(['noticias.html','biblioteca.html'].includes(file)){
    const button=page.locator('main .gp-view-switch').first();
    const cards=file==='noticias.html'?'.gp-acervo-categorias .nt:visible':'.gp-acervo-card:visible';
    const count=()=>page.locator(cards).count();
    const initial=await count();
    if(await button.isVisible()){
      await button.click();
      if(await count()<=initial)issue('Não exibiu mais registros');
      await button.click();
      if(await count()!==initial)issue('Lista não voltou ao tamanho inicial');
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    }else if(await page.locator(file==='noticias.html'?'.gp-acervo-categorias .cartoes > .nt:nth-child(3)':'.gp-acervo > .gp-acervo-card:nth-child(5)').count()){
      issue('Faltou o botão para expandir a lista');
    }
  }
}

const engine = process.env.BROWSER || 'chromium';
const browser = await ({chromium,webkit})[engine].launch({headless:true});
const origin = 'http://127.0.0.1:8765';
const widths = [320,360,375,390,430];
const pages = fs.readdirSync('.').filter(x=>x.endsWith('.qmd')).sort().map(x=>path.parse(x).name+'.html');
if (!pages.length) throw Error('Execute o teste na raiz do projeto Quarto.');
pages.push('admin/index.html');
const out = 'mobile-report';
fs.mkdirSync(out,{recursive:true});
const results = [];
for (const width of widths) {
  const ctx = await browser.newContext({
    viewport:{width,height:width===320?568:Math.round(width*2.15)},
    screen:{width,height:width===320?568:Math.round(width*2.15)},
    deviceScaleFactor:1,isMobile:true,hasTouch:true,
    locale:'pt-BR',reducedMotion:'reduce'
  });
  await ctx.route('**/*',route=>{
    const url=route.request().url();
    return url.startsWith(origin+'/') || /^(data:|blob:)/.test(url)
      ? route.continue() : route.abort();
  });
  for (const file of pages) {
    const page=await ctx.newPage();
    page.setDefaultTimeout(6000);
    const errors=[];
    const missing=[];
    page.on('pageerror',e=>errors.push(String(e.message)));
    page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)missing.push(r.status()+' '+r.url().slice(origin.length));});
    const result={engine,width,page:file,errors,missing,issues:[]};
    try {
      const response=await page.goto(origin+'/'+file,{waitUntil:'domcontentloaded',timeout:20000});
      if (!response || !response.ok()) result.issues.push('HTTP '+(response?.status()??'sem resposta'));
      if(file==='admin/index.html') await page.waitForURL('**/admin/app.html',{timeout:7000});
      await page.waitForLoadState('load',{timeout:5000}).catch(()=>{});
      await page.waitForTimeout(150);
      const inspect=()=>page.evaluate(()=>{
        const vw=document.documentElement.clientWidth;
        const pageWidth=Math.max(document.documentElement.scrollWidth,document.body?.scrollWidth||0);
        const overflow=[];
        const intentional='.dataTables_scroll,.gp-tabela-rolagem,.galeria-faixa,.historia-linha-tempo,.leaflet-container,#gp49,.carousel,.gp-ig-gallery';
        const candidates=document.querySelectorAll('#title-block-header h1,.gp-thesis-hero,.gp-illustrated-lead,.gp-footer-main,.gp-footer-base,.gp-footer-links,.navbar-container,#navbarCollapse.show .dropdown-menu.show,.gp-thesis-filters,.gp-thesis-toolbar,.gp-thesis-bottom,.equipe-grid,.equipe-egressos-lista,.parcerias-catalogo,.gp-research-index,.dataTables_wrapper,.gp-tabela-rolagem');
        for(const el of candidates){
          if(el.closest(intentional)&&!el.matches('.gp-tabela-rolagem'))continue;
          const r=el.getBoundingClientRect();
          if(r.width>0&&r.height>0&&(r.left<-3||r.right>vw+3)){
            overflow.push({element:el.id||el.className||el.tagName,left:Math.round(r.left),right:Math.round(r.right)});
          }
        }
        return {vw,pageWidth,overflow,viewport:document.querySelector('meta[name=viewport]')?.content||''};
      });
      result.layout=await inspect();
      if(result.layout.pageWidth>result.layout.vw+3)result.issues.push('Rolagem horizontal da página');
      if(result.layout.overflow.length)result.issues.push('Componentes fora da viewport');
      await checkCurrentPage(page,file,result);
      if(!result.layout.viewport.includes('width=device-width'))result.issues.push('Viewport incorreta');
      if(width===390||result.issues.length){
        const stem=file.replace('/','-').replace(/\.html$/,'');
        await page.screenshot({path:path.join(out,engine+'-'+width+'-'+stem+'.png'),fullPage:false,timeout:8000}).catch(e=>errors.push('captura: '+e.message));
      }
      if(file==='admin/index.html'){
        for(const selector of ['#login-button','#access-code','#token-login-button']){
          const control=page.locator(selector);
          await control.waitFor({state:'visible',timeout:5000});
          const box=await control.boundingBox();
          if(!box || box.x < -1 || box.x+box.width>width+1 || !await control.isEnabled())
            result.issues.push('Controle inacessível: '+selector);
        }
        await page.locator('#token-login-button').click({timeout:5000});
        await page.locator('#login-status').filter({hasText:'Informe o código de acesso.'}).waitFor({state:'visible',timeout:3000});
        if(!await page.locator('#access-code').evaluate(el=>el===document.activeElement))
          result.issues.push('Campo de código sem foco');
      }
      const toggler=page.locator('#quarto-header .navbar-toggler').first();
      if(await toggler.isVisible()){
        await toggler.click({timeout:7000});
        await page.locator('#navbarCollapse.show').waitFor({state:'visible',timeout:5000});
        if(await page.locator('#navbarCollapse').count()){
          result.menu=await inspect();
          if(result.menu.pageWidth>result.menu.vw+3||result.menu.overflow.length)result.issues.push('Menu aberto excede a viewport');
          const dropdown=page.locator('#navbarCollapse.show .dropdown-toggle').first();
          if(await dropdown.isVisible()){
            await dropdown.click({timeout:7000});
            await page.locator('#navbarCollapse .dropdown-menu.show').first().waitFor({state:'visible',timeout:5000});
            const opened=await inspect();
            if(opened.pageWidth>opened.vw+3||opened.overflow.length)result.issues.push('Submenu aberto excede a viewport');
          }
        }
      }
    } catch(e){result.issues.push('Falha de teste: '+e.message);}
    results.push(result);
    console.log(width,file,[...result.issues,...errors,...missing].join('; ')||'OK');
    await page.close();
  }
  await ctx.close();
}
await browser.close();
const problems=results.filter(x=>x.issues.length||x.errors.length||x.missing.length);
fs.writeFileSync(path.join(out,'report-'+engine+'.json'),JSON.stringify({engine,widths,results},null,2));
const summary=['## Auditoria mobile — '+engine,'','- Testes de layout: '+results.length,'- Registros com ocorrências: '+problems.length,'- Recursos de terceiros bloqueados neste teste local.','','| Largura | Página | Ocorrências |','|---|---|---|',...problems.map(x=>'| '+x.width+' | '+x.page+' | '+[...x.issues,...x.errors,...x.missing].join('; ').replace(/\|/g,'/').replace(/\n/g,' ').slice(0,500)+' |')];
if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary.join('\n')+'\n');
if(problems.length || results.length!==pages.length*widths.length){
  console.error('Auditoria com ocorrências:',problems.map(x=>[x.width,x.page,x.issues,x.errors,x.missing]));
  process.exitCode=1;
}
