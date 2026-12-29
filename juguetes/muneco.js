/* Muñeco para pegarle: un tentetieso visto de lado. Importa dónde se le da: desde abajo sube, de lado sale despedido
   y desde arriba se estampa. Mientras no pare quieto en el suelo, el combo sigue. */
(()=>{
const pista=document.querySelector('.ring'),C=window.chinchilla,lienzo=pista.querySelector('canvas.muneco'),g=lienzo.getContext('2d'),q=s=>pista.querySelector(s);
/* Ajustes. Todo está pensado para un muñeco de 260 px de alto y se escala solo.
   FUERZA: a los lados; ELEVACION: hacia arriba; GRAVEDAD; REBOTE: 0 cae como un saco, 1 no para; GIRO: cuánto rueda;
   PAUSA: ms que se congela al pegar; TEMBLOR: px que tiembla la pantalla; VOLUMEN: de 0 a 1; MARGEN: s para seguir el combo en el suelo */
const A=window.ajustesMuneco={FUERZA:500,ELEVACION:750,GRAVEDAD:2150,REBOTE:.46,GIRO:3.5,PAUSA:60,TEMBLOR:7,VOLUMEN:.6,MARGEN:1};
/* Recetas de impacto, como las de Juice en HITWAVE. Los golpes ligeros casi no hacen nada, y por eso los fuertes pesan.
   pausa, tiembla: multiplican a PAUSA y TEMBLOR; zoom: cuánto se acerca el plano; dura: s que está en pantalla; dano: mínimo y máximo;
   formas: dibujos entre los que elige sin repetir el anterior. cruz, onda, onda2, tajo, tajo2 y nucleo son tamaños; trazos, cuántos */
const RECETAS=window.recetasMuneco={
  ligero:{pausa:0,tiembla:0,zoom:0,dura:.2,fuerza:.92,aplaste:.2,dano:[5,9],numero:.85,papeles:3,vibra:8,fondo:240,
    formas:[{cruz:.5},{tajo:.62},{trazos:4,nucleo:.09},{onda:.5},{tajo:.5,trazos:2}]},
  normal:{pausa:.9,tiembla:.6,zoom:.012,dura:.27,fuerza:1,aplaste:.3,dano:[11,17],numero:1.1,papeles:7,vibra:14,fondo:430,
    formas:[{onda:.8,trazos:5},{tajo:1,trazos:3},{cruz:.8,trazos:4},{trazos:8,nucleo:.15},{tajo:.85,tajo2:.85}]},
  fuerte:{pausa:1.9,tiembla:1.6,zoom:.04,dura:.36,fuerza:1.25,aplaste:.4,dano:[26,36],numero:1.55,papeles:12,vibra:30,fondo:700,rojo:1,
    formas:[{cruz:1.15,onda:1.15,trazos:9,nucleo:.18},{onda:1.25,onda2:.7,trazos:11,nucleo:.2},{tajo:1.6,cruz:.7,trazos:6},{tajo:1.45,tajo2:1.45,onda:.9,nucleo:.18}]},
  critico:{pausa:3.4,tiembla:2.3,zoom:.08,dura:.48,fuerza:1.45,aplaste:.46,dano:[52,68],numero:2,papeles:18,vibra:45,fondo:950,rojo:1,plano:1,
    formas:[{cruz:1.5,onda:1.4,trazos:12,nucleo:.24}]}};
const FRASES=['lnf','llnf','nlf','lnlf','lnnf']; // l ligero, n normal, f fuerte: como en el juego, cada serie acaba en un remate
const CRITICO={PROBABILIDAD:.12,DIANA:.5,DESCANSO:1.5,CANSA:.7,MINIMO:.15,OLVIDO:15}; // en cualquier golpe: PROBABILIDAD normal, DIANA si se le da en el centro rojo; DESCANSO: segundos mínimos entre uno y otro, para que no parpadee. El primer golpe de todos nunca lo es: sin nada con que compararlo pierde la gracia.
  // Cada crítico multiplica la probabilidad del siguiente por CANSA, sin bajar de MINIMO, para que no moleste a quien se queda jugando. Tras OLVIDO segundos sin pegarle, vuelve a empezar
const TINTA='#3b0f2f',CREMA='#fff8ea',ROJO='#ed263a';
let W=0,H=0,S=260,suelo=0,techo=0,izq=0,der=0,medio=0,vivo=false,antes=0,tiempo=0,parada=0,tiembla=0,destello=0,aire=false;
const m={x:0,y:0,vx:0,vy:0,a:0,w:0,e:0,ve:0,ea:0,cara:0}; // e: aplaste (muelle) en la dirección ea; cara: segundos que le dura la mueca
const combo={n:0,total:0,queda:0,mejor:0,pierde:0};try{combo.mejor=+localStorage.getItem('combo')||0}catch{}
let numeros=[],chispas=[],polvo=[],foco=null,plano=null,frase='',serie=0,ultimoCritico=-9,dados=0,vistos=0,dibujada=-1,ultimoGolpe=0,ultima={};
const az=(a,b)=>a+Math.random()*(b-a),lim=(v,a,b)=>Math.max(a,Math.min(b,v)),K=()=>S/260,RAD=()=>S*.3; // RAD: radio de la base

/* ---------- Sonido: hecho aquí mismo, sin archivos ---------- */
let ac=null,sal=null,ruido=null;
function audio(){if(C.mudo?.())return null;if(!ac){const X=window.AudioContext||window.webkitAudioContext;if(!X)return null;ac=new X();sal=ac.createDynamicsCompressor();sal.threshold.value=-12;sal.ratio.value=6;sal.connect(ac.destination);
    ruido=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  if(ac.state==='suspended')ac.resume();return ac}
function tono(f0,f1,dur,vol,tipo='sine',cuando=0){const t=ac.currentTime+cuando,o=ac.createOscillator(),v=ac.createGain();o.type=tipo;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(vol*A.VOLUMEN,t);v.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(v).connect(sal);o.start(t);o.stop(t+dur+.02)}
function soplo(f,Q,dur,vol,tipo='bandpass',f1=f){const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=ruido;s.playbackRate.value=az(.9,1.1);b.type=tipo;b.Q.value=Q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(vol*A.VOLUMEN,t);v.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(b).connect(v).connect(sal);s.start(t,az(0,.15));s.stop(t+dur+.02)}
function sonar(que,k=1){if(!audio())return;const p=az(.95,1.05)*(1+Math.min(serie,10)*.045); // sube de tono al encadenar, y el remate vuelve a empezar
  if(que==='ligero'){tono(230*p,70,.08,.55);soplo(2400*p,.8,.035,.6);soplo(620*p,1,.05,.4)}
  if(que==='golpe'){tono(190*p,46,.13+.05*k,.95*k);soplo(1900*p,.7,.05,.75*k);soplo(420*p,.9,.09,.7*k)}
  if(que==='critico'){tono(150,26,.55,1.3);soplo(3400,.4,.16,1.1);soplo(900,.5,.4,.8,'lowpass',90);tono(1250,310,.16,.2,'square');tono(620,60,.2,.4,'sawtooth',.03)}
  if(que==='bueno'){tono(240*p,38,.26,1.15);soplo(2600,.5,.09,1);soplo(500,.7,.2,.9);tono(880*p,220,.09,.22,'square')}
  if(que==='suelo'){tono(120*p,42,.14,.75*k);soplo(260,.8,.1,.5*k)}}

/* ---------- Golpe ---------- */
const centro=()=>[m.x+Math.sin(m.a)*S*.2,m.y-Math.cos(m.a)*S*.2]; // mitad del cuerpo; m.x y m.y están en la panza, que pesa más
function alcance(x,y){const s=Math.sin(-m.a),c=Math.cos(-m.a),dx=x-m.x,dy=y-m.y,lx=dx*c-dy*s,ly=dx*s+dy*c;return lx>-S*.42&&lx<S*.42&&ly>-S*.8&&ly<S*.42}
function enDiana(x,y){const s=Math.sin(-m.a),c=Math.cos(-m.a),dx=x-m.x-(aire?0:RAD()*Math.sin(m.a)*.6),dy=y-m.y;return Math.hypot(dx*c-dy*s,dx*s+dy*c)<S*.1} // el centro rojo, con un poco de margen
function golpear(x,y){const [cx,cy]=centro();
  if(!alcance(x,y))return false;
  const k=K(),nx=lim((cx-x)/(S*.3),-1,1),ny=lim((cy-y)/(S*.5),-1,1),desdeArriba=ny>.45; // ny>0: el golpe viene de arriba
  combo.n++;combo.queda=A.MARGEN;combo.pierde=0;
  if(!frase)frase=FRASES[Math.floor(az(0,FRASES.length))];let nivel={l:'ligero',n:'normal',f:'fuerte'}[frase[0]];frase=frase.slice(1);
  const ya=performance.now();if(ya-ultimoGolpe>CRITICO.OLVIDO*1000)vistos=0;ultimoGolpe=ya;
  if(dados++&&tiempo-ultimoCritico>CRITICO.DESCANSO&&Math.random()<(enDiana(x,y)?CRITICO.DIANA:CRITICO.PROBABILIDAD)*Math.max(CRITICO.MINIMO,CRITICO.CANSA**vistos)){nivel='critico';vistos++;ultimoCritico=tiempo;frase=''}
  const R=RECETAS[nivel],f=R.fuerza,quieto=C.quieto(),dano=Math.round(az(...R.dano)*(1+Math.min(combo.n,40)*.03));combo.total+=dano;serie=R.rojo?0:serie+1;
  m.vx=m.vx*.25+(nx*A.FUERZA+az(-40,40))*k*f;
  if(desdeArriba)m.vy=aire?A.ELEVACION*1.15*k*f:-A.ELEVACION*.3*k;                  // estampado
  else if(aire)m.vy=-A.ELEVACION*(.72+.28*Math.max(0,-ny))*k*f;                     // en el aire siempre lo mantiene arriba
  else m.vy=-A.ELEVACION*(.34+.72*Math.max(0,-ny))*k*f;                             // desde el suelo, depende de lo bajo que se le dé
  m.w=lim(m.w*.4+nx*A.GIRO*(y<m.y?1:-.7)*az(.8,1.15),-15,15);
  if(m.vy<-60*k)aire=true;
  m.e=-R.aplaste;m.ve=0;m.ea=Math.atan2(desdeArriba?1:ny||-.2,nx);m.cara=.38;
  parada=quieto?0:A.PAUSA*R.pausa/1000;tiembla=quieto?0:Math.max(tiembla,A.TEMBLOR*R.tiembla);destello=quieto?0:.05;
  let i=Math.floor(az(0,R.formas.length));if(R.formas.length>1&&i===ultima[nivel])i=(i+1)%R.formas.length;ultima[nivel]=i;
  const F0=R.formas[i],n=F0.trazos||0,va=Math.atan2(m.vy,m.vx),lado=Math.random()<.5?1:-1,[c1,c2]=R.rojo?['#fff',Math.random()<.5?'#ff8a3d':ROJO]:Math.random()<.7?[CREMA,ROJO]:[ROJO,CREMA]; // va: hacia dónde sale el muñeco
  chispas.push({...F0,x,y,t:0,d:R.dura*az(.9,1.12),va,g:va+az(-.5,.5),lado,rojo:R.rojo,zoom:quieto?0:R.zoom,luna:R.rojo?(Math.random()<.6?ROJO:'#fff'):CREMA,filo:R.rojo?'#fff':c1,
    trazos:Array.from({length:n},(_,j)=>({a:va+(j<n*.65?az(-.75,.75):az(.9,5.4)),l:az(.2,.5)*(j<n*.65?1.2:.7)*(R.rojo?1.05:n<5?.75:.95),w:az(.013,.03)*(R.rojo?1.35:1),v:az(.55,1.05),c:j%3?c1:c2}))});
  if(R.plano&&!quieto){plano={t:0,x,y,g:az(0,7)};if(W>H)foco={x,y,t:-.12,g:az(0,7)}} // en móvil las líneas pisarían el texto
  for(let i=0;i<R.papeles;i++){const a=Math.atan2(-ny,-nx)+az(-1.2,1.2),v=az(200,640)*k*(R.rojo?1.25:1);polvo.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120*k,t:0,d:az(.25,.5),l:az(.03,.07)*S,g:az(0,7),vg:az(-14,14),c:Math.random()<.5?ROJO:CREMA})}
  numeros.push({n:dano,x:x+az(-.12,.12)*S,y:y-S*.12,vx:az(-90,90)*k+nx*90*k,vy:-az(330,470)*k,t:0,r:az(-.2,.2),z:R.numero*(1+Math.min(combo.n,30)*.006),gordo:R.rojo});if(numeros.length>14)numeros.shift();
  const caja=pista.getBoundingClientRect();C.sacudir(x+caja.left,y+caja.top,R.fondo);sonar({ligero:'ligero',normal:'golpe',fuerte:'bueno',critico:'critico'}[nivel],1);if(navigator.vibrate&&!quieto)try{navigator.vibrate(R.vibra)}catch{}
  contar(true);pista.classList.add('tocado');return true}
const num=q('.combo b'),cuanto=q('.combo .dano b'),mejor=q('.combo .mejor b'),barra=q('.combo i');
function contar(nuevo){num.textContent=combo.n;cuanto.textContent=combo.total;mejor.textContent=Math.max(combo.mejor,combo.n);q('.combo').classList.toggle('hay',combo.n>0||combo.mejor>0);q('.combo').classList.toggle('activo',combo.n>0);
  if(nuevo&&!C.quieto()){num.style.animation='none';num.offsetWidth;num.style.animation=''}}
function perder(){if(combo.n>combo.mejor){combo.mejor=combo.n;try{localStorage.setItem('combo',combo.mejor)}catch{}}combo.n=combo.total=0;frase='';serie=0;contar()}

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
  const b=S*.3;if(m.x<izq+b&&m.vx<0||m.x>der-b&&m.vx>0){const v=Math.abs(m.vx)/k;m.x=lim(m.x,izq+b,der-b);m.vx*=-.62;m.w*=-.6;if(v>260){m.e=-.2;m.ve=0;m.ea=0;if(!C.quieto())tiembla=Math.max(tiembla,A.TEMBLOR*.5);choque(v);sonar('suelo',.6);if(aire)m.vy-=120*k}}
  if(!aire&&!combo.n){const c=medio;if(Math.abs(m.x-c)>S*.1&&Math.abs(m.vx)<50*k)m.vx+=(c-m.x)*2.2*h} // cuando nadie le pega, vuelve al centro poco a poco
  if(combo.n){if(!aire)combo.queda-=h;else combo.queda=A.MARGEN;barra.style.transform=`scaleX(${Math.max(0,combo.queda/A.MARGEN)})`;if(combo.queda<=0)perder()}}
