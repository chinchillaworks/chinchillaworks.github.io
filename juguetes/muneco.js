/* Muñeco para pegarle: un tentetieso visto de lado. Importa dónde se le da: desde abajo sube, de lado sale despedido
   y desde arriba se estampa. Mientras no pare quieto en el suelo, el combo sigue. */
(()=>{
const pista=document.querySelector('.ring'),C=window.chinchilla,lienzo=pista.querySelector('canvas.muneco'),g=lienzo.getContext('2d'),q=s=>pista.querySelector(s);
/* Ajustes. Todo está pensado para un muñeco de 260 px de alto y se escala solo.
   FUERZA: a los lados; ELEVACION: hacia arriba; GRAVEDAD; REBOTE: 0 cae como un saco, 1 no para; GIRO: cuánto rueda;
   PAUSA: ms que se congela al pegar; TEMBLOR: px que tiembla la pantalla; VOLUMEN: de 0 a 1; MARGEN: s para seguir el combo en el suelo */
const A=window.ajustesMuneco={FUERZA:620,ELEVACION:880,GRAVEDAD:2150,REBOTE:.46,GIRO:7,PAUSA:60,TEMBLOR:7,VOLUMEN:.6,MARGEN:1};
const TINTA='#3b0f2f',CREMA='#fff8ea',ROJO='#ed263a';
let W=0,H=0,S=260,suelo=0,techo=0,izq=0,der=0,medio=0,vivo=false,antes=0,tiempo=0,parada=0,tiembla=0,destello=0,aire=false;
const m={x:0,y:0,vx:0,vy:0,a:0,w:0,e:0,ve:0,ea:0,cara:0}; // e: aplaste (muelle) en la dirección ea; cara: segundos que le dura la mueca
const combo={n:0,total:0,queda:0,mejor:0,pierde:0};try{combo.mejor=+localStorage.getItem('combo')||0}catch{}
let numeros=[],chispas=[],polvo=[];
const az=(a,b)=>a+Math.random()*(b-a),lim=(v,a,b)=>Math.max(a,Math.min(b,v)),K=()=>S/260,RAD=()=>S*.3; // RAD: radio de la base

/* ---------- Sonido: hecho aquí mismo, sin archivos ---------- */
let ac=null,sal=null,ruido=null,mudo=false;try{mudo=localStorage.getItem('sonido')==='no'}catch{}
function audio(){if(mudo)return null;if(!ac){const X=window.AudioContext||window.webkitAudioContext;if(!X)return null;ac=new X();sal=ac.createDynamicsCompressor();sal.threshold.value=-12;sal.ratio.value=6;sal.connect(ac.destination);
    ruido=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  if(ac.state==='suspended')ac.resume();return ac}
function tono(f0,f1,dur,vol,tipo='sine',cuando=0){const t=ac.currentTime+cuando,o=ac.createOscillator(),v=ac.createGain();o.type=tipo;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(vol*A.VOLUMEN,t);v.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(v).connect(sal);o.start(t);o.stop(t+dur+.02)}
function soplo(f,Q,dur,vol,tipo='bandpass',f1=f){const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=ruido;s.playbackRate.value=az(.9,1.1);b.type=tipo;b.Q.value=Q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(vol*A.VOLUMEN,t);v.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(b).connect(v).connect(sal);s.start(t,az(0,.15));s.stop(t+dur+.02)}
function sonar(que,k=1){if(!audio())return;const p=az(.92,1.08)*(1+Math.min(combo.n,30)*.008);
  if(que==='golpe'){tono(190*p,46,.13+.05*k,.95*k);soplo(1900*p,.7,.05,.75*k);soplo(420*p,.9,.09,.7*k)}
  if(que==='bueno'){tono(240*p,38,.26,1.15);soplo(2600,.5,.09,1);soplo(500,.7,.2,.9);tono(880*p,220,.09,.22,'square')}
  if(que==='suelo'){tono(120*p,42,.14,.75*k);soplo(260,.8,.1,.5*k)}
  if(que==='aire')soplo(500,1.2,.14,.22,'bandpass',1700)}

/* ---------- Golpe ---------- */
const centro=()=>[m.x+Math.sin(m.a)*S*.2,m.y-Math.cos(m.a)*S*.2]; // mitad del cuerpo; m.x y m.y están en la panza, que pesa más
function alcance(x,y){const s=Math.sin(-m.a),c=Math.cos(-m.a),dx=x-m.x,dy=y-m.y,lx=dx*c-dy*s,ly=dx*s+dy*c;return lx>-S*.42&&lx<S*.42&&ly>-S*.8&&ly<S*.42}
function golpear(x,y){const [cx,cy]=centro();
  if(!alcance(x,y)){sonar('aire');return false}
  const k=K(),nx=lim((cx-x)/(S*.3),-1,1),ny=lim((cy-y)/(S*.5),-1,1),desdeArriba=ny>.45; // ny>0: el golpe viene de arriba
  combo.n++;combo.queda=A.MARGEN;combo.pierde=0;const gordo=combo.n%10===0,dano=Math.round((gordo?az(38,52):az(8,15))*(1+Math.min(combo.n,40)*.03)),f=gordo?1.35:1;combo.total+=dano;
  m.vx=m.vx*.25+(nx*A.FUERZA+az(-40,40))*k*f;
  if(desdeArriba)m.vy=aire?A.ELEVACION*1.15*k*f:-A.ELEVACION*.3*k;                  // estampado
  else if(aire)m.vy=-A.ELEVACION*(.72+.28*Math.max(0,-ny))*k*f;                     // en el aire siempre lo mantiene arriba
  else m.vy=-A.ELEVACION*(.34+.72*Math.max(0,-ny))*k*f;                             // desde el suelo, depende de lo bajo que se le dé
  m.w=lim(m.w*.4+nx*A.GIRO*(y<m.y?1:-.7)*az(.8,1.15),-15,15);
  if(m.vy<-60*k)aire=true;
  m.e=-.32*f;m.ve=0;m.ea=Math.atan2(desdeArriba?1:ny||-.2,nx);m.cara=.38;
  parada=C.quieto()?0:A.PAUSA*(gordo?2.1:1)/1000;tiembla=C.quieto()?0:A.TEMBLOR*(gordo?2:1);destello=C.quieto()?0:.05;
  chispas.push({x,y,t:0,d:gordo?.26:.17,r:S*(gordo?.62:.4),g:az(0,7),p:Math.round(az(7,10)),gordo});
  for(let i=0;i<(gordo?14:7);i++){const a=Math.atan2(-ny,-nx)+az(-1.2,1.2),v=az(200,640)*k;polvo.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120*k,t:0,d:az(.25,.5),l:az(.03,.07)*S,g:az(0,7),vg:az(-14,14),c:Math.random()<.5?ROJO:CREMA})}
  numeros.push({n:dano,x:x+az(-.12,.12)*S,y:y-S*.12,vx:az(-90,90)*k+nx*90*k,vy:-az(330,470)*k,t:0,r:az(-.2,.2),z:gordo?1.75:1+Math.min(combo.n,30)*.012,gordo});if(numeros.length>14)numeros.shift();
  const caja=pista.getBoundingClientRect();C.sacudir(x+caja.left,y+caja.top,gordo?900:430);sonar(gordo?'bueno':'golpe',1);if(navigator.vibrate&&!C.quieto())try{navigator.vibrate(gordo?35:12)}catch{}
  contar(true);pista.classList.add('tocado');return true}
const num=q('.combo b'),cuanto=q('.combo .dano b'),mejor=q('.combo .mejor b'),barra=q('.combo i');
function contar(nuevo){num.textContent=combo.n;cuanto.textContent=combo.total;mejor.textContent=Math.max(combo.mejor,combo.n);q('.combo').classList.toggle('hay',combo.n>0||combo.mejor>0);q('.combo').classList.toggle('activo',combo.n>0);
  if(nuevo&&!C.quieto()){num.style.animation='none';num.offsetWidth;num.style.animation=''}}
function perder(){if(combo.n>combo.mejor){combo.mejor=combo.n;try{localStorage.setItem('combo',combo.mejor)}catch{}}combo.n=combo.total=0;contar()}

/* ---------- Física ---------- */
function paso(h){const k=K(),r=RAD();
  m.ve+=(-m.e*620-m.ve*17)*h;m.e+=m.ve*h;m.cara=Math.max(0,m.cara-h);
  if(aire){m.vy+=A.GRAVEDAD*(1+Math.min(combo.n,50)*.014)*k*h; // cuanto más largo el combo, más pesa
    m.vx*=Math.exp(-.25*h);m.w*=Math.exp(-.35*h);m.a+=m.w*h;m.x+=m.vx*h;m.y+=m.vy*h;
    if(m.y>suelo-r&&m.vy>0){m.y=suelo-r;const v=m.vy/k;m.a=Math.atan2(Math.sin(m.a),Math.cos(m.a));
      if(v>230){m.vy=-m.vy*A.REBOTE;m.vx*=.72;m.w=m.w*.55+m.vx/r*.35;m.e=-Math.min(.3,v/4200);m.ve=0;m.ea=Math.PI/2;sonar('suelo',Math.min(1,v/1300));tierra(v)}
      else{m.vy=0;aire=false;m.x-=r*Math.sin(m.a)*.6;sonar('suelo',.25)}}
    if(m.y<techo+S*.35&&m.vy<0){m.y=techo+S*.35;m.vy=-m.vy*.35}}
  else{m.y=suelo-r;m.w+=(-Math.sin(m.a)*62-Math.sign(Math.sin(m.a)||1)*(Math.cos(m.a)<-.9?8:0)-m.w*2.7)*h;m.a+=m.w*h;m.vx*=Math.exp(-3*h);m.x+=m.vx*h}
  const b=S*.3;if(m.x<izq+b&&m.vx<0||m.x>der-b&&m.vx>0){const v=Math.abs(m.vx)/k;m.x=lim(m.x,izq+b,der-b);m.vx*=-.62;m.w*=-.6;if(v>260){m.e=-.2;m.ve=0;m.ea=0;sonar('suelo',.6);if(aire)m.vy-=120*k}}
  if(!aire&&!combo.n){const c=medio;if(Math.abs(m.x-c)>S*.1&&Math.abs(m.vx)<50*k)m.vx+=(c-m.x)*2.2*h} // cuando nadie le pega, vuelve al centro poco a poco
  if(combo.n){if(!aire)combo.queda-=h;else combo.queda=A.MARGEN;barra.style.transform=`scaleX(${Math.max(0,combo.queda/A.MARGEN)})`;if(combo.queda<=0)perder()}}
function tierra(v){const n=Math.round(lim(v/160,3,9));for(let i=0;i<n;i++){const s=i%2?1:-1;polvo.push({x:m.x+s*S*.15,y:suelo,vx:s*az(60,320)*K(),vy:-az(20,190)*K(),t:0,d:az(.25,.45),l:az(.03,.06)*S,g:az(0,7),vg:az(-9,9),c:'#e3bf17'})}}

/* ---------- Dibujo: papel recortado, tres versiones para que tiemble como las letras ---------- */
const ru=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)-.5};
const PERFIL=[[0,.3],[.17,.27],[.29,.13],[.305,-.04],[.255,-.2],[.19,-.32],[.165,-.41],[.195,-.5],[.2,-.6],[.15,-.7],[.07,-.745]];
const contorno=PERFIL.concat(PERFIL.slice(1).reverse().map(([x,y])=>[-x,y]));
const tres=(pts,j,s)=>[0,1,2].map(f=>pts.map(([x,y],i)=>[x+ru(i+s,f+1)*j,y+ru(i+s+40,f+1)*j]));
const F={cuerpo:tres(contorno,.013,1),panza:tres([[0,.17],[.1,.14],[.165,.04],[.16,-.07],[.1,-.16],[0,-.185],[-.1,-.165],[-.16,-.07],[-.165,.04],[-.1,.14]],.014,2),diana:tres([[0,.075],[.07,.045],[.085,-.02],[.04,-.085],[-.035,-.085],[-.085,-.025],[-.065,.05]],.012,3)};
const curva=(p,e=1,dx=0,dy=0)=>{g.beginPath();const n=p.length,M=(a,b)=>[(a[0]+b[0])/2*S*e+dx,(a[1]+b[1])/2*S*e+dy];g.moveTo(...M(p[n-1],p[0]));for(let i=0;i<n;i++)g.quadraticCurveTo(p[i][0]*S*e+dx,p[i][1]*S*e+dy,...M(p[i],p[(i+1)%n]));g.closePath()};
const poli=(...p)=>{g.beginPath();p.forEach(([x,y])=>g.lineTo(x*S,y*S));g.closePath()};
function muneco(foto,blanco){
  curva(F.cuerpo[foto]);g.fillStyle=blanco?CREMA:'#ff5a6e';g.fill();if(blanco)return;
  g.save();curva(F.cuerpo[foto]);g.clip();
  g.fillStyle='#e23c58';g.beginPath();g.rect(-S,-S,2*S,2*S);const c=F.cuerpo[foto],n=c.length;const mm=(a,b)=>[((a[0]+b[0])/2-.075)*S,((a[1]+b[1])/2-.03)*S];g.moveTo(...mm(c[n-1],c[0]));for(let i=0;i<n;i++)g.quadraticCurveTo((c[i][0]-.075)*S,(c[i][1]-.03)*S,...mm(c[i],c[(i+1)%n]));g.closePath();g.fill('evenodd'); // sombra a la derecha
  poli([-.4,.19],[.4,.175],[.4,.4],[-.4,.4]);g.fillStyle=TINTA;g.fill();      // base
  poli([-.3,-.375],[.3,-.395],[.3,-.45],[-.3,-.435]);g.fillStyle='#ffd23f';g.fill(); // cinta del cuello
  g.restore();
  curva(F.panza[foto]);g.fillStyle=CREMA;g.fill();curva(F.diana[foto]);g.fillStyle=ROJO;g.fill();
  g.strokeStyle=TINTA;g.lineWidth=S*.014;g.lineCap='round'; // costura
  // cara
  const ojos=m.cara>0?'dano':aire?'mareo':'normal',Y=-.575;g.lineWidth=S*.02;g.lineJoin='round';
  for(const s of[-1,1]){const X=s*.075;g.beginPath();
    if(ojos==='normal'){g.moveTo(X*S,(Y-.03)*S);g.lineTo(X*S,(Y+.025)*S);g.stroke()}
    else if(ojos==='dano'){g.moveTo((X-s*-.035)*S,(Y-.035)*S);g.lineTo((X-s*.03)*S,Y*S);g.lineTo((X+s*.035)*S,(Y+.032)*S);g.stroke()}
    else{g.moveTo((X-.03)*S,(Y-.03)*S);g.lineTo((X+.03)*S,(Y+.03)*S);g.moveTo((X+.03)*S,(Y-.03)*S);g.lineTo((X-.03)*S,(Y+.03)*S);g.stroke()}}
  g.beginPath();if(ojos==='normal'){g.moveTo(-.03*S,-.497*S);g.lineTo(.035*S,-.502*S);g.stroke()}else{g.ellipse(0,-.487*S,.03*S,.028*S,0,0,7);g.fillStyle=TINTA;g.fill()}
  g.save();g.translate(.115*S,-.655*S);g.rotate(.7);g.fillStyle='#ffe0b8';g.fillRect(-.055*S,-.018*S,.11*S,.036*S);g.fillStyle='#e8b98a';g.fillRect(-.018*S,-.018*S,.036*S,.036*S);g.restore()} // tirita
