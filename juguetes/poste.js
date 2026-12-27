/* Cartel del poste. Al coger una tira viene al centro, como las fotos de About us, y copia el correo. Al soltarla, se cae */
(()=>{
const poste=document.querySelector('.poste'),tiras=[...poste.querySelectorAll('.tira')],mano=document.querySelector('.mano'),papel=mano.querySelector('.papelito'),velo=mano.querySelector('.velo2'),toast=document.querySelector('.toast'),C=window.chinchilla;
const faltan=tiras.map(t=>t.classList.contains('cogida')); // alguna ya se la han llevado antes
const est=tiras.map((el,i)=>({el,i,a:0,w:0}));let vivo=false,antes=0,M=null,tToast=0;
/* Las tiras se mueven apenas al pasar el ratón */
function ciclo(t){const h=Math.max(0,Math.min(.033,(t-antes)/1000));antes=t;let sigue=false;
  for(const o of est){o.w+=(-o.a*170-o.w*13)*h;o.a+=o.w*h;if(Math.abs(o.a)>.05||Math.abs(o.w)>.5)sigue=true;else o.a=o.w=0;o.el.style.transform=o.a?`rotate(${o.a}deg)`:''}
  if(sigue)requestAnimationFrame(ciclo);else vivo=false}
function mover(){if(vivo)return;vivo=true;antes=performance.now();requestAnimationFrame(ciclo)}
let ux=0;
poste.addEventListener('pointermove',e=>{const dx=e.clientX-ux;ux=e.clientX;if(C.quieto()||e.pointerType!=='mouse'||Math.abs(dx)>80)return;
  for(const o of est){const b=o.el.getBoundingClientRect(),d=Math.abs(e.clientX-(b.left+b.right)/2);if(d<b.width&&e.clientY>b.top&&e.clientY<b.bottom+10){o.w-=Math.max(-9,Math.min(9,dx))*1.4;mover()}}});
/* Copiar: lo normal y, si el navegador no deja, a la antigua */
async function copiar(t){try{await navigator.clipboard.writeText(t);return true}catch{}
  const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}
function avisar(){toast.textContent=document.getElementById('aviso-copia').textContent;toast.classList.add('si');clearTimeout(tToast);tToast=setTimeout(()=>toast.classList.remove('si'),2600)}
/* La tira cogida: p va de 0 (en el cartel) a 1 (en el centro) */
async function coger(o){if(M)return;const b=o.el.getBoundingClientRect();mano.classList.add('si');
  M={o,p:0,v:0,cae:false,y:0,vy:0,g:0,vg:0,t:performance.now(),x0:(b.left+b.right)/2-innerWidth/2,y0:(b.top+b.bottom)/2-innerHeight/2,e0:b.height/papel.offsetWidth,rx:0,ry:0,RX:0,RY:0};
  C.suena?.('arrancar',{vol:.9});o.el.classList.add('cogida');poste.closest('.rollo').classList.add('fijo');requestAnimationFrame(volar);
  const ok=await copiar(papel.textContent.trim());papel.focus({preventScroll:true});if(ok)avisar()}
function soltar(){if(!M||M.cae)return;M.cae=true;C.suena?.('caer',{vol:.7,tono:.9});M.vy=-240;M.vg=(Math.random()-.5)*50;poste.closest('.rollo').classList.remove('fijo');toast.classList.remove('si')}
function volar(t){const m=M;if(!m)return;const h=Math.max(0,Math.min(.033,(t-m.t)/1000));m.t=t;
  if(C.quieto()){m.p=1;if(m.cae)m.y=1e5}
  else for(let i=0;i<4;i++){m.v+=((1-m.p)*105-m.v*15.5)*h/4;m.p+=m.v*h/4}
  if(m.cae){m.vy+=2600*h;m.y+=m.vy*h;m.g+=m.vg*h}
  const k=1-Math.exp(-9*h);m.rx+=(m.RX-m.rx)*k;m.ry+=(m.RY-m.ry)*k;
  const p=m.p,q=1-p;papel.style.transform=`translate(${m.x0*q}px,${m.y0*q+m.y-Math.sin(Math.PI*Math.min(1,Math.max(0,p)))*30}px) perspective(1400px) rotateX(${m.rx*p}deg) rotateY(${m.ry*p}deg) rotate(${90*q-2.5*p+m.g}deg) scale(${m.e0+(1-m.e0)*p})`;
  velo.style.opacity=m.cae?Math.max(0,.88-m.y/innerHeight*1.6):Math.min(1,p)*.88;
  if(m.cae&&m.y>innerHeight*.75){mano.classList.remove('si');velo.style.opacity=papel.style.transform='';M=null;const queda=tiras.filter(t=>!t.classList.contains('cogida'));
    for(const t of tiras)t.tabIndex=-1;if(queda[0])queda[0].tabIndex=0; // si no queda ninguna, el cartel sigue vacío hasta que se sale de la sección
    if(document.activeElement===papel||document.activeElement===document.body)(queda[0]||poste.closest('.sec').querySelector('a'))?.focus({preventScroll:true,focusVisible:false});return}
  requestAnimationFrame(volar)}
function reponer(){for(const [i,t] of tiras.entries()){t.classList.toggle('cogida',faltan[i]);t.tabIndex=i===faltan.indexOf(false)?0:-1}}
for(const o of est)o.el.addEventListener('click',()=>coger(o));
mano.addEventListener('click',()=>{if(!getSelection().toString())soltar()});
mano.addEventListener('pointermove',e=>{if(M&&e.pointerType==='mouse'){M.RY=(e.clientX/innerWidth-.5)*20;M.RX=(.5-e.clientY/innerHeight)*18}});
addEventListener('keydown',e=>{if(M&&['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();soltar()}},true);
addEventListener('seccion',()=>{if(!C.enVista(poste)){if(M&&!M.cae)soltar()}});
C.alSalir(poste,()=>M?false:reponer()); // cuando ya no se ve, el cartel vuelve a estar entero
})();
