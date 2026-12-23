/* GPENSC — visualizador fractal original com geometria recursiva em espiral.
   Dados preservados do Quarto/CMS; sem dependências do código OneZoom. */
(()=>{'use strict';
const root=document.getElementById('gp49');if(!root)return;
const map=root.querySelector('#gp49-map'),rows=[...root.querySelectorAll('.gp49-line')];if(!map||!rows.length)return;
const names=rows.map(r=>r.querySelector('.gp49-line-name')?.textContent.trim()||'Registro');
let model,use3D=false;
const NS='http://www.w3.org/2000/svg',W=1200,H=900;
const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 1200 900');svg.setAttribute('role','group');svg.setAttribute('aria-label','Árvore fractal interativa do conhecimento GPENSC');svg.style.cssText='width:100%;height:100%;display:block;touch-action:none;background:#fbfcf8';map.replaceChildren(svg);
const el=(tag,attrs={},parent=svg)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.appendChild(e);return e;};
const defs=el('defs');
const linear=(id,stops,attrs={})=>{
 const gradient=el('linearGradient',{id,x1:'0%',y1:'0%',x2:'100%',y2:'70%',...attrs},defs);
 stops.forEach(([offset,color])=>el('stop',{offset,'stop-color':color},gradient));
};
linear('gp49-bark-tone',[['0%','#62402c'],['47%','#885737'],['100%','#603b2b']],
 {gradientUnits:'userSpaceOnUse',x1:'-150',y1:'-680',x2:'650',y2:'110'});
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
// Serra ao amanhecer. O cenário pertence só ao SVG 2D e não entra no enquadramento.
svg.style.setProperty('background',
  'radial-gradient(ellipse 58% 76% at 43% 55%,#fffdf0 5%,#fffdf099 56%,transparent 100%),'+
  'linear-gradient(#cbe5e1,#edf4e8 44%,#fff2cf 78%,#f3edcf)','important');
const scenery=el('g',{'aria-hidden':'true','pointer-events':'none'});
const sky=el('g',{},scenery);
const hills=el('g',{},scenery);
const glow=el('radialGradient',{id:'gp49-sunlight'},defs);
for(const [offset,opacity] of [[0,.94],[.36,.63],[1,0]]){
  el('stop',{offset,'stop-color':'#ffedaf','stop-opacity':opacity},glow);
}
el('circle',{cx:1065,cy:96,r:185,fill:'url(#gp49-sunlight)'},sky);
el('circle',{cx:1065,cy:96,r:34,fill:'#fffef1',opacity:.94},sky);
for(const d of [
 'M-40 137 Q30 125 63 126 Q106 89 150 115 Q182 107 215 132 L335 138Z',
 'M845 228 Q924 220 970 220 Q1001 205 1033 215 Q1070 192 1111 212 Q1166 200 1240 224Z',
 'M702 94 Q780 89 814 88 Q849 65 897 86 L1000 94Z'
])el('path',{d,fill:'#fffef6',opacity:.54},sky);
// Planos sucessivos, com menos contraste na linha do horizonte.
for(const [id,top,bottom,profile] of [
 ['far','#c3d9cb','#f9f5d9','M0 -185 L66 -164 107 -169 176 -139 221 -145 289 -120 381 -131 446 -115 540 -97 661 -108 740 -129 810 -122 880 -141 933 -139 1030 -170 1092 -164 1168 -198 1200 -202'],
 ['middle','#a2c6b4','#edf1d5','M0 -131 Q48 -151 119 -124 T245 -98 Q321 -107 400 -79 T614 -73 Q711 -105 787 -93 T945 -109 Q1030 -137 1072 -124 T1200 -146'],
 ['near','#8cb49a','#d9e6bf','M0 -102 C115 -120 200 -43 350 -61 S580 -23 700 -49 S870 -27 1000 -71 S1110 -68 1200 -108'],
 ['field','#b4ce91','#e5eac0','M0 -53 C158 -59 300 -2 461 -15 S711 2 880 -21 S1108 -47 1200 -34'],
 ['meadow','#dfecab','#a0c783','M0 32 Q268 -5 506 3 T898 15 Q1070 12 1200 -8']
]){
  const name='gp49-ridge-'+id;
  linear(name,[['0%',top],['100%',bottom]],{gradientUnits:'userSpaceOnUse',x1:0,x2:0,y1:parseFloat(profile.split(' ')[1]),y2:id==='meadow'?200:36});
  el('path',{d:profile+' V10000 H0Z',fill:'url(#'+name+')'},hills);
}
const grass=el('path',{id:'gp49-grass',fill:'#6d9955',
  d:'M-19 0 Q-19 -6 -29 -10 Q-15 -9 -9 -2 Q-10 -13 -16 -17 Q-5 -14 -3 -4 Q0 -20 8 -23 Q3 -15 4 -3 Q11 -14 20 -14 Q13 -10 10 -2 Q18 -8 27 -6 Q19 -4 16 0Z'},defs);
for(const [x,y,s] of [[6,53,1],[35,52,.6],[231,66,.4],[273,66,.72],[314,69,.37],
  [685,89,.5],[713,87,.86],[1004,46,.5],[1060,43,1],[1097,41,.7],[1185,52,.46]]){
  el('use',{href:'#'+grass.id,opacity:.32,transform:'translate('+x+' '+y+') scale('+s+')'},hills);
}
function positionLandscape(){
  const unit=camera.w/1200;
  const ground=Math.max(16,camera.y-camera.h);
  const depth=Math.min(camera.h/715,unit*1.8);
  sky.setAttribute('transform','translate('+camera.x+' '+(camera.y+Math.max(0,camera.h*.14-unit*96))+') scale('+unit+')');
  hills.setAttribute('transform','translate('+camera.x+' '+ground+') scale('+unit+' '+depth+')');
}
const undergrowth=el('g',{'aria-hidden':'true','pointer-events':'none'});
const limbs=el('g'),nodes=el('g');
// Pequenos brotos decorativos compartilham um desenho, sem alvos de clique.
const sprig=el('g',{id:'gp49-sprig'},defs);
el('path',{d:'M0 0 Q45 -6 95 -35',fill:'none',stroke:'#708746','stroke-width':2.6},sprig);
for(const [x,y,a,k,color] of [[19,-4,-78,.83,'#6d9939'],[29,-6,23,.69,'#467638'],[44,-12,-60,.71,'#95b74b'],[64,-20,12,.64,'#629145'],[77,-26,-29,.91,'#80aa3c']]){
 const blade=el('g',{transform:'translate('+x+' '+y+') rotate('+a+') scale('+k+')'},sprig);
 el('path',{d:'M0 0Q13 -27 54 0Q17 22 0 0',fill:color},blade);
 el('path',{d:'M0 0Q15 -4 54 0Q17 22 0 0',fill:'#234e33',opacity:.3},blade);
}
function shoot(at,angle,size){
 const g=el('g',{transform:'translate('+at.x+' '+at.y+') rotate('+angle*180/Math.PI+') scale('+size+')'},undergrowth);
 el('use',{href:'#gp49-sprig',class:'gp49-sway',style:'animation-delay:-'+Math.abs(at.x%6)+'s'},g);
}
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
function clearSelectedNode(){setSelectedNode(null);updateProjectLabels();}
// Metadados visuais: permitem evitar colisões sem mudar o desenho de growTree.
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
 positionLandscape();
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
// World-space form of OneZoom's spiral projection (OZtree, spiral_pre_calc.js).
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
// Cada bifurcação compartilha a borda do ramo anterior e a curva interna
// entre os dois filhos. As tangentes continuam na direção de crescimento.
function fork(origin,angle,scale,base,nextAngle,nextScale,side,terminal,isTrunk){
  const joint=isTrunk?{x:92,y:-217}:point(origin,angle,scale);
  const outer=isTrunk
    ? (side===1?{x:134,y:-200}:{x:50,y:-237})
    : point(joint,angle+side*Math.PI/2,scale*.15);
  const inner=point(point(joint,angle,(.30+.11*rise)*scale),angle-Math.PI/2,.025*scale);
  const end=point(base,nextAngle,nextScale*(terminal?1.12:1));
  const tip=sign=>point(end,nextAngle+sign*Math.PI/2,nextScale*(terminal?.104:.15));
  const a=tip(side),b=tip(-side);
  const outside=[outer,point(outer,angle,(.31+.20*rise)*scale),point(a,nextAngle,-(.43+.1*rise)*nextScale),a];
  const inside=[inner,point(inner,angle+side*Math.PI/2,.20*scale),point(b,nextAngle,-(.46+.1*rise)*nextScale),b];
  const d=curve(outside)+' L'+coords(b)+' C'+inside.slice(0,3).reverse().map(coords).join(' ')+' L'+coords(joint)+'Z';
  const path=el('path',{d,fill:'url(#gp49-bark-tone)',stroke:'url(#gp49-bark-tone)',
    'stroke-width':1.8,'stroke-linejoin':'round'},limbs);
  // Os veios afinam até desaparecer nas forquilhas.
  for(const [fraction,tone] of [[.14,side===1?'#432619':'#ffd898'],[.83,side===1?'#ffdc99':'#402117']]){
    const grain=delta=>outside.map((p,i)=>{
      const t=fraction+(i===1||i===2?delta:0);
      return {x:p.x+(inside[i].x-p.x)*t,y:p.y+(inside[i].y-p.y)*t};
    });
    const line=curve(grain(-.057))+' C'+grain(.057).slice(0,3).reverse().map(coords).join(' ')+'Z';
    el('path',{d:line,fill:tone,opacity:.31,'data-gp-decoration':'true'},limbs);
  }
  return path;
}
function projectMapName(name) {
  const acronym=name.match(/\(([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9-]{1,14})\)\s*$/)?.[1];
  if(acronym&&/[A-Z]{2}/.test(acronym))return acronym;
  const prefix=name.match(/^([A-ZÀ-Ÿ][A-ZÀ-Ÿ0-9-]{1,11})\s+[—–-]\s+/)?.[1];
  return prefix||name;
}
function leaf(origin, angle, scale, index) {
  const p = point(origin, angle, scale*1.9), r = Math.max(rows[index].dataset.branchType==='projeto'?25:76,scale*1.22);
  tips[index] = p;
  const g = el('g',{transform:'translate('+p.x+' '+p.y+') scale('+r+')',
    role:'button',tabindex:0,'aria-label':names[index], 'aria-expanded':'false'},nodes);
  g.dataset.gpNodeIndex=String(index);
  g.style.cursor='pointer';
  leafVisuals.set(index,g);
  const rotation='rotate('+(angle*180/Math.PI)+')';
  const tone=rows[index].dataset.branchType==='projeto'?'gp49-project-tone':
    index%2?'gp49-leaf-alt':'gp49-leaf-tone';
  const outline='M-1 0 C-.9 -.98 .27 -1.23 1.21 -.07 C.56 .94 -.57 1.27 -1 0Z';
  el('path',{d:outline,transform:rotation,fill:'url(#'+tone+')'},g);
  const veins=el('g',{transform:rotation,'pointer-events':'none','aria-hidden':'true'},g);
  el('path',{d:'M-1 0 Q-.2 -.16 1.21 -.07 C.56 .94 -.57 1.27 -1 0',fill:'#082e23',opacity:.16},veins);
  el('path',{d:'M-1 0 Q-.15 -.17 1.13 -.07',stroke:'#e7ef9e',fill:'none','stroke-width':.021,opacity:.31},veins);
  for(let j=0;j<6;j++){
    const x=-.91+j*.27, extent=.64-.65*x*x;
    for(const side of [-1,1]){
      el('path',{d:'M'+x+' -.08 q.25 '+(.11*side)+' .37 '+(extent*side),
        fill:'none',stroke:'#d7eaa0','stroke-width':.012,opacity:.22},veins);
    }
  }
  el('title',{},g).textContent=names[index];
  // Texto sempre horizontal, calculado conforme a inclinação e a área da folha.
  const normalized=((angle+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const span=1.66/Math.sqrt(Math.cos(normalized)**2+(Math.sin(normalized)/.75)**2);
  const isProject=rows[index].dataset.branchType==='projeto';
  const maxChars=isProject?16:Math.max(13,Math.floor(span/.105));
  const displayName=isProject?projectMapName(names[index]):names[index];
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
  const font=Math.min(.37,span/(longest*.51+.53),1.03/(lines.length*1.22));
  const title=el('text',{'text-anchor':'middle','font-size':font,
    'font-weight':'720','font-family':'system-ui,sans-serif',
    fill:'#fffef7','pointer-events':'none','dominant-baseline':'middle',
    'paint-order':'stroke',stroke:'#244b31','stroke-opacity':'.62',
    'stroke-width':'.023',class:'gp49-leaf-text '+(rows[index].dataset.branchType==='linha'?'gp49-line-label':'gp49-project-label')},g);
  lines.forEach((line,i)=>el('tspan',{x:0,
    y:(i-(lines.length-1)/2)*font*1.18,'dominant-baseline':'middle'},title).textContent=line);
  leafLayout.push({index,anchor:point(origin,angle,scale*1.10),center:{...p},scale,angle,r,group:g,font,projectLabel:isProject?title:null});
  const select=()=>openNode(index,map.clientWidth<768);
  g.addEventListener('click',select);
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
}
// Hierarquia editorial: linhas -> projetos associados -> frutos cadastrados.
// A geometria espiral, os controles e a apresentação das folhas são preservados.
const lines=rows.map((r,i)=>({r,i})).filter(o=>o.r.dataset.branchType==='linha');
const projects=rows.map((r,i)=>({r,i})).filter(o=>o.r.dataset.branchType==='projeto');
const branchOwners=new WeakMap();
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
 const n=unique.length,radius=Math.max(3.3,scale*.26);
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
 // A folha é assimétrica. Medir o raio em coordenadas locais antes da rotação.
 function edgeDistance(a){
   const ray=svg.createSVGPoint();
   let lo=0,hi=1.35;
   for(let step=0;step<10;step++){
     const mid=(lo+hi)/2;
     ray.x=Math.cos(a-angle)*mid;
     ray.y=Math.sin(a-angle)*mid;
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
  if(item.tipo!=='pessoa'){
   // Rótulos de produções e defesas aparecem ao aproximar a árvore.
   const font=Math.max(5,Math.min(13,scale*.28));
   const side=Math.cos(a)>=0?1:-1;
   const labelX=p.x+side*(radius+font*.45);
   const label=el('text',{x:labelX,y:p.y,'text-anchor':side>0?'start':'end',
     'dominant-baseline':'middle','font-size':font,'font-weight':'650',
     'font-family':'system-ui,sans-serif',fill:'#214c31',stroke:'#fbfcf8',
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
// Ajustar a distância entre bifurcações sem deformar folhas, texto ou frutos.
sizeViewport();
const aspectRatio=map.clientWidth/Math.max(1,map.clientHeight);
const spread=clamp((aspectRatio-1.35)*.54,-.32,.42);
const rise=clamp((1-aspectRatio)*1.25,0,.6);
function growTree(items,origin,angle,scale){
 if(!items.length)return;
 if(items.length===1){
  const item=items[0];
  leaf(origin,angle,scale,item.index);

  if(item.children.length){
   const base=point(origin,angle,scale*2.3);
   const childAngle=angle+.12,childScale=Math.max(24,scale*.44);
   const beforeChildPaths=limbs.children.length;
   if(item.children.length>1)branch(point(origin,angle,scale*.95),point(origin,angle,scale*1.18),
     point(base,childAngle,childScale*.35),point(base,childAngle,childScale),childScale);
   growTree(item.children,base,childAngle,childScale);
   // Os caminhos existentes para os projetos mantêm os vínculos com a linha.
   [...limbs.children].slice(beforeChildPaths).forEach(path=>{
     if(!path.dataset.gpFruitOwner)path.dataset.gpProjectParent=String(item.index);
   });
  }
  return;
 }
 const larger=Math.ceil(items.length/2);
 for(const main of [true,false]){
  const ratio=main?1/1.33:1/1.87;
  // Limitar a curva de retorno à esquerda para não voltar ao tronco.
  const turn=angle < -2.5 ? -.30 : -.46;
  const nextAngle=angle+Math.PI*(main ? .22 : turn);
  const nextScale=scale*ratio;
  const base=point(point(origin,angle,1.3*scale),angle+Math.PI/2,(main?1:-1)*.275*(scale-nextScale));
  const joint=point(origin,angle,scale);
  const end=point(base,nextAngle,nextScale);
  base.x+=(end.x-joint.x)*spread;
  base.y+=(end.y-joint.y)*rise;
  const group=main?items.slice(0,larger):items.slice(larger);
  const path=fork(origin,angle,scale,base,nextAngle,nextScale,main?1:-1,group.length===1,items===forest);
  if(group.length>1){
    const joint=point(base,nextAngle,nextScale*.77);
    shoot(joint,nextAngle+(main?1.78:-1.23),Math.min(1.13,nextScale*.012));
    shoot(joint,nextAngle+(main?2.46:-1.95),Math.min(.9,nextScale*.009));
  }
  branchOwners.set(path,group.map(item=>item.index));
  growTree(group,base,nextAngle,nextScale);
 }
}
const origin={x:0,y:0},heading=-Math.PI*.38,scale=230;
const soil=el('radialGradient',{id:'gp49-ground'},defs);
el('stop',{offset:0,'stop-color':'#536a32','stop-opacity':.32},soil);
el('stop',{offset:1,'stop-color':'#536a32','stop-opacity':0},soil);
el('ellipse',{cx:2,cy:14,rx:173,ry:32,fill:'url(#gp49-ground)'},undergrowth);
const trunkPath=el('path',{d:'M-155 15 Q-61 5 -43 -60 C-15 -142 21 -165 50 -237 L134 -200 C101 -119 50 -62 61 -28 Q73 4 144 14 Q71 12 29 2 L54 20 Q6 4 -48 20 L-25 4 Q-78 16 -155 15Z',
 fill:'url(#gp49-bark-tone)'},limbs);
for(const [d,stroke,width] of [
 ['M-101 10 C-12 -1 -54 -88 69 -259 C-35 -85 -1 4 -101 10Z','#efba76',0],
 ['M-64 8 C-7 -12 -31 -85 70 -213 C-26 -85 -5 -10 -64 8Z','#ffda92',0],
 ['M114 11 C-8 3 77 -114 134 -216 C93 -148 11 -2 114 11Z','#382519',0],
 ['M42 13 Q-11 -13 54 -143','#39251e',5],
 ['M-28 12 Q-3 -8 1 -57','#f1c68b',4]
])el('path',{d,stroke,'stroke-width':width,fill:width?'none':stroke,opacity:.32,'data-gp-decoration':'true'},limbs);
shoot({x:-45,y:3},-2.1,.75);
shoot({x:55,y:5},-.53,.82);
shoot({x:59,y:5},.06,.56);

trunkPath.setAttribute('role','button');
trunkPath.setAttribute('tabindex','0');
trunkPath.setAttribute('aria-label','GPENSC: reenquadrar a árvore inteira');
trunkPath.setAttribute('aria-expanded','false');
trunkPath.style.cursor='pointer';
growTree(forest,origin,heading,scale);
// Linhas, projetos e frutos começam abertos: nada é revelado por etapas.
for(const {i} of lines)openedLines.add(i);
for(let i=0;i<rows.length;i++)openedFruits.add(i);
// Identidade do grupo acompanha a orientação natural do tronco.
const trunkLabel=el('text',{'x':scale*.48*Math.cos(heading)-15*Math.sin(heading),'y':scale*.48*Math.sin(heading)+15*Math.cos(heading),'transform':'rotate('+(heading*180/Math.PI)+' '+(scale*.48*Math.cos(heading))+' '+(scale*.48*Math.sin(heading))+')','text-anchor':'middle','font-size':'26','font-weight':'750','letter-spacing':'2','fill':'#fff8e8','stroke':'#463b2e','stroke-width':'3','paint-order':'stroke','pointer-events':'auto','role':'button','tabindex':'0','aria-label':'GPENSC: abrir ou fechar os galhos','aria-expanded':'false'},nodes);
trunkLabel.textContent='GPENSC';
trunkLabel.setAttribute('aria-label','GPENSC: reenquadrar a árvore inteira');
trunkLabel.style.cursor='pointer';

const projectParent=new Map(),singleProjects=new Set();
for(const part of forest){
  for(const child of part.children)projectParent.set(child.index,part.index);
  if(part.children.length===1)singleProjects.add(part.children[0].index);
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
       const gap=9+.19*(a.r+b.r);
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
   const p=leaf.anchor,to=leaf.center;
   const distance=Math.hypot(to.x-p.x,to.y-p.y);
   if(distance<.75)continue;
   leaf.group.setAttribute('transform',
     'translate('+to.x+' '+to.y+') scale('+leaf.r+')');
   tips[leaf.index]=to;
   if(singleProjects.has(leaf.index))continue;
   // A ligação começa dentro do ramo e acompanha o deslocamento final da folha.
   const control=point(p,leaf.angle,leaf.scale*.36);
   const connector=el('path',{
     d:'M'+coords(p)+' Q'+coords(control)+' '+coords(to),
     fill:'none',stroke:'url(#gp49-bark-tone)',
     'stroke-width':Math.max(1.7,Math.min(7,leaf.scale*.17)),
     'stroke-linecap':'round','pointer-events':'none'
   },limbs);
   branchOwners.set(connector,[leaf.index]);
   const parent=projectParent.get(leaf.index);
   if(parent!==undefined)connector.dataset.gpProjectParent=String(parent);
 }
}
separateLeafArtwork();
// Os frutos são posicionados depois da separação das folhas, no mesmo referencial.
for(const {index,center,angle,r,projectLabel} of leafLayout){
  const parent=projectParent.get(index);
  if(singleProjects.has(index)){
    const from=tips[parent];
    const stem=el('path',{d:'M'+from.x+' '+from.y+' Q'+(center.x*.55+from.x*.45+10)+' '+(center.y*.55+from.y*.45)+' '+center.x+' '+center.y,
      fill:'none',stroke:'#785331','stroke-width':Math.max(4,r*.19)},limbs);
    stem.dataset.gpProjectParent=String(parent);
  }
  fruits(index,center,angle,r);
  if(!projectLabel){
    const base=point(center,angle,-r*.82);
    shoot(base,angle+1.38,r*.013);
    shoot(base,angle-.98,r*.0135);
  }
}

// Na visão geral, identifica projetos pequenos sem cobrir folhas nem frutos.
const projectKeys=document.createElement('div');
projectKeys.className='gp-project-keys';
map.append(projectKeys);
const keyEntries=leafLayout.filter(l=>l.projectLabel).map(leaf=>{
  const label=document.createElement('button'),stem=document.createElement('span');
  const name=names[leaf.index];
  label.type='button';
  label.textContent=projectMapName(name).replace(/^PADu — .*/,'PADu')
    .replace(/^Fortalecimento das ações de alimentação e nutrição .*/,'Alimentação e nutrição na APS')
    .replace(/^Capacitação em Epidemiologia e Análise de Dados$/,'Capacitação em epidemiologia');
  label.title=name;
  if(map.clientWidth<350){label.style.fontSize="11px";label.style.maxWidth="39vw";}
  if(!label.textContent.includes(" "))label.style.maxWidth="min(158px, 42vw)";
  label.setAttribute('aria-label',name);
  label.onclick=()=>selectResult(leaf.index);
  stem.setAttribute('aria-hidden','true');
  projectKeys.append(stem,label);
  return {leaf,label,stem};
});
// Amostrar uma vez em coordenadas da árvore, sem medir caminhos durante o zoom.
const wood=[];
for(const path of limbs.children){
  if(path!==trunkPath&&!branchOwners.has(path))continue;
  const length=path.getTotalLength();
  const steps=Math.ceil(length/22);
  for(let i=0;i<steps;i++){
    wood.push({center:path.getPointAtLength(i*length/steps),r:12});
  }
}
function drawProjectKeys(){
  projectKeys.hidden=use3D||!trunkOpen||root.classList.contains('gp49-zoom-details');
  if(projectKeys.hidden)return;
  const w=map.clientWidth,h=map.clientHeight,k=Math.min(w/camera.w,h/camera.h);
  if(!w||!h)return;
  const project=({center,r})=>({x:w/2+(center.x-camera.x-camera.w/2)*k,
    y:h/2+(center.y-camera.y-camera.h/2)*k,r:r*k});
  const leaves=leafLayout.map(project);
  const bark=wood.map(project);
  const obstacles=leaves.concat(bark);
  const boxes=[{x:0,y:0,w:Math.min(390,w),h:82},
    w<600?{x:w-72,y:h-205,w:72,h:205}:{x:w-90,y:h-225,w:90,h:225},
    w<600?{x:0,y:h-75,w:175,h:75}:{x:0,y:h-85,w:220,h:85}];
  const stems=[];
  // Amostrar os segmentos para evitar que um nome corte a ligação de outro.
  const cuts=(a,b)=>{
    const steps=Math.ceil(Math.hypot(a.dx,a.dy)/6);
    for(let n=1;n<steps;n++){
      const x=a.x+a.dx*n/steps,y=a.y+a.dy*n/steps;
      if(x>b.x-2&&x<b.x+b.w+2&&y>b.y-2&&y<b.y+b.h+2)return true;
    }
    return false;
  };
  const entries=w<600 ? [...keyEntries].sort((a,b)=>Math.abs(project(b.leaf).x-w/2)-Math.abs(project(a.leaf).x-w/2)) : keyEntries;
  if(w<350)entries.sort((a,b)=>a.leaf.center.y-b.leaf.center.y);
  const sizes=entries.map(({label})=>[label.offsetWidth,label.offsetHeight]);
  entries.forEach(({leaf,label,stem},i)=>{
    const {x,y,r}=project(leaf),[width,height]=sizes[i];
    const inside=x>=0&&x<=w&&y>=0&&y<=h;
    label.style.visibility=stem.style.visibility=inside?'visible':'hidden';
    if(!inside)return;
    let best;
    for(let ring=0;ring<22;ring++){
      for(let j=0;j<16;j++){
        const angle=Math.PI*j/8;
        let u=clamp(x+Math.cos(angle)*(r+width/2+8+ring*12),width/2+4,w-width/2-4);
        const v=clamp(y+Math.sin(angle)*(r+height/2+8+ring*12),height/2+4,h-height/2-4);
        if(w<600&&v+height/2>h-209)u=Math.min(u,w-77-width/2);
        const left=u-width/2,top=v-height/2;
        if(boxes.some(b=>left<b.x+b.w+4&&left+width+4>b.x&&top<b.y+b.h+4&&top+height+4>b.y))continue;
        if(obstacles.some(p=>Math.hypot(p.x-clamp(p.x,left,left+width),p.y-clamp(p.y,top,top+height))<p.r+5))continue;
        const d=Math.hypot(u-x,v-y);
        // Preferir a continuação do pecíolo e evitar cruzar outras folhas.
        const dx=u-x,dy=v-y;
        const alignment=dx*Math.cos(leaf.angle)+dy*Math.sin(leaf.angle);
        const crosses=obstacles.some(p=>{
          if(Math.abs(p.x-x)>Math.abs(dx)+p.r+2||Math.abs(p.y-y)>Math.abs(dy)+p.r+2)return false;
          const t=clamp(((p.x-x)*dx+(p.y-y)*dy)/(d*d||1),0,1);
          return t>0&&Math.hypot(p.x-x-t*dx,p.y-y-t*dy)<p.r+2;
        });
        const edge=Math.hypot(x-clamp(x,left,left+width),y-clamp(y,top,top+height));
        const blocked=boxes.some(b=>cuts({x,y,dx,dy},b))||
          stems.some(a=>cuts(a,{x:left,y:top,w:width,h:height}));
        const inward=w<600&&x<w*.25&&y<h*.46&&dy>0;
        const score=(inward?180:0)+edge+.35*(d-alignment)+(crosses?120:0)+(blocked?240:0);
        if(!best||score<best.score)best={u,v,d,left,top,score};
      }
      if(best&&best.score<120)break;
    }
    if(!best){label.style.visibility=stem.style.visibility='hidden';return}
    const {u,v,d,left,top}=best;
    stems.push({x,y,dx:u-x,dy:v-y});
    boxes.push({x:left,y:top,w:width,h:height});
    label.style.left=left+'px';label.style.top=top+'px';
    stem.style.left=x+'px';stem.style.top=y+'px';stem.style.width=d+'px';
    stem.style.transform='rotate('+Math.atan2(v-y,u-x)+'rad)';
  });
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
function updateProjectLabels(){
  drawProjectKeys();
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
 const compact=map.clientWidth<350&&aspect<1;
 const width=(maxX-minX)*1.09,height=(maxY-minY)*(compact?Math.max(1.21,map.clientHeight/Math.max(240,map.clientHeight-300)):1.21);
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
 const center=point(origin,heading,scale*.48);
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
  projectKeys.hidden=on;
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
