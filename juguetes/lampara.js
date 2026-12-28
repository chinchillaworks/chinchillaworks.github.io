/* Who's who: la lámpara de mesilla. Se tira de la cadenita y se apaga la luz: se va el texto de día y sale el que brilla a oscuras */
(()=>{
const sec=document.getElementById('quienes'),lamp=sec.querySelector('.lampara'),svg=lamp.querySelector('svg'),hilo=svg.querySelector('.hilo'),bola=svg.querySelector('.bolita'),tirador=lamp.querySelector('.tirador'),dia=[...sec.querySelectorAll('.de-dia')],noche=[...sec.querySelectorAll('.de-noche')],C=window.chinchilla;
/* Medidas en unidades del dibujo. AX,AY: de dónde cuelga; LARGO: cadena en reposo; SALTA: cuánto hay que estirar para que haga clac */
const AX=292,AY=262,LARGO=104,SALTA=26,TOPE=64;
/* Cómo se mueve: PESO, la gravedad; TIRA, la fuerza de la cadena; FRENO, cuánto se come cada bote; BOTE, lo rápido que puede subir como mucho; AIRE, lo que tarda en dejar de balancearse */
const PESO=2400,TIRA=620,FRENO=20,BOTE=400,AIRE=1.3;
let x=AX,y=AY+LARGO,vx=0,vy=0,mano=null,armado=true,vivo=false,antes=0,lado=1;
function pinta(){const l=Math.hypot(x-AX,y-AY)||1,floja=Math.max(0,LARGO-3-l),comba=Math.sqrt(floja*l*1.4)*lado,cx=(AX+x)/2+(x-AX)*.12+comba*(y-AY)/l,cy=(AY+y)/2-comba*(x-AX)/l;if(!floja)lado=vx>0?-1:1; // floja, la cadena se comba hacia un lado
  hilo.setAttribute('d',`M${AX} ${AY}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`);bola.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-(x-AX)*.35).toFixed(1)})`);tirador.style.transform=`translate(${(x-AX)/420*100/.16}%,${(y-AY-LARGO)/600*100/.17}%)`}
function luz(si){sec.classList.toggle('apagada',!si);si?delete sec.dataset.oscura:sec.dataset.oscura='';tirador.setAttribute('aria-pressed',!si);for(const d of dia)d.inert=!si;for(const n of noche)n.inert=si;const r=document.documentElement;r.classList.add('de-golpe');C.situar();void r.offsetWidth;r.classList.remove('de-golpe')}
function cambia(){luz(sec.classList.contains('apagada'));C.suena?.('lampara');lamp.classList.add('tocada');if(!C.quieto()){svg.classList.remove('vibra2');void svg.getBoundingClientRect();svg.classList.add('vibra2')}}
function ciclo(t){const h=Math.min(.033,(t-antes)/1000)/4;antes=t;
  for(let i=0;i<4;i++){
    if(mano){const dx=mano.x-AX,dy=mano.y-AY,l=Math.hypot(dx,dy)||1,m=Math.min(l,LARGO+TOPE*(1-Math.exp(-Math.max(0,l-LARGO)/TOPE))+0);const qx=AX+dx/l*Math.max(m,30),qy=AY+dy/l*Math.max(m,30);vx=(qx-x)/h*.18;vy=(qy-y)/h*.18;x+=(qx-x)*.18;y+=(qy-y)*.18}
    else{ /* Tensa tira de la bola como un muelle con freno; floja no tira nada y la bola cae por su peso, así que da un botecito */
      const dx=x-AX,dy=y-AY,l=Math.hypot(dx,dy)||1,a=dx/l,b=dy/l,e=l-LARGO+PESO/TIRA,r=vx*a+vy*b,f=e>0?-e*TIRA-r*FRENO:r<-BOTE?(-BOTE-r)/h:0;
      vx+=(a*f-vx*AIRE)*h;vy+=(b*f+PESO-vy*AIRE)*h;x+=vx*h;y+=vy*h}
  }
  const l=Math.hypot(x-AX,y-AY)-LARGO;if(l>SALTA&&armado){armado=false;cambia()}else if(l<SALTA*.5&&!armado){ // también sin soltarla: basta con volver a subirla
    armado=true;C.suena?.('lampara_suelta',{vol:.5})}
  pinta();
  if(!mano&&Math.abs(vx)+Math.abs(vy)<1.5&&Math.abs(x-AX)<.4&&Math.abs(l)<.4){x=AX;y=AY+LARGO;vx=vy=0;pinta();vivo=false;return}
  requestAnimationFrame(ciclo)}
function mover(){if(!vivo){vivo=true;antes=performance.now();requestAnimationFrame(ciclo)}}
const donde=e=>{const b=svg.getBoundingClientRect();return{x:(e.clientX-b.left)/b.width*420,y:(e.clientY-b.top)/b.height*600}};
let baja=null,tocado=false,tiron=0;
tirador.addEventListener('pointerdown',e=>{if(e.button)return;clearTimeout(tiron);tirador.setPointerCapture(e.pointerId);const p=donde(e);baja={x:p.x-x,y:p.y-y};tocado=false;if(!C.quieto()){mano={x,y};mover()}lamp.classList.add('cogida');});
tirador.addEventListener('pointermove',e=>{if(!mano||!baja)return;const p=donde(e);if(Math.hypot(p.x-baja.x-x,p.y-baja.y-y)>6)tocado=true;mano={x:p.x-baja.x,y:p.y-baja.y}});
for(const n of['pointerup','pointercancel'])tirador.addEventListener(n,()=>{mano=baja=null;lamp.classList.remove('cogida');if(!C.quieto())mover()});
/* Un clic sin arrastrar, o Intro, da el tirón solo */
tirador.addEventListener('click',()=>{if(tocado){tocado=false;return}if(C.quieto())return cambia();mano={x:x+(Math.random()-.5)*14,y:AY+LARGO+58};mover();tiron=setTimeout(()=>{mano=null},150)});
C.alSalir(sec.closest('.rollo'),()=>{if(sec.classList.contains('apagada'))luz(true)}); // al irse a otra página, se vuelve a encender
for(const n of noche)n.inert=true;pinta();
})();
