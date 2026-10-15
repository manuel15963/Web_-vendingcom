(() => {
const clients = [
 {id:1,name:'Corporación Andina S.A.C.',type:'Empresa',email:'contacto@corpandina.pe',status:'activo',colors:['#4779ec','#32bf9b']},
 {id:2,name:'Universidad del Valle E.I.R.L.',type:'Institución educativa',email:'servicios@univalle.pe',status:'activo',colors:['#4c69e8','#2dbb9a']},
 {id:3,name:'Clínica San Gabriel S.A.',type:'Empresa',email:'administracion@sangabriel.pe',status:'activo',colors:['#7666e8','#45bda5']}
];
let filter='todos', sortAZ=true, toastTimer;
const $=id=>document.getElementById(id);
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=name=>name.replace(/\b(S\.A\.C\.|E\.I\.R\.L\.|S\.A\.)/g,'').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();
function shown(){const q=$('clSearch').value.trim().toLocaleLowerCase('es');return clients.filter(c=>(filter==='todos'||c.status===filter)&&[c.name,c.type,c.email].some(v=>v.toLocaleLowerCase('es').includes(q))).sort((a,b)=>sortAZ?a.name.localeCompare(b.name,'es'):b.name.localeCompare(a.name,'es'));}
function render(){const list=shown(),active=clients.filter(c=>c.status==='activo').length,inactive=clients.length-active;
$('clTotal').textContent=String(clients.length).padStart(2,'0');$('clActive').textContent=String(active).padStart(2,'0');$('clInactive').textContent=String(inactive).padStart(2,'0');$('clTitleCount').textContent=String(clients.length).padStart(2,'0');$('clAllCount').textContent=clients.length;$('clActiveCount').textContent=active;$('clInactiveCount').textContent=inactive;$('clResults').textContent=`Mostrando ${list.length} de ${clients.length} cliente${clients.length===1?'':'s'}`;
$('clRows').innerHTML=list.map((c,i)=>`<article class="cl-row" style="animation-delay:${Math.min(i*45,180)}ms"><div class="cl-client"><div class="cl-logo" style="background:linear-gradient(140deg,${c.colors[0]},${c.colors[1]})">${escapeHTML(initials(c.name))}</div><div style="min-width:0"><div class="cl-client-name" title="${escapeHTML(c.name)}">${escapeHTML(c.name)}</div><div class="cl-client-type">${escapeHTML(c.type)}</div></div></div><div class="cl-contact">${escapeHTML(c.email)}<small>Correo electrónico</small></div><div class="cl-status-wrap"><span class="cl-status ${c.status}">${c.status==='activo'?'Activo':'Inactivo'}</span></div><div class="cl-actions"><button class="cl-action" type="button" title="Ver detalles" aria-label="Ver detalles de ${escapeHTML(c.name)}" data-id="${c.id}">◎</button><button class="cl-action" type="button" title="Abrir formulario de edición" aria-label="Abrir formulario de ${escapeHTML(c.name)}" data-edit="${c.id}">↗</button></div></article>`).join('');$('clEmpty').hidden=list.length>0;$('clRows').hidden=list.length===0;}
function toast(msg){const t=$('clToast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2700);}
function closeDetail(){$('clDetailBackdrop').hidden=true;}
$('clSearch').addEventListener('input',render);
document.querySelectorAll('.cl-filters button').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;document.querySelectorAll('.cl-filters button').forEach(x=>x.classList.toggle('selected',x===b));render();}));
$('clSort').addEventListener('click',()=>{sortAZ=!sortAZ;$('clSort').innerHTML=`↕ <span>Ordenar ${sortAZ?'A-Z':'Z-A'}</span>`;render();});
$('clClear').addEventListener('click',()=>{$('clSearch').value='';filter='todos';document.querySelectorAll('.cl-filters button').forEach(b=>b.classList.toggle('selected',b.dataset.filter==='todos'));render();});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('clSearch').focus();}if(e.key==='Escape')closeDetail();});
$('clRows').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=clients.find(x=>x.id===Number(b.dataset.id||b.dataset.edit));if(!c)return;if(b.dataset.edit){toast('El formulario de registro está disponible desde “Nuevo cliente”. La edición es solo demostrativa.');return;}$('clDetailAvatar').textContent=initials(c.name);$('clDetailAvatar').style.background=`linear-gradient(140deg,${c.colors[0]},${c.colors[1]})`;$('clDetailTitle').textContent=c.name;$('clDetailType').textContent=c.type;$('clDetailEmail').textContent=c.email;$('clDetailStatus').innerHTML=`<span class="cl-status ${c.status}">${c.status==='activo'?'Activo':'Inactivo'}</span>`;$('clDetailBackdrop').hidden=false;});
$('clDetailClose').addEventListener('click',closeDetail);$('clDetailOk').addEventListener('click',closeDetail);$('clDetailBackdrop').addEventListener('click',e=>{if(e.target===$('clDetailBackdrop'))closeDetail();});
render();
})();