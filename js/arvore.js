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
const fruitColors={pessoa:'#d28436',defesa:'#b9513a',producao:'#a5bc59'};
svg.style.position='relative';
const undergrowth=el('g',{'aria-hidden':'true','pointer-events':'none'});
const limbs=el('g');

let zoomAnimation=0;
const tips=[];
// O nome completo fica no título SVG, no aria-label e no cartão de detalhes.
const leafVisuals=new Map();
// Apenas um item destacado por vez.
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
  foldProjects();
  setSelectedNode(null);

  updateProjectLabels();
}
// Posições das folhas e dimensões para cálculo de colisões.
const leafLayout=[];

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
 const returnFocus=expansion?leafVisuals.get(expansion.index):document.activeElement;
 const close=document.createElement('button');
 close.type='button';close.textContent='Fechar';close.className='gp49-close';
 close.setAttribute('aria-label','Fechar detalhes da árvore');
 close.onclick=()=>{const restore=!!expansion;panel.hidden=true;if(use3D){model.reset();cue.hidden=false}clearSelectedNode();if(restore)fit();rows.forEach(r=>r.querySelector('button')?.setAttribute('aria-pressed','false'));(returnFocus?.closest('#gp49')?returnFocus:root.querySelector('#gp49-search'))?.focus({preventScroll:true});};
 header.append(heading,close);
 const content=document.createElement('div');content.className='gp49-detail-content';
 const body=row.querySelector('.gp49-line-body')?.cloneNode(true);
 if(body)content.append(body);
 panel.replaceChildren(header,content);
 panel.hidden=false;
 if(use3D)cue.hidden=true;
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
const normalize=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
function treeName(name,index){
 if(rows[index].dataset.branchType!=='projeto')return shortTopics.get(name)||name;
 return rows[index].dataset.shortName?.trim()||projectMapName(name).replace(/^PADu — .*/,'PADu').replace(/^Fortalecimento das ações de alimentação e nutrição .*/,'Alimentação na APS').replace(/^Capacitação em Epidemiologia e Análise de Dados$/,'Capacitação em epidemiologia');
}
const normalizedNames=names.map((name,i)=>normalize(name+' '+treeName(name,i)));
const related=rows.map(row=>{
  try {
    return JSON.parse(row.dataset.fruits || '[]').filter(f=>f.nome)
      .map(f=>({type:f.tipo,name:f.nome,key:normalize(f.nome)}));
  } catch { return []; }
});
// A mesma linguagem da copa WebGL, com os ramos de trás abertos lateralmente.
const plane=document.createElement('div');
plane.className='gp-canopy gp-plane';
plane.style.cssText='top:0;right:0;bottom:0;left:0';
map.append(plane);
plane.append(svg);
svg.style.setProperty('background','transparent','important');
let hovered=null;
const leaves=el('g'),berries=el('g');
const colors=['#32653a','#558934','#85ab3e','#477e42','#97b84a'];
const bark='#88512d';
let seed=87;
const random=()=>((seed=seed*16807%2147483647)/2147483647);
const trunkPath=el('path',{fill:bark,tabindex:0,role:'button','aria-label':'Reenquadrar a árvore',cursor:'pointer'},limbs);
const trunkLabel=el('text',{x:1,y:-72,'text-anchor':'middle','font-size':19,fill:'#fff8e8','font-weight':700,cursor:'pointer'},limbs);
trunkLabel.textContent='GPENSC';
const shade=el('radialGradient',{id:'gp-ground'},defs);
for(const [offset,opacity] of [[0,.32],[1,0]])el('stop',{offset,'stop-color':'#385522','stop-opacity':opacity},shade);
el('ellipse',{cx:0,cy:9,rx:325,ry:36,fill:'url(#gp-ground)'},undergrowth);
// Raízes em planos diferentes, com a mesma tangente da base.
for(const side of [-1,1]){
 const roots=el('g',{transform:`scale(${side} 1)`,fill:bark},undergrowth);
 for(let i=0;i<4;i++){
  const end=213-i*48+random()*16,y=4+i*7;
  el('path',{d:`M0 -78 C47 -16 ${end*.59} ${y-10} ${end} ${y}
    C${end*.66} ${y-3} ${end*.42} ${y+5} 0 2Z`},roots);
 }
}
function limb(from,to,start,end,bend=.34,sprout){
 const dx=to.x-from.x,dy=to.y-from.y;

 const d=`M${from.x} ${from.y} c${dx*bend} ${dy*.54} ${dx*.73} ${dy*.59} ${dx} ${dy}`;
 const guide=el('path',{d,fill:'none',stroke:bark,'stroke-width':2*end},limbs);
 const len=guide.getTotalLength(),left=[],right=[];
 for(let i=0;i<=24;i++){
  const t=i/24,a=guide.getPointAtLength(t*len),b=guide.getPointAtLength(t*len+(i===24?-1:1));
  const angle=Math.atan2(b.y-a.y,b.x-a.x)+(i===24?-1:1)*Math.PI/2;
  const radius=end+(start-end)*(1-t)**1.35;
  left.push(coords(point(a,angle,radius)));
  right.unshift(coords(point(a,angle,-radius)));
 }
 if(sprout) sprout(guide,len);
 guide.setAttribute('d','M'+left.concat(right).join(' L')+'Z');
 guide.setAttribute('fill',bark);
 guide.removeAttribute('stroke');
 el('circle',{cx:from.x,cy:from.y,r:start,fill:bark,"pointer-events":"none"},limbs);
}
let portrait=map.clientWidth<map.clientHeight;
function drawLeaf(parent,x,y,rotation,len,color){
   const blade=el('g',{transform:`translate(${x} ${y}) rotate(${rotation}) scale(${len})`},parent);
   el('path',{d:'M0 0 Q.46 -.47 1 0 Q.47 .47 0 0',fill:color},blade);
   el('path',{d:'M0 0 Q.46 -.47 1 0 Q.52 -.06 0 0',fill:'#173f21',opacity:.23},blade);
}
// Raminhos decorativos presos à curva real, sem frutos nem alvos de seleção.
function twig(origin,dx,dy,phase){
 const group=el('g',{'aria-hidden':'true','pointer-events':'none',
   transform:`translate(${origin.x} ${origin.y})`},limbs);
 const cx=dx*.68,cy=dy*.24;
 const x=t=>2*t*(1-t)*cx+t*t*dx,y=t=>2*t*(1-t)*cy+t*t*dy;
 el('path',{d:`M0 0 Q${cx} ${cy} ${dx} ${dy}`,stroke:bark,
   'stroke-width':5,'stroke-linecap':'round',fill:'none'},group);
 for(let j=0;j<7;j++){
   const t=.38+j*.102;
   const angle=Math.atan2(y(t+.01)-y(t),x(t+.01)-x(t))*180/Math.PI;
   const turn=j===6?0:(j%2?1:-1)*(41+18*Math.sin(phase+j));
   drawLeaf(group,x(t),y(t),angle+turn,(portrait?39:48)+10*Math.sin(phase+2*j),colors[(phase+j*3)%5]);
 }
}
// Preenchimento ao fundo, sem interferir na sequência de sorteio das folhas e frutos.
function fillCanopy(layer,origin,dx,dy,phase){
 const group=el('g',{transform:`translate(${coords(origin)})`},layer);
 const tilt=Math.sin(phase)*.18;
 const cx=.58*dx-tilt*dy,cy=.55*dy+tilt*dx;
 el('path',{d:`M0 0 Q${cx} ${cy} ${dx} ${dy}`,fill:'none',stroke:bark,'stroke-width':4},group);
 for(const t of [.55,1]){
  const x=2*t*(1-t)*cx+t*t*dx,y=2*t*(1-t)*cy+t*t*dy;
  for(let i=0;i<8;i++){
   const a=phase*31+i*45+12*Math.sin(i+t*4);
   const len=(portrait?52:64)+12*Math.sin(phase+i*2+t);
   drawLeaf(group,x,y,a,len,colors[(phase+i*3)%colors.length]);
  }
 }
}
// Folhagem de ligação, sem criar novos alvos ou alterar a sequência da copa.
function topSprigs(tip){
 const sprigs=el('g',{'aria-hidden':'true','pointer-events':'none'},limbs);
 for(const side of [-1,1]){
  const base=tip.y+(side<0?234:170)*(portrait?1.12:1);
  const span=side<0?78:87;
  const rise=portrait?128:113;
  const x=t=>5+side*span*t*t,y=t=>base-rise*t;
  el('path',{d:`M5 ${base} Q5 ${base-rise/2} ${x(1)} ${y(1)}`,stroke:bark,'stroke-width':6,fill:'none'},sprigs);
  for(let j=0;j<7;j++){
   drawLeaf(sprigs,x(.52),y(.52),j*51+side*18,48+12*Math.cos(j),colors[j%5]);
  }
  for(let i=0;i<5;i++){
   const t=.32+i*.17;
   for(const angle of [-60,16]){
    const rotation=(side>0?0:180)+side*(angle-16+i*4);
    drawLeaf(sprigs,x(t),y(t),rotation,52+9*Math.sin(i+side+angle),colors[(i+(angle<0?2:0))%5]);
   }
  }
 }
}
// Um índice espacial evita percorrer a árvore inteira para cada fruto.
const fruitPositions=new Map();
const foliageScale=clamp(Math.sqrt(18/rows.length),.85,1);
const cell=(x,y)=>Math.floor(x/72)+','+Math.floor(y/72);
function clearance(x,y){
 let distance=72;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const bucket=fruitPositions.get(cell(x+72*i,y+72*j));
  if(bucket)for(const q of bucket)distance=Math.min(distance,Math.hypot(q.x-x,q.y-y));
 }
 return distance;
}
function crown(index,p,project){
 const size=(project ? .68 : 1)*(portrait ? .99 : 1.12)*foliageScale;
 const g=el('g',{'data-gp-node-index':index,tabindex:0,role:'button','aria-label':names[index],transform:'translate('+coords(p)+')'},leaves);
 tips[index]=p;
 leafVisuals.set(index,g);
 el('path',{d:'M-90 0a90 52 0 1 0 180 0a90 52 0 1 0 -180 0',fill:'transparent',transform:'scale('+size+')'},g);
 const cluster=el('g',{transform:'scale('+size+')'},g);
 const twigs=[];
 for(let j=0;j<9;j++){
  const a=j*2.4+.25;
  const x=Math.cos(a)*(72+random()*41),y=Math.sin(a)*57-24+random()*17;
  twigs.push({x,y});
  el('path',{d:`M0 9 Q${x*.68} ${y*.38+10} ${x} ${y}`,fill:'none',stroke:bark,'stroke-width':4},cluster);
  for(let i=0;i<Math.round(8*foliageScale);i++){
   const rotation=i*360/Math.round(8*foliageScale)+random()*28;
   const len=36+random()*41;
   const color=colors[Math.floor(random()*colors.length)];
   drawLeaf(cluster,x,y,rotation,len,color);
  }
 }
 const tag=document.createElement('button');
 tag.style.cssText='font-size:'+(map.clientHeight<440?11:12)+'px;line-height:14px;padding:4px 7px;min-height:28px;max-width:'+(portrait?119:map.clientHeight<440?110:124)+'px;border-radius:9px;box-shadow:0 1px 4px #1532292b';
 tag.type='button';
 tag.className='gp-bough'+(project?' gp-bough-project':'');
 tag.title=names[index];
 tag.textContent=treeName(names[index],index);
 tag.setAttribute('aria-label',names[index]);
 tag.tabIndex=-1;

 plane.append(tag);
 leafLayout.push({index,group:g,tag,project,center:p,r:110*size});
 const select=()=>openNode(index,map.clientWidth<768);
 tag.onclick=select;
 g.addEventListener('click',select);
 g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
 g.addEventListener('pointerenter',e=>{
   if(project&&e.pointerType==='mouse'){hovered=g;updateProjectLabels();}
 });
 g.addEventListener('pointerleave',()=>{if(hovered===g){hovered=null;updateProjectLabels();}});
 g.addEventListener('focus',()=>updateProjectLabels());
 g.addEventListener('blur',()=>updateProjectLabels());
 el('title',{},g).textContent=names[index];
 const records=related[index];
 records.forEach((entry,j)=>{
  // Preferir pontas com folhagem, afastadas do texto e dos demais frutos.
  const offset=random()*Math.PI*2;
  let best=-Infinity,x,y;
  for(let k=0;k<twigs.length*3;k++){
   const twig=twigs[(index+5*j+k)%twigs.length];
   const angle=offset+2.4*k;
   const dx=size*(twig.x+23*Math.cos(angle)),dy=size*(twig.y+16+23*Math.sin(angle));
   const px=p.x+dx,py=p.y+dy;
   const gap=clearance(px,py);
   const score=gap+Math.min(55,Math.abs(dy))-(gap<35?100:0);
   if(score>best){best=score;x=px;y=py;}
   if(score>=127)break;
  }
  for(let n=1;clearance(x,y)<35;n++){
   const a=offset+n*2.4,d=21*Math.sqrt(n);
   x=p.x+d*Math.cos(a);y=p.y+d*Math.sin(a);
  }
  const key=cell(x,y);
  if(!fruitPositions.has(key))fruitPositions.set(key,[]);
  fruitPositions.get(key).push({x,y});
  const fruit=el('g',{'data-gp-fruit-owner':index,transform:`translate(${x} ${y})`,tabindex:0,role:'button',cursor:'pointer','aria-label':entry.name},berries);
  el('circle',{r:17,fill:'transparent'},fruit);
  const art=el('g',{transform:'rotate('+(x<p.x?22:-24)+') scale('+(project ? .82 : 1)+')'},fruit);
  el('path',{d:'M0 -6 Q0 -12 -4 -15',stroke:bark,'stroke-width':2,fill:'none'},art);
  el('path',{d:'M0 -8 C-12 -11 -11 8 0 10 C10 9 12 -10 0 -8Z',fill:fruitColors[entry.type]||fruitColors.producao},art);
  el('path',{d:'M0 -9 Q1 -17 12 -14 Q8 -7 0 -9',fill:'#386437'},art);
  el('title',{},fruit).textContent=entry.name;
  const open=()=>{
    foldProjects();
    setSelectedNode(fruit);
    show(index,{title:entry.name,kind:entry.type==='pessoa'?'Integrante':entry.type==='defesa'?'Tese, dissertação ou defesa':'Produção científica'});
  };
  fruit.onclick=open;
  fruit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};
 });
}
// Dimensionar as fileiras pela largura disponível e pela quantidade de registros.
const initialSeed=seed;
function layoutTree(){
 seed=initialSeed;
 hovered=null;
 leafLayout.forEach(({tag})=>tag.remove());
 leafLayout.length=0;
 tips.length=0;
 leafVisuals.clear();
 fruitPositions.clear();
 leaves.replaceChildren();
 berries.replaceChildren();
 const backdrop=el('g',{'pointer-events':'none','aria-hidden':'true'},limbs);
 limbs.replaceChildren(backdrop,trunkPath,trunkLabel);
 const aspect=map.clientWidth/Math.max(1,map.clientHeight);
 const pairs=Math.ceil(forest.length/2);
 const columns=Math.max(1,Math.round(Math.sqrt(pairs)*clamp(aspect*.55,.44,.85)));
 const spread=portrait?1:map.clientHeight<440?clamp(map.clientWidth/550,1,1.56):1;
 const spacing=portrait?160:218;
 const used=[];
 // Reserva elíptica para cada grupo. O centro da folha permanece selecionável.
 function reserve(x,y,r,side){
  let px=x,py=y,k=0;
  while(py> -260||used.some(q=>Math.hypot(px-q.x,(py-q.y)*1.4)<r+q.r)){
   const a=++k*2.4,d=24*Math.sqrt(k);
   px=x+side*Math.cos(a)*d;
   py=y-Math.sin(a)*d*.78;
  }
  used.push({x:px,y:py,r});
  return {x:px,y:py};
 }
 const plan=forest.map((item,i)=>{
  const pair=Math.floor(i/2),side=i%2?1:-1;
  const row=Math.floor(pair/columns),col=pair%columns;
  const top=pair===pairs-1&&forest.length%2===1;
  const t=pair/Math.max(1,pairs-1);
  const radius=portrait&&columns===1?(pair%2?207:300)+47*Math.sin(t*Math.PI)-144*t**3:
   174+(columns-1-col)*321+24*Math.sin(t*Math.PI);
  const x=top?0:side*spread*(portrait?radius:radius*(1-.46*t**5));
  const height=portrait&&columns===1?338+spacing*pair:382+218*row+col*218/columns*.86;
  const y=-height+(top?0:side*16+Math.sin(i*2.21+.6)*(portrait?13:27));
  return {item,side,row,col,top,p:reserve(x,y,portrait?101:129,side)};
 });
 const peak=Math.max(300,...plan.map(o=>-o.p.y));
 const top=plan.find(o=>o.top);
 const pairedRows=Math.floor(forest.length/2);
 const lastRow=Math.max(0,Math.floor((pairedRows-1)/columns));
 const junctionY=row=>272+(portrait&&columns===1?Math.floor(row/2)*spacing*2:row*218);
 const spine=top?-top.p.y:junctionY(lastRow)-124;
 // Um único contorno da raiz à copa evita degraus na emenda do topo.
 const height=Math.max(Math.min(peak,760),spine);
 const tip=top?top.p.x:4;
 // Perfil contínuo. Os ramos nascem na própria borda do tronco.
 function edge(side,h){
  const t=clamp(h/height,0,1);
  const axis=1+(tip-1)*t+6*Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t);
  return {x:axis+side*(5+43*(1-t)**1.22),y:-h};
 }
 function tangent(side,h,d){
  const p=edge(side,h),q=edge(side,h+1);
  return coords({x:p.x+d*(q.x-p.x),y:p.y-d});
 }
 const outline=[];
 for(let i=0;i<=64;i++)outline.push(coords(edge(-1,80+(height-80)*i/64)));
 for(let i=64;i>=0;i--)outline.push(coords(edge(1,80+(height-80)*i/64)));
 trunkPath.setAttribute('d',`M-196 3 C-82 -6 ${tangent(-1,80,-62)} ${outline.join(' L')}
   C${tangent(1,80,-62)} 89 -9 197 4 Q0 11 -196 3Z`);
 function fork(side,h,joint,width){
  const low=h-width-17,high=Math.min(height,h+width+34);
  const x=joint.x,y=joint.y;
  const outer={x:x+side*12,y:y+9},inner={x:x-side*12,y:y-9};
  const span=Math.abs(x-edge(side,h).x);
  const d=`M${coords(edge(side,low))}
    C${tangent(side,low,width+18)} ${outer.x-side*span*.42} ${outer.y+span*.56} ${coords(outer)}
    L${coords(inner)}
    C${inner.x-side*span*.38} ${inner.y+span*.5} ${tangent(side,high,-width-11)} ${coords(edge(side,high))}
    L${edge(side,h).x-side*10} ${-h}Z`;
  el('path',{d,fill:bark},limbs);
 }
 if(top&&spine>780)topSprigs(top.p);
 const forks=new Map();
 for(const {item,side,row,col,top,p} of plan){
  if(!top){
   const level=portrait&&columns===1?Math.floor(row/2):row;
   const key=side+':'+level;
   let joint=forks.get(key);
   if(!joint){
    const stagger=Math.sin(1.9*level+side*1.2);
    const h=junctionY(row)+stagger*29;
    joint={x:side*spread*((portrait?119:156)+24*Math.cos(level*2+side)),y:-h};
    fork(side,Math.max(127,h-114+stagger*12),joint,Math.max(12,31-level*5));
    forks.set(key,joint);
    if(level<4){
     const phase=level*3+(side>0?2:0);
     const reach=portrait?78:106;
     fillCanopy(backdrop,joint,-side*reach,-reach*(.64+.22*Math.cos(phase)),phase);
     fillCanopy(backdrop,joint,side*reach*.8,-reach*1.22,phase+1);
     if(portrait)fillCanopy(backdrop,joint,-side*reach*.6,-reach*1.78,phase+5);
     if(level===0)fillCanopy(backdrop,joint,side*reach*1.45,-reach*.22,phase+3);
    }
   }
   const phase=3*row+col+(side>0?2:0);
   limb(joint,p,col?13:16,5,.3+.12*Math.sin(phase+1),(guide,len)=>{
     if(len<125||level>4)return;
     const base=guide.getPointAtLength(len*(.23+.09*Math.cos(phase)));
     const span=portrait?60:87;
     twig(base,side*span,-span*(.95+.3*Math.cos(phase)),phase);
     if(len>235){
       fillCanopy(backdrop,base,side*span*.72,-span*1.45,phase+4);
       const split=guide.getPointAtLength(len*.47);
       twig(split,side*span*.93,span*(.38+.18*Math.sin(phase)),phase+2);
     }
   });
   if(!col && level<4)twig(joint,-side*(portrait?65:86),-95-19*Math.cos(phase),phase+1);
  }
 }
 // Posicionar projetos depois das linhas, procurando espaço perto do ramo pai.
 for(const {item,p,side,row,col} of plan){
  crown(item.index,p,rows[item.index].dataset.branchType==='projeto');
  item.children.forEach((child,j)=>{
   const a=(j%2?-1:1)*(.52+(j%5)*.32);
   const distance=(portrait?143:184)+Math.floor(j/5)*128;
   const q=reserve(p.x+side*Math.cos(a)*distance,p.y-Math.sin(a)*distance,portrait?69:86,side);
   if(j<2 && row<4){
    const gap=Math.hypot(q.x-p.x,q.y-p.y);
    if(gap>170)fillCanopy(backdrop,p,(q.x-p.x)*.53,(q.y-p.y)*.53,row+col+j+3);
   }
   limb(p,q,12,4);
   crown(child.index,q,true);
  });
 }
 for(const item of forest){
  if(item.children.length||item.project&&related[item.index].some(r=>r.type==='pessoa'))leafVisuals.get(item.index).setAttribute('aria-expanded','false');
 }
}
layoutTree();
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
 ? 'Toque na linha para ver os projetos e no projeto para ver os integrantes. Use + e − para aproximar ou afastar.'
 : 'Clique na linha para ver os projetos e no projeto para ver os integrantes. Arraste para navegar e use a roda do mouse para ajustar o zoom.';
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
 if(use3D){model.reset();cue.hidden=false}else fit();
}
fitButton.addEventListener('click',resetTree);
const key=document.createElement('details');
key.className='gp-tree-key';
const legend3D='<summary>Legenda</summary><div><span style="color:#34643b">⬤</span> Linha de pesquisa<br><span style="color:#82965a">⬤</span> Projeto (folha menor)<br><span style="color:#cc5510">●</span> Integrante · <span style="color:#b93832">●</span> Defesa · <span style="color:#4e803f">●</span> Produção</div>';
const legend2D=legend3D.replace('Projeto (folha menor)','Projeto (ramo menor)').replace('#82965a','#768744')
 .replace('#cc5510',fruitColors.pessoa).replace('#b93832',fruitColors.defesa).replace('#4e803f',fruitColors.producao);
