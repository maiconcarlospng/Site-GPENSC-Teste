// Ilustração decorativa. O link para a árvore de pesquisas permanece independente.
const original = document.querySelector('.home-arvore-destaque img.home-arvore-arte');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
if (original && !navigator.connection?.saveData) {
  const panel = original.parentElement;
  let loading = false, scene, angle = 0, tilt = 0;
  function restore() {
    if (!scene) return;
    scene.canvas.replaceWith(original);
    scene.dispose();
    scene = null;
  }
  async function turn(x, y = 0) {
    tilt = Math.max(-1, Math.min(1, y));
    if (motion.matches) return;
    angle = Math.max(-1, Math.min(1, x));
    if (!scene && !loading) {
      loading = true;
      try {
        const THREE = await import('./vendor/three-160.module.min.js');
        if (motion.matches || !original.isConnected) return;
        scene = buildTree(THREE);
        scene.draw(angle, tilt);
        original.replaceWith(scene.canvas);
        scene.canvas.addEventListener('webglcontextlost', restore, {once:true});
      } catch {
        restore();
        controller.abort();
      } finally { loading = false; }
    } else if (scene) scene.draw(angle, tilt);
  }
  // Mostra o modelo também em telas sem mouse, quando a ilustração entra na tela.
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      turn(-.55,.25);
    });
    observer.observe(panel);
  }
  const controller = new AbortController();
  const opts = {signal:controller.signal};
  panel.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const box = panel.getBoundingClientRect();
    turn(2 * (e.clientX - box.left) / box.width - 1, 2 * (e.clientY - box.top) / box.height - 1);
  }, opts);
  panel.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse' && (loading || scene)) turn(0);
  }, opts);
  panel.addEventListener('click', e => {
    if (e.target.matches('.home-arvore-arte')) turn(angle > 0 ? -.85 : .85);
  }, opts);
  panel.addEventListener('focusin', () => turn(-.45), opts);
  panel.addEventListener('focusout', () => { if (scene || loading) turn(0); }, opts);
  motion.addEventListener('change', () => { if (motion.matches) restore(); }, opts);
}

// Coordenadas e cores derivadas de img/ilustracoes/arvore-home.svg (360 × 270).
function buildTree(T) {
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true});
  renderer.setSize(720,540,false);
  const canvas = renderer.domElement;
  canvas.className = original.className;
  canvas.setAttribute('aria-hidden','true');
  const world = new T.Scene(), tree = new T.Group();
  const camera = new T.OrthographicCamera(-180,180,135,-135,1,900);
  camera.position.z = 500;
  const sun = new T.DirectionalLight(0xfff6df,1.85);
  sun.position.set(-3,5,6);
  world.add(tree,sun,new T.HemisphereLight(0xffffff,0xe8f2d4,1.9));
  const point = (x,y,z=0) => new T.Vector3(x-163,132-y,z);
  function mesh(shape,color) {
    const item = new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.78,side:T.DoubleSide}));
    tree.add(item);
    return item;
  }
  const bed = mesh(new T.SphereGeometry(1,32,12),0xdceac9);
  bed.scale.set(112,9,26);
  bed.position.copy(point(177,251,-8));
  function branch(points,r,color=0xc88d4d) {
    const curve = new T.CatmullRomCurve3(points.map(p=>point(...p)));
    mesh(new T.TubeGeometry(curve,18,r,9,false),color);
  }
  branch([[176,225],[182,183],[182,138],[176,87]],8);
  branch([[179,158],[151,116],[110,91,-5]],5);
  branch([[182,132],[213,86],[261,64,-6]],5);
  branch([[181,185],[138,155],[78,146,5]],5);
  branch([[184,176],[214,149],[263,136,-4]],5);
  for (const [x,z] of [[98,4],[171,19],[244,6]])
    branch([[177,223],[(177+x)/2,235,z/2],[x,251,z]],2.4,0xd8a961);
  // A curvatura de cada folha acompanha a nervura central.
  const folhas=[];
  function leaf(x,y,u,v,z,c) {
    const dx=u-x,dy=v-y,positions=[],indices=[];
    for(let i=0;i<=16;i++) {
      const t=i/16, arch=Math.sin(Math.PI*t);
      for(let j=-4;j<=4;j++) {
        const s=j/4, offset=.235*arch*s;
        positions.push(...point(x+t*dx-dy*offset,y+t*dy+dx*offset,
          z+arch*(9-6*Math.abs(s))+t*dx*.12).toArray());
        const k=i*9+j+4;
        if(i && j>-4) indices.push(k-10,k-1,k,k-10,k,k-9);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const base=point(x,y,z),inicio=tree.children.length;
    mesh(geo,c);
    // A nervura segue a superfície curva, inclusive nas folhas inclinadas.
    branch(Array.from({length:9},(_,i)=>{
      const t=i/10;
      return [x+t*dx,y+t*dy,z+9*Math.sin(Math.PI*t)+t*dx*.12+.25];
    }),.68,0x71954b);
    const par=tree.children.slice(inicio);
    for(const m of par){m.geometry.translate(-base.x,-base.y,-base.z);m.position.copy(base)}
    folhas.push(par);
  }
  const foliage=[
    [[111,91,54,37,-6],[111,91,162,36,-8],[261,66,304,3,-5],[260,64,210,7,-6],[79,147,2,110,4],[81,148,141,94,5]],
    [[170,100,178,21,7],[182,106,241,40,9],[139,116,80,73,8],[228,132,305,103,-6],[252,137,259,198,-1],[113,158,44,195,5]],
    [[144,60,170,2,10],[222,91,283,50,12],[133,135,116,67,16],[209,145,282,117,8],[177,78,201,14,19]]
  ];
  foliage.forEach((row,i)=>row.forEach(args=>leaf(...args,[0x93b96b,0xc4dc89,0x5f9a3e][i])));
  for(const [x,y,r] of [[119,113,10],[223,94,10],[262,144,8],[85,161,9]])
  {
    branch([[x+3,y-15,4],[x-2,y-12,20],[x,y,29]],1.5,0x637f37);
    mesh(new T.SphereGeometry(r,24,16),0xdf761e).position.copy(point(x,y,29));
  }
  let frame=0, target=0, pitch=0;
  function render() {
    frame=0;
    tree.rotation.y+=(target-tree.rotation.y)*.18;
    tree.rotation.x+=(pitch-tree.rotation.x)*.18;
    renderer.render(world,camera);
    if(Math.abs(pitch-tree.rotation.x)>.002 || Math.abs(target-tree.rotation.y)>.002) frame=requestAnimationFrame(render);
  }
  const gm=window.GPenscMotion;
  let vento=0,disposed=false;
  if(gm&&'IntersectionObserver' in window){
    gm.visible(canvas,on=>{
      clearInterval(vento);
      if(!on||disposed)return;
      vento=setInterval(()=>{
        if(disposed||!gm.live()||!canvas.isConnected){clearInterval(vento);return}
        const t=performance.now()*.0011;
        folhas.forEach((par,i)=>{
          const giro=gm.cfg.folhas*Math.sin(t+i*1.7);
          for(const m of par)m.rotation.z=giro;
        });
        if(!frame)frame=requestAnimationFrame(render);
      },95);
    });
  }
  return {canvas,
    draw(value, vertical) { pitch=vertical*.16; target=value*.43; if(!frame) render(); },
    dispose() {
      disposed=true;clearInterval(vento);cancelAnimationFrame(frame);
      tree.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});
      renderer.dispose();
    }
  };
}
