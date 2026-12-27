// Sincronización con Firebase: inicio de sesión + Firestore
firebase.initializeApp(window.INsha_FIREBASE_CONFIG);
const auth=firebase.auth(), fs=firebase.firestore();
fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});

// nombre en la app -> colección en Firestore
const COLS={clients:'clientes',products:'productos',sales:'ventas',orders:'pedidos',expenses:'gastos',closures:'cierres'};
const $=s=>document.querySelector(s);
let base=null, remoto={}, escuchas=[];

const guardarLocal=save;
const nuevoId=i=>Date.now()+'-'+i+Math.random().toString(36).slice(2,6);

// Cada vez que la app guarda, sube solo lo que cambió
save=function(){
  guardarLocal();
  if(!base)return;
  for(const k in COLS){
    const vistos=new Set();
    db[k].forEach((x,i)=>{
      x.id??=nuevoId(i);
      const id=String(x.id), txt=JSON.stringify(x);
      vistos.add(id);
      if(remoto[k].get(id)!==txt){remoto[k].set(id,txt);base.collection(COLS[k]).doc(id).set(JSON.parse(txt)).catch(error)}
    });
    for(const id of [...remoto[k].keys()]) if(!vistos.has(id)){remoto[k].delete(id);base.collection(COLS[k]).doc(id).delete().catch(error)}
  }
  base.collection('config').doc('ajustes').set({fx:db.fx}).catch(error);
};

function error(e){console.error(e);toast(e.code==='permission-denied'?'Sin permiso: publica las reglas de Firestore':'Error al sincronizar')}

// No redibuja mientras estás escribiendo en un formulario
let pendiente=false;
function refrescar(){
  if($('#content').contains(document.activeElement)&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){pendiente=true;return}
  pendiente=false;render();
}
$('#content').addEventListener('focusout',()=>setTimeout(()=>pendiente&&refrescar(),200));

async function conectar(user){
  const ref=fs.collection('negocios').doc(user.uid);
  const dueno=localStorage.getItem('insha_dueno');
  if(dueno&&dueno!==user.uid)db=structuredClone(initial);
  // Primera vez: sube los datos que ya estaban en este navegador
  if(!dueno){
    localStorage.setItem('insha_antes_de_nube',JSON.stringify(db));
    const subidas=[];
    for(const k in COLS)db[k].forEach((x,i)=>{x.id??=nuevoId(i);subidas.push(ref.collection(COLS[k]).doc(String(x.id)).set(JSON.parse(JSON.stringify(x))))});
    await Promise.all(subidas);
  }
  localStorage.setItem('insha_dueno',user.uid);
  base=ref;
  for(const k in COLS){
    remoto[k]=new Map();
    escuchas.push(ref.collection(COLS[k]).onSnapshot(s=>{
      const docs=s.docs.map(d=>d.data()).sort((a,b)=>String(a.id??a.date).localeCompare(String(b.id??b.date)));
      remoto[k]=new Map(docs.map(x=>[String(x.id),JSON.stringify(x)]));
      db[k]=docs;guardarLocal();refrescar();
    },error));
  }
  escuchas.push(ref.collection('config').doc('ajustes').onSnapshot(d=>{if(d.exists){db.fx=d.data().fx;guardarLocal();refrescar()}},error));
}

auth.onAuthStateChanged(async user=>{
  escuchas.forEach(f=>f());escuchas=[];base=null;
  $('#login').hidden=!!user;
  if(user)try{await conectar(user)}catch(e){error(e)}
});

$('#loginForm').onsubmit=async e=>{
  e.preventDefault();$('#loginMsg').textContent='';
  try{await auth.signInWithEmailAndPassword(e.target.email.value,e.target.pass.value);e.target.reset()}
  catch(err){$('#loginMsg').textContent='No se pudo ingresar. Revisa correo y contraseña. ('+err.code+')'}
};
$('#logout').onclick=async()=>{
  if(!navigator.onLine){toast('Conéctate a internet antes de salir');return}
  if(base){await fs.waitForPendingWrites();localStorage.removeItem(KEY);localStorage.removeItem('insha_dueno');localStorage.removeItem('insha_antes_de_nube')}
  await auth.signOut();location.reload();
};
