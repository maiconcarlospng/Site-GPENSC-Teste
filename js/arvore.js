/* GPENSC — mapa SVG e copa 3D com a mesma hierarquia editorial. */
(()=>{'use strict';
const root=document.getElementById('gp49');if(!root)return;
const map=root.querySelector('#gp49-map'),rows=[...root.querySelectorAll('.gp49-line')];if(!map||!rows.length)return;
const names=rows.map(r=>r.querySelector('.gp49-line-name')?.textContent.trim()||'Registro');
let model,use3D=false;
const NS='http://www.w3.org/2000/svg',W=1200,H=900;
const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 1200 900');svg.setAttribute('role','group');svg.setAttribute('aria-label','Árvore fractal interativa do conhecimento GPENSC');svg.style.cssText='width:100%;height:100%;display:block;touch-action:none;background:#fbfcf8';map.replaceChildren(svg);
const el=(tag,attrs={},parent=svg)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.appendChild(e);return e;};
// Materiais SVG leves: sem imagens raster, filtros pesados ou alterações na geometria.
const defs=el('defs');
const linear=(id,stops,attrs={})=>{
 const gradient=el('linearGradient',{id,x1:'0%',y1:'0%',x2:'100%',y2:'70%',...attrs},defs);
 stops.forEach(([offset,color])=>el('stop',{offset,'stop-color':color},gradient));
};
// Um único campo de cor atravessa o tronco e os galhos, evitando "pedaços" de textura.
linear('gp49-bark-tone',[['0%','#78624e'],['48%','#806b55'],['100%','#715e4a']],
 {gradientUnits:'userSpaceOnUse',x1:'-500',y1:'-650',x2:'1100',y2:'700'});
for(const [id,bright,dark] of [
 ['gp49-fruit-person','#ffb943','#cc5510'],
 ['gp49-fruit-defense','#ed8c77','#b93832'],
 ['gp49-fruit-work','#a6cb74','#4e803f']
]){
 const gradient=el('radialGradient',{id,cx:'32%',cy:'28%',r:'78%'},defs);
 el('stop',{offset:'0%','stop-color':bright},gradient);
 el('stop',{offset:'100%','stop-color':dark},gradient);
}
// Sem padrões repetidos sobrepostos: o acabamento é parte do preenchimento SVG.
const limbs=el('g'),nodes=el('g');
let zoomAnimation=0;
const tips=[];
// Visibilidade integral desde a primeira renderização, sem alterar nenhum desenho ou ramo.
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
function clearSelectedNode(){setSelectedNode(null);}
const openedLines=new Set(),openedFruits=new Set();
let trunkOpen=true;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const camera={x:0,y:0,w:W,h:H};
let overviewWidth=0;
function refreshLabelVisibility(){
 root.classList.toggle('gp49-zoom-details',overviewWidth>0&&camera.w<overviewWidth*.82);
}
function paint(){
 svg.setAttribute('viewBox',[camera.x,camera.y,camera.w,camera.h].join(' '));
 refreshLabelVisibility();

}
function animate(to){const animation=++zoomAnimation;const start={...camera},t0=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:420;function frame(now){if(animation!==zoomAnimation)return;const t=duration?clamp((now-t0)/duration,0,1):1,k=t*t*(3-2*t);for(const key of ['x','y','w','h'])camera[key]=start[key]+(to[key]-start[key])*k;paint();if(t<1)requestAnimationFrame(frame);}requestAnimationFrame(frame);}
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

 const guideText=root.querySelector('.gp49-step-hint .gp49-step-text');
 if(guideText)guideText.textContent='Selecionado: '+(options.title||names[i])+'. Consulte os vínculos no cartão.';
 rows.forEach((r,j)=>r.querySelector('button')?.setAttribute('aria-pressed',String(i===j)));
}
function branch(start, first, second, end, scale) {
  const coords = p => p.x + ' ' + p.y;
  const d='M' + coords(start) + ' C' + [first, second, end].map(coords).join(' ');
  const base=el('path',{d,fill:'none',stroke:'url(#gp49-bark-tone)',
    'stroke-width':scale*.55,'stroke-linecap':'round'},limbs);
  // Uma única pincelada por ramo: sem uma segunda camada que pareça colada.
  return base;
}
function projectMapName(name) {
  const acronym=name.match(/\(([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9-]{1,14})\)\s*$/)?.[1];
  if(acronym&&/[A-Z]{2}/.test(acronym))return acronym;
  const prefix=name.match(/^([A-ZÀ-Ÿ][A-ZÀ-Ÿ0-9-]{1,11})\s+[—–-]\s+/)?.[1];
  return prefix||name;
}
function leaf(p,angle,index) {
  const r=76;
  tips[index]=p;
  const g = el('g',{transform:'translate('+p.x+' '+p.y+') scale('+r+')',
    role:'button',tabindex:0,'aria-label':names[index], 'aria-expanded':'false'},nodes);
  g.dataset.gpNodeIndex=String(index);
  g.style.cursor='pointer';
  leafVisuals.set(index,g);
  // A copa de cada ramo tem uma área própria, inclusive para os frutos.
  for(let j=0;j<13;j++){
    const a=j*2.4+angle;
    const x=Math.cos(a)*.73,y=Math.sin(a)*.32;
    el('path',{d:'M0 0 Q.16 -.29 .53 0 Q.2 .29 0 0',
      transform:'translate('+x+' '+y+') rotate('+(a*180/Math.PI)+')',
      fill:['#427d45','#6e993e','#95b952','#32653d'][j%4]},g);
  }
  const isProject=rows[index].dataset.branchType==='projeto';
  const maxChars=21;
  const lines=[''];
  for(const word of (isProject?projectMapName(names[index]):names[index]).split(/\s+/)){
    const last=lines.length-1;
    if(lines[last]&&lines[last].length+word.length>=maxChars)lines.push(word);
    else lines[last]+=(lines[last]?' ':'')+word;
  }
  const more=lines.length>3;
  lines.length=Math.min(3,lines.length);
  lines.forEach((line,i)=>{
    if(line.length>maxChars||(more&&i===2))lines[i]=line.slice(0,maxChars-1).trimEnd()+'…';
  });
  const font=.176,h=lines.length*.21+.15;
  el('rect',{x:-1.12,y:-h/2,width:2.24,height:h,rx:.14,
    fill:isProject?'#fff9e8':'#17442e',stroke:'#afc99e','stroke-width':.016},g);
  const title=el('text',{'text-anchor':'middle','font-size':font,
    'font-weight':'720','font-family':'system-ui,sans-serif',
    fill:isProject?'#3c4925':'#fffef7','pointer-events':'none','dominant-baseline':'middle',
    'paint-order':'stroke',stroke:'#244b31','stroke-opacity':'.28',
    'stroke-width':'.013',class:'gp49-leaf-text'},g);
  lines.forEach((line,i)=>el('tspan',{x:0,
    y:(i-(lines.length-1)/2)*font*1.18,'dominant-baseline':'middle'},title).textContent=line);
  const select=()=>openNode(index);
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
projects.filter(p=>!linked.has(p.i)).forEach(p=>forest.push({index:p.i,project:true,children:[]}));
function fruits(index,origin){
 const raw=rows[index].dataset.fruits;
 if(!raw)return;
 let items;try{items=JSON.parse(raw);}catch{return;}
 if(!Array.isArray(items)||!items.length)return;
 // Pequenos frutos clicáveis, distribuídos ao redor da extremidade do ramo.
 const unique=[...new Map(items.filter(x=>x&&x.nome).map(x=>[(x.tipo||'')+'|'+x.nome,x])).values()];
 const columns=Math.min(8,unique.length),radius=8;
 unique.forEach((item,j)=>{
  const count=Math.min(columns,unique.length-Math.floor(j/columns)*columns);
  const p={x:origin.x+(j%columns-(count-1)/2)*22,y:origin.y+51+Math.floor(j/columns)*23+4*Math.cos(j)},
    tone=item.tipo==='pessoa'?'gp49-fruit-person':
    item.tipo==='defesa'?'gp49-fruit-defense':'gp49-fruit-work';
  const fruitStem=branch(origin,origin,{x:p.x,y:p.y-20},p,3);
  fruitStem.dataset.gpFruitOwner=String(index);
  const g=el('g',{role:'button',tabindex:0,'aria-label':item.tipo+': '+item.nome},nodes);
  g.dataset.gpFruitOwner=String(index);
  g.style.cursor='pointer';
  // O círculo externo é o único alvo de seleção. Amplia o toque sem cobrir o desenho.
  el('circle',{cx:p.x,cy:p.y,r:radius*1.24,fill:'transparent',stroke:'none'},g);
  const art=el('g',{transform:'translate('+p.x+' '+p.y+') scale('+radius+') rotate('+(j%2?16:-14)+')',
    'pointer-events':'none','aria-hidden':'true'},g);
  el('path',{d:'M0 -.7 Q-.12 -1.18 .08 -1.52',fill:'none',stroke:'#62482d','stroke-width':.17,'stroke-linecap':'round'},art);
  el('path',{d:'M0 -1.05 Q.22 -1.86 1.04 -1.54 Q.86 -.89 0 -1.05Z',
    fill:'#548338',stroke:'#f8f8e6','stroke-width':.075},art);
  el('path',{d:'M0 -.85 C.64 -1.12 1.12 -.49 .98 .2 C.86 .83 .4 1.05 0 1 C-.55 1.06 -1 .56 -1 -.05 C-1 -.65 -.57 -1.09 0 -.85Z',
    fill:'url(#'+tone+')',stroke:'#fff7de','stroke-width':.115},art);
  el('path',{d:'M-.63 -.18 Q-.58 -.49 -.3 -.55',fill:'none',stroke:'#fff2c9',
    'stroke-width':.16,'stroke-linecap':'round',opacity:.85},art);
  el('title',{},g).textContent=item.nome;
  const select=()=>{setSelectedNode(g);show(index,{title:item.nome,kind:item.tipo==='pessoa'?'Integrante':item.tipo==='defesa'?'Tese, dissertação ou defesa':'Produção científica'});};
  g.addEventListener('click',select);
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
 });
}
// Cada lado cresce de baixo para cima. Reservar faixas por projeto impede
// que um irmão fique atrás de outro, mesmo com vários projetos por linha.
const tiers=[[],[]],heights=[0,0];
function rowHeight(index){
 let count=0;
 try{count=JSON.parse(rows[index].dataset.fruits||'[]').length}catch{}
 return 140+Math.max(0,Math.ceil(count/8)-1)*23;
}
for(const item of forest){
 const side=heights[0]<=heights[1]?0:1;
 const height=Math.max(rowHeight(item.index),item.children.reduce((h,c)=>h+rowHeight(c.index),0));
 tiers[side].push({item,height});
 heights[side]+=height;
}
const height=Math.max(...heights),top=-height;
const trunkPath=branch({x:0,y:100},{x:36,y:-100},{x:-36,y:top*.64},{x:0,y:top+145},62);
trunkPath.setAttribute('role','button');
trunkPath.setAttribute('tabindex','0');
trunkPath.setAttribute('aria-label','GPENSC: reenquadrar a árvore inteira');
trunkPath.setAttribute('aria-expanded','false');
trunkPath.style.cursor='pointer';
for(const sign of [-1,1]){
 for(let j=1;j<=3;j++)branch({x:0,y:70},{x:sign*28,y:112},{x:sign*32*j,y:96},{x:sign*52*j,y:110+j*5},28-j*6);
 const side=sign===1?1:0;
 let y=0;
 for(const {item,height:h} of tiers[side]){
   const center=y-h/2;
   const p={x:sign*(165+44*Math.sin(-center/height*Math.PI)),y:center};
   branch({x:0,y:center+78},{x:p.x*.44,y:center+55},{x:p.x*.48,y:center},p,24);
   leaf(p,sign,item.index);
   fruits(item.index,p);
   let offset=y;
   for(const child of item.children){
     const span=rowHeight(child.index);
     const q={x:p.x+sign*230,y:offset-span/2-32};
     const path=branch(p,{x:p.x+sign*120,y:p.y},{x:q.x-sign*110,y:q.y},q,13);
     path.dataset.gpProjectParent=String(item.index);
     leaf(q,sign,child.index);
     fruits(child.index,q);
     offset-=span;
   }
   y-=h;
 }
}
for(const {i} of lines)openedLines.add(i);
for(let i=0;i<rows.length;i++)openedFruits.add(i);
const trunkLabel=el('text',{x:0,y:70,'text-anchor':'middle','font-size':21,'font-weight':750,fill:'#fff8e8',stroke:'#463b2e','stroke-width':5,'paint-order':'stroke',role:'button',tabindex:0,'aria-label':'GPENSC: reenquadrar a árvore inteira'},nodes);
trunkLabel.textContent='GPENSC';
const projectParent=new Map();
for(const part of forest)for(const child of part.children)projectParent.set(child.index,part.index);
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
 ? 'Arraste para navegar, use + e − para aproximar e toque nas folhas para ver vínculos.'
 : 'Arraste para navegar, use a roda do mouse para aproximar e clique nas folhas para ver vínculos.';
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
key.innerHTML='<summary>Legenda</summary><div><span style="color:#34643b">⬤</span> Linha de pesquisa<br><span style="color:#82965a">⬤</span> Projeto (folha menor)<br><span style="color:#cc5510">●</span> Integrante · <span style="color:#b93832">●</span> Defesa · <span style="color:#4e803f">●</span> Produção</div>';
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
  if(root.querySelector('#gp49-detail')?.hidden)helpText.textContent=defaultHelp;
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
  revealBranch(index);
  setSelectedNode(leafVisuals.get(index));
  show(index);
  if(moveCamera&&tips[index])focus(tips[index],270);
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
     const box=child.getBBox(),ctm=child.getScreenCTM();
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
 const width=(maxX-minX)*1.09,height=(maxY-minY)*1.32;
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
sizeViewport();
window.addEventListener('resize',()=>{
  const inOverview=!root.classList.contains('gp49-zoom-details');
  sizeViewport();
  if(use3D)return;
  if(inOverview){fit();return;}
  const h=camera.w*map.clientHeight/Math.max(1,map.clientWidth);
  camera.y+=(camera.h-h)/2;
  camera.h=h;
  paint();
},{passive:true});
// Inicialização integral num único quadro: os mesmos elementos já estão montados.
refreshVisibility();root.classList.add('gp49-ready');fit();
const mode=document.createElement('button');
mode.type='button';
mode.className='gp-mode';
const cue=document.createElement('div');
cue.className='gp-orbit';
const hint=document.createElement('span');
cue.append(hint);
cue.hidden=true;
map.parentElement.append(cue);
const orbitHelp='Arraste para girar, use + e − ou dois dedos para o zoom. Desloque com dois dedos ou Shift e arraste. Selecione folhas e frutos para ver os vínculos.';
function switchMode(on){
  use3D=on;
  model.stage.hidden=!on;
  svg.style.setProperty('display',on?'none':'block','important');
  svg.setAttribute('aria-hidden',String(on));
  if(on){zoomAnimation++;model.resize();}
  else fit();
  cue.hidden=false;
  hint.textContent=on?'3D · Arraste para girar':'2D · Arraste para mover';
  mode.textContent=on?'2D':'3D';
  mode.title=on?'Ver mapa 2D':'Ver árvore 3D';
  mode.setAttribute('aria-label',mode.title);
  helpText.textContent=on?orbitHelp:defaultHelp;
  if(!model.available)mode.remove();
}
function fallback(){
  if(model) switchMode(false);
  mode.remove();
  cue.hidden=false;
  hint.textContent='Mapa 2D · Arraste para mover';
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
    svg.querySelectorAll('.gp49-leaf-text').forEach(node=>node.style.display=hidden?'none':'');
    svg.querySelectorAll('rect').forEach(node=>node.style.fillOpacity=hidden?'0':'1');
    captions.textContent=hidden?'Mostrar nomes':'Ocultar nomes';
    captions.setAttribute('aria-pressed',String(!hidden));
  };
  cue.append(captions);
  map.append(model.stage);
  root.querySelector('.gp49-tools').prepend(mode);
  mode.onclick=()=>switchMode(!use3D);
  if(model.available)switchMode(true);else fallback();
}).catch(fallback);
})();