function tierra(v){const n=Math.round(lim(v/160,3,9));for(let i=0;i<n;i++){const s=i%2?1:-1;polvo.push({x:m.x+s*S*.15,y:suelo,vx:s*az(60,320)*K(),vy:-az(20,190)*K(),t:0,d:az(.25,.45),l:az(.03,.06)*S,g:az(0,7),vg:az(-9,9),c:'#e3bf17'})}}

function choque(v){const d=m.vx>0?1:-1,x=d>0?izq:der;for(let i=0;i<5;i++)polvo.push({x,y:m.y+az(-.3,.3)*S,vx:d*az(120,420)*K(),vy:az(-260,60)*K(),t:0,d:az(.25,.45),l:az(.03,.06)*S,g:az(0,7),vg:az(-9,9),c:'#e3bf17'});
  chispas.push({onda:Math.min(.7,v/1100),x,y:m.y,t:0,d:.26,va:d>0?0:Math.PI,g:az(0,7),lado:1,zoom:0,luna:CREMA,filo:CREMA,trazos:[]})} // contra la pared

/* ---------- Dibujo: papel recortado, tres versiones para que tiemble como las letras ---------- */
const ru=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)-.5};
const PERFIL=[[0,.3],[.17,.27],[.29,.13],[.305,-.04],[.255,-.2],[.19,-.32],[.165,-.41],[.195,-.5],[.2,-.6],[.15,-.7],[.07,-.745]];
const contorno=PERFIL.concat(PERFIL.slice(1).reverse().map(([x,y])=>[-x,y]));
const tres=(pts,j,s)=>[0,1,2].map(f=>pts.map(([x,y],i)=>[x+ru(i+s,f+1)*j,y+ru(i+s+40,f+1)*j]));
const F={cuerpo:tres(contorno,.013,1),panza:tres([[0,.17],[.1,.14],[.165,.04],[.16,-.07],[.1,-.16],[0,-.185],[-.1,-.165],[-.16,-.07],[-.165,.04],[-.1,.14]],.014,2),diana:tres([[0,.075],[.07,.045],[.085,-.02],[.04,-.085],[-.035,-.085],[-.085,-.025],[-.065,.05]],.012,3)};
const curva=(p,e=1,dx=0,dy=0)=>{g.beginPath();const n=p.length,M=(a,b)=>[(a[0]+b[0])/2*S*e+dx,(a[1]+b[1])/2*S*e+dy];g.moveTo(...M(p[n-1],p[0]));for(let i=0;i<n;i++)g.quadraticCurveTo(p[i][0]*S*e+dx,p[i][1]*S*e+dy,...M(p[i],p[(i+1)%n]));g.closePath()};
const poli=(...p)=>{g.beginPath();p.forEach(([x,y])=>g.lineTo(x*S,y*S));g.closePath()};
function muneco(foto,blanco){
  curva(F.cuerpo[foto]);g.fillStyle=blanco||'#ff5a6e';g.fill();if(blanco)return;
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
/* ---------- Impacto: detrás del muñeco, las ondas; delante, destello en cruz, tajos y estelas, según la forma que toque ---------- */
const sale=(k,n=4)=>1-Math.pow(1-lim(k,0,1),n); // arranca de golpe y frena
function hoja(x,y,a,l,w,col){const c=Math.cos(a),s=Math.sin(a),P=(u,v)=>[x+c*u-s*v,y+s*u+c*v];g.beginPath();g.moveTo(...P(-l,0));g.quadraticCurveTo(...P(-l*.12,-w*.25),...P(0,-w));g.quadraticCurveTo(...P(l*.12,-w*.25),...P(l,0));g.quadraticCurveTo(...P(l*.12,w*.25),...P(0,w));g.quadraticCurveTo(...P(-l*.12,w*.25),...P(-l,0));g.closePath();g.fillStyle=col;g.fill()}
function ondas(c){if(c.onda)onda(c,c.onda*S,c.t/c.d*1.2,c.luna);if(c.onda2)onda(c,c.onda2*S,c.t/c.d*1.35-.12,c.luna===ROJO?'#fff':ROJO)}
function onda(c,r,k,color){if(k<=0||k>=1)return;const R=r*(.2+.42*sale(k,4)),gr=R*(c.rojo?.85:.7)*Math.pow(1-k,1.3); // media luna: gorda hacia donde sale, nada por detrás
  const luna=(o,col)=>{const e=R+o,h=gr+o*2,ri=e-h/2,dx=Math.cos(c.va)*h/2,dy=Math.sin(c.va)*h/2,N=20;g.beginPath();for(const [q,cx,cy,z] of[[e,c.x,c.y,0],[ri,c.x-dx,c.y-dy,50]]){for(let i=0;i<N;i++){const w=i/N*Math.PI*2,l=q*(1+ru(i+z,c.g)*.035);g[i?'lineTo':'moveTo'](cx+Math.cos(w)*l,cy+Math.sin(w)*l)}g.closePath()}g.fillStyle=col;g.fill('evenodd')};
  luna(S*.02,TINTA);luna(0,color)}
function estela(x,y,a,l,w,col){g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(l*.2,-w,l-w,-w);g.arc(l-w,0,w,-Math.PI/2,Math.PI/2);g.quadraticCurveTo(l*.2,w,-l,0);g.closePath();g.fillStyle=col;g.fill();g.restore()} // redonda por delante y afilada por detrás
function tajo(c,l,a,lado,k){if(k<=0||k>=1)return;const cab=-1+2*sale(k*2.6,3),col=-1+2*Math.pow(lim((k-.22)/.78,0,1),1.7),w=l*.17*(1-k*.55),b=l*.42*lado,N=16;if(cab-col<.05)return; // corte curvo: la punta barre y la cola la sigue
  const co=Math.cos(a),si=Math.sin(a),trozo=(o,color)=>{const A=[],B=[];for(let i=0;i<=N;i++){const q=i/N,u=(col+(cab-col)*q)*(1+o/l*1.6),h=w*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(q,1.5))),.8)*.5+(i&&i<N?o:0),y=b*(.55-u*u);for(const [L,z] of[[A,-h],[B,h]])L.push([c.x+co*u*l-si*(y+z),c.y+si*u*l+co*(y+z)])}g.beginPath();[...A,...B.reverse()].forEach(p=>g.lineTo(...p));g.closePath();g.fillStyle=color;g.fill()};
  trozo(S*.018,TINTA);trozo(0,c.filo)}
