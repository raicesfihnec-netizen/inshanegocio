// Pantalla principal (nuevo pedido), lista de pedidos y gastos
pages.nuevo='Nuevo pedido';
const ESTADOS=['Pendiente','En preparación','En camino','Entregado','Cancelado'];
const PAGOS=['Efectivo','Transferencia','Tarjeta','Otro'];
const opciones=(l,v)=>l.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('');
const campo=(label,html,full)=>`<div class="field ${full?'full':''}"><label>${label}</label>${html}</div>`;
const buscar=n=>db.products.find(p=>p.name.toLowerCase()===n.toLowerCase());
const linea=n=>{const p=buscar(n);return {name:p?.name||n,qty:1,price:p?.price||0,cost:p?.cost||0}};
const chuleta=()=>linea(db.products.find(p=>/chuleta/i.test(p.name))?.name||'Chuleta de cerdo');
const nuevoBorrador=()=>({name:'',phone:'',address:'',when:'',payment:'Efectivo',note:'',items:[chuleta()],tocado:false});
let borrador=nuevoBorrador(), cat='Carnes', filtro='Todos';

const nuevo=function(){
  const b=borrador;
  if(!b.tocado)b.items=[chuleta()];
  const nombres=[...new Set([...db.products.filter(p=>catDe(p)===cat).map(p=>p.name),...Object.values(CATALOGO[cat]).flat()])];
  const total=()=>b.items.reduce((a,x)=>a+x.qty*x.price,0);
  shell('Crear pedido','Fecha de registro: '+new Date().toLocaleDateString('es-HN',{dateStyle:'long'}),`
  <form id="orderForm" class="pedido">
  <div>
    <div class="card"><h3>1. Cliente</h3><div class="form-grid">
      ${campo('Nombre del cliente','<input name="name" required autocomplete="off">')}
      ${campo('Teléfono de contacto','<input name="phone" type="tel" required>')}
      ${campo('Dirección de entrega','<input name="address" required>',1)}</div></div>
    <div class="card"><h3>2. Arma el pedido</h3>${chips(Object.keys(CATALOGO),cat,'cat')}
      <div class="chips">${nombres.map(n=>`<button type="button" class="chip" data-add="${esc(n)}">＋ ${esc(n)}</button>`).join('')||'Agrega productos de esta categoría en Productos.'}</div></div>
    <div class="card"><h3>3. Entrega</h3><div class="form-grid">
      ${campo('Fecha y hora de entrega','<input name="when" type="datetime-local" required>')}
      ${campo('Método de pago',`<select name="payment">${opciones(PAGOS,b.payment)}</select>`)}
      ${campo('Notas','<textarea name="note" placeholder="Sin cebolla, tocar el portón…"></textarea>',1)}</div></div>
  </div>
  <aside class="card resumen"><h3>Pedido</h3>
    ${b.items.map((x,i)=>`<div class="item"><b>${esc(x.name)}</b><button type="button" class="quitar" data-quitar="${i}" aria-label="Quitar">×</button>
      <label>Cantidad<input type="number" min="1" step="1" required data-i="${i}" data-k="qty" value="${x.qty}"></label>
      <label>Precio (L)<input type="number" min="0.01" step=".01" required data-i="${i}" data-k="price" value="${x.price||''}"></label></div>`).join('')||'<p class="muted">Toca un producto para agregarlo.</p>'}
    <div class="total-row"><span>Total</span><strong id="total">${money(total())}</strong></div>
    <button class="btn">Guardar pedido</button></aside>
  </form>`);
  const f=document.querySelector('#orderForm');
  for(const k of ['name','phone','address','when','payment','note']){const el=f.elements[k];el.value=b[k];el.oninput=()=>b[k]=el.value}
  f.querySelectorAll('[data-cat]').forEach(x=>x.onclick=()=>{cat=x.dataset.cat;render()});
  f.querySelectorAll('[data-add]').forEach(x=>x.onclick=()=>{b.tocado=true;const y=b.items.find(i=>i.name===x.dataset.add);y?y.qty++:b.items.push(linea(x.dataset.add));render()});
  f.querySelectorAll('[data-quitar]').forEach(x=>x.onclick=()=>{b.tocado=true;b.items.splice(+x.dataset.quitar,1);render()});
  f.querySelectorAll('[data-i]').forEach(x=>x.oninput=()=>{b.tocado=true;b.items[x.dataset.i][x.dataset.k]=+x.value;document.querySelector('#total').textContent=money(total())});
  f.onsubmit=e=>{e.preventDefault();
    if(!b.items.length){toast('Agrega al menos un producto');return}
    const n=Math.max(0,...db.orders.map(o=>+o.code.split('-')[1]||0))+1;
    const {tocado,...datos}=b;
    db.orders.push({...datos,id:String(Date.now()),code:'PED-'+String(n).padStart(5,'0'),created:hoy(),status:'Pendiente',total:total(),cost:b.items.reduce((a,x)=>a+x.qty*x.cost,0),detail:b.items.map(x=>x.qty+' × '+x.name).join(', ')});
    if(!db.clients.some(c=>c.phone===b.phone))db.clients.push({name:b.name,phone:b.phone,address:b.address});
    borrador=nuevoBorrador();save();go('pedidos');toast('Pedido guardado');
  };
};

