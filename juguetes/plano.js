/* Roadmap: el mapa de carreteras. Está plegado sobre la mesa; al cogerlo viene al centro, se da la vuelta y se despliega en acordeón */
(()=>{
const plano=document.querySelector('.plano'),capa=document.querySelector('.despliegue'),velo=capa.querySelector('.velo2'),lienzo=capa.querySelector('.lienzo'),mesa=capa.querySelector('.mesa'),entero=capa.querySelector('.entero'),paq=capa.querySelector('.paquete'),hojas=[...paq.querySelectorAll('.pliego')],luces=hojas.map(h=>h.querySelector(':scope>.mapa>i')),sombra=paq.querySelector('.sombra-plano'),C=window.chinchilla;
/* El dibujo es una sola imagen. Se pide al entrar en la página de HITWAVE y se deja lista antes de abrir */
let foto=null;const pedir=()=>foto??=(()=>{const f=new Image;f.src=getComputedStyle(entero).backgroundImage.slice(5,-2);return f.decode().catch(()=>{})})();
const DURA=1.25,N=hojas.length;let M=null,abriendo=false; // DURA: segundos que tarda en abrirse
const tramo=(p,a,b)=>Math.max(0,Math.min(1,(p-a)/(b-a))),suave=t=>t<.5?4*t*t*t:1-(2-2*t)**3/2,frena=t=>1-(1-t)**3;
function mide(){ // el mapa abierto ocupa la pantalla; si así no se lee (móvil), se queda grande y se desliza
  const rem=parseFloat(getComputedStyle(document.documentElement).fontSize),W=innerWidth,H=innerHeight,anc=H>W?H*.68*1340/531:Math.min(Math.max(W*.93,1080),(H-rem*4)*1340/531),w=Math.round(anc/N),ancho=w*N,mx=Math.round(ancho<=W?(W-ancho)/2:W*.05);lienzo.style.overflowX=ancho<=W?'hidden':'';
  paq.style.width=w+'px';paq.style.height=Math.round(w*535/(1340/6))+'px';mesa.style.width=ancho+mx*2+'px';paq.style.left=mx+'px';const alto=paq.offsetHeight;entero.style.cssText=`left:${mx}px;top:${Math.round((H-alto)/2)}px;width:${ancho}px;height:${alto}px`;return{w,h:alto,mx,W,H,cabe:ancho<=W}}
function coloca(){const m=M,p=m.p,{w,h,mx,W,H}=m,vuelo=suave(tramo(p,0,.46)),abre=tramo(p,.38,1);
  const cx=mx+w/2,cy=Math.round((H-h)/2)+h/2,medio=W/2,x=m.x0+(medio-m.x0)*vuelo,xf=x+(cx-x)*suave(abre),y=m.y0+(cy-m.y0)*vuelo-Math.sin(Math.PI*vuelo)*H*.04,e=m.e0+(1-m.e0)*vuelo;
  paq.style.transform=`translate(${xf-cx}px,${y-h/2}px) rotate(${m.r0*(1-vuelo)}deg) scale(${e}) rotateY(${180*(1-suave(tramo(p,.06,.46)))}deg)`;
  // cada par de hojas se abre un poco después que el anterior
  let ang=0,fin=0;for(let i=1;i<N;i++){const par=Math.ceil(i/2)-1,t=suave(tramo(abre,par*.13,.74+par*.13)),f=179*(1-t),g=i%2?-f:f;hojas[i].style.transform=`rotateY(${g}deg)`;ang+=g;fin+=w*Math.cos(ang*Math.PI/180);luces[i].style.opacity=Math.abs(Math.sin(ang*Math.PI/180))*.34}
  sombra.style.transform=`translate(${w*.045}px,${w*.06}px) scaleX(${Math.max(1,(fin+w)/w)/N})`;sombra.style.opacity=.3*tramo(p,.4,.6);
  velo.style.opacity=.9*tramo(p,0,.4)}
function paso(t){const m=M;if(!m)return;const h=Math.min(.033,(t-m.t)/1000);m.t=t;m.q+=(m.va>0?1:-1.35)*h/DURA;m.q=Math.max(0,Math.min(1,m.q));if(C.quieto())m.q=m.va>0?1:0;
  m.p=m.q;coloca();
  if(m.va<0&&m.q===0){capa.classList.remove('si');C.tapado=false;plano.classList.remove('fuera');M=null;plano.focus({preventScroll:true,focusVisible:false});return}
  if(m.va>0&&m.q===1){m.vivo=false;capa.classList.add('abierto');if(!m.cabe)asoma();return}
  requestAnimationFrame(paso)}
/* En el móvil no cabe entero: al abrirse se mueve un poco solo, para que se vea que sigue */
function asoma(){if(C.quieto())return;const t0=performance.now();let sigue=true;lienzo.addEventListener('pointerdown',()=>sigue=false,{once:true});const f=t=>{const k=(t-t0-250)/1100;if(!sigue||!M||M.va<0||k>=1)return;if(k>0)lienzo.scrollLeft=Math.sin(Math.PI*k)**2*innerWidth*.22;requestAnimationFrame(f)};requestAnimationFrame(f)}
function andar(){if(!M.vivo){M.vivo=true;M.t=performance.now();requestAnimationFrame(paso)}}
async function abrir(){if(M||abriendo)return;abriendo=true;await Promise.race([pedir(),new Promise(f=>setTimeout(f,1200))]);abriendo=false;const d=plano.querySelector('.doblado'),b=d.getBoundingClientRect();capa.classList.add('si');C.tapado=true;C.suena?.('mapa',{vol:.8});for(const [i,t] of[.98,1.06,1.14].entries())C.suena?.('desplegar',{vol:.75,tono:t,en:DURA*(.56+i*.1)});lienzo.scrollLeft=0;const m=mide();
  M={...m,q:0,p:0,va:1,vivo:false,x0:(b.left+b.right)/2,y0:(b.top+b.bottom)/2,e0:d.offsetHeight/m.h,r0:parseFloat(getComputedStyle(plano).getPropertyValue('--g'))};
  plano.classList.add('fuera','visto');plano.closest('.rollo').classList.add('fijo');coloca();lienzo.focus({preventScroll:true});andar()}
function cerrar(){if(!M||M.va<0)return;M.va=-1;for(const [i,t] of[1.12,1.04,.96].entries())C.suena?.('desplegar',{vol:.65,tono:t,en:DURA*(.06+i*.08)});capa.classList.remove('abierto');plano.closest('.rollo').classList.remove('fijo');lienzo.scrollTo({left:0,behavior:C.quieto()?'auto':'smooth'});andar()}
plano.addEventListener('click',abrir);capa.addEventListener('click',cerrar);
capa.addEventListener('wheel',e=>{lienzo.scrollLeft+=e.deltaY+e.deltaX},{passive:true});
addEventListener('keydown',e=>{if(!M)return;if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();cerrar()}else if(e.key==='Tab')e.preventDefault()},true);
addEventListener('resize',()=>{if(M){Object.assign(M,mide());coloca()}});
addEventListener('seccion',()=>{if(M&&!C.enVista(plano))cerrar()});
/* La línea de encima de las listas se pinta la primera vez que se llega */
const ruta=plano.closest('.sec'),llenar=()=>{if(C.enVista(ruta))ruta.classList.add('llena')};addEventListener('seccion',llenar);llenar();
const cerca=()=>{if(C.enVista(plano.closest('.rollo')))pedir()};addEventListener('seccion',cerca);cerca();
})();
