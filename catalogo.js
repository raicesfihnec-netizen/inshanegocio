// Catálogo por categorías y subcategorías
const CATALOGO={
 'Carnes':{'Cerdo':['Chuleta de cerdo','Costilla de cerdo','Chorizo'],'Pollo':['Pollo frito','Pollo asado','Alitas'],'Res':['Carne asada','Costilla de res','Carne molida']},
 'Complementos':{'Tortillas':['Tortillas de maíz','Tortillas de harina'],'Plátano':['Tajadas de plátano','Plátano maduro','Tostones'],'Guarniciones':['Arroz','Frijoles','Chismol','Encurtido']},
 'Adicionales':{'Salsas':['Salsa picante','Salsa de tomate'],'Aderezos':['Aderezo de la casa','Mayonesa'],'Barbacoa':['Salsa barbacoa']},
 'Bebidas':{'Frías':['Refresco natural','Gaseosa','Agua'],'Calientes':['Café']},
 'Otros':{'General':[]}
};
const catDe=p=>p.category==='Acompañamientos'?'Complementos':CATALOGO[p.category]?p.category:'Otros';
let catSel='Carnes', subSel='Cerdo';
const chips=(lista,activa,tipo)=>`<div class="chips">${lista.map(x=>`<button type="button" class="chip ${x===activa?'on':''}" data-${tipo}="${x}">${x}</button>`).join('')}</div>`;

productos=function(){
  const subs=Object.keys(CATALOGO[catSel]);
  if(!subs.includes(subSel))subSel=subs[0];
  const lista=db.products.map((p,i)=>({p,i})).filter(({p})=>catDe(p)===catSel&&(!p.sub||p.sub===subSel));
  shell('Menú y costos','Elige categoría y tipo, toca una sugerencia y ponle costo y precio.',
  `<div>${chips(Object.keys(CATALOGO),catSel,'cat')}${chips(subs,subSel,'sub')}</div>
  <div class="card"><div class="chips">${CATALOGO[catSel][subSel].map(n=>`<button type="button" class="chip" data-sug="${n}">＋ ${n}</button>`).join('')}</div>
  <form id="productForm" class="form-grid">
  <div class="field full"><label>Nombre del producto</label><input name="name" required></div>
  <div class="field"><label>Costo por unidad (L)</label><input name="cost" type="number" min="0" step=".01" required></div>
  <div class="field"><label>Precio de venta (L)</label><input name="price" type="number" min="0" step=".01" required></div>
  <div class="field full"><button class="btn">Guardar en ${catSel} › ${subSel}</button></div></form></div>
  <div class="section-head"><h3>${subSel}</h3></div>
  <div class="tiles">${lista.map(({p,i})=>`<div class="tile"><h4>${esc(p.name)}</h4><small>Costo ${money(p.cost)} · Gana ${money(p.price-p.cost)}</small><b>${money(p.price)}</b><button class="btn secondary" onclick="del('products',${i})">Eliminar</button></div>`).join('')||'<div class="tile">Aún no hay productos aquí.</div>'}</div>`);
  const c=document.querySelector('#content'), f=document.querySelector('#productForm');
  c.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{catSel=b.dataset.cat;subSel='';render()});
  c.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>{subSel=b.dataset.sub;render()});
  c.querySelectorAll('[data-sug]').forEach(b=>b.onclick=()=>{f.elements.name.value=b.dataset.sug;f.elements.cost.focus()});
  f.onsubmit=e=>{e.preventDefault();db.products.push({id:Date.now(),name:f.elements.name.value,category:catSel,sub:subSel,cost:+f.elements.cost.value,price:+f.elements.price.value});save();toast('Producto guardado');render()};
};

// Nueva venta: tocar un producto lo agrega al pedido
const ventasBase=ventas;
ventas=function(){
  ventasBase();
  if(!db.products.length)return;
  const lines=document.querySelector('#lines');
  lines.querySelector('.remove')?.click();
  const menu=document.createElement('div');
  document.querySelector('#saleForm').closest('.card').before(menu);
  let filtro='Todos';
  (function pintar(){
    menu.innerHTML=chips(['Todos',...Object.keys(CATALOGO)],filtro,'f')+`<div class="tiles">${db.products.filter(p=>filtro==='Todos'||catDe(p)===filtro).map(p=>`<button type="button" class="tile" data-id="${p.id}"><h4>${esc(p.name)}</h4><small>${catDe(p)}${p.sub?' · '+p.sub:''}</small><b>${money(p.price)} ＋</b></button>`).join('')}</div><br>`;
    menu.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filtro=b.dataset.f;pintar()});
    menu.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{
      let linea=[...lines.children].find(d=>d.querySelector('.prod').value===b.dataset.id);
      if(linea){const q=linea.querySelector('.qty');q.value=+q.value+1;q.dispatchEvent(new Event('input'))}
      else{document.querySelector('#addLine').click();const s=lines.lastElementChild.querySelector('.prod');s.value=b.dataset.id;s.onchange()}
      toast('Agregado al pedido');
    });
  })();
};
