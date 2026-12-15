// Gera PDFs a partir das fontes Markdown versionadas, sem rede ou segredos.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),MarkdownIt=require('markdown-it');
const root=process.cwd(),out=path.join(root,'docs/pdf');
const repo=process.env.GITHUB_REPOSITORY||'maiconcarlospng/Site-GPENSC-Teste';
const web='https://github.com/'+repo+'/blob/main/';
const revision=process.env.DOC_REVISION||'15/12/2026';
const manifests=[
 {file:'manual-portabilidade.pdf',title:'Portabilidade institucional',subtitle:'Transferência, segurança, autenticação e continuidade do site',sources:['docs/GUIA-DAS-PROFESSORAS.md','docs/portabilidade.md','docs/DIAGNOSTICO-DO-PAINEL.md','docs/HOMOLOGACAO.md']},
 {file:'manual-administracao.pdf',title:'Administração e operação',subtitle:'Infraestrutura, painel administrativo, publicação e resolução de falhas',sources:['docs/GUIA-DAS-PROFESSORAS.md','docs/MANUAL_ADMINISTRACAO_GPENSC.md','docs/operacao-do-painel.md','docs/publicacao.md','docs/DIAGNOSTICO-DO-PAINEL.md','docs/HOMOLOGACAO.md']},
 {file:'manual-edicao.pdf',title:'Como usar o painel do GPENSC',subtitle:'Manual prático para professoras, pesquisadores e colaboradores autorizados',sources:['docs/GUIA-DAS-PROFESSORAS.md','docs/ORGANIZACAO-EDITORIAL.md']}
];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css='*{box-sizing:border-box}body{font:10.1pt/1.48 Arial,Helvetica,sans-serif;color:#23352a;margin:0} h1,h2,h3,h4{color:#1f4d2b;line-height:1.22;break-after:avoid;page-break-after:avoid}h1{font-size:24pt;border-bottom:2px solid #5f9a3e;padding-bottom:7pt;margin:0 0 14pt}h2{font-size:16pt;margin:18pt 0 8pt}h3{font-size:12.5pt;margin:12pt 0 6pt}h4{font-size:11pt;margin:9pt 0 4pt}p{margin:5pt 0 8pt;orphans:3;widows:3}a{color:#1f4d2b;text-decoration:underline;overflow-wrap:anywhere}ul,ol{padding-left:19pt;margin:5pt 0 10pt}li{margin:3pt 0;orphans:2;widows:2}strong{color:#173b22}code{font:8.8pt Consolas,monospace;color:#234b32;overflow-wrap:anywhere}pre{font:8.5pt/1.45 Consolas,monospace;background:#f2f5ef;border-left:3px solid #5f9a3e;padding:9pt;white-space:pre-wrap;overflow-wrap:anywhere;break-inside:auto}pre code{font:inherit}blockquote{margin:8pt 0;padding:7pt 11pt;background:#eef4e9;border-left:3px solid #5f9a3e}blockquote p{margin:0 0 4pt}table{border-collapse:collapse;width:100%;font-size:9.2pt;line-height:1.35;margin:8pt 0 13pt;table-layout:auto}th,td{padding:6pt 7pt;vertical-align:top;border:0.65pt solid #d0dfce;overflow-wrap:anywhere}th{background:#1f4d2b;color:white;font-weight:bold;text-align:left}th strong,th code,th a{color:white}tbody tr:nth-child(even){background:#f3f7f1}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}hr{border:0;border-top:1px solid #cbd9c9;margin:14pt 0}img{max-width:100%;max-height:350pt;object-fit:contain} .cover{break-after:page;padding-top:36pt}.cover .logo{width:95pt;height:95pt;object-fit:contain}.cover .eyebrow{font-size:10pt;font-weight:bold;color:#5f9a3e;letter-spacing:.9pt;margin:18pt 0 10pt}.cover h1{font-size:33pt;line-height:1.12;border:0;margin:0 0 12pt;padding:0}.cover .subtitle{font-size:15pt;color:#4b6252;max-width:420pt}.cover .institution{font-size:11.5pt;margin-top:17pt;color:#1f4d2b}.cover .notice{margin-top:24pt;padding:13pt;background:#f1f5ed;border-left:4pt solid #5f9a3e}.cover .toc{margin-top:21pt;border-top:1px solid #cbd9c9;padding-top:8pt}.cover .toc li{margin:6pt 0}.source-section{break-before:page}.source-section.first{break-before:auto}.source-ref{font-size:8.5pt;color:#5a6d5e;margin:0 0 15pt}.source-ref a{color:#5a6d5e}';
const logoPath=path.join(root,'img/logo_gpensc.png');
const logo=fs.existsSync(logoPath)?'data:image/png;base64,'+fs.readFileSync(logoPath).toString('base64'):'';
function renderSource(file,index){
 const markdown=fs.readFileSync(path.join(root,file),'utf8');
 const md=new MarkdownIt({html:false,linkify:true,typographer:false});
 const original=md.renderer.rules.link_open||((t,i,o,e,s)=>s.renderToken(t,i,o));
 md.renderer.rules.link_open=(tokens,i,options,env,self)=>{
   let href=tokens[i].attrGet('href')||'';
   if(href&&!/^(https?:|mailto:|#)/i.test(href)){
      const [local,fragment]=href.split('#'); const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(file),local));
      href=web+resolved+(fragment?'#'+fragment:'');
      tokens[i].attrSet('href',href);
   }else if(href.startsWith('#'))tokens[i].attrSet('href',web+file+href);
   return original(tokens,i,options,env,self);
 };
 const originalImage=md.renderer.rules.image;
 md.renderer.rules.image=(tokens,i,options,env,self)=>{
   const src=tokens[i].attrGet('src')||'';
   if(!/^(https?:|data:)/i.test(src)){
      const p=path.resolve(root,path.posix.dirname(file),src);
      if(p.startsWith(root+path.sep)&&fs.existsSync(p)){
       const ext=path.extname(p).toLowerCase(),mime={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp'}[ext];
       if(mime)tokens[i].attrSet('src','data:'+mime+';base64,'+fs.readFileSync(p).toString('base64'));
      }
   }
   return originalImage(tokens,i,options,env,self);
 };
 const title=(markdown.match(/^# (.+)$/m)||[])[1]||file;
 const without=markdown.replace(/^# .+\n/m,'').replace(/^[ \t]*\n/,'');
 return {title,html:'<section id="sec-'+index+'" class="source-section'+(index===0?' first':'')+'"><h1>'+esc(title)+'</h1><p class="source-ref">Fonte editável: <a href="'+esc(web+file)+'">'+esc(file)+'</a></p>'+md.render(without)+'</section>'};
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 for(const manifest of manifests){
   const sections=manifest.sources.map(renderSource);
   const toc=sections.map((s,i)=>'<li><a href="#sec-'+i+'">'+esc(s.title)+'</a></li>').join('');
   const cover='<section class="cover">'+(logo?'<img class="logo" alt="GPENSC" src="'+logo+'">':'')+'<p class="eyebrow">GUIA OPERACIONAL · GPENSC · UFOP</p><h1>'+esc(manifest.title)+'</h1><p class="subtitle">'+esc(manifest.subtitle)+'</p><p class="institution"><strong>Grupo de Pesquisa e Ensino em Nutrição e Saúde Coletiva</strong><br>Escola de Nutrição · Universidade Federal de Ouro Preto<br>Revisão documental: '+esc(revision)+'</p><div class="notice"><strong>Uso institucional</strong><p>Comece pelo guia prático: não é necessário programar para atualizar conteúdos. As instruções de infraestrutura, quando presentes, são destinadas aos responsáveis técnicos. A coordenação informará o endereço definitivo após a transferência. Nunca divulgue credenciais.</p></div><div class="toc"><h2>Conteúdo</h2><ol>'+toc+'</ol></div></section>';
   const page=await browser.newPage();
   await page.route('**/*',route=>route.abort());
   await page.setContent('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>'+esc(manifest.title)+' - GPENSC</title><style>'+css+'</style></head><body>'+cover+sections.map(s=>s.html).join('')+'</body></html>',{waitUntil:'load'});
   await page.pdf({path:path.join(out,manifest.file),format:'A4',printBackground:true,displayHeaderFooter:true,margin:{top:'19mm',right:'16mm',bottom:'20mm',left:'16mm'},headerTemplate:'<div style="font:8px Arial;color:#536c58;width:100%;padding:0 16mm"><b>GPENSC · UFOP</b> &nbsp;|&nbsp; '+esc(manifest.title)+'</div>',footerTemplate:'<div style="font:8px Arial;color:#536c58;width:100%;display:flex;justify-content:space-between;padding:0 16mm"><span>Revisão '+esc(revision)+' · documentação institucional</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',outline:true,tagged:true});
   await page.close();
   const size=fs.statSync(path.join(out,manifest.file)).size;if(size<5000)throw Error('PDF inválido: '+manifest.file);
   console.log('PDF_GENERATED '+manifest.file+' '+size+' bytes');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
