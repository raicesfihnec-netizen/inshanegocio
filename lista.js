// Sección Pedidos
const SIGUIENTE={'Pendiente':['En preparación','Empezar a preparar'],'En preparación':['En camino','Enviar'],'En camino':['Entregado','Marcar entregado']};
const COLOR={'Pendiente':'#ff9f0a','En preparación':'#0071e3','En camino':'#af52de','Entregado':'#248a3d','Cancelado':'#d70015'};
let vista='Activos', texto='';
const activo=o=>!!SIGUIENTE[o.status];

function grupo(o){
  if(!activo(o))return o.status+'s';
  const d=o.when.slice(0,10), m=new Date();m.setDate(m.getDate()+1);
  return d<hoy()?'Atrasados':d===hoy()?'Para hoy':d===m.toLocaleDateString('en-CA')?'Para mañana':'Próximos';
}
function tarjeta(o){
  const f=new Date(o.when), tel=o.phone.replace(/\D/g,''), sig=SIGUIENTE[o.status];
  return `<article class="pd" style="--c:${COLOR[o.status]}">
    <header><div class="fecha"><b>${f.getDate()}</b><small>${f.toLocaleDateString('es-HN',{month:'short'})}</small></div>
      <div><h4>${esc(o.name)}</h4><small>${o.code} · ${f.toLocaleTimeString('es-HN',{hour:'numeric',minute:'2-digit'})}</small></div><span class="estado">${o.status}</span></header>
    <ul>${o.items?o.items.map(i=>`<li><span><b>${i.qty}×</b> ${esc(i.name)}</span><span>${money(i.qty*i.price)}</span></li>`).join(''):`<li>${esc(o.detail)}</li>`}</ul>
    <p class="muted">${esc(o.address)}<br>${esc(o.phone)} · ${esc(o.payment||'')}${o.note?'<br><em>'+esc(o.note)+'</em>':''}</p>
    <div class="total-row"><span>Total</span><strong>${o.total==null?'—':money(o.total)}</strong></div>
    <div class="actions">${sig?`<button class="btn" data-pasar="${o.id}" data-s="${sig[0]}">${sig[1]}</button>`:''}
      <a class="btn secondary" target="_blank" rel="noopener" href="https://wa.me/${tel.length===8?'504':''}${tel}">WhatsApp</a></div>
    <footer><select data-estado="${o.id}" aria-label="Cambiar estado">${opciones(ESTADOS,o.status)}</select><button class="quitar" data-borrar="${o.id}">Eliminar</button></footer>
  </article>`;
}

pedidos=function(){
  const vistas=['Activos','Entregado','Cancelado','Todos'];
  const en=(o,v)=>v==='Todos'||(v==='Activos'?activo(o):o.status===v);
  const activos=db.orders.filter(activo);
  shell('Tus pedidos','Organizados por fecha de entrega.',`
  <div class="grid">${metric('Activos',activos.length,'Por entregar')}${metric('Para hoy',activos.filter(o=>grupo(o)==='Para hoy').length,'Entregas de hoy')}${metric('Atrasados',activos.filter(o=>grupo(o)==='Atrasados').length,'Requieren atención')}${metric('Por cobrar',money(activos.reduce((a,o)=>a+(o.total||0),0)),'Pedidos activos')}</div>
  <div class="barra-pd">${chips(vistas,vista,'v')}<input id="buscar" type="search" placeholder="Buscar cliente, teléfono o código" value="${esc(texto)}"></div>
  <div id="lista"></div>`,`<button class="btn" onclick="go('nuevo')">Nuevo pedido</button>`);
  const c=document.querySelector('#content');
  const pintar=()=>{
    const q=texto.toLowerCase();
    const l=db.orders.filter(o=>en(o,vista)&&[o.name,o.phone,o.code].join(' ').toLowerCase().includes(q)).sort((a,b)=>a.when.localeCompare(b.when));
    const g=['Atrasados','Para hoy','Para mañana','Próximos','Entregados','Cancelados'];
    document.querySelector('#lista').innerHTML=g.map(n=>{const x=l.filter(o=>grupo(o)===n);return x.length?`<div class="section-head"><h3>${n} (${x.length})</h3></div><div class="pds">${x.map(tarjeta).join('')}</div>`:''}).join('')||'<div class="card empty">No hay pedidos en esta vista.</div>';
    c.querySelectorAll('[data-pasar]').forEach(b=>b.onclick=()=>{statusOrder(b.dataset.pasar,b.dataset.s);render()});
    c.querySelectorAll('[data-estado]').forEach(s=>s.onchange=()=>{statusOrder(s.dataset.estado,s.value);s.blur();render()});
    c.querySelectorAll('[data-borrar]').forEach(b=>b.onclick=()=>{if(!confirm('¿Eliminar este pedido y su venta?'))return;const id=b.dataset.borrar;db.orders=db.orders.filter(o=>o.id!==id);db.sales=db.sales.filter(v=>v.id!=='ped-'+id);save();render()});
  };
  pintar();
  c.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{vista=b.dataset.v;render()});
  document.querySelector('#buscar').oninput=e=>{texto=e.target.value;pintar()};
};