function estrella(c){const k=c.t/c.d,r=c.r*(.55+.55*Math.min(1,k*3))*(k>.55?1-(k-.55)/.45*.8:1);const forma=(e,col)=>{g.beginPath();for(let i=0;i<c.p*2;i++){const a=c.g+i/c.p*Math.PI,l=r*e*(i%2?.36:.8+ru(i,c.p)*.55);g.lineTo(c.x+Math.cos(a)*l,c.y+Math.sin(a)*l)}g.closePath();g.fillStyle=col;g.fill()};forma(1.12,TINTA);forma(1,c.gordo?ROJO:CREMA);if(c.gordo)forma(.6,'#ffd23f')}
function pintar(){g.clearRect(0,0,W,H);g.save();if(tiembla>.2)g.translate(az(-1,1)*tiembla,az(-1,1)*tiembla);
  const alto=Math.max(0,suelo-RAD()-m.y),z=1/(1+alto/(S*1.6));g.fillStyle='#d9b60f';g.beginPath();g.ellipse(m.x+S*.04,suelo+S*.012,S*.31*z,S*.06*z,0,0,7);g.fill();
  const foto=C.quieto()?0:Math.floor(tiempo*5)%3,px=m.x+(aire?0:RAD()*Math.sin(m.a)*.6);
  g.save();g.translate(px,m.y);
  // el aplaste se aplica en la dirección del golpe y luego el giro del cuerpo
  const e=1+m.e,o=1-m.e*.7;g.rotate(m.ea);g.scale(e,o);g.rotate(-m.ea);g.rotate(m.a);if(!aire&&m.e){g.translate(0,0)}muneco(foto,destello>0);g.restore();
  for(const p of polvo){const k=1-p.t/p.d;g.save();g.translate(p.x,p.y);g.rotate(p.g);g.fillStyle=p.c;const l=p.l*k;g.beginPath();g.moveTo(-l,-l*.7);g.lineTo(l*.9,-l);g.lineTo(l,l*.8);g.lineTo(-l*.8,l);g.fill();g.restore()}
  for(const c of chispas)estrella(c);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  for(const n of numeros){const k=n.t/.85,pop=n.t<.09?1.7-n.t/.09*.7:k>.7?Math.max(.01,1-(k-.7)/.3):1,z=Math.max(20,S*.15)*n.z*pop;g.save();g.translate(n.x,n.y);g.rotate(n.r);g.font=`800 ${z}px Gabarito,sans-serif`;g.lineWidth=z*.24;g.strokeStyle=TINTA;g.strokeText(n.n,0,0);g.fillStyle=n.gordo?'#ff5a6e':CREMA;g.fillText(n.n,0,0);g.restore()}
  g.restore()}
