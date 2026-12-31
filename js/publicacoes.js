(()=>{
 const root=document.getElementById('gp-obras');
 if(!root)return;
 const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const field=id=>root.querySelector('#gp-'+id).value;
 function filter(){
  let total=0;
  for(const item of root.querySelectorAll('article')){
   const d=item.dataset;
   item.hidden=!normal(d.autor).includes(normal(field('autor'))) || ['linha','ano'].some(k=>field(k)&&field(k)!==d[k]);
   if(!item.hidden)total++;
  }
  const status=root.querySelector('#gp-total');
  status.classList.toggle('visually-hidden',total>0);
  status.textContent=total?(total===1?'1 publicação':total+' publicações'):'Nenhuma publicação encontrada.';
 }
 root.addEventListener('input',filter);filter();
 root.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  try{await navigator.clipboard.writeText(b.previousElementSibling.textContent);b.textContent='Referência copiada'}
  catch{b.textContent='Selecione o texto acima para copiar'}
 });
})();