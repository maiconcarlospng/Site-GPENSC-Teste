/* Navegação da linha do tempo histórica do GPENSC. */
(() => {
  'use strict';
  const timeline=document.querySelector('.historia-linha-tempo');
  if(!timeline||timeline.dataset.navigationReady==='true')return;
  const items=[...timeline.querySelectorAll('.historia-item')];
  if(items.length<2)return;
  timeline.dataset.navigationReady='true';
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const controls=document.createElement('nav');controls.className='historia-controles';controls.setAttribute('aria-label','Navegação pela linha do tempo');
  const progress=document.createElement('div');progress.className='historia-progresso';
  const labels=document.createElement('div');labels.className='historia-progresso-legenda';
  const year=document.createElement('strong');year.className='historia-progresso-ano';year.setAttribute('aria-live','polite');
  const count=document.createElement('span');count.className='historia-progresso-contagem';labels.append(year,count);
  const range=document.createElement('input');range.type='range';range.min='0';range.max=String(items.length-1);range.step='1';range.value='0';range.className='historia-progresso-range';range.setAttribute('aria-label','Percorrer os marcos históricos');progress.append(labels,range);
  const activeIndex=()=>{let best=0,dist=Infinity;items.forEach((item,i)=>{const d=Math.abs(item.offsetLeft-timeline.offsetLeft-timeline.scrollLeft);if(d<dist){dist=d;best=i;}});return best;};
  const scrollToItem=i=>timeline.scrollTo({left:Math.max(0,items[i].offsetLeft-timeline.offsetLeft-4),behavior:reduced.matches?'auto':'smooth'});
  const makeButton=(label,glyph,delta)=>{const b=document.createElement('button');b.type='button';b.className='historia-controle-seta';b.setAttribute('aria-label',label);b.textContent=glyph;b.addEventListener('click',()=>scrollToItem(Math.max(0,Math.min(items.length-1,activeIndex()+delta))));return b;};
  const prev=makeButton('Marco anterior','‹',-1),next=makeButton('Próximo marco','›',1);controls.append(prev,progress,next);timeline.parentNode.insertBefore(controls,timeline);
  let ticking=false;
  const update=()=>{const i=activeIndex();range.value=String(i);year.textContent=items[i].querySelector('.historia-ano')?.textContent?.trim()||'';count.textContent=(i+1)+' de '+items.length+' marcos';prev.disabled=i===0;next.disabled=i===items.length-1;ticking=false;};
  range.addEventListener('input',()=>scrollToItem(Number(range.value)));
  timeline.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(update);ticking=true;}},{passive:true});
  window.addEventListener('resize',update,{passive:true});update();
})();