function impacto(c){const k=c.t/c.d,r=S*(c.rojo?1.25:c.trazos.length<5?.72:1);
  for(const z of c.trazos){const q0=sale(k*z.v*1.25,3),d0=r*(.14+.72*q0),l=r*z.l*(1-Math.pow(k,1.6)),w=S*z.w*(1-k*k);if(l<2)continue;const x=c.x+Math.cos(z.a)*(d0+l/2),y=c.y+Math.sin(z.a)*(d0+l/2);estela(x,y,z.a,l/2+S*.014,w+S*.014,TINTA);estela(x,y,z.a,l/2,w,z.c)}
  if(c.tajo)tajo(c,c.tajo*S*.62,c.g,c.lado,k*1.1);if(c.tajo2)tajo(c,c.tajo2*S*.62,c.g+1.5,-c.lado,k*1.2-.16);
  if(c.cruz){const kk=lim(k*1.35,0,1),l=S*c.cruz*(.3+.72*sale(kk,5)),w=S*(.05+.075*c.cruz)*Math.pow(1-kk,1.7);
    if(w>.6){const cruz=(e,col)=>{hoja(c.x,c.y,c.g,l+e*2.5,w+e,col);hoja(c.x,c.y,c.g+1.35*c.lado,l*.5+e*2.5,w*.85+e,col)};cruz(S*.022,TINTA);cruz(0,c.rojo?'#fff':CREMA)}}
  const n=S*(c.nucleo||(c.cruz||0)*.12)*Math.pow(1-lim(k*2.4,0,1),.7);if(n>1){g.beginPath();g.arc(c.x,c.y,n,0,7);g.fillStyle='#fff';g.fill()}}
