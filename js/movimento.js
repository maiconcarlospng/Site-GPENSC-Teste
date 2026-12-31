/* GPENSC · melhoria progressiva. Sem dependências externas. */
(() => {
 'use strict';
 const cfg = { subida:14, tempo:440, intervalo:65, parallax:7, elevacao:3,
   zoom:1.035, foto:8500, giro:0.018, folhas:0.023 };
 const root=document.documentElement, media=matchMedia('(prefers-reduced-motion: reduce)');
 const $=(s,e=document)=>e.querySelector(s), all=(s,e=document)=>Array.from(e.querySelectorAll(s));
 const off=()=>media.matches || root.classList.contains('gp-a11y-motion');
 const live=()=>!off() && !document.hidden;
 const ease='cubic-bezier(.2,.7,.25,1)';
 const running=new Set();
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
 const add=(parent,cls,type='span')=>{
   const el=document.createElement(type);
   el.className=cls;
   if(type!=='button') el.setAttribute('aria-hidden','true');
   parent.append(el);return el;
 };
 function move(el,frames,duration=cfg.tempo,delay=0){
   if(!el||!live())return;
   const a=el.animate(frames,{duration,delay,easing:ease,fill:'backwards'});
   running.add(a);
   a.onfinish=a.oncancel=()=>running.delete(a);
   return a;
 }
 function enter(el,i=0,x=0,y=cfg.subida){
   return move(el,[{opacity:0,transform:'translate('+x+'px,'+y+'px)'},{opacity:1,transform:'none'}],
     cfg.tempo,Math.min(i*cfg.intervalo,260));
 }
 const controls=new Set();
 function preference(){
   root.classList.toggle('gm',!off());
   if(off())for(const a of running)a.cancel();
   controls.forEach(f=>f());
 }
 function visible(el,fn){
   let inside=false;
   const update=()=>fn(inside&&live());
   controls.add(update);
   const io=new IntersectionObserver(([e])=>{
     inside=e.isIntersecting;el.toggleAttribute('data-gm-rest',!inside);update();
   });
   if(el.isConnected)io.observe(el);else requestAnimationFrame(()=>io.observe(el));
 }
 // Os módulos da galeria e das árvores usam as mesmas preferências.
 window.GPenscMotion={cfg,live,visible,off};
 if(!window.IntersectionObserver||!Element.prototype.animate){delete window.GPenscMotion;return}
 let started=false;
 function boot(){
   if(started||off())return;
   started=true;
   root.style.setProperty('--gm-lift',-cfg.elevacao+'px');
   root.style.setProperty('--gm-zoom',cfg.zoom);
   root.classList.add('gm');
   [header,hero,reveals,details,historyMotion,plots,filters].forEach(fn=>{
     try{fn()}catch(err){console.warn('GPENSC · '+fn.name,err)}
   });
 }
 function start(){
   const update=()=>{boot();preference()};
   media.addEventListener('change',update);
   let prior=off();
   new MutationObserver(()=>{if(prior!==off()){prior=off();update()}})
    .observe(root,{attributes:true,attributeFilter:['class']});
   document.addEventListener('visibilitychange',preference);
   addEventListener('pageshow',preference);
   boot();
 }
 function header(){
   const head=$('#quarto-header');
   if(!head)return;
   const bar=add(document.body,'gm-read');
   let frame=0;
   function draw(){
     frame=0;if(off())return;
     const max=root.scrollHeight-innerHeight;
     bar.style.transform='scaleX('+(max>0?clamp(scrollY/max,0,1):0)+')';
     root.classList.toggle('gm-small',scrollY>55);
   }
   function queue(){if(!frame)frame=requestAnimationFrame(draw)}
   function measure(){
     if(!$('.navbar-collapse.show,.collapsing',head))
       root.style.setProperty('--gm-head',head.offsetHeight+'px');
     queue();
   }
   addEventListener('scroll',queue,{passive:true});addEventListener('resize',measure);
   if(window.ResizeObserver){
     const ro=new ResizeObserver(measure);ro.observe(head);ro.observe(document.body);
   }
   controls.add(measure);measure();
 }
 function hero(){
   const h=$('.hero.lupa-area'), title=$('.hero-titulo');
   if(!h||!title)return;
   enter($('.hero-sigla',h),0,0,6);
   // Mede as linhas já quebradas pelo navegador. Não duplica o título nem fixa a largura.
   let n=1;
   const node=title.firstChild;
   if(node?.nodeType===3 && title.childNodes.length===1){
     const r=document.createRange(),lines=[],text=node.data,oldHeight=title.offsetHeight;
     for(const m of text.matchAll(/\S+/gu)){
       r.setStart(node,m.index);r.setEnd(node,m.index+m[0].length);
       const top=r.getBoundingClientRect().top;
       if(!lines.length||Math.abs(top-lines.at(-1).top)>3)lines.push({top,start:m.index});
     }
     const parts=lines.map((l,i)=>{
       const span=document.createElement('span');
       span.style.display='inline-block';
       span.textContent=text.slice(l.start,lines[i+1]?.start).trimEnd();return span;
     });
     const frag=document.createDocumentFragment();
     parts.forEach((s,i)=>{if(i)frag.append(' ');frag.append(s)});
     if(parts.length){
       title.replaceChildren(frag);
       const restore=()=>{if(title.contains(parts[0])&&title.textContent===text)title.replaceChildren(node)};
       if(title.offsetHeight!==oldHeight||title.scrollWidth>title.clientWidth+1){restore();enter(title,1)}
       else{
         parts.forEach(s=>enter(s,n++));
         setTimeout(restore,cfg.tempo+300);
         addEventListener('resize',restore,{once:true});
       }
     }
   }else enter(title,1);
   enter($('.hero-inst',h),n++,0,8);enter($('.hero-botoes',h),n,0,8);
   const link=$('.hero-quem-somos',h);if(link)add(link,'gm-arrow');
   if(!navigator.connection?.saveData)art(h).catch(()=>{}); // Em falha, conserva o fundo original.
 }
 async function art(h){
   const css=getComputedStyle(h),bg=css.backgroundImage;
   const url=bg.match(/url\("([^"]*\/hero-gpensc-bg\.svg[^"]*)"\)/)?.[1];
   if(!url||new URL(url).origin!==location.origin)return;
   const response=await fetch(url,{cache:'force-cache'});if(!response.ok)return;
   const svg=new DOMParser().parseFromString(await response.text(),'image/svg+xml').documentElement;
   if(svg.localName!=='svg'||!svg.querySelector('g[stroke]'))return;
   // Usa o SVG como imagem, nunca injeta marcação externa no documento.
   const files=[false,true].map(leaf=>{
     const copy=svg.cloneNode(true);
     for(const el of [...copy.children]){
       const isLeaf=el.getAttribute('fill')==='url(#leaf)'||el.matches('g[stroke]');
       if(el.localName!=='defs'&&isLeaf!==leaf)el.remove();
     }
     const img=new Image();
     img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
     return img;
   });
   await Promise.all(files.map(img=>img.decode()));
   const scene=add(h,'gm-scene'),layers=files.map(img=>{
     const el=add(scene,'gm-layer');el.style.backgroundImage='url("'+img.src+'")';return el;
   });
   layers[0].classList.add('gm-art');
   const veil=add(scene,'gm-layer');
   let x=0,y=0,frame=0,inside=false;
   function layout(){
     h.style.removeProperty('background-image');
     const s=getComputedStyle(h);
     scene.hidden=off();
     if(off())return;
     for(const layer of layers){
       layer.style.backgroundSize=s.backgroundSize.split(',').at(-1);
       layer.style.backgroundPosition=s.backgroundPosition.split(',').at(-1);
     }
     veil.style.backgroundImage=s.backgroundImage.replace(/,\s*url\(.+$/,'');
     h.style.setProperty('background-image','none','important');
     queue();
   }
   function draw(){
     frame=0;if(!inside||!live())return;
     const box=h.getBoundingClientRect();
     const scroll=clamp(-box.top/box.height,-.3,1);
     layers[1].style.transform='translate3d('+x*cfg.parallax+'px,'+(y+scroll)*cfg.parallax+'px,0)';
   }
   function queue(){if(inside&&!frame)frame=requestAnimationFrame(draw)}
   h.addEventListener('pointermove',e=>{
     if(e.pointerType!=='mouse'||!inside)return;
     const box=h.getBoundingClientRect();
     x=(e.clientX-box.left)/box.width-.5;y=(e.clientY-box.top)/box.height-.5;queue();
   });
   h.addEventListener('pointerleave',()=>{x=y=0;queue()});
   layers[1].style.transition='transform 340ms ease-out';
   addEventListener('scroll',queue,{passive:true});
   addEventListener('resize',layout);controls.add(layout);
   visible(h,on=>{inside=on;queue()});layout();
 }
 function reveals(){
   const selector='.secao>h2,section>h2,main h2,.gp-home-research-card,.home-arvore-destaque,.nt,.gp-acervo-card,.contato-card,.gp-ag-programa,.gp-episodio-item,.objetivo-item,.membro-card,.parcerias-logo-item,.gp-illustrated-lead,.gp-thesis-hero,#title-block-header,.gp-footer-identity,.gp-footer-links,.gp-footer-logos,.gp-marco,.ensino-evento,#gp-obras article,.gp-tabela-introducao,.gp-noticia-resultado,main section.level2>p:first-of-type';
   const seen=new WeakSet(), observer=new IntersectionObserver(entries=>{
     const group=new Map();
     for(const {target:el,isIntersecting} of entries){
       if(!isIntersecting)continue;
       observer.unobserve(el);
       const i=group.get(el.parentElement)||0;group.set(el.parentElement,i+1);
       if(!el.matches(':focus-within,:target')&&!el.closest('table,#gp49')&&!el.getAnimations().some(a=>running.has(a)))enter(el,i);
     }
   });
   function prepare(el){
     if(seen.has(el))return;seen.add(el);
     if(el.matches('.nt,.contato-card,.gp-acervo-card')){
       add(el,'gm-shadow');const a=$('.nt-mais',el);if(a)add(a,'gm-arrow');
     }
     if(el.matches('.gp-episodio-item')){
       const a=$('.gp-episodio-corpo a',el),capa=$('.gp-conteudo-capa',el);
       if(capa&&a)add(capa,'gm-play');
       if(a){const eq=add(a,'gm-eq');for(let i=0;i<3;i++)add(eq,'','i')}
     }
     if(el.matches('.parcerias-logo-item')&&matchMedia('(hover:hover) and (pointer:fine)').matches){
       const img=$('img.parcerias-logo-imagem',el);
       if(img){
         const wrap=document.createElement('span');wrap.className='gm-logo';
         const copy=img.cloneNode(false);copy.alt='';copy.removeAttribute('id');copy.setAttribute('aria-hidden','true');
         img.before(wrap);wrap.append(img,copy);
       }
     }
     observer.observe(el);
   }
   all(selector).forEach(prepare);
   for(const box of all('#gp-acervo-noticias,.equipe-diretorio,.gp-acervo,.gp-episodios-lista')){
     new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(el=>{
       if(el.nodeType!==1||el.matches('.gm-shadow,.gm-arrow,.gm-eq'))return;
       if(el.matches(selector))prepare(el);
       all(selector,el).forEach(prepare);
     }))).observe(box,{childList:true,subtree:true});
   }
   all('.gp-ag-programa,.agenda-sem-atividades').forEach(el=>visible(el,()=>{}));
 }
 function details(){
   for(const d of all('details.equipe-arquivo-egressos')){
     const summary=$('summary',d);if(!summary)continue;
     let closing=false;
     summary.addEventListener('click',e=>{
       if(!live()||closing){if(closing)e.preventDefault();return}
       e.preventDefault();
       const open=!d.open;
       if(open)d.open=true;
       const items=Array.from(d.children).filter(el=>el!==summary);
       const height=d.offsetHeight-summary.offsetHeight;
       const frames=[{transform:'translateY(-10px) scaleY(.88)',opacity:0},{transform:'none',opacity:1}];
       // FLIP: só o estado nativo de details altera o fluxo. Sem animar height.
       const after=all('#gp-institutional-footer');
       function settle(){
         const before=after.map(el=>el.getBoundingClientRect().top);
         d.open=open;
         after.forEach((el,i)=>{const dy=before[i]-el.getBoundingClientRect().top;if(dy)enter(el,0,0,clamp(dy,-16,16))});
       }
       if(open)after.forEach(el=>enter(el,0,0,-Math.min(16,height)));
       const animations=items.map(el=>{
         el.style.transformOrigin='top';return move(el,open?frames:[...frames].reverse(),open?380:210);
       });
       if(!open){closing=true;Promise.allSettled(animations.map(a=>a?.finished)).then(()=>{settle();closing=false})}
     });
   }
 }
 function historyMotion(){
   const nav=$('.gp-anos');if(!nav)return;
   const links=all('a',nav),bar=add(nav,'gm-years');let previous=-1;
   function draw(){
     const i=links.findIndex(a=>a.hasAttribute('aria-current'));if(i<0)return;
     const middle=a=>a.offsetLeft+a.offsetWidth/2;
     const first=middle(links[0]),width=middle(links.at(-1))-first;
     bar.style.left=first+'px';bar.style.width=width+'px';
     bar.style.transform='scaleX('+((middle(links[i])-first)/Math.max(width,1))+')';
     if(previous!==i&&previous>=0&&innerWidth>=901)enter($('.gp-marcos'),0,i>previous?14:-14,0);
     previous=i;
   }
   new MutationObserver(draw).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']});
   addEventListener('resize',draw);draw();
 }
 function plots(){
   for(const chart of all('.plotly.html-widget')){
     let shown=false,done=false;
     const changes=new MutationObserver(show);
     const io=new IntersectionObserver(([e])=>{shown=e.isIntersecting;show()});
     function show(){
       if(done||!shown)return;
       const bars=all('.barlayer .point path',chart);if(!bars.length)return;
       done=true;io.disconnect();changes.disconnect();
       const horizontal=chart.data?.find(t=>t.type==='bar')?.orientation==='h';
       bars.slice(0,80).forEach((bar,i)=>{
         bar.style.transformBox='fill-box';bar.style.transformOrigin=horizontal?'left center':'center bottom';
         move(bar,[{transform:horizontal?'scaleX(.01)':'scaleY(.01)',opacity:.55},{transform:'none',opacity:1}],480,Math.min(i*32,220));
       });
     }
     changes.observe(chart,{childList:true,subtree:true});io.observe(chart);
   }
 }
 function filters(){
   const news=$('#gp-acervo-noticias');
   if(news){
     const list=()=>all('.nt,.gp-noticia-resultado',news).filter(el=>el.offsetWidth);
     const key=el=>$('h3 a,.nt-titulo-link',el)?.href;
     let old=new Map(),queued=false;
     const save=()=>{old=new Map(list().map(el=>[key(el),el.getBoundingClientRect()]))};
     for(const event of ['input','change','click'])news.addEventListener(event,save,true);
     new MutationObserver(()=>{
       if(queued||!old.size)return;
       queued=true;requestAnimationFrame(()=>{
         queued=false;
         for(const el of list()){
           const a=old.get(key(el));if(!a)continue;
           const b=el.getBoundingClientRect(),dx=clamp(a.left-b.left,-40,40),dy=clamp(a.top-b.top,-32,32);
           if((dx||dy)&&b.top<innerHeight&&b.bottom>0)move(el,[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],340);
         }
         old.clear();
       });
     }).observe(news,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
   }
   for(const tbody of all('table tbody')){
     let queued=false;
     new MutationObserver(()=>{
       if(queued)return;queued=true;requestAnimationFrame(()=>{
         queued=false;if(tbody.offsetWidth)move(tbody,[{opacity:.68},{opacity:1}],220);
       });
     }).observe(tbody,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
   }
 }
 if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',start);
 else start();
})();
