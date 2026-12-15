/* Navegação da linha do tempo histórica do GPENSC — somente setas. */
(() => {
  'use strict';
  const timeline=document.querySelector('.historia-linha-tempo');
  if(!timeline||timeline.dataset.navigationReady==='true')return;
  const items=[...timeline.querySelectorAll('.historia-item')];
  if(items.length<2)return;
  timeline.dataset.navigationReady='true';
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const controls=document.createElement('nav');
  controls.className='historia-controles historia-controles-setas';
  controls.setAttribute('aria-label','Navegação pela linha do tempo');
  const activeIndex=()=>{
    const center=timeline.scrollLeft+timeline.clientWidth/2;
    let best=0,dist=Infinity;
    items.forEach((item,i)=>{const mid=item.offsetLeft+item.offsetWidth/2;const d=Math.abs(mid-center);if(d<dist){dist=d;best=i;}});
    return best;
  };
  const scrollToItem=i=>timeline.scrollTo({left:Math.max(0,items[i].offsetLeft-4),behavior:reduced.matches?'auto':'smooth'});
  const makeButton=(label,glyph,delta)=>{
    const b=document.createElement('button');b.type='button';b.className='historia-controle-seta';
    b.setAttribute('aria-label',label);b.textContent=glyph;
    b.addEventListener('click',()=>scrollToItem(Math.max(0,Math.min(items.length-1,activeIndex()+delta))));
    return b;
  };
  const prev=makeButton('Marco anterior','‹',-1),next=makeButton('Próximo marco','›',1);
  controls.append(prev,next);timeline.parentNode.insertBefore(controls,timeline);
  let ticking=false;
  const update=()=>{const i=activeIndex();prev.disabled=i===0;next.disabled=i===items.length-1;ticking=false;};
  timeline.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(update);ticking=true;}},{passive:true});
  window.addEventListener('resize',update,{passive:true});update();
})();