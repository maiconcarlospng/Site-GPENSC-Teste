/* GPENSC — visualizador 2D com copa vertical.
   Dados preservados do Quarto/CMS; sem dependências do código OneZoom. */
(()=>{'use strict';
const root=document.getElementById('gp49');if(!root)return;
const map=root.querySelector('#gp49-map'),rows=[...root.querySelectorAll('.gp49-line')];if(!map||!rows.length)return;
const names=rows.map(r=>r.querySelector('.gp49-line-name')?.textContent.trim()||'Registro');
let model,use3D=false;
const NS='http://www.w3.org/2000/svg',W=1200,H=900;
const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 1200 900');svg.setAttribute('role','group');svg.setAttribute('aria-label','Árvore interativa do conhecimento GPENSC');svg.style.cssText='width:100%;height:100%;display:block;touch-action:none;background:#fafbf8';map.replaceChildren(svg);
const el=(tag,attrs={},parent=svg)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.appendChild(e);return e;};
const defs=el('defs');
const linear=(id,stops,attrs={})=>{
 const gradient=el('linearGradient',{id,x1:'0%',y1:'0%',x2:'100%',y2:'70%',...attrs},defs);
 stops.forEach(([offset,color,opacity=1])=>el('stop',{offset,'stop-color':color,'stop-opacity':opacity},gradient));
};
linear('gp49-leaf-tone',[['0%','#163e32'],['53%','#23613d'],['100%','#6c9b41']]);
linear('gp49-leaf-alt',[['0%','#123f37'],['56%','#27664e'],['100%','#77a552']]);
linear('gp49-project-tone',[['0%','#345e2a'],['55%','#62923d'],['100%','#b7cf54']]);
for(const [id,bright,dark] of [
 ['gp49-fruit-person','#ffdf72','#c8420e'],
 ['gp49-fruit-defense','#ed8c77','#b93832'],
 ['gp49-fruit-work','#a6cb74','#4e803f']
]){
 const gradient=el('radialGradient',{id,cx:'32%',cy:'28%',r:'78%'},defs);
 el('stop',{offset:'0%','stop-color':bright},gradient);
 if(id==='gp49-fruit-person')el('stop',{offset:'58%','stop-color':'#f68b16'},gradient);
 el('stop',{offset:'100%','stop-color':dark},gradient);
}
svg.style.position='relative';
const undergrowth=el('g',{'aria-hidden':'true','pointer-events':'none'});
const limbs=el('g'),nodes=el('g');
// Pequenos brotos decorativos compartilham um desenho, sem alvos de clique.
let zoomAnimation=0;
const tips=[];
// O nome completo fica no título SVG, no aria-label e no cartão de detalhes.
const leafVisuals=new Map();
// Apenas um item destacado por vez. Sem bolhas, sombras ou overlays externos.
let selectedNode=null;
function setSelectedNode(node){
 if(selectedNode===node)return;
 if(selectedNode){
   selectedNode.classList.remove('gp49-selected');
   selectedNode.setAttribute('aria-pressed','false');
 }
 selectedNode=node||null;
 if(selectedNode){
   selectedNode.classList.add('gp49-selected');
   selectedNode.setAttribute('aria-pressed','true');
 }
}
function clearSelectedNode(){
  setSelectedNode(null);
  openedFruits.clear();
  refreshVisibility();
  updateProjectLabels();
}
// Posições das folhas e dimensões para cálculo de colisões.
const leafLayout=[];
const openedLines=new Set(),openedFruits=new Set();
let trunkOpen=true;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const camera={x:0,y:0,w:W,h:H};
// Na visão geral, somente as linhas de pesquisa têm nomes visíveis.
let overviewWidth=0;
function refreshLabelVisibility(){
 root.classList.toggle('gp49-zoom-details',overviewWidth>0&&camera.w<overviewWidth*.82);
}
function paint(){

 svg.setAttribute('viewBox',[camera.x,camera.y,camera.w,camera.h].join(' '));
 refreshLabelVisibility();
 updateProjectLabels();
}
function animate(to){const animation=++zoomAnimation;const start={...camera},t0=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:360;function frame(now){if(animation!==zoomAnimation)return;const t=duration?clamp((now-t0)/duration,0,1):1,k=t*t*t*(10-15*t+6*t*t);for(const key of ['x','y','w','h'])camera[key]=start[key]+(to[key]-start[key])*k;paint();if(t<1)requestAnimationFrame(frame);}requestAnimationFrame(frame);}
function focus(p,w=350){const h=w*map.clientHeight/Math.max(1,map.clientWidth);const panel=root.querySelector('#gp49-detail');const mobile=map.clientWidth<768;const obscured=panel&&!panel.hidden?Math.min(panel.offsetHeight/map.clientHeight,.65):0;const visibleCenterY=mobile?(1-obscured)*.5:.5;const visibleCenterX=mobile?.5:panel&&!panel.hidden?.37:.5;animate({x:p.x-w*visibleCenterX,y:p.y-h*visibleCenterY,w,h});}
function show(i, options={}){
 const row=rows[i],panel=root.querySelector('#gp49-detail');if(!panel)return;
 const header=document.createElement('div');header.className='gp49-detail-header';
 const heading=document.createElement('div');heading.className='gp49-detail-heading';
 const kind=document.createElement('p');kind.className='gp49-detail-kind';
 kind.textContent=options.kind||(row.dataset.branchType==='projeto'?'Projeto':'Linha de pesquisa');
 const title=document.createElement('h2');title.textContent=options.title||names[i];
 heading.append(kind,title);
 const returnFocus=document.activeElement;
 const close=document.createElement('button');
 close.type='button';close.textContent='Fechar';close.className='gp49-close';
 close.setAttribute('aria-label','Fechar detalhes da árvore');
 close.onclick=()=>{panel.hidden=true;clearSelectedNode();rows.forEach(r=>r.querySelector('button')?.setAttribute('aria-pressed','false'));(returnFocus?.closest('#gp49')?returnFocus:root.querySelector('#gp49-search'))?.focus({preventScroll:true});};
 header.append(heading,close);
 const content=document.createElement('div');content.className='gp49-detail-content';
 const body=row.querySelector('.gp49-line-body')?.cloneNode(true);
 if(body)content.append(body);
 panel.replaceChildren(header,content);
 panel.hidden=false;
 panel.scrollTop=0;
 updateProjectLabels();
 const guideText=root.querySelector('.gp49-step-hint .gp49-step-text');
 if(guideText)guideText.textContent='Selecionado: '+(options.title||names[i])+'. Consulte os vínculos no cartão.';
 rows.forEach((r,j)=>r.querySelector('button')?.setAttribute('aria-pressed',String(i===j)));
}

const point = (p, angle, distance) => ({
  x: p.x + distance * Math.cos(angle),
  y: p.y + distance * Math.sin(angle)
});
const coords=p=>p.x+' '+p.y;
const curve=points=>'M'+coords(points[0])+' C'+points.slice(1).map(coords).join(' ');
function branch(start,first,second,end,scale){
  return el('path',{d:curve([start,first,second,end]),fill:'none',
    stroke:'#825a3d','stroke-width':scale*.55,'stroke-linecap':'round'},limbs);
}
function projectMapName(name) {
  const acronym=name.match(/\(([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9-]{1,14})\)\s*$/)?.[1];
  if(acronym&&/[A-Z]{2}/.test(acronym))return acronym;
  const prefix=name.match(/^([A-ZÀ-Ÿ][A-ZÀ-Ÿ0-9-]{1,11})\s+[—–-]\s+/)?.[1];
  return prefix||name;
}
// Resumos apenas na copa. A busca, a lista e os detalhes usam o nome cadastrado.
const shortTopics=new Map([
  ['Saúde mental em populações vulneráveis','Saúde mental'],
  ['Políticas de alimentação e nutrição e de segurança alimentar e nutricional','Políticas alimentares'],
  ['Nutrição no contexto de emergências ambientais e sanitárias','Nutrição em emergências'],
  ['Comportamento Alimentar','Comportamento alimentar']
]);
function leaf(p,angle,r,index){
  tips[index] = p;
  const g = el('g',{transform:'translate('+p.x+' '+p.y+') scale('+r+')',
    role:'button',tabindex:0,'aria-label':names[index], 'aria-expanded':'false'},nodes);
  g.dataset.gpNodeIndex=String(index);
  g.style.cursor='pointer';
  leafVisuals.set(index,g);
  const isProject=rows[index].dataset.branchType==='projeto';
  const span=1.69;
  const outline='M0 -.77 C-.58 -1.04 -1 -.61 -1 -.1 C-1 .44 -.6 1.06 -.16 .85 Q0 .78 .17 .85 C.69 1.05 1 .39 1 -.1 C1 -.7 .54 -1.02 0 -.77Z';
  el('path',{d:outline,fill:isProject?'#c66a32':'#24553a'},g);
  el('path',{d:'M-.04 -.76 Q-.045 -1 -.21 -1.13 L-.1 -1.19 Q.06 -1 .03 -.76Z',fill:'#39483a'},g);
  el('path',{d:'M.04 -.91 Q.12 -1.26 .55 -1.19 Q.42 -.85 .04 -.91Z',fill:'#61805a'},g);
  if(isProject)el('circle',{r:1.45,fill:'transparent'},g);
  const maxChars=isProject?16:14;
  const displayName=isProject?projectMapName(names[index]):(shortTopics.get(names[index])||names[index]);
  const words=displayName.trim().split(/\s+/);
  const lines=[''];
  for(const word of words){
    const last=lines.length-1;
    if(lines[last] && lines[last].length+1+word.length>maxChars)lines.push(word);
    else lines[last]+=(lines[last]?' ':'')+word;
  }
  if(!isProject&&lines.length>4){
    lines.length=4;
    lines[3]=lines[3].replace(/ (de|em|e|da|do)$/i,'')+'…';
  }
  if(isProject){
    const extraLines=lines.length>2;
    lines.length=Math.min(lines.length,2);
    lines.forEach((line,i)=>{
      if(line.length>maxChars||(extraLines&&i===1))lines[i]=line.slice(0,maxChars-1).trimEnd()+'…';
    });
  }
  const longest=Math.max(...lines.map(line=>line.length),1);
  const font=Math.min(isProject ? .32 : .28,span/(longest*.50+.45),1.04/(lines.length*1.18));
  const title=el('text',{'text-anchor':'middle','font-size':font,
    'font-weight':'650','font-family':'Inter, Arial, sans-serif',
    fill:'#fffef7','pointer-events':'none','dominant-baseline':'middle',
    'paint-order':'stroke',stroke:'#244b31','stroke-opacity':'.62',
    'stroke-width':'.009',class:'gp49-leaf-text '+(rows[index].dataset.branchType==='linha'?'gp49-line-label':'gp49-project-label')},g);
  lines.forEach((line,i)=>el('tspan',{x:0,
    y:(i-(lines.length-1)/2)*font*1.18,'dominant-baseline':'middle'},title).textContent=line);
  leafLayout.push({index,center:{...p},angle,r,group:g,font,projectLabel:isProject?title:null});
  const select=()=>openNode(index,map.clientWidth<768);
  g.addEventListener('click',select);
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
}
// Hierarquia editorial: linhas -> projetos associados -> frutos cadastrados.

const lines=rows.map((r,i)=>({r,i})).filter(o=>o.r.dataset.branchType==='linha');
const projects=rows.map((r,i)=>({r,i})).filter(o=>o.r.dataset.branchType==='projeto');

const linked=new Set();
const forest=lines.map(o=>{
 const id=o.r.dataset.lineId||o.r.dataset.branchId;
 const children=projects.filter(p=>(p.r.dataset.lineId||'')===id);
 children.forEach(p=>linked.add(p.i));
 return {index:o.i,children:children.map(p=>({index:p.i,children:[]}))};
});
projects.filter(p=>!linked.has(p.i)).forEach(p=>forest.push({index:p.i,children:[]}));
function fruits(index,origin,angle,r){
 const scale=r*.48;
 const raw=rows[index].dataset.fruits;
 if(!raw)return;
 let items;try{items=JSON.parse(raw);}catch{return;}
 if(!Array.isArray(items)||!items.length)return;
 // Pequenos frutos clicáveis, distribuídos ao redor da extremidade do ramo.
 const unique=[...new Map(items.filter(x=>x&&x.nome).map(x=>[(x.tipo||'')+'|'+x.nome,x])).values()];
 const n=unique.length,radius=Math.max(3.3,scale*.258);
 const leaf=leafVisuals.get(index);
 const blade=leaf.querySelector('path');
 const labels=Array.from(leaf.querySelectorAll('tspan'),line=>line.getBBox()).filter(box=>box.width);
 function touchesLabel(a,d){
   const x=Math.cos(a)*d/r,y=Math.sin(a)*d/r;
   return labels.some(box=>Math.hypot(
     Math.max(0,box.x-x,x-box.x-box.width),
     Math.max(0,box.y-y,y-box.y-box.height)
   )<1.22*radius/r);
 }
 // Medir a borda da maçã nas coordenadas locais.
 function edgeDistance(a){
   const ray=svg.createSVGPoint();
   let lo=0,hi=1.35;
   for(let step=0;step<10;step++){
     const mid=(lo+hi)/2;
     ray.x=Math.cos(a)*mid;
     ray.y=Math.sin(a)*mid;
     if(blade.isPointInFill(ray))lo=mid;else hi=mid;
   }
   return lo*r;
 }
 unique.forEach((item,j)=>{
  const count=Math.min(10,n-10*Math.floor(j/10));
  const a=angle+(j%10-(count-1)/2)*Math.min(.48,2.7/count);
  let d=edgeDistance(a)+radius*(.23+.07*(j%2)+2.5*Math.floor(j/10));
  // Afastar só o fruto que encosta no texto, mantendo os demais na borda.
  for(let step=0;step<10&&touchesLabel(a,d);step++)d+=radius*.1;
  const p=point(origin,a,d),tone=item.tipo==='pessoa'?'gp49-fruit-person':
    item.tipo==='defesa'?'gp49-fruit-defense':'gp49-fruit-work';
  const fruitStem=branch(point(origin,angle,scale*.25),point(origin,angle,scale*.52),point(origin,a,d*.78),p,Math.max(1,scale*.115));
  fruitStem.dataset.gpFruitOwner=String(index);
  const g=el('g',{role:'button',tabindex:0,'aria-label':item.tipo+': '+item.nome},nodes);
  g.dataset.gpFruitOwner=String(index);
  g.style.cursor='pointer';
  // O círculo externo é o único alvo de seleção. Amplia o toque sem cobrir o desenho.
  el('circle',{cx:p.x,cy:p.y,r:radius*1.54,fill:'transparent',stroke:'none'},g);
  const art=el('g',{transform:'translate('+p.x+' '+p.y+') scale('+radius+') rotate('+(j%2?16:-14)+')',
    'pointer-events':'none','aria-hidden':'true'},g);
  el('path',{d:'M0 -.7 Q-.12 -1.18 .08 -1.52',fill:'none',stroke:'#62482d','stroke-width':.17,'stroke-linecap':'round'},art);
  el('path',{d:'M0 -1.05 Q.22 -1.86 1.04 -1.54 Q.86 -.89 0 -1.05Z',
    fill:'#548338',stroke:'#f8f8e6','stroke-width':.075},art);
  el('path',{d:'M0 -.85 C.64 -1.12 1.12 -.49 .98 .2 C.86 .83 .4 1.05 0 1 C-.55 1.06 -1 .56 -1 -.05 C-1 -.65 -.57 -1.09 0 -.85Z',
    fill:'url(#'+tone+')',stroke:'#fff7de','stroke-width':.115},art);
  el('path',{d:'M-.63 -.18 Q-.58 -.49 -.3 -.55',fill:'none',stroke:'#fff2c9',
    'stroke-width':.16,'stroke-linecap':'round',opacity:.85},art);
  if(item.tipo!=='pessoa'){
   // Rótulos de produções e defesas aparecem ao aproximar a árvore.
   const font=Math.max(5,Math.min(13,scale*.28));
   const side=Math.cos(a)>=0?1:-1;
   const labelX=p.x+side*(radius+font*.45);
   const label=el('text',{x:labelX,y:p.y,'text-anchor':side>0?'start':'end',
     'dominant-baseline':'middle','font-size':font,'font-weight':'650',
     'font-family':'Inter, Arial, sans-serif',fill:'#214c31',stroke:'#fbfcf8',
     'stroke-width':font*.23,'stroke-linejoin':'round','paint-order':'stroke',
     'pointer-events':'none',class:'gp49-fruit-label'},g);
   const labelLines=[''];
   for(const word of item.nome.trim().split(/\s+/)){
     const last=labelLines.length-1;
     if(labelLines[last]&&labelLines[last].length+word.length+1>32)labelLines.push(word);
     else labelLines[last]+=(labelLines[last]?' ':'')+word;
   }
   labelLines.forEach((line,i)=>el('tspan',{x:labelX,
     y:p.y+(i-(labelLines.length-1)/2)*font*1.14},label).textContent=line);
  }
  el('title',{},g).textContent=item.nome;
  const select=()=>{setSelectedNode(g);show(index,{title:item.nome,kind:item.tipo==='pessoa'?'Integrante':item.tipo==='defesa'?'Tese, dissertação ou defesa':'Produção científica'});};
  g.addEventListener('click',select);
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
 });
}
// Copa vertical. As coordenadas são apenas escolhas visuais. Os vínculos
// continuam vindo das linhas e dos projetos cadastrados pelo painel.
sizeViewport();

const portrait=map.clientWidth<map.clientHeight;
const stepX=portrait?192:clamp(210*map.clientWidth/Math.max(1,map.clientHeight),245,310);
const stepY=portrait?279:213;
// Silhueta contínua. O eixo central se afina da raiz ao topo.
const bark='#39483a';
const trunkPath=el('path',{fill:bark,d:
 'M-204 12 C-97 1 -81 7 -67 -97 C-53 -219 -34 -368 -26 -502 Q-11 -633 -77 -717 Q-36 -688 -11 -631 Q-7 -722 42 -814 C0 -686 25 -623 19 -531 C11 -436 41 -246 62 -105 C76 -10 103 -2 199 12 Q108 4 74 13 C28 26 9 2 -27 12 Q-64 23 -95 12 Q-135 4 -204 12Z'},limbs);
trunkPath.setAttribute('role','button');
trunkPath.setAttribute('tabindex','0');
trunkPath.setAttribute('aria-label','GPENSC: reenquadrar a árvore inteira');
trunkPath.setAttribute('aria-expanded','false');
trunkPath.style.cursor='pointer';
const branchPoints=[];
function limb(a,b,c,d,start,end){
  const edges=[[],[]];
  for(let i=0;i<=32;i++){
    const t=i/32,u=1-t;
    const at=k=>u**3*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t**3*d[k];
    const tangent=k=>u*u*(b[k]-a[k])+2*u*t*(c[k]-b[k])+t*t*(d[k]-c[k]);
    const angle=Math.atan2(tangent('y'),tangent('x'))+Math.PI/2;
    const p={x:at('x'),y:at('y')},width=end+(start-end)*u**1.45;
    if(i%4===0)branchPoints.push({...p,r:width});
    [-1,1].forEach((s,j)=>edges[j].push(coords(point(p,angle,width*s))));
  }
  const strip=j=>'M'+edges[j].join(' L')+' L'+edges[j+1].reverse().join(' L')+'Z';
  el('path',{d:strip(0),fill:bark},limbs);

  for(const [p,r] of [[a,start],[d,end]])el('circle',{cx:p.x,cy:p.y,r,fill:bark,'data-gp-decoration':'true'},limbs);

}
// Os lados da copa têm bifurcações comuns e alturas ligeiramente diferentes.
const joint=(side,level)=>({
  x:side*stepX*(level===0 ? .67 : level===1 ? .96 : .38),
  y:-317-level*stepY*.82+side*(level===1?23:-11)
});
function scaffold(){
  for(const side of [-1,1]){
    const foot={x:side*9,y:-211},low=joint(side,0),mid=joint(side,1),high=joint(side,2);

    limb(foot,{x:foot.x,y:-286},{x:low.x*.62,y:low.y+18},low,33,16);
    limb(low,{x:low.x*1.39,y:low.y-37},{x:mid.x*.82,y:mid.y+60},mid,16,11);
    limb({x:0,y:-211},{x:-side*21,y:-349},{x:high.x*1.18,y:high.y+167},high,28,12);
  }
}
function bough(to,thin){
  const side=to.x<0?-1:1;
  const level=clamp(Math.round((-to.y-365)/stepY),0,2);
  const inner=Math.abs(to.x)<stepX*.78;
  const a=inner&&level===0?{x:0,y:-222}:joint(side,inner?2:level===0?0:1);
  if(inner&&level===1){a.x=0;a.y=-264;}
  const dx=to.x-a.x,dy=to.y-a.y;
  const bend=inner?side*20:side*Math.min(56,Math.abs(dy)*.25);
  const b={x:a.x+dx*.22+bend,y:a.y+dy*.30-14};
  const c={x:to.x-dx*.19-side*24,y:to.y+Math.min(104,Math.abs(dy)*.44+12)};
  limb(a,b,c,to,thin?6:level===0?16:12,3);
}
const order=portrait ? ['L19','L6','L12','L18','L2','L3','L17','L16','L11','L1'] : ['L19','L6','L12','L18','L2','L1','L17','L16','L11','L3'];
const rank=item=>order.indexOf(rows[item.index].dataset.lineId);
const canopy=forest.filter(item=>rows[item.index].dataset.branchType==='linha')
 .sort((a,b)=>(rank(a)<0?Infinity:rank(a))-(rank(b)<0?Infinity:rank(b)));
const independent=forest.filter(item=>rows[item.index].dataset.branchType==='projeto');
const tiers=Math.max(1,Math.round(Math.sqrt(canopy.length)));
let cursor=0;
for(let level=0;level<tiers;level++){
  const count=Math.floor((canopy.length-cursor)/(tiers-level));
  for(let slot=0;slot<count;slot++){
    const item=canopy[cursor++];
    const fraction=count===1?0:2*slot/(count-1)-1;
    const side=fraction<0?-1:1;
    const x=fraction*stepX*Math.max((count-1)/2,[1.22,1.64,1.33][level]||1.48);
    const y=-385-level*stepY-(level===2&&!portrait?64:0)+Math.abs(fraction)*(level===0?42:level===1?24:portrait?126:196)+side*(level===1?16:-8);
    const center={x:x+(fraction===0?(level===0?-.29:.23)*stepX:0),y};
    const tilt=[.24,.32,.38][level%3]+.085*Math.sin(slot*3.8+level);
    const angle=side<0?-Math.PI+tilt:-tilt;
    const radius=(portrait?81:88)*(names[item.index].length>34?1.08:1);
    leaf(center,angle,radius,item.index);
    item.children.forEach((child,j)=>{
      const lift=portrait ? ([-1.15,.15,.41][level]??.4) : .21;
      const direction=Math.abs(fraction)<.6 ? -Math.PI/2 : (side<0?-Math.PI+lift:-lift);
      const a=direction+(j-(item.children.length-1)/2)*.67;
      const tip=point(center,a,radius+65);
      leaf(tip,a,30,child.index);
    });
  }
}
independent.forEach((item,i)=>{
  const side=i%2?-1:1;
  leaf({x:portrait?-side*stepX*.51:side*(stepX*1.72+100),y:-350-stepY*((portrait?2.56:1.68)+Math.floor(i/2)*.65)},portrait?-Math.PI/2-side*.28:(side<0?-2.7:-.44),30,item.index);
});
// Na visão geral ficam apenas as linhas e os projetos.
for(const {i} of lines)openedLines.add(i);

const trunkLabel=el('text',{x:0,y:-98,'text-anchor':'middle','font-size':'23','font-weight':'750','letter-spacing':'2','fill':'#fff8e8','stroke':'#463b2e','stroke-width':'3','paint-order':'stroke','pointer-events':'auto','role':'button','tabindex':'0','aria-label':'GPENSC: abrir ou fechar os galhos','aria-expanded':'false'},nodes);
trunkLabel.textContent='GPENSC';
trunkLabel.setAttribute('aria-label','GPENSC: reenquadrar a árvore inteira');
trunkLabel.style.cursor='pointer';

const projectParent=new Map();
for(const part of forest){
  for(const child of part.children)projectParent.set(child.index,part.index);
}
function separateLeafArtwork(){
 const projection=(leaf,ux,uy)=>{
   const parallel=ux*Math.cos(leaf.angle)+uy*Math.sin(leaf.angle);
   const perpendicular=-ux*Math.sin(leaf.angle)+uy*Math.cos(leaf.angle);
   return Math.hypot(leaf.r*1.10*parallel,leaf.r*.87*perpendicular);
 };
 for(let pass=0;pass<26;pass++){
   let collisions=0;
   for(let i=0;i<leafLayout.length;i++){
     const a=leafLayout[i];
     for(let j=i+1;j<leafLayout.length;j++){
       const b=leafLayout[j];
       let dx=b.center.x-a.center.x,dy=b.center.y-a.center.y;
       let distance=Math.hypot(dx,dy);
       if(distance<.001){
         const angle=(i*1.618+j*.73)*Math.PI;
         dx=Math.cos(angle);dy=Math.sin(angle);distance=1;
       }
       const ux=dx/distance,uy=dy/distance;
       const gap=8+.155*(a.r+b.r);
       const required=projection(a,ux,uy)+projection(b,ux,uy)+gap;
       const overlap=required-distance;
       if(overlap<=.35)continue;
       collisions++;
       // As folhas menores cedem mais; folhas maiores preservam seu lugar.
       const wa=1/Math.pow(Math.max(a.r,4),1.7);
       const wb=1/Math.pow(Math.max(b.r,4),1.7);
       const push=overlap*.82;
       a.center.x-=ux*push*wa/(wa+wb);
       a.center.y-=uy*push*wa/(wa+wb);
       b.center.x+=ux*push*wb/(wa+wb);
       b.center.y+=uy*push*wb/(wa+wb);
     }
   }
   if(!collisions)break;
 }
 for(const leaf of leafLayout){
   const to=leaf.center;
   leaf.group.setAttribute('transform',
     'translate('+to.x+' '+to.y+') scale('+leaf.r+')');
   tips[leaf.index]=to;
   if(!projectParent.has(leaf.index))bough(to,!!leaf.projectLabel);
 }
}
scaffold();
separateLeafArtwork();
// Os frutos são posicionados depois da separação das folhas, no mesmo referencial.
for(const {index,center,angle,r,projectLabel} of leafLayout){
  const parent=projectParent.get(index);
  if(parent!==undefined){
    const from=tips[parent];
    const stem=el('path',{d:'M'+from.x+' '+from.y+' Q'+(center.x*.55+from.x*.45+10)+' '+(center.y*.55+from.y*.45)+' '+center.x+' '+center.y,
      fill:'none',stroke:bark,'stroke-width':Math.max(4,r*.19)},limbs);
    stem.dataset.gpProjectParent=String(parent);
  }
  fruits(index,center,angle,r);
}
// Grupos de folhas com nervura em negativo, sem sobrepor áreas interativas.
function foliage(){
  const occupied=leafLayout.map(({center,r})=>({...center,r:r*1.10+5}));
  occupied.push(...branchPoints);
  const palette=['#527650','#739067'];
  const extent=stepX*2.15;
  const top=stepY*2+608;
  const free=(p,r)=>occupied.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>q.r+r);
  function blade(base,angle,len){
    const p=point(base,angle,len*.52);
    if(p.y> -206||p.y< -top||Math.abs(p.x)>extent||!free(p,len*.46))return;
    occupied.push({...p,r:len*.48});
    el('path',{d:'M0 .035 Q.31 -.058 .76 0 Q.4 -.01 0 -.045 C-.03 -.44 .41 -.42 1 0 C.52 .42 .04 .46 0 .035Z',
      transform:'translate('+coords(base)+') rotate('+angle*180/Math.PI+') scale('+len+')',
      fill:palette[occupied.length%palette.length]},undergrowth);
    return true;
  }
  const scale=portrait ? .83 : 1;
  const sprout=(p,a,len)=>{
    const tip=point(p,a,len*.58);
    if(!blade(tip,a-.16,len*.67))return;
    const control=point(p,a+.25,len*.35);
    el('path',{d:'M'+coords(p)+' Q'+coords(control)+' '+coords(tip),stroke:bark,'stroke-width':2.7,fill:'none'},undergrowth);


  };
  for(const [i,p] of branchPoints.entries()){
    if(i%4!==1||p.y>-286||p.r<6)continue;
    const side=p.x<0?-1:1;
    for(const t of [-1.28,.88]){
      sprout(p,-Math.PI/2+side*t+.25*Math.sin(i),scale*82);
    }
  }
  for(const {center,r,projectLabel,index} of leafLayout){
    if(projectLabel)continue;
    const side=center.x<0?-1:1;
    for(const tilt of [-1.31,1.85,-.52]){
      const angle=-Math.PI/2+side*tilt+Math.sin(index*2+tilt)*.26;
      sprout(point(center,angle,r*.91),angle,scale*(68+12*Math.cos(index+tilt)));
    }
  }
}
foliage();
// Exibir um único nome completo por vez, inclusive durante a navegação por teclado.
const tooltip=document.createElement('div');
tooltip.hidden=true;
tooltip.setAttribute('aria-hidden','true');
tooltip.style.cssText='position:absolute;z-index:2;pointer-events:none;padding:6px 10px;background:#fff;color:#204b32;font:600 13px/1.35 var(--gp-fonte,Arial,sans-serif);max-width:min(240px,70vw);text-align:center;border:1px solid #dbe5d9;border-radius:6px;overflow-wrap:anywhere';
map.append(tooltip);
function previewName(group,index){
  if(use3D||group===selectedNode)return;
  tooltip.textContent=names[index];
  tooltip.hidden=false;
  const bounds=map.getBoundingClientRect(),box=group.querySelector('path').getBoundingClientRect();
  const x=box.left-bounds.left+(box.width-tooltip.offsetWidth)/2;
  const y=box.top-bounds.top-tooltip.offsetHeight-7;
  tooltip.style.left=clamp(x,4,map.clientWidth-tooltip.offsetWidth-4)+'px';
  tooltip.style.top=(y<4?box.bottom-bounds.top+7:y)+'px';
}
for(const {group,index} of leafLayout){
  group.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')previewName(group,index);});
  group.addEventListener('focus',()=>previewName(group,index));
  for(const event of ['pointerleave','blur','pointerdown']){
    group.addEventListener(event,()=>{tooltip.hidden=true;});
  }
}
const instruction=document.createElement('div');
instruction.className='gp49-step-hint';
instruction.setAttribute('role','group');
instruction.setAttribute('aria-label','Orientações e atalhos da árvore');
const helpHeading=document.createElement('strong');
helpHeading.className='gp49-help-heading';
helpHeading.textContent='Explore a árvore';
const helpText=document.createElement('span');
helpText.className='gp49-step-text';
const defaultHelp=matchMedia('(pointer:coarse)').matches
 ? 'Arraste para navegar, use + e − para aproximar e toque nas maçãs para ver os detalhes.'
 : 'Arraste para navegar, use a roda do mouse para aproximar e clique nas maçãs para ver os detalhes.';
