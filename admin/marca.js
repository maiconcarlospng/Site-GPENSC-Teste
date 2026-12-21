// O logotipo original permanece disponível sem JavaScript ou WebGL.
// Uma lupa com aro e cabo em volume acompanha o ponteiro só sobre a marca.
const image=document.querySelector('#login-view img.login-logo');
const identity=image?.closest('.login-identity');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const view=document.querySelector('#login-view');

function createMagnifierModel(T,texture){
  const model=new T.Group();
  const graphite=new T.MeshStandardMaterial({color:0x252725,roughness:.44,metalness:.15});
  const rim=new T.Mesh(new T.TorusGeometry(37,3,14,64),graphite);
  rim.position.set(-7,12,-1);
  const handle=new T.Mesh(new T.CapsuleGeometry(4,30,6,14),graphite);
  handle.rotation.z=.655;
  handle.position.set(26,-31,-1);
  const print=new T.Mesh(new T.PlaneGeometry(99.2,108.7),
    new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.2}));
  print.position.z=2;
  model.add(rim,handle,print);
  return model;
}
function build(T,source){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(216,232,false);
  const canvas=renderer.domElement;
  canvas.className='login-logo';
  canvas.setAttribute('aria-hidden','true');
  const texture=new T.Texture(source);
  texture.colorSpace=T.SRGBColorSpace;
  texture.needsUpdate=true;
  const scene=new T.Scene(),model=createMagnifierModel(T,texture);
  const camera=new T.OrthographicCamera(-54,54,58,-58,1,500);
  camera.position.z=220;
  const light=new T.DirectionalLight(0xffffff,2);
  light.position.set(-2,4,5);
  scene.add(model,light,new T.AmbientLight(0xffffff,1.4));
  return {canvas,draw(x,y){
    model.rotation.set(y*.25,x*.4,0);
    renderer.render(scene,camera);
  },dispose(){
    const materials=new Set();
    model.children.forEach(part=>{part.geometry.dispose();materials.add(part.material)});
    materials.forEach(material=>material.dispose());
    texture.dispose();
    renderer.dispose();
  }};
}
if(identity && !navigator.connection?.saveData){
  let active,loading=false;
  function reset(){
    if(active)active.canvas.replaceWith(image);
  }
  function dispose(){
    reset();
    active?.dispose();
    active=null;
  }
  async function point(event){
    if(view.hidden || motion.matches || document.documentElement.dataset.adminMotion==='reduce')return;
    const rect=(active?.canvas.isConnected?active.canvas:image).getBoundingClientRect();
    const x=(event.clientX-rect.left)/rect.width*2-1;
    const y=(event.clientY-rect.top)/rect.height*2-1;
    if(Math.abs(x)>1||Math.abs(y)>1){reset();return}
    if(loading)return;
    try{
      if(!active){
        loading=true;
        const T=await import('../js/vendor/three-160.module.min.js');
        const source=new Image();
        source.src=image.currentSrc || image.src;
        await source.decode();
        if(!image.matches(':hover')||motion.matches||view.hidden)return;
        active=build(T,source);
        active.canvas.addEventListener('webglcontextlost',dispose,{once:true});
      }
      active.draw(x,y);
      if(image.isConnected)image.replaceWith(active.canvas);
    }catch{
      dispose();
      identity.removeEventListener('pointermove',point);
    }finally{loading=false}
  }
  identity.addEventListener('pointermove',point);
  identity.addEventListener('pointerleave',reset);
  motion.addEventListener('change',dispose);
  new MutationObserver(()=>{if(view.hidden)dispose()}).observe(view,{attributes:true,attributeFilter:['hidden']});
}