key.innerHTML=legend2D;
const helpToggle=document.createElement('button');
helpToggle.type='button';
helpToggle.className='gp49-help-toggle';
const helpBody=document.createElement('div');
helpBody.id='gp49-orientacoes';
helpBody.className='gp49-help-body';
helpBody.append(helpHeading,helpText,key,fitButton);
helpToggle.setAttribute('aria-controls',helpBody.id);
const compactHelp=matchMedia('(max-width:767px) and (max-height:740px) and (orientation:portrait)');
compactHelp.addEventListener('change',()=>showHelp(!helpBody.hidden));
function showHelp(open){
 helpBody.hidden=!open;
 helpToggle.setAttribute('aria-expanded',String(open));
 helpToggle.textContent=open?'Recolher orientações':compactHelp.matches?'Ajuda':'Como explorar a árvore';
}
helpToggle.addEventListener('click',()=>showHelp(helpBody.hidden));
instruction.append(helpToggle,helpBody);
showHelp(false);
map.parentElement.append(instruction);
// Estender a linha escolhida e revelar apenas os projetos vinculados no painel.
let expansion=null;
function foldProjects(){
 if(!expansion)return;
 const {index,layer,frame}=expansion;
 cancelAnimationFrame(frame);
 layer.remove();
 expansion.pager?.remove();
 for(const person of expansion.people)person.tag.remove();
 leafVisuals.get(index).setAttribute('aria-expanded','false');
 for(const leaf of leafLayout){
  leaf.group.style.removeProperty('opacity');
  leaf.tag.tabIndex=-1;
  leaf.tag.style.removeProperty('opacity');
 }
 berries.style.removeProperty('opacity');
 limbs.style.removeProperty('opacity');
 plane.classList.toggle('gp-no-names',captions2D.getAttribute('aria-pressed')==='false');
 control2D.hidden=use3D;
 expansion=null;
}
// Usar somente os integrantes do próprio projeto, com os links publicados pelo painel.
function projectMembers(index){
 const fields=rows[index].querySelectorAll('.gp49-fruits-pessoas .gp49-fruit-name');
 return Array.from(fields,field=>({name:field.textContent.trim(),link:field.querySelector('a[href]')}))
   .filter(person=>person.name);
}
// Grupos extensos são divididos conforme a altura disponível para os nomes.
function pageSize(){
 const w=map.clientWidth,h=map.clientHeight;
 const usable=w<768?h-Math.min(h*.55,450)-112:h-166;
 return Math.max(1,Math.min(Math.floor(usable/70),Math.floor((w<768?w:w-444)/154)*3));
}
function growProjects(item,origin=tips[item.index],parent=null,first=0){
 const capacity=pageSize(),total=item.children.length;
 first=Math.floor(Math.min(first,total-1)/capacity)*capacity;
 const visibleChildren=item.children.slice(first,first+capacity);
 const index=item.index,side=origin.x<0?-1:1;
 const layer=el('g',{'aria-hidden':'true','pointer-events':'none'});
 const state=expansion={index,layer,origin,people:[],ends:new Map(),frame:0,progress:0};
 leafVisuals.get(index).setAttribute('aria-expanded','true');
 plane.classList.remove('gp-no-names');
 control2D.hidden=true;
 for(const leaf of leafLayout)leaf.group.style.opacity=leaf.index===index?'1':'.28';
 berries.style.opacity='.32';
 limbs.style.opacity='.42';
 // Conservar o galho de origem durante a transição de projeto para equipe.
 if(parent!==null){
  const base=tips[parent],dx=origin.x-base.x,dy=origin.y-base.y;
  el('path',{d:`M${coords(base)} c${dx*.44} 0 ${dx*.55} ${dy} ${dx} ${dy}`,
    fill:'none',stroke:bark,'stroke-width':12,'stroke-linecap':'round'},layer);
  for(let k=0;k<10;k++)drawLeaf(layer,origin.x,origin.y,k*36,52+13*Math.sin(k),colors[k%5]);
 }
 Object.assign(state,{item,parent,first,capacity});
 if(total>capacity){
  const pager=state.pager=document.createElement('nav');
  pager.setAttribute('aria-label',visibleChildren[0].person?'Mais integrantes':'Mais projetos');
  pager.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;margin-bottom:10px;font-size:13px';
  const counter=document.createElement('span');
  counter.textContent=(first+1)+'–'+(first+visibleChildren.length)+' de '+total;
  counter.setAttribute('aria-live','polite');
  const change=(label,step)=>{
   const button=document.createElement('button');
   button.type='button';
   button.className='gp49-close';
   button.textContent=label;
   button.disabled=first+step<0||first+step>=total;
   button.style.opacity=button.disabled?'.45':'1';
   button.onclick=()=>{
    foldProjects();
    growProjects(item,origin,parent,first+step);
    const buttons=expansion.pager?.querySelectorAll('button');
    const next=buttons?.[step>0?1:0];
    (next?.disabled?buttons[step>0?0:1]:next)?.focus({preventScroll:true});
   };
   return button;
  };
  pager.append(change('Anterior',-capacity),counter,change('Próximo',capacity));
  root.querySelector('#gp49-detail .gp49-detail-content').prepend(pager);
 }
 const branches=visibleChildren.map(({index:child,person},j)=>{
  const dx=side*(270+22*(j%2)),dy=visibleChildren.length===1?-129:122*(j-(visibleChildren.length-1)/2);
  const end={x:origin.x+dx,y:origin.y+dy};
  state.ends.set(child,end);
  let select=()=>openNode(child);
  if(person){
   const tag=document.createElement('button');
   tag.type='button';
   tag.className='gp-bough gp-member';
   tag.textContent=person.name;
   tag.title=person.name;
   tag.setAttribute('aria-label',(person.link?'Abrir perfil de ':'Integrante: ')+person.name);
   tag.style.cssText='font:600 12px/15px system-ui;max-width:139px;max-height:none;padding:6px 8px;border-radius:10px;background:#fffaf0;color:#28492c;border:1px solid #c4d2b1;-webkit-line-clamp:3';
   select=()=>{
    if(person.link)person.link.click();
    else show(index,{title:person.name,kind:'Integrante'});
   };
   tag.onclick=select;
   plane.append(tag);
   state.people.push({tag,center:end,index:child});
  }
  const path=el('path',{d:`M${coords(origin)} c${dx*.44} 0 ${dx*.55} ${dy} ${dx} ${dy}`,
   fill:'none',stroke:bark,'stroke-width':12,'stroke-linecap':'round'},layer);
  const length=path.getTotalLength();
  path.setAttribute('stroke-dasharray',length+' '+length);
  const foliage=el('g',{'pointer-events':'auto',cursor:'pointer'},layer);
  foliage.addEventListener('click',select);
  for(let k=0;k<18;k++){
   const a=k*2.4;
   const x=Math.cos(a)*(32+12*Math.sin(3*k)),y=Math.sin(a)*18;
   el("path",{d:`M0 0 L${x} ${y}`,stroke:bark,"stroke-width":3},foliage);
   drawLeaf(foliage,x,y,a*180/Math.PI+26*Math.sin(k*4),39+12*Math.cos(k),colors[k%5]);
  }
  const bud=el('g',{},layer);
  const mid=path.getPointAtLength(length*.57);
  drawLeaf(bud,0,0,side<0?-108:-72,45,colors[2]);
  drawLeaf(bud,0,0,side<0?155:25,38,colors[1]);
  return {path,length,foliage,bud,mid,end};
 });
 const start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function grow(now){
  if(expansion!==state)return;
  const t=state.progress=reduced?1:clamp((now-start-90)/540,0,1);
  for(const {path,length,foliage,bud,mid,end} of branches){
   path.setAttribute('stroke-dashoffset',length*(1-Math.min(1,t*1.4)));
   bud.setAttribute('transform','translate('+coords(mid)+') scale('+clamp((t-.39)*4,0,1)+')');
   foliage.setAttribute('transform','translate('+coords(end)+') scale('+clamp((t-.64)/.36,0,1)+')');
  }
  updateProjectLabels();
  if(t<1)state.frame=requestAnimationFrame(grow);
 }
 grow(start);
 frameProjects();
}
function frameProjects(){
 const w=map.clientWidth,h=map.clientHeight,panel=root.querySelector('#gp49-detail');
 const mobile=w<768;
 const width=mobile?w:Math.max(290,w-panel.offsetWidth-42);
 const bottom=mobile?h-panel.offsetHeight-20:h-74;
 const top=mobile?84:86;
 const origin=expansion.origin,ends=[...expansion.ends.values()];
 const xs=[origin.x,...ends.map(p=>p.x)],ys=[origin.y,...ends.map(p=>p.y)];
 const left=Math.min(...xs),right=Math.max(...xs),high=Math.min(...ys),low=Math.max(...ys);
 const scale=Math.min(1.22,Math.max(146,width-154)/(right-left),Math.max(100,bottom-top-62)/(low-high));
 animate({x:(left+right)/2-width/(2*scale),y:(high+low)/2-(top+bottom)/(2*scale),w:w/scale,h:h/scale});
}

