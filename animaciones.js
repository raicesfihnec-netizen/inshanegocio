// Entrada de cada sección y conteo de cifras al navegar
function animar(){
  const c=document.querySelector('#content');
  c.classList.remove('entra');void c.offsetWidth;c.classList.add('entra');clearTimeout(c.t);c.t=setTimeout(()=>c.classList.remove('entra'),900);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  c.querySelectorAll('.metric').forEach(el=>{
    const final=el.textContent, m=final.match(/^L (-?[\d,]+\.\d\d)$/);
    if(!m)return;
    const n=Number(m[1].replace(/,/g,'')), t0=performance.now();
    let previo=final;
    (function paso(t){
      if(el.textContent!==previo)return;
      const p=Math.max(0,Math.min((t-t0)/800,1));
      el.textContent=previo=p<1?money(n*(1-Math.pow(1-p,3))):final;
      if(p<1)requestAnimationFrame(paso);
    })(t0);
  });
}
const irSinAnimar=go;
go=function(p){irSinAnimar(p);animar()};
animar();