function ciclo(t){if(!vivo)return;let h=Math.max(0,Math.min(.034,(t-antes)/1000));antes=t;tiempo+=h;destello=Math.max(0,destello-h);tiembla*=Math.exp(-13*h);
  for(const c of chispas)c.t+=h;chispas=chispas.filter(c=>c.t<c.d);
  let hm=h;if(parada>0){const u=Math.min(parada,h);parada-=u;hm=h-u}
  for(let i=0;i<4;i++)paso(hm/4);
  for(const p of polvo){p.t+=hm;p.vy+=900*K()*hm;p.x+=p.vx*hm;p.y+=p.vy*hm;p.g+=p.vg*hm}polvo=polvo.filter(p=>p.t<p.d);
  for(const n of numeros){n.t+=h;n.vy+=900*K()*h;n.x+=n.vx*h;n.y+=n.vy*h}numeros=numeros.filter(n=>n.t<.85);
  pintar();requestAnimationFrame(ciclo)}
function medir(){const d=Math.min(devicePixelRatio||1,2),w=pista.clientWidth,h=pista.clientHeight;if(!w)return;const antesW=W;W=w;H=h;lienzo.width=W*d;lienzo.height=H*d;g.setTransform(d,0,0,d,0,0);
  const alto=W<H;S=Math.min(H*(alto?.36:.46),W*(alto?.62:.3));suelo=H*(alto?.86:.82);techo=0;izq=0;der=W;medio=W*(alto?.5:.73); // en ancho, el texto va a la izquierda y el muñeco a la derecha
 
  if(!antesW){m.x=medio;m.y=suelo-RAD()}else{m.x*=W/antesW;if(!aire)m.y=suelo-RAD()}}