function updateProjectLabels(){
 const scale=map.clientWidth/camera.w,spots=[];
 // Distribuir as linhas em duas colunas na vista inicial, mesmo em telas de 320 px.
 const rowsY=new Map();
 if(portrait&&!expansion&&camera.w===overviewWidth&&map.clientWidth<480){
  for(const side of [-1,1]){
   const column=leafLayout.filter(l=>!l.project&&Math.sign(l.center.x)===side).sort((a,b)=>a.center.y-b.center.y);
   if(!column.length)continue;
   // Preservar o espaçamento entre vizinhos mesmo com galhos assimétricos.
   const natural=column.map(l=>(l.center.y-camera.y)*scale);
   const positions=natural.slice();
   for(let i=1;i<positions.length;i++)
    positions[i]=Math.max(positions[i],positions[i-1]+44);
   const correction=(positions.at(-1)-natural.at(-1))/2;
   column.forEach((l,i)=>rowsY.set(l,positions[i]-correction));
  }
 }
 const active=document.activeElement;
 const priority=({group,project})=>group===hovered?4:group===active?3:group===selectedNode?2:project?0:1;
 const entries=[...leafLayout].sort((a,b)=>priority(b)-priority(a));
 if(expansion)entries.push(...expansion.people);
 for(const entry of entries){
  const {tag,center:base,group,project,index}=entry;
  let center=base;
  if(expansion){
   const end=expansion.ends.get(index);
   if(!end&&index!==expansion.index){tag.hidden=true;continue;}
   if(index===expansion.index)center=expansion.origin;
   if(end){
    if(expansion.progress<.72){tag.hidden=true;continue;}
    center=end;
    tag.tabIndex=0;
    tag.style.opacity=clamp((expansion.progress-.72)/.28,0,1);
   }
  }
  const x=(center.x-camera.x)*scale,y=rowsY.get(entry)??(center.y-camera.y)*scale;
  const w=!group?139:portrait?119:map.clientHeight<440?110:124;
  const edge=map.clientWidth/2;
  const aligned=!expansion&&portrait&&camera.w===overviewWidth&&!project
    ?(center.x<0?Math.min(x,edge-w/2-6):Math.max(x,edge+w/2+6)):x;
  let left=clamp(aligned,w/2+3,map.clientWidth-w/2-3);
  const separation=group?40:62;
  const free=u=>!spots.some(s=>Math.abs(u-s.x)<(w+s.w)/2+3&&Math.abs(y-s.y)<Math.max(separation,s.height));
  if(!expansion&&!free(left)){
   for(const shift of [8,-8,16,-16,24,-24,32,-32]){
    const u=clamp(left+shift,w/2+3,map.clientWidth-w/2-3);
    if(free(u)){left=u;break;}
   }
  }
  const visible=(!!expansion||!project||group===hovered||scale>0.75||active===group||group===selectedNode)&&x>0&&x<map.clientWidth&&y>23&&y<map.clientHeight-22&&
   free(left);
  tag.hidden=!visible;
  tag.style.pointerEvents=!expansion&&group===hovered?'none':'auto';
  if(!visible)continue;
  tag.style.left=left+'px';
  tag.style.top=y+'px';
  if(group)tag.setAttribute('aria-pressed',String(group===selectedNode));
  spots.push({x:left,y,w,height:separation});
 }
}
function openTrunk(){resetTree();}
function openNode(index,moveCamera=false,first=0){
  // Manter a ligação com a linha enquanto o visitante lê o projeto.
  if(use3D){model.focus(index);show(index);return;}
  if(rows[index].dataset.branchType==='projeto'){
    const members=projectMembers(index);
    if(members.length){
      const origin=expansion?.ends.get(index)||tips[index];
      const parent=expansion?.ends.has(index)?expansion.index:null;
      const pageStart=expansion?.first||0;
      foldProjects();
      setSelectedNode(leafVisuals.get(index));
      show(index);
      if(parent!==null){
        const back=document.createElement('button');
        back.type='button';
        back.className='gp49-close gp-back-line';
        back.textContent='Voltar à linha';
        back.onclick=()=>{openNode(parent,false,pageStart);root.querySelector('#gp49-detail .gp49-close')?.focus({preventScroll:true});};
        root.querySelector('#gp49-detail .gp49-detail-content').prepend(back);
      }
      const children=members.map((person,j)=>({index:'member-'+j,person}));
      growProjects({index,children},origin,parent);
      return;
    }
  }
  if(expansion?.ends.has(index)){
    setSelectedNode(leafVisuals.get(index));
    show(index);
    frameProjects();
    return;
  }
  foldProjects();
  const item=forest.find(o=>o.index===index);
  setSelectedNode(leafVisuals.get(index));
  show(index);
  if(item?.children.length){growProjects(item,tips[index],null,first);return;}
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
 if(!map.clientWidth||!map.clientHeight)return;
 const bounds=svg.getBBox();
 const minX=bounds.x,minY=bounds.y,maxX=minX+bounds.width,maxY=minY+bounds.height;
 const aspect=map.clientWidth/Math.max(1,map.clientHeight);
 const compact=map.clientWidth<600&&aspect<1;
 const width=(maxX-minX)*(portrait?1.045:1.08),height=(maxY-minY)*(compact?Math.max(1.17,map.clientHeight/Math.max(250,map.clientHeight-234)):1.24);
 camera.w=Math.max(width,height*aspect,120);
 camera.h=camera.w/aspect;
 camera.x=(minX+maxX-camera.w)/2;
 camera.y=(minY+maxY-camera.h)/2+(!portrait?camera.h*.036:-camera.h*.019);
 overviewWidth=camera.w;
 paint();
}
function zoom(f,pt){if(use3D){model.zoom(1/f);return;}const w=clamp(camera.w*f,90,Math.max(3500,overviewWidth*1.5)),scale=w/camera.w,h=camera.h*scale;const a=pt||{x:camera.x+camera.w/2,y:camera.y+camera.h/2};animate({x:a.x-(a.x-camera.x)*scale,y:a.y-(a.y-camera.y)*scale,w,h});}
const world=(x,y)=>{const p=svg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(svg.getScreenCTM().inverse());};
svg.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-180,180)*.0018),world(e.clientX,e.clientY));},{passive:false});
const pointers=new Map();let gesture=null;
svg.addEventListener('pointerdown',e=>{if(e.target.closest('[role=button]'))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});svg.setPointerCapture(e.pointerId);gesture={camera:{...camera},points:[...pointers.values()]};});
svg.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const ps=[...pointers.values()];if(ps.length===1&&gesture){zoomAnimation++;const s=camera.w/map.clientWidth;camera.x=gesture.camera.x-(ps[0].x-gesture.points[0].x)*s;camera.y=gesture.camera.y-(ps[0].y-gesture.points[0].y)*s;paint();}else if(ps.length===2){const d=Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y),old=gesture.points.length===2?Math.hypot(gesture.points[0].x-gesture.points[1].x,gesture.points[0].y-gesture.points[1].y):d;zoomAnimation++;const w=clamp(gesture.camera.w*old/d,90,Math.max(3500,overviewWidth*1.5)),h=w*map.clientHeight/Math.max(1,map.clientWidth);camera.w=w;camera.h=h;camera.x=gesture.camera.x+(gesture.camera.w-w)/2;camera.y=gesture.camera.y+(gesture.camera.h-h)/2;paint();}});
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
const searchSize=matchMedia("(max-width: 520px)");
function searchHint(){search.placeholder=searchSize.matches?"Buscar…":"Tema, pessoa ou produção";}
searchHint();
searchSize.addEventListener("change",searchHint);
search.setAttribute("aria-label","Buscar por tema, pessoa ou produção");
const list=directory.querySelector('#gp49-lines');
const status=directory.querySelector('#gp49-empty');
const toggle=document.createElement('button');
toggle.type='button';
toggle.setAttribute('aria-controls',list.id);
toggle.textContent='Ver lista';
search.after(toggle);
map.parentElement.appendChild(directory);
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
  status.classList.toggle('visually-hidden',matches.length>0);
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
  const vertical=map.clientWidth<map.clientHeight;
  if(vertical!==portrait){
    portrait=vertical;
    if(!use3D){
      resetTree();
    }
    layoutTree();
    if(!use3D)fit();
    return;
  }
  if(use3D)return;
  if(expansion){
    if(expansion.capacity!==pageSize()){
      const {item,origin,parent,first}=expansion;
      foldProjects();
      growProjects(item,origin,parent,first);
    }else frameProjects();
    return;
  }
  const inOverview=!root.classList.contains('gp49-zoom-details');
  if(inOverview){fit();return;}
  const h=camera.w*map.clientHeight/Math.max(1,map.clientWidth);
  camera.y+=(camera.h-h)/2;
  camera.h=h;
  paint();
},{passive:true});
// Inicialização integral num único quadro: os mesmos elementos já estão montados.
root.classList.add('gp49-ready');fit();
const captions2D=document.createElement('button');
captions2D.type='button';
captions2D.textContent='Ocultar nomes';
captions2D.setAttribute('aria-pressed','true');
captions2D.onclick=()=>{
 const hidden=plane.classList.toggle('gp-no-names');
 captions2D.textContent=hidden?'Mostrar nomes':'Ocultar nomes';
 captions2D.setAttribute('aria-pressed',String(!hidden));
};
const control2D=document.createElement('div');
control2D.className='gp-orbit';
control2D.append(captions2D);
if(map.clientHeight<440&&map.clientWidth>=760){
 control2D.style.cssText='top:12px;bottom:auto;left:auto;right:16px;transform:none';
}
map.parentElement.append(control2D);
const mode=document.createElement('button');
mode.type='button';
mode.className='gp-mode';
const cue=document.createElement('div');
cue.className='gp-orbit';
cue.textContent='3D · Arraste para girar';
cue.hidden=true;
map.parentElement.append(cue);
const orbitHelp='Arraste para girar, use + e − ou dois dedos para o zoom. Desloque com dois dedos ou Shift e arraste. Selecione uma linha para abrir os galhos dos projetos. Toque no projeto para ver a equipe no painel.';
function switchMode(on){
  foldProjects();
  use3D=on;
  key.innerHTML=on?legend3D:legend2D;
  plane.hidden=on;
  control2D.hidden=on;
  if(!on)model.reset();
  model.stage.hidden=!on;
  svg.style.setProperty('display',on?'none':'block','important');
  svg.setAttribute('aria-hidden',String(on));
  cue.hidden=!on||!root.querySelector('#gp49-detail')?.hidden;
  mode.textContent=on?'2D':'3D';
  mode.title=on?'Ver mapa 2D':'Ver árvore 3D';
  mode.setAttribute('aria-label',mode.title);
  helpText.textContent=on?orbitHelp:defaultHelp;
  if(on){zoomAnimation++;model.resize();}else fit();
}
function fallback(){
  if(model)switchMode(false);
  mode.remove();
  cue.hidden=true;
}
// Mantém as medidas do SVG enquanto o módulo 3D carrega.
const pending=location.hash.toLowerCase()!=='#2d';
if(pending){
  plane.style.visibility=control2D.style.visibility='hidden';
  map.setAttribute('aria-busy','true');
}
function revealTree(){
  if(!pending)return;
  plane.style.removeProperty('visibility');
  control2D.style.removeProperty('visibility');
  map.removeAttribute('aria-busy');
}
import('./copa-3d.js?v=20261225').then(({createTree})=>{
  model=createTree({map,forest,names,related,shortName:treeName,lost:fallback,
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
    if(!hidden)model.resize();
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
}).catch(fallback).finally(revealTree);
})();
