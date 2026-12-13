// Verifica a entrada dos serviços sem credenciais nem envio de códigos.
import {readFileSync} from 'node:fs';
const source=readFileSync('admin/app.js','utf8');
const origin='https://maiconcarlospng.github.io';
const checks={
  GitHub: async()=>{
    const base='https://sveltia-cms-auth.maicon-carlos.workers.dev';
    if(!source.includes(base)) throw Error('Revisar endereço OAuth');
    const response=await fetch(base+'/auth?provider=github&site_id=maiconcarlospng.github.io&scope=repo',
      {redirect:'manual',signal:AbortSignal.timeout(12000)});
    const target=new URL(response.headers.get('location')||'/',base);
    if(![301,302,303,307,308].includes(response.status) || target.origin!=='https://github.com' ||
       target.pathname!=='/login/oauth/authorize' || !target.searchParams.get('client_id'))
      throw Error('Redirecionamento OAuth inesperado, HTTP '+response.status);
  },
  Codigo: async()=>{
    const base='https://gpensc-admin-access.maicon-carlos.workers.dev';
    if(!source.includes(base)) throw Error('Revisar endereço de acesso por código');
    const r=await fetch(base+'/token/login',{method:'OPTIONS',redirect:'manual',signal:AbortSignal.timeout(12000),
      headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}});
    if(!r.ok || r.headers.get('access-control-allow-origin')!==origin ||
       !/\bPOST\b/i.test(r.headers.get('access-control-allow-methods')||'') ||
       !/\bcontent-type\b/i.test(r.headers.get('access-control-allow-headers')||''))
      throw Error('Pré-verificação CORS inesperada, HTTP '+r.status);
  }
};
for(const [name,check] of Object.entries(checks)){
  for(let attempt=1;attempt<=3;attempt++){
    try{await check();console.log(name+' disponível');break}
    catch(e){
      if(attempt===3){console.error('::error::'+name+' — '+e.message);process.exitCode=1}
      else await new Promise(resolve=>setTimeout(resolve,5000));
    }
  }
}