function lineas(o,k,col,n=30,cerca=.95,gordas=1){const D=Math.hypot(W,H);g.fillStyle=col;for(let i=0;i<n;i++){const a=o.g+(i+ru(i,3)*.7)/n*Math.PI*2,h=(.008+(ru(i,5)+.5)*.03)*gordas*(1-k*.8),d=S*(cerca+(ru(i,9)+.5)*.6+k*1.2);g.beginPath();g.moveTo(o.x+Math.cos(a)*d,o.y+Math.sin(a)*d);g.lineTo(o.x+Math.cos(a-h)*D,o.y+Math.sin(a-h)*D);g.lineTo(o.x+Math.cos(a+h)*D,o.y+Math.sin(a+h)*D);g.fill()}} // líneas de velocidad
/* Impact frame del crítico: unos fotogramas en negativo, como en HITWAVE. Primero silueta clara sobre tinta y luego al revés */
const PLANO=[.075,.13];
function marco(){g.beginPath();if(W>H)g.rect(-W,-H,3*W,3*H);else{g.moveTo(-W,suelo-S*1.42);g.lineTo(2*W,suelo-S*1.62);g.lineTo(2*W,2*H);g.lineTo(-W,2*H)}g.closePath()} // en móvil, un corte en diagonal para no tapar el texto
function pintar(){g.clearRect(0,0,W,H);g.save();if(tiembla>.2)g.translate(az(-1,1)*tiembla,az(-1,1)*tiembla);
  const u=C.quieto()?null:chispas[chispas.length-1];if(u){const z=1+u.zoom*Math.pow(1-u.t/u.d,3);g.translate(u.x,u.y);g.scale(z,z);g.translate(-u.x,-u.y)} // el plano se acerca un instante
  const neg=plano?(plano.t<PLANO[0]?1:2):0;if(neg){g.save();marco();g.clip();g.fillStyle=neg===1?TINTA:CREMA;g.fillRect(-W,-H,3*W,3*H);lineas(plano,0,neg===1?CREMA:TINTA,36,.6,1.7);g.restore()}
  else if(foco&&foco.t>0)lineas(foco,foco.t/.2,TINTA);
  const alto=Math.max(0,suelo-RAD()-m.y),z=1/(1+alto/(S*1.6));g.fillStyle=neg?'transparent':'#d9b60f';g.beginPath();g.ellipse(m.x+S*.04,suelo+S*.012,S*.31*z,S*.06*z,0,0,7);g.fill();
  const foto=C.quieto()?0:Math.floor(tiempo*5)%3,px=m.x+(aire?0:RAD()*Math.sin(m.a)*.6);
  if(!neg)for(const c of chispas)ondas(c);
  g.save();g.translate(px,m.y);
  // el aplaste se aplica en la dirección del golpe y luego el giro del cuerpo
  const e=1+m.e,o=1-m.e*.7;g.rotate(m.ea);g.scale(e,o);g.rotate(-m.ea);g.rotate(m.a);if(!aire&&m.e){g.translate(0,0)}muneco(foto,neg===1?CREMA:neg===2?TINTA:destello>0?CREMA:0);g.restore();
  for(const p of polvo){const k=1-p.t/p.d;g.save();g.translate(p.x,p.y);g.rotate(p.g);g.fillStyle=p.c;const l=p.l*k;g.beginPath();g.moveTo(-l,-l*.7);g.lineTo(l*.9,-l);g.lineTo(l,l*.8);g.lineTo(-l*.8,l);g.fill();g.restore()}
  if(neg){hoja(plano.x,plano.y,plano.g,S*1.5,S*.1,ROJO);hoja(plano.x,plano.y,plano.g+1.4,S*.7,S*.08,ROJO)}else for(const c of chispas)impacto(c);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  if(!neg)for(const n of numeros){const k=n.t/.85,pop=n.t<.09?1.7-n.t/.09*.7:k>.7?Math.max(.01,1-(k-.7)/.3):1,z=Math.max(20,S*.15)*n.z*pop;g.save();g.translate(n.x,n.y);g.rotate(n.r);g.font=`800 ${z}px Gabarito,sans-serif`;g.lineWidth=z*.24;g.strokeStyle=TINTA;g.strokeText(n.n,0,0);g.fillStyle=n.gordo?'#ff5a6e':CREMA;g.fillText(n.n,0,0);g.restore()}
  g.restore()}