helpText.textContent=defaultHelp;
const fitButton=document.createElement('button');
fitButton.type='button';
fitButton.className='gp49-help-button';
fitButton.textContent='Ver árvore inteira';
fitButton.setAttribute('aria-label','Reenquadrar a árvore inteira');
function resetTree(){
 clearSelectedNode();
 const panel=root.querySelector('#gp49-detail');
 if(panel)panel.hidden=true;
 rows.forEach(r=>r.querySelector('button')?.setAttribute('aria-pressed','false'));
 helpText.textContent=use3D?orbitHelp:defaultHelp;
 if(use3D)model.reset();else fit();
}
fitButton.addEventListener('click',resetTree);
const key=document.createElement('details');
key.className='gp-tree-key';
const legend3D='<summary>Legenda</summary><div><span style="color:#34643b">⬤</span> Linha de pesquisa<br><span style="color:#82965a">⬤</span> Projeto (folha menor)<br><span style="color:#cc5510">●</span> Integrante · <span style="color:#b93832">●</span> Defesa · <span style="color:#4e803f">●</span> Produção</div>';
const legend2D=legend3D.replace('#34643b','#25563a').replace('#82965a','#c66a32')
 .replace('Projeto (folha menor)','Projeto (maçã menor)');
key.innerHTML=legend2D;
const helpToggle=document.createElement('button');
helpToggle.type='button';
helpToggle.className='gp49-help-toggle';
const helpBody=document.createElement('div');
helpBody.id='gp49-orientacoes';
helpBody.className='gp49-help-body';
helpBody.append(helpHeading,helpText,key,fitButton);
helpToggle.setAttribute('aria-controls',helpBody.id);
function showHelp(open){
 helpBody.hidden=!open;
 helpToggle.setAttribute('aria-expanded',String(open));
 helpToggle.textContent=open?'Recolher orientações':'Como explorar a árvore';
}
helpToggle.addEventListener('click',()=>showHelp(helpBody.hidden));
instruction.append(helpToggle,helpBody);
showHelp(false);
map.parentElement.append(instruction);
function updateProjectLabels(){
  tooltip.hidden=true;
  // Só revelar texto que já cabe na folha e possui tamanho legível no zoom atual.
  const pixelsPerUnit=Math.min(map.clientWidth/camera.w,map.clientHeight/camera.h);
  for(const {group,projectLabel,r,font} of leafLayout){
    if(!projectLabel)continue;
    group.classList.toggle('gp49-project-readable',r*font*pixelsPerUnit>=9);
  }
}
function branchVisible(index){
  return trunkOpen&&(!projectParent.has(index)||openedLines.has(projectParent.get(index)));
}
function refreshVisibility(){
  for(const path of limbs.children){
    let visible=path===trunkPath;
    if(!visible&&trunkOpen){
      const owner=path.dataset.gpFruitOwner;
      const parent=path.dataset.gpProjectParent;
      visible=owner!==undefined?(openedFruits.has(Number(owner))&&branchVisible(Number(owner))):
        parent!==undefined?openedLines.has(Number(parent)):true;
    }
    path.style.visibility=visible?'visible':'hidden';
    path.style.pointerEvents=path.dataset.gpDecoration==='true'?'none':(visible?'auto':'none');
  }
  for(const child of nodes.children){
    let visible=child===trunkLabel;
    if(!visible&&trunkOpen){
      const owner=child.dataset.gpFruitOwner;
      const branchIndex=child.dataset.gpNodeIndex;
      visible=owner!==undefined?(openedFruits.has(Number(owner))&&branchVisible(Number(owner))):
        branchIndex!==undefined?branchVisible(Number(branchIndex)):true;
    }
    child.style.visibility=visible?'visible':'hidden';
    child.style.pointerEvents=visible?'auto':'none';
  }
  const expanded=String(trunkOpen);
  trunkPath.setAttribute('aria-expanded',expanded);
  trunkLabel.setAttribute('aria-expanded',expanded);
  for(const [i,g] of leafVisuals){
    g.setAttribute('aria-expanded',String(openedFruits.has(i)||openedLines.has(i)));
  }
  if(!use3D&&root.querySelector("#gp49-detail")?.hidden)helpText.textContent=defaultHelp;
}
function openTrunk(){
  // O tronco reenquadra a visualização sem esconder partes da árvore.
  resetTree();
  refreshVisibility();
}
function revealBranch(index){
  trunkOpen=true;
  const parent=projectParent.get(index);
  if(parent!==undefined)openedLines.add(parent);
  refreshVisibility();
}
function openNode(index,moveCamera=false){
  // A seleção abre detalhes, nunca recolhe ramos já desenhados.
  if(use3D){model.focus(index);show(index);return;}
  openedFruits.clear();
  openedFruits.add(index);
  revealBranch(index);
  setSelectedNode(leafVisuals.get(index));
  show(index);
  if(moveCamera&&tips[index]){
    const leaf=leafLayout.find(l=>l.index===index);
    focus(tips[index],Math.max(130,leaf.r*(map.clientWidth<768?3.4:6)));
  }
}
for(const target of [trunkPath,trunkLabel]){
  target.addEventListener('click',openTrunk);
  target.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();openTrunk();}
  });
}
function fit(){
 zoomAnimation++;
 root.classList.remove('gp49-zoom-details');
 // Elementos ocultos ainda participam de getBBox() do grupo. Medir apenas
 // ramos visíveis, convertendo as caixas locais ao sistema de coordenadas do SVG.
 if(!map.clientWidth||!map.clientHeight)return;
 const matrix=svg.getScreenCTM();
 if(!matrix)return;
 const inverse=matrix.inverse();
 const points=[];
 for(const layer of [limbs,nodes]){
   for(const child of layer.children){
     if(child.style.visibility==='hidden'||child.style.display==='none')continue;
     const target=child.dataset.gpFruitOwner!==undefined ? child.querySelector('circle')||child : child;
     const box=target.getBBox(),ctm=child.getScreenCTM();
     if(!ctm||(!box.width&&!box.height))continue;
     const m=inverse.multiply(ctm);
     for(const [x,y] of [[box.x,box.y],[box.x+box.width,box.y],[box.x,box.y+box.height],[box.x+box.width,box.y+box.height]]){
       const p=svg.createSVGPoint();p.x=x;p.y=y;points.push(p.matrixTransform(m));
     }
   }
 }
 if(!points.length)return;
 const minX=Math.min(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y));
 const maxX=Math.max(...points.map(p=>p.x)),maxY=Math.max(...points.map(p=>p.y));
 const aspect=map.clientWidth/Math.max(1,map.clientHeight);
 const compact=map.clientWidth<600&&aspect<1;
 const width=(maxX-minX)*(portrait?1.045:1.08),height=(maxY-minY)*(compact?Math.max(1.17,map.clientHeight/Math.max(250,map.clientHeight-234)):1.14);
 camera.w=Math.max(width,height*aspect,120);
 camera.h=camera.w/aspect;
 camera.x=(minX+maxX-camera.w)/2;
 camera.y=(minY+maxY-camera.h)/2;
 overviewWidth=camera.w;
 paint();
}
function zoom(f,pt){if(use3D){model.zoom(1/f);return;}const w=clamp(camera.w*f,90,3500),scale=w/camera.w,h=camera.h*scale;const a=pt||{x:camera.x+camera.w/2,y:camera.y+camera.h/2};animate({x:a.x-(a.x-camera.x)*scale,y:a.y-(a.y-camera.y)*scale,w,h});}
const world=(x,y)=>{const p=svg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(svg.getScreenCTM().inverse());};
svg.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-180,180)*.0018),world(e.clientX,e.clientY));},{passive:false});
const pointers=new Map();let gesture=null;
svg.addEventListener('pointerdown',e=>{if(e.target.closest('[role=button]'))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});svg.setPointerCapture(e.pointerId);gesture={camera:{...camera},points:[...pointers.values()]};});
svg.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const ps=[...pointers.values()];if(ps.length===1&&gesture){zoomAnimation++;const s=camera.w/map.clientWidth;camera.x=gesture.camera.x-(ps[0].x-gesture.points[0].x)*s;camera.y=gesture.camera.y-(ps[0].y-gesture.points[0].y)*s;paint();}else if(ps.length===2){const d=Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y),old=gesture.points.length===2?Math.hypot(gesture.points[0].x-gesture.points[1].x,gesture.points[0].y-gesture.points[1].y):d;zoomAnimation++;const w=clamp(gesture.camera.w*old/d,90,3500),h=w*map.clientHeight/Math.max(1,map.clientWidth);camera.w=w;camera.h=h;camera.x=gesture.camera.x+(gesture.camera.w-w)/2;camera.y=gesture.camera.y+(gesture.camera.h-h)/2;paint();}});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(ev,e=>{pointers.delete(e.pointerId);gesture=null;});
const home=document.createElement('button');
home.type='button';
home.id='gp49-home';
home.title='Reenquadrar árvore';
home.setAttribute('aria-label',home.title);
home.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="3"/></svg>';
home.addEventListener('click',resetTree);
root.querySelector('.gp49-tools').append(home);
root.querySelector('#gp49-in')?.addEventListener('click',()=>zoom(.72));
root.querySelector('#gp49-out')?.addEventListener('click',()=>zoom(1.38));
const directory=root.querySelector('#gp49-directory');
const search=directory.querySelector('#gp49-search');
const list=directory.querySelector('#gp49-lines');
const status=directory.querySelector('#gp49-empty');
const toggle=document.createElement('button');
toggle.type='button';
toggle.setAttribute('aria-controls',list.id);
toggle.textContent='Ver lista';
search.after(toggle);
map.parentElement.appendChild(directory);
const normalize=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
const normalizedNames=names.map(normalize);
search.placeholder='Tema, pessoa ou produção';
search.setAttribute('aria-label','Buscar por tema, pessoa ou produção');
const related=rows.map(row=>{
  try {
    return JSON.parse(row.dataset.fruits || '[]').filter(f=>f.nome)
      .map(f=>({type:f.tipo,name:f.nome,key:normalize(f.nome)}));
  } catch { return []; }
});
let scope='';
const filters=document.createElement('div');
filters.className='gp49-scopes';
filters.setAttribute('role','group');
filters.setAttribute('aria-label','Filtrar resultados por tipo');
for(const [value,label] of [['','Todos'],['linha','Linhas'],['projeto','Projetos']]){
  const button=document.createElement('button');
  button.type='button';
  button.value=value;
  button.textContent=label;
  button.addEventListener('click',()=>{scope=value;filterDirectory()});
  filters.append(button);
}
list.before(filters,status);
let listOpen=false;
let matches=[];
function filterDirectory(){
  const term=normalize(search.value);
  matches=[];
  rows.forEach((row,i)=>{
    row.querySelector('.gp49-match')?.remove();
    const direct=normalizedNames[i].includes(term);
    const hit=direct?null:related[i].find(item=>item.key.includes(term));
    row.hidden=Boolean((scope && row.dataset.branchType!==scope)||(!direct&&!hit));
    if(hit&&!row.hidden){
      const hint=document.createElement('small');
      hint.className='gp49-match';
      hint.textContent=hit.name;
      row.querySelector('.gp49-line-name').append(hint);
    }
    if(!row.hidden)matches.push(i);
  });
  filters.hidden=!listOpen;
  for(const button of filters.children)button.setAttribute('aria-pressed',String(button.value===scope));
  list.hidden=!listOpen||!matches.length;
  toggle.setAttribute('aria-expanded',String(listOpen));
  toggle.textContent=listOpen?'Fechar lista':'Ver lista';
  status.hidden=!listOpen;
  status.textContent=matches.length===0?'Nenhuma linha ou projeto corresponde à busca.':
    matches.length===1?'1 resultado':matches.length+' resultados';
}
function selectResult(index){
  listOpen=false;
  filterDirectory();
  search.focus({preventScroll:true});
  openNode(index,true);
  root.querySelector('#gp49-detail .gp49-close')?.focus({preventScroll:true});
}
search.addEventListener('input',()=>{listOpen=true;filterDirectory()});
directory.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&listOpen){
    event.preventDefault();listOpen=false;filterDirectory();search.focus();
  }
  if(event.target===search&&event.key==='Enter'&&matches.length){
    event.preventDefault();selectResult(matches[0]);
  }
});
toggle.addEventListener('click',()=>{listOpen=!listOpen;filterDirectory()});
rows.forEach((row,i)=>row.querySelector('button')?.addEventListener('click',()=>selectResult(i)));
filterDirectory();
map.addEventListener('keydown',e=>{
 if(e.target!==map)return;
 if(e.key==='+'||e.key==='=')zoom(.75);
 else if(e.key==='-')zoom(1.3);
 else if(e.key==='Home')resetTree();
 else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   if(use3D){
     e.preventDefault();
     model.turn(e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0,e.key==='ArrowUp'?-.13:e.key==='ArrowDown'?.13:0);
     return;
   }
   zoomAnimation++;
   if(e.key==='ArrowLeft')camera.x-=camera.w*.1;
   if(e.key==='ArrowRight')camera.x+=camera.w*.1;
   if(e.key==='ArrowUp')camera.y-=camera.h*.1;
   if(e.key==='ArrowDown')camera.y+=camera.h*.1;
   paint();
 }else return;
 e.preventDefault();
});
function sizeViewport(){
  const top=Math.max(0,root.getBoundingClientRect().top+window.scrollY);
  root.style.setProperty('--gp49-measured-top',top+'px');
}
window.addEventListener('resize',()=>{
  sizeViewport();
  if(use3D)return;
  const inOverview=!root.classList.contains('gp49-zoom-details');
  if(inOverview){fit();return;}
  const h=camera.w*map.clientHeight/Math.max(1,map.clientWidth);
  camera.y+=(camera.h-h)/2;
  camera.h=h;
  paint();
},{passive:true});
function focusTrunk(){
 const aspect=map.clientWidth/Math.max(1,map.clientHeight);
 const w=map.clientWidth<768?Math.max(410,aspect*650):Math.max(620,aspect*500);
 const h=w/aspect;
 const center={x:0,y:-110};
 camera.x=center.x-w*.5;camera.y=center.y-h*.5;camera.w=w;camera.h=h;
 paint();
}
// Inicialização integral num único quadro: os mesmos elementos já estão montados.
refreshVisibility();root.classList.add('gp49-ready');fit();
const mode=document.createElement('button');
mode.type='button';
mode.className='gp-mode';
const cue=document.createElement('div');
cue.className='gp-orbit';
cue.textContent='3D · Arraste para girar';
cue.hidden=true;
map.parentElement.append(cue);
const orbitHelp='Arraste para girar, use + e − ou dois dedos para o zoom. Desloque com dois dedos ou Shift e arraste. Selecione folhas e frutos para ver os vínculos.';
function switchMode(on){
  use3D=on;
  key.innerHTML=on?legend3D:legend2D;
  tooltip.hidden=true;
  model.stage.hidden=!on;
  svg.style.setProperty('display',on?'none':'block','important');
  svg.setAttribute('aria-hidden',String(on));
  cue.hidden=!on;
  mode.textContent=on?'2D':'3D';
  mode.title=on?'Ver mapa 2D':'Ver árvore 3D';
  mode.setAttribute('aria-label',mode.title);
  helpText.textContent=on?orbitHelp:defaultHelp;
  if(on){zoomAnimation++;model.resize();}else fit();
}
function fallback(){
  if(model)switchMode(false);
  mode.remove();
  cue.hidden=false;
  cue.textContent='Mapa 2D · 3D indisponível neste navegador';
}
import('./copa-3d.js?v=plano1').then(({createTree})=>{
  model=createTree({map,forest,names,related,shortName:projectMapName,lost:fallback,
    select(index,record){
      listOpen=false;filterDirectory();
      if(record){
        model.focus(index);
        show(index,{title:record.name,kind:record.type==='pessoa'?'Integrante':record.type==='defesa'?'Tese, dissertação ou defesa':'Produção científica'});
      }else openNode(index);
      root.querySelector('#gp49-detail .gp49-close')?.focus({preventScroll:true});
    }
  });
  const captions=document.createElement('button');
  captions.type='button';
  captions.textContent='Ocultar nomes';
  captions.setAttribute('aria-pressed','true');
  captions.onclick=()=>{
    const hidden=model.stage.classList.toggle('gp-no-names');
    captions.textContent=hidden?'Mostrar nomes':'Ocultar nomes';
    captions.setAttribute('aria-pressed',String(!hidden));
  };
  cue.append(captions);
  map.append(model.stage);
  root.querySelector('.gp49-tools').prepend(mode);
  mode.onclick=()=>switchMode(!use3D);
  window.addEventListener('hashchange',()=>{
    if(model.available)switchMode(location.hash.toLowerCase()!=='#2d');
  });
  if(model.available)switchMode(location.hash.toLowerCase()!=='#2d');else fallback();
}).catch(fallback);
})();