pedidos=function(){
  const lista=db.orders.filter(o=>filtro==='Todos'||o.status===filtro).sort((a,b)=>a.when.localeCompare(b.when));
  shell('Pedidos','Ordenados por fecha de entrega.',chips(['Todos',...ESTADOS],filtro,'f')+`<div class="tiles">${lista.map(o=>`<div class="tile"><small>${o.code}</small><h4>${esc(o.name)}</h4><p><strong>Entrega: ${o.when.replace('T',' ')}</strong></p><p>${esc(o.detail)}</p><small>${esc(o.phone)}<br>${esc(o.address)}${o.note?'<br>'+esc(o.note):''}</small><b>${o.total==null?'':money(o.total)}</b><div class="field"><select data-estado="${o.id}">${opciones(ESTADOS,o.status)}</select></div><button class="quitar" data-borrar="${o.id}">Eliminar</button></div>`).join('')||'<div class="tile">No hay pedidos aquí.</div>'}</div>`);
  const c=document.querySelector('#content');
  c.querySelectorAll('[data-f]').forEach(x=>x.onclick=()=>{filtro=x.dataset.f;render()});
  c.querySelectorAll('[data-estado]').forEach(x=>x.onchange=()=>{statusOrder(x.dataset.estado,x.value);x.blur();render()});
  c.querySelectorAll('[data-borrar]').forEach(x=>x.onclick=()=>{if(!confirm('¿Eliminar este pedido y su venta?'))return;const id=x.dataset.borrar;db.orders=db.orders.filter(o=>o.id!==id);db.sales=db.sales.filter(s=>s.id!=='ped-'+id);save();render()});
};

// Un pedido entregado cuenta como venta (para caja y reportes)
statusOrder=function(id,s){
  const o=db.orders.find(x=>x.id===id);if(!o)return;
  o.status=s;db.sales=db.sales.filter(v=>v.id!=='ped-'+id);
  if(s==='Entregado'&&o.total!=null)db.sales.push({id:'ped-'+id,code:o.code,date:hoy(),time:new Date().toLocaleTimeString('es-HN',{hour:'2-digit',minute:'2-digit'}),client:o.name,payment:o.payment,items:o.items,total:o.total,cost:o.cost});
  save();toast('Estado actualizado');
};

gastos=function(){
  const cats=['Ingredientes','Empaques','Transporte','Gas y servicios','Publicidad','Entrega','Otros'];
  const suma=l=>l.reduce((a,x)=>a+x.amount,0), mes=db.expenses.filter(x=>x.date.startsWith(hoy().slice(0,7)));
  shell('Gastos y compras','Controla en qué se va tu dinero.',`
  <div class="grid">${metric('Hoy',money(suma(mes.filter(x=>x.date===hoy()))))}${metric('Este mes',money(suma(mes)))}${metric('Total',money(suma(db.expenses)))}</div>
  <div class="card"><h3>Registrar gasto</h3><form id="gasto" class="form-grid">
  ${campo('Concepto','<input name="name" required placeholder="Ej. 10 lb de chuleta">')}
  ${campo('Categoría',`<select name="category">${opciones(cats)}</select>`)}
  ${campo('Monto (L)','<input name="amount" type="number" min="0.01" step=".01" required>')}
  ${campo('Fecha',`<input name="date" type="date" required value="${hoy()}">`)}
  ${campo('Proveedor o nota','<input name="note">',1)}
  <div class="field full"><button class="btn">Guardar gasto</button></div></form></div>
  <div class="section-head"><h3>Este mes por categoría</h3></div><div class="card">${cats.map(k=>{const t=suma(mes.filter(x=>x.category===k));return t?`<div class="total-row"><span>${k}</span><b>${money(t)}</b></div><div class="bar"><i style="width:${t/suma(mes)*100}%"></i></div>`:''}).join('')||'<p class="muted">Sin gastos este mes.</p>'}</div>
  <div class="section-head"><h3>Historial</h3></div><div class="card table-wrap">${table(['Fecha','Concepto','Categoría','Nota','Monto',''],db.expenses.map((x,i)=>[x,i]).sort((a,b)=>b[0].date.localeCompare(a[0].date)).map(([x,i])=>[x.date,esc(x.name),esc(x.category),esc([x.supplier,x.payment,x.note].filter(Boolean).join(' · ')),money(x.amount),`<button class="quitar" onclick="del('expenses',${i})">Eliminar</button>`]))}</div>`);
  document.querySelector('#gasto').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));db.expenses.push({...d,amount:+d.amount});save();toast('Gasto guardado');document.activeElement.blur();render()};
};
render();
