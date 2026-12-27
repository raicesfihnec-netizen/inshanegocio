// Formulario de gastos, con el mismo estilo que los demás
const TIPOS=['Ingredientes','Empaques','Transporte','Gas y servicios','Publicidad','Entrega','Otros'];
const gastoVacio=()=>({amount:'',category:'Ingredientes',name:'',supplier:'',payment:'Efectivo',date:hoy(),note:''});
let gb=gastoVacio();
const gastosBase=gastos;
gastos=function(){
  gastosBase();
  const card=document.querySelector('#gasto').closest('.card');
  card.innerHTML=`<h3>Nuevo gasto</h3><form id="gasto" class="form-grid">
    ${campo('¿Qué compraste?','<input name="name" required placeholder="Ej. 10 lb de chuleta">',1)}
    ${campo('Monto (L)','<input name="amount" type="number" inputmode="decimal" min="0.01" step=".01" required placeholder="0.00">')}
    ${campo('Categoría',`<select name="category">${opciones(TIPOS)}</select>`)}
    ${campo('Fecha','<input name="date" type="date" required>')}
    ${campo('Pagado con',`<select name="payment">${opciones(PAGOS)}</select>`)}
    ${campo('Proveedor (opcional)','<input name="supplier">')}
    ${campo('Nota (opcional)','<input name="note">')}
    <div class="field full enviar"><button class="btn">Guardar gasto</button></div></form>`;
  const f=card.querySelector('form');
  for(const k in gb)f.elements[k].value=gb[k];
  f.oninput=f.onchange=()=>Object.assign(gb,Object.fromEntries(new FormData(f)));
  f.onsubmit=e=>{e.preventDefault();db.expenses.push({...gb,amount:+gb.amount});gb=gastoVacio();save();document.activeElement.blur();render();toast('Gasto guardado')};
};