function ciclo(t){if(!vivo)return;let h=Math.max(0,Math.min(.034,(t-antes)/1000));antes=t;tiempo+=h;destello=Math.max(0,destello-h);tiembla*=Math.exp(-13*h);
  if(plano&&(plano.t+=h)>PLANO[1])plano=null;if(!plano)for(const c of chispas)c.t+=h;chispas=chispas.filter(c=>c.t<c.d);if(foco&&(foco.t+=h)>.2)foco=null;
  let hm=h;if(parada>0){const u=Math.min(parada,h);parada-=u;hm=h-u}
  for(let i=0;i<4;i++)paso(hm/4);
  for(const p of polvo){p.t+=hm;p.vy+=900*K()*hm;p.x+=p.vx*hm;p.y+=p.vy*hm;p.g+=p.vg*hm}polvo=polvo.filter(p=>p.t<p.d);
  if(!plano)for(const n of numeros){n.t+=h;n.vy+=900*K()*h;n.x+=n.vx*h;n.y+=n.vy*h}numeros=numeros.filter(n=>n.t<.85);
  const mueve=aire||combo.n||chispas.length||polvo.length||numeros.length||foco||plano||tiembla>.2||m.cara>0||Math.abs(m.w)>.003||Math.abs(m.e)>.001||Math.abs(m.vx)>1,foto=C.quieto()?0:Math.floor(tiempo*5)%3;
  if(mueve||foto!==dibujada){pintar();dibujada=mueve?-1:foto} // en reposo solo se dibuja cuando toca cambiar de papel, 5 veces por segundo
  requestAnimationFrame(ciclo)}
