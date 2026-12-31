// Cena gerada a partir da mesma hierarquia e dos mesmos vínculos da lista.
import * as T from './vendor/three-160.module.min.js';

export function createTree({map,forest,names,related,shortName,select,lost}) {
  const gl=document.createElement('canvas'),paper=document.createElement('canvas');
  let renderer;
  try {
    renderer=new T.WebGLRenderer({canvas:gl,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  } catch {renderer=null}
  let flat=!renderer;
  const stage=document.createElement('div');
  stage.className='gp-canopy';
  for(const layer of [gl,paper]){
    layer.style.cssText='display:block;touch-action:none;cursor:grab;width:100%;height:100%';
    layer.setAttribute('aria-hidden','true');
  }
  gl.addEventListener('webglcontextlost',()=>{
    renderer=null;
    lost();
  },{once:true});
  stage.append(flat?paper:gl);
  const scene=new T.Scene(), tree=new T.Group(), camera=new T.PerspectiveCamera(34,1,.1,100);
  const v=(...xyz)=>new T.Vector3(...xyz);
  const sun=new T.DirectionalLight(0xffedd1,2.05);
  sun.position.set(-6,9,5);
  scene.add(tree,sun,new T.HemisphereLight(0xfffdec,0xcadab2,1.65));
  const bark=new T.MeshStandardMaterial({color:0x88512d,roughness:1});
  const targets=[], buds=[], clusters=[], labels=[];
  const limbs=[],branches=new Map();
  let group=tree,opened=null,growth=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let seed=87;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function limb(points,start,end){
    const curve=new T.CatmullRomCurve3(points);
    limbs.push({curve,start,end,group});
    const geo=new T.TubeGeometry(curve,14,1,10,false);
    const pos=geo.attributes.position;
    for(let i=0;i<=14;i++){
      const mid=curve.getPointAt(i/14);
      for(let j=0;j<=10;j++){
        const k=i*11+j;
        const p=v().fromBufferAttribute(pos,k).sub(mid)
          .multiplyScalar(T.MathUtils.lerp(start,end,i/14)*(1+.05*Math.sin(j*Math.PI*.8))).add(mid);
        pos.setXYZ(k,p.x,p.y,p.z);
      }
    }
    geo.computeVertexNormals();
    group.add(new T.Mesh(geo,bark));
    return curve;
  }
  const base=v(0,-4,0);
  const trunk=limb([base,v(.22,-2.45,.05),v(-.12,-.7,0),v(.15,1.3,.1),v(0,3.2,0)],.52,.08);
  // A sigla acompanha o eixo do tronco em qualquer ângulo, sem interceptar gestos.
  const signature=document.createElement('span');
  signature.textContent='GPENSC';
  signature.style.cssText='position:absolute;top:0;left:0;width:440px;text-align:center;transform-origin:0 0;color:#fff8e8;font:700 100px/1 Arial,sans-serif;pointer-events:none;user-select:none';
  stage.append(signature);
  const anchor=trunk.getPointAt(.14),screenPoint=v();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const radial=(r,y)=>v(Math.cos(a)*r,y,Math.sin(a)*r);
    limb([v(.13,-3.2,0),radial(.67,-3.86),radial(1.65+random(),-4.12)],.32,.025);
  }
  const shadow=document.createElement('canvas');
  shadow.width=shadow.height=128;
  const ctx=shadow.getContext('2d'), fade=ctx.createRadialGradient(64,64,0,64,64,64);
  fade.addColorStop(0,'#38552299');fade.addColorStop(1,'#38552200');
  ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
  const ground=new T.Mesh(new T.PlaneGeometry(10,8),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false,side:T.DoubleSide
  }));
  ground.rotation.x=-Math.PI/2;ground.position.y=-4.14;tree.add(ground);
  function crown(item,at,a,size){
    const index=item.index;
    const tag=document.createElement('button');
    tag.hidden=true;
    tag.type='button';tag.title=names[index];tag.setAttribute('aria-label',names[index]);
    tag.textContent=shortName(names[index],index);
    tag.style.cssText='display:block;max-height:none;-webkit-line-clamp:unset;overflow-wrap:anywhere;white-space:normal;text-wrap:balance;overflow:visible;text-overflow:clip';
    tag.className=!item.project?'gp-bough':'gp-bough gp-bough-project';
    tag.onclick=()=>select(index);
    stage.append(tag);
    labels.push({at,index,tag,project:item.project===true});
    for(let j=0;j<Math.max(5,Math.round(9/density));j++){
      const b=j*2.4+a;
      const end=at.clone().addScaledVector(v(Math.cos(b)*(.45+random()*.55),random()*1.35-.38,Math.sin(b)*.89),size);
      limb([at,at.clone().lerp(end,.56).add(v(0,-.1,0)),end],size*.071,.012);
      clusters.push({index,end,size});
    }
    // Distribuir os frutos em anéis sucessivos, com espaço para o diâmetro de cada um.
    let start=0,ring=0;
    const records=related[index];
    while(start<records.length){
      const radius=.95*size+.36*Math.floor(ring/3);
      const count=Math.min(records.length-start,Math.floor(2*Math.PI*radius/.39));
      for(let j=0;j<count;j++){
        const b=a+ring*2.4+2*Math.PI*j/count;
        const p=at.clone().add(v(Math.cos(b)*radius,(-.53+random()*.21)*size-.56*(ring%3),Math.sin(b)*radius));
        limb([at,p.clone().lerp(at,.3).add(v(0,.35,0)),p],.034,.012);
        buds.push({index,p,record:records[start+j]});
      }
      start+=count;ring++;
    }
  }
  const occupied=[];
  const density=Math.max(1,Math.cbrt((forest.length+forest.reduce((sum,o)=>sum+o.children.length,0)*.5)/15));
  // Reservar os ramos principais antes de procurar posições livres para projetos.
  function place(preferred,radius){
    let p=preferred.clone(),i=0;
    while(p.y< -1.55||occupied.some(q=>p.distanceToSquared(q.p)<(radius+q.radius)**2)){
      const a=++i*2.4,dy=2*((i*.41421356)%1)-1,h=Math.sqrt(1-dy*dy);
      p=preferred.clone().addScaledVector(v(h*Math.cos(a),dy,h*Math.sin(a)),.49*Math.cbrt(i));
    }
    occupied.push({p,radius});
    return p;
  }
  const plan=forest.map((item,i)=>{
    const a=i*2.4+.25,t=i/Math.max(1,forest.length-1);
    const r=(3.75-2.9*t*t)*density;
    const end=place(v(r*Math.cos(a),-.35+t*3.85*density,r*Math.sin(a)),.92);
    return {item,a,t,end};
  });
  for(const {item,a,t,end} of plan){
    const origin=trunk.getPointAt(.23+t*.65);
    // Projetos sem linha ficam disponíveis pela busca e pela lista.
    if(item.project){
      group=new T.Group();
      tree.add(group);
      branches.set(item.index,{group,end:origin,p:end});
    }
    limb([origin,origin.clone().lerp(end,.35).add(v(.15,.35,.08)),end.clone().lerp(origin,.32).add(v(0,-.32,0)),end],.285-.14*t,.07);
    crown(item,end,a,1);
    group=tree;
    item.children.forEach((child,j)=>{
      const b=a+.94+j*2.4;
      const p=place(end.clone().add(v(Math.cos(b)*1.34,1.12+.24*Math.floor(j/4),Math.sin(b)*1.34)),.63);
      group=new T.Group();
      tree.add(group);
      branches.set(child.index,{group,parent:item.index,end,p});
      limb([end,end.clone().lerp(p,.55).add(v(0,-.3,0)),p],.13,.05);
      crown({...child,project:true},p,b,.67);
      group=tree;
    });
  }
  // Folhas dobradas ao longo da nervura central.
  const blade=new T.PlaneGeometry(1,1,2,8), coords=blade.attributes.position;
  for(let i=0;i<coords.count;i++){
    const t=coords.getY(i)+.5,x=coords.getX(i);
    coords.setXYZ(i,x*.58*Math.sin(Math.PI*t),t,.18*Math.sin(t*Math.PI)-.22*Math.abs(x));
  }
  blade.computeVertexNormals();
  const obj=new T.Object3D();
  function instances(geometry,all,pose){
    const batches=new Map();
    for(const rec of all){
      const owner=branches.get(rec.index)?.group||tree;
      if(!batches.has(owner))batches.set(owner,[]);
      batches.get(owner).push(rec);
    }
    for(const [owner,records] of batches)batch(owner,geometry,records,pose);
  }
  function batch(owner,geometry,records,pose){
    if(!records.length)return;
    const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({side:T.DoubleSide}),records.length);
    records.forEach((rec,i)=>{
      const color=pose(rec,i);
      obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(color));
    });
    mesh.userData.records=records;owner.add(mesh);targets.push(mesh);
  }
  instances(blade,clusters.flatMap(c=>Array(10).fill(c)),({end,size},i)=>{
    obj.position.copy(end);
    obj.rotation.set(random()*1.8-.9,random()*Math.PI*2,(i%10)*.49-2.2,'YXZ');
    obj.scale.setScalar(size*(.58+.53*random()));
    return [0x32653a,0x558934,0x85ab3e,0x477e42,0x97b84a][i%5];
  });
  instances(new T.SphereGeometry(.165,16,12),buds,({p,record})=>{
    obj.position.copy(p);obj.scale.setScalar(1);obj.rotation.set(0,0,0);
    return record.type==='pessoa'?0xff8b13:record.type==='defesa'?0xd94630:0xafca54;
  });
  // Limites reais da madeira, da folhagem e dos frutos em torno do eixo de rotação.
  const bounds=new T.Box3().setFromObject(tree,true);
  const center=bounds.getCenter(v());
  center.x=center.z=0;
  const radius=Math.max(5,Math.abs(bounds.max.y-center.y),Math.abs(bounds.min.y-center.y),
    Math.abs(bounds.min.x),bounds.max.x,Math.abs(bounds.min.z),bounds.max.z);
  // Incluir a distância ao eixo, inclusive quando um ramo diagonal gira para a lateral.
  const reach=clusters.reduce((r,c)=>Math.max(r,Math.hypot(c.end.x,c.end.z)+c.size),radius);
  const frameScale=reach/5;
  let focusPoint=null;
  let yaw=0,pitch=.13,scale=1,dx=0,dy=0,frame=0,active=-1;
  const gm=window.GPenscMotion;
  let intro=flat||gm?.off()||matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now();
  const clamp=T.MathUtils.clamp;
  // Projeção vetorial da mesma copa para aparelhos sem WebGL.
  function paintPlan(w,h){
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const ctx=paper.getContext('2d');
    ctx.setTransform(paper.width/w,0,0,paper.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    const project=(p,owner=tree)=>{
      const pos=p.clone().applyMatrix4(owner.matrixWorld);
      const depth=pos.z,unit=h*scale/(2*(camera.position.z-depth)*Math.tan(17*Math.PI/180));
      pos.project(camera);
      return {x:(1+pos.x)*w/2,y:(1-pos.y)*h/2,depth,unit};
    };
    const foot=project(base);
    ctx.drawImage(shadow,foot.x-foot.unit*4,foot.y-foot.unit*.6,foot.unit*8,foot.unit*1.2);
    const parts=[];
    for(const {curve,start,end,group} of limbs){
      if(!group.visible)continue;
      let a=project(curve.getPoint(0),group);
      for(let i=1;i<=12;i++){
        const b=project(curve.getPoint(i/12),group);
        parts.push({a,b,depth:(a.depth+b.depth)/2,r:a.unit*T.MathUtils.lerp(start,end,(i-.5)/12)});
        a=b;
      }
    }
    const matrix=new T.Matrix4(),color=new T.Color();
    for(const mesh of targets){
      if(!mesh.parent.visible)continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        mesh.getColorAt(i,color);
        const a=project(v().applyMatrix4(matrix),mesh.parent);
        if(mesh.geometry===blade){
          const b=project(v(0,1,0).applyMatrix4(matrix),mesh.parent);
          parts.push({a,b,depth:(a.depth+b.depth)/2,fill:color.getStyle()});
        }else parts.push({a,depth:a.depth,fill:color.getStyle()});
      }
    }
    ctx.lineCap='round';
    for(const {a,b,r,fill} of parts.sort((a,b)=>a.depth-b.depth)){
      ctx.beginPath();
      if(!b){
        ctx.arc(a.x,a.y,.165*a.unit,0,2*Math.PI);
      }else if(r){
        ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.strokeStyle='#815032';ctx.lineWidth=2*r;ctx.stroke();continue;
      }else{
        const x=(a.x+b.x)/2,y=(a.y+b.y)/2,u=(b.y-a.y)*.49,v=(a.x-b.x)*.49;
        ctx.moveTo(a.x,a.y);
        ctx.quadraticCurveTo(x+u,y+v,b.x,b.y);
        ctx.quadraticCurveTo(x-u,y-v,a.x,a.y);
      }
      ctx.fillStyle=fill;ctx.fill();
    }
  }
  // A câmera original e a projeção dos rótulos compartilham o mesmo enquadramento.
  let repouso=performance.now()+4000, visivel=false, timer, ultimo=0, sobre=false;
  const adiar=()=>{repouso=performance.now()+6000};
  const parar=()=>{sobre=true;adiar()};
  const sair=()=>{sobre=false;adiar()};
  stage.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')parar()});
  stage.addEventListener('pointerleave',sair);
  for(const tipo of ['pointerdown','pointermove','wheel','keydown','focusin'])
    map.addEventListener(tipo,adiar,{passive:true});
  function ociosa(){
    if(!visivel)return;
    const agora=performance.now();
    const livre=gm.live()&&renderer&&!flat&&!stage.hidden&&!sobre&&!intro&&active<0&&
      !touch.size&&!stage.matches(':focus-within')&&agora>repouso&&scale===1;
    if(livre){yaw+=gm.cfg.giro*Math.min(80,agora-ultimo)/1000;request()}
    ultimo=agora;
    timer=setTimeout(ociosa,livre?65:600);
  }
  if(gm && 'IntersectionObserver' in window && !navigator.connection?.saveData){
    gm.visible(stage,on=>{
      clearTimeout(timer);visivel=on;
      if(on){adiar();ociosa()}
      if(gm.off()&&intro){intro=0;yaw=0;request()}
    });
  }
  function render(){
    frame=0;
    const w=map.clientWidth,h=map.clientHeight;
    if(!w||!h||stage.hidden)return;
    let entrada=0;
    if(intro){
      const remaining=gm?.off()?0:Math.max(0,1-(performance.now()-intro)/580);
      entrada=remaining*remaining;
      yaw=-.16*entrada;
      if(remaining)request();else intro=0;
    }
    // Crescer em torno da junção local, mantendo folhas e frutos no mesmo ramo.
    const t=growth?clamp((performance.now()-growth)/650,0,1):1;
    if(t<1)request();else growth=0;
    for(const [index,{group,parent,end}] of branches){
      const expanded=opened!==null&&parent===opened;
      group.visible=index===active||(expanded&&t>0);
      if(!group.visible)continue;
      const size=expanded?1.2*(1-(1-t)**3):1;
      group.scale.setScalar(size);
      group.position.copy(end).multiplyScalar(1-size);
    }
    camera.aspect=w/h;
    camera.position.z=(1+Math.max(19,(w<600&&h>w?16.7:18)/camera.aspect))*frameScale;
    camera.far=Math.max(100,camera.position.z+radius*3);
    camera.zoom=scale*(1-.045*entrada);
    tree.rotation.set(pitch,yaw,0,'XYZ');
    tree.position.copy(center).applyQuaternion(tree.quaternion).negate();
    if(focusPoint){
      // Reenquadrar o resultado da busca dentro da área livre ao lado do cartão.
      const panel=map.parentElement.querySelector('#gp49-detail');
      const panelW=w>=768&&panel&&!panel.hidden?panel.offsetWidth+32:0;
      const panelH=w<768&&panel&&!panel.hidden?panel.offsetHeight+20:0;
      const p=focusPoint.clone().sub(center).applyQuaternion(tree.quaternion);
      if(opened!==null){
        const unit=Math.max(35,Math.min(85,(h-panelH-105)/2.5,(w-panelW-50)/3.2));
        scale=camera.zoom=unit*2*(camera.position.z-p.z)*Math.tan(17*Math.PI/180)/h;
      }
      const unit=h*scale/(2*(camera.position.z-p.z)*Math.tan(17*Math.PI/180));
      dx=-panelW/2-p.x*unit;
      dy=-panelH/2+p.y*unit+(panelH?32:0);
      focusPoint=null;
    }
    // Deslocamento no plano da imagem, sem paralaxe entre os galhos.
    camera.setViewOffset(w,h,-dx,-dy,w,h);
    camera.updateProjectionMatrix();
    if(renderer){
      renderer.render(scene,camera);
      if(flat){
        const ctx=paper.getContext('2d');
        ctx.clearRect(0,0,paper.width,paper.height);
        ctx.drawImage(gl,0,0);
      }
    }else paintPlan(w,h);
    screenPoint.copy(anchor).applyMatrix4(tree.matrixWorld);
    const anchorZ=screenPoint.z;
    screenPoint.project(camera);
    const textScale=.88*w*camera.projectionMatrix.elements[0]/(2*440*(camera.position.z-anchorZ));
    const sx=(1+screenPoint.x)*w/2,sy=(1-screenPoint.y)*h/2;
    signature.style.transform=`translate(${sx}px,${sy}px) scale(${textScale}) translate(-50%,-50%)`;
    const spots=[];
    const shown=l=>!l.project||branches.get(l.index).group.visible;
    const measure=labels.filter(l=>shown(l)&&!l.width);
    for(const l of measure)l.tag.hidden=false;
    for(const l of measure){l.width=l.tag.offsetWidth;l.height=l.tag.offsetHeight}
    const priority=l=>l.index===active?2:branches.get(l.index)?.parent===opened?1:0;
    for(const label of labels){
      const p=label.at.clone().applyMatrix4((branches.get(label.index)?.group||tree).matrixWorld);
      label.depth=p.z;
      p.project(camera);
      label.x=(1+p.x)*w/2;label.y=(1-p.y)*h/2;
    }
    labels.sort((a,b)=>priority(b)-priority(a)||Number(a.project)-Number(b.project)||b.depth-a.depth);
    for(const label of labels){
      const {tag,x,y,index,depth,width,height}=label;
      if(!shown(label)){tag.hidden=true;continue}
      const left=clamp(x,width/2+8,w-width/2-8);
      let top=clamp(y,height/2+8,h-height/2-8);
      const overlaps=cy=>spots.some(s=>Math.abs(s.x-left)<(width+s.width)/2+8&&Math.abs(s.y-cy)<(height+s.height)/2+8);
      const child=priority(label)===1;
      if(child&&overlaps(top)){
        const alternatives=spots.flatMap(s=>[s.y-(s.height+height)/2-9,s.y+(s.height+height)/2+9]);
        top=alternatives.sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))
          .find(cy=>cy>height/2+8&&cy<h-height/2-8&&!overlaps(cy))??top;
      }
      const visible=width>0&&x>0&&x<w&&y>0&&y<h&&(priority(label)||depth>-.8)
        &&(!child||t>.48)&&(active<0||priority(label))
        &&!overlaps(top);
      tag.hidden=!visible;
      if(!visible)continue;
      spots.push({x:left,y:top,width,height});
      tag.style.left=left+'px';tag.style.top=top+'px';
      tag.setAttribute('aria-pressed',String(index===active));
    }
  }
  function request(){if(!frame)frame=requestAnimationFrame(render)}
  function focusCenter(index){
    const p=labels.find(l=>l.index===index).at;
    const points=[p];
    for(const b of branches.values()){
      if(b.parent===index)points.push(b.end.clone().lerp(b.p,1.2));
    }
    return new T.Box3().setFromPoints(points).getCenter(v());
  }
  function resize(){
    for(const l of labels)l.width=0;
    if(active>=0)focusPoint=focusCenter(active);
    renderer?.setSize(map.clientWidth,map.clientHeight,false);
    if(flat){
      paper.width=renderer?gl.width:Math.round(map.clientWidth*Math.min(devicePixelRatio,2));
      paper.height=renderer?gl.height:Math.round(map.clientHeight*Math.min(devicePixelRatio,2));
    }
    request();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(map);
  const touch=new Map();
  let moved=false,start;
  const distance=()=>{const [a,b]=touch.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  function zoom(f){intro=0;scale=clamp(scale*f,.65,5*frameScale);request()}
  for(const canvas of [gl,paper]){
    canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-160,160)*.002))};
    canvas.onpointerdown=e=>{
      intro=0;
      canvas.setPointerCapture(e.pointerId);
      touch.set(e.pointerId,{x:e.clientX,y:e.clientY});
      canvas.style.cursor='grabbing';
      moved=touch.size>1;start=[e.clientX,e.clientY];
      map.focus({preventScroll:true});
    };
    canvas.onpointermove=e=>{
      const prev=touch.get(e.pointerId);if(!prev)return;
      const x=e.clientX,y=e.clientY;
      const d=touch.size===2?distance():0;
      touch.set(e.pointerId,{x,y});
      if(flat||d||e.shiftKey){
        if(d)zoom(distance()/d);
        dx+=(x-prev.x)/touch.size;dy+=(y-prev.y)/touch.size;
      }else{
        yaw+=(x-prev.x)*.009;pitch=clamp(pitch+(y-prev.y)*.006,-.45,.95);
      }
      if(Math.hypot(x-start[0],y-start[1])>5)moved=true;
      request();
    };
    canvas.onlostpointercapture=canvas.onpointercancel=e=>{touch.delete(e.pointerId);canvas.style.cursor='grab'};
    canvas.onpointerup=e=>{
      touch.delete(e.pointerId);canvas.style.cursor='grab';
      if(moved)return;
      const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
      ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
      const hit=ray.intersectObjects(targets.filter(mesh=>mesh.parent.visible),false)[0];
      if(hit){
        const {index,record}=hit.object.userData.records[hit.instanceId];
        select(index,record);
      }
    };
  }
  return {stage,resize,zoom,
    get available(){return Boolean(renderer)},
    setFlat(on){
      if(on)intro=0;
      if(flat!==on){
        touch.clear();
        flat=on;
        stage.firstElementChild.replaceWith(flat?paper:gl);
      }
      resize();
    },
    reset(){opened=null;growth=0;focusPoint=null;intro=0;yaw=dx=dy=0;pitch=.13;scale=1;active=-1;request()},
    focus(index){
      const p=labels.find(l=>l.index===index).at;
      intro=0;active=index;
      const children=[...branches.values()].filter(b=>b.parent===index);
      opened=children.length?index:null;
      growth=children.length&&!gm?.off()&&!reduced.matches?performance.now():0;
      yaw=-Math.atan2(p.x,p.z);
      pitch=.12;scale=frameScale;
      focusPoint=focusCenter(index);
      request();
    },
    turn(x,y){if(flat){dx-=x*300;dy-=y*400;request();return}intro=0;yaw+=x;pitch=clamp(pitch+y,-.45,.95);request()}
  };
}
