pages.inicio='Hola, Munguia';
// Inicio: cuentas y balance
const renderBase=render;
render=function(){page==='nuevo'?nuevo():renderBase()};

let periodo='Mes';
inicio=function(){
  const h=hoy(), dias=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d.toLocaleDateString('en-CA')});
  const en=x=>periodo==='Hoy'?x.date===h:periodo==='Semana'?dias.includes(x.date):periodo==='Mes'?x.date.startsWith(h.slice(0,7)):true;
  const suma=(l,k)=>l.reduce((a,x)=>a+(x[k]||0),0);
  const ventasP=db.sales.filter(en), ingresos=suma(ventasP,'total'), gastado=suma(db.expenses.filter(en),'amount'), balance=ingresos-gastado;
  const porCobrar=db.orders.filter(o=>!['Entregado','Cancelado'].includes(o.status)).sort((a,b)=>a.when.localeCompare(b.when));
  const semana=dias.map(d=>({d,i:suma(db.sales.filter(x=>x.date===d),'total'),g:suma(db.expenses.filter(x=>x.date===d),'amount')}));
  const max=Math.max(1,...semana.flatMap(x=>[x.i,x.g]));
  shell('Tus cuentas','Dinero que entra, sale y queda.',`
  ${chips(['Hoy','Semana','Mes','Todo'],periodo,'p')}
  <div class="card balance"><span>Balance · ${periodo}</span><div class="metric">${money(balance)}</div><span>Ingresos menos gastos</span></div>
  <div class="grid tres">${metric('Ingresos',money(ingresos),ventasP.length+' ventas')}${metric('Gastos y compras',money(gastado),'Registrados en el periodo')}${metric('Por cobrar',money(suma(porCobrar,'total')),porCobrar.length+' pedidos pendientes')}</div>
  <div class="two">
    <div class="card"><h3>Últimos 7 días</h3><div class="grafica">${semana.map(x=>`<div><div class="barras"><i style="height:${x.i/max*100}%" title="Ingresos ${money(x.i)}"></i><i class="g" style="height:${x.g/max*100}%" title="Gastos ${money(x.g)}"></i></div><small>${new Date(x.d+'T12:00').toLocaleDateString('es-HN',{weekday:'short'})}</small></div>`).join('')}</div><p class="muted"><b class="punto"></b> Ingresos <b class="punto g"></b> Gastos</p></div>
    <div class="card"><h3>Cómo te pagaron</h3>${PAGOS.map(p=>{const t=suma(ventasP.filter(v=>v.payment===p),'total');return `<div class="total-row"><span>${p}</span><b>${money(t)}</b></div><div class="bar"><i style="width:${ingresos?t/ingresos*100:0}%"></i></div>`}).join('')}</div>
  </div>
  <div class="section-head"><h3>Próximas entregas</h3><button class="btn" onclick="go('nuevo')">Nuevo pedido</button></div>
  <div class="card table-wrap">${porCobrar.length?table(['Entrega','Cliente','Pedido','Total'],porCobrar.slice(0,5).map(o=>[o.when.replace('T',' '),esc(o.name),esc(o.detail),money(o.total)])):'<div class="empty">No tienes entregas pendientes.</div>'}</div>`);
  document.querySelectorAll('#content [data-p]').forEach(b=>b.onclick=()=>{periodo=b.dataset.p;render()});
};
render();