function medir(){const d=Math.min(devicePixelRatio||1,2),w=pista.clientWidth,h=pista.clientHeight;if(!w)return;dibujada=-1;const antesW=W;W=w;H=h;lienzo.width=W*d;lienzo.height=H*d;g.setTransform(d,0,0,d,0,0);
  const alto=W<H;S=Math.min(H*(alto?.35:.46),W*(alto?.62:.3));suelo=H*(alto?.89:.82);techo=alto?S*.45:0;izq=0;der=W;medio=W*(alto?.5:.73); // en ancho, el texto va a la izquierda y el muñeco a la derecha
 
  if(!antesW){m.x=medio;m.y=suelo-RAD()}else{m.x*=W/antesW;if(!aire)m.y=suelo-RAD()}}
pista.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('button,a,.panel'))return;const b=pista.getBoundingClientRect();if(golpear(e.clientX-b.left,e.clientY-b.top)&&e.pointerType==='mouse')e.preventDefault()});
pista.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const b=pista.getBoundingClientRect();pista.style.cursor=alcance(e.clientX-b.left,e.clientY-b.top)?'pointer':''});
let turno=0;q('.pegar').addEventListener('click',()=>{const [x,y]=centro();turno++;golpear(x+(turno%2?-1:1)*S*.12,y+S*.24)}); // con teclado o lector de pantalla
function mirar(){const si=C.enVista(pista);if(si&&!vivo){vivo=true;medir();antes=performance.now();requestAnimationFrame(ciclo)}else if(!si&&vivo){vivo=false;perder()}}
addEventListener('resize',()=>{medir();if(!vivo)pintar()});addEventListener('seccion',mirar);pista.closest('.rollo').addEventListener('scroll',mirar,{passive:true});medir();contar();pintar();mirar();
window.__muneco={m,combo,frase:f=>{frase=f},forma:(n,i)=>{ultima[n]=i},critico:v=>{CRITICO.PROBABILIDAD=CRITICO.DIANA=v;vistos=0;ultimoCritico=-9},enDiana,golpear,centro,get S(){return S},get aire(){return aire}}; // para las pruebas
})();