pista.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('button,a,.panel'))return;const b=pista.getBoundingClientRect();if(golpear(e.clientX-b.left,e.clientY-b.top)&&e.pointerType==='mouse')e.preventDefault()});
pista.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const b=pista.getBoundingClientRect();pista.style.cursor=alcance(e.clientX-b.left,e.clientY-b.top)?'pointer':''});
let turno=0;q('.pegar').addEventListener('click',()=>{const [x,y]=centro();turno++;golpear(x+(turno%2?-1:1)*S*.12,y+S*.24)}); // con teclado o lector de pantalla
const altavoz=q('.sonido');function rotular(){pista.classList.toggle('mudo',mudo);const t=altavoz.dataset[mudo?'poner':'quitar'];altavoz.title=t;altavoz.setAttribute('aria-label',t)}
altavoz.addEventListener('click',()=>{mudo=!mudo;try{localStorage.setItem('sonido',mudo?'no':'si')}catch{}rotular();if(!mudo)sonar('golpe',.6)});rotular();
function mirar(){const si=C.enVista(pista);if(si&&!vivo){vivo=true;medir();antes=performance.now();requestAnimationFrame(ciclo)}else if(!si&&vivo){vivo=false;perder()}}
addEventListener('resize',()=>{medir();if(!vivo)pintar()});addEventListener('seccion',mirar);pista.closest('.rollo').addEventListener('scroll',mirar,{passive:true});medir();contar();pintar();mirar();
window.__muneco={m,combo,golpear,centro,get S(){return S},get aire(){return aire}}; // para las pruebas
})();
