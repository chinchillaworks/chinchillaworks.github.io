/* Dev diary. Las entradas son carpetas de diary/: un entry.md con los datos, una línea --- y el texto, y al lado sus fotos.
   Aquí se leen y se pintan en dos sitios: el cuaderno de HITWAVE (solo las últimas) y la página del diario (el índice y cada entrada) */
(()=>{
const C=window.chinchilla,raiz=document.documentElement,L=JSON.parse(document.getElementById('entradas').textContent),WEB=raiz.dataset.modo==='rutas',BASE=WEB||location.pathname.startsWith('/experimental')?'/':'';
const ULTIMAS=4,DURA=560,PASO=70,COLORES=['#ff9fb0','#ffd23f','#7bc6dd','#8fdc9f','#cdb9f5','#ffb52e','#ffa9c9','#a9e0d2']; // ULTIMAS: hojas del cuaderno; DURA: ms por hoja, igual que en el CSS; PASO: lo que espera cada una cuando se pasan varias
L.forEach((e,i)=>e.col=COLORES[(L.length-1-i)%COLORES.length]); // se cuenta desde la más vieja: el color de una entrada no cambia al añadir otras
const NS='http://www.w3.org/2000/svg',T='#3b0f2f';
/* Dibujos a boli con el color un poco corrido, en un marco de 300x120: [relleno o null, trazo]. Se usan de portada cuando no hay foto */
const D={
 barra:[['#fff8ea','M18 38L280 34L282 82L20 86Z'],['#ffd23f','M22 42L104 40L105 80L24 82Z'],['#ffb52e','M110 40L192 38L193 79L111 80Z'],['#ff6f86','M198 38L236 38L237 78L199 79Z'],[null,'M15 35L277 31L279 79L17 83ZM104 34L105 81M192 33L193 80M236 18L236 6M228 13L236 5L244 13M236 96L237 110M229 102L237 111L245 102']],
 banderines:[['#ff6f86','M22 26L70 36L43 84Z'],['#ffd23f','M80 39L128 44L102 94Z'],['#7bc6dd','M139 45L188 43L165 95Z'],['#8fdc9f','M198 42L245 34L228 84Z'],[null,'M8 18C70 48 210 54 292 16M20 24L42 80L69 34M78 37L101 90L127 42M137 43L164 91L187 41M196 40L227 80L244 32']],
 balon:[['#ffb52e','M150 14C184 14 204 36 203 63C202 92 180 109 150 108C119 107 98 90 98 62C98 34 118 14 150 14Z'],['#ffe9a8','M247 10C229 16 223 38 238 50C247 57 262 55 268 46C248 48 238 28 247 10Z'],[null,'M147 11C181 10 201 33 200 60C199 89 177 106 147 105C116 104 95 87 95 59C95 31 115 12 147 11ZM96 58C130 52 166 53 200 60M147 11C142 40 142 76 147 105M113 24C130 42 131 78 114 95M182 24C166 42 165 78 181 95M244 7C226 13 220 35 235 47C244 54 259 52 265 43C245 45 235 25 244 7ZM40 30L46 36M34 76L41 72M58 98L62 91']],
 estrella:[['#ffd23f','M150 8L165 38L196 20L190 52L228 54L198 72L216 100L180 90L170 116L150 94L128 116L120 90L82 100L102 72L72 54L110 52L104 20L135 38Z'],['#ff5a6e','M150 40L158 56L176 54L164 67L172 84L154 77L142 90L140 72L124 66L141 59Z'],[null,'M146 5L161 35L192 17L186 49L224 51L194 69L212 97L176 87L166 113L146 91L124 113L116 87L78 97L98 69L68 51L106 49L100 17L131 35ZM18 40L50 48M12 66L46 66M20 92L50 84M282 40L250 48M288 66L254 66M280 92L250 84']],
 muneco:[['#ff5a6e','M152 14C168 14 174 26 170 40C168 50 188 66 188 88C188 104 172 112 152 112C132 112 116 104 116 88C116 66 136 50 134 40C130 26 136 14 152 14Z'],['#fff8ea','M153 66C164 66 170 74 169 83C168 92 161 97 152 97C143 97 136 91 136 82C136 73 142 66 153 66Z'],['#ed263a','M153 76C158 76 161 79 160 83C159 87 156 89 152 88C148 88 146 85 146 82C146 78 149 76 153 76Z'],[null,'M149 11C165 11 171 23 167 37C165 47 185 63 185 85C185 101 169 109 149 109C129 109 113 101 113 85C113 63 133 47 131 37C127 23 133 11 149 11ZM142 23L142 30M156 23L156 30M144 38L154 37M96 40C86 56 86 72 94 86M82 48C76 60 76 70 80 80M204 40C214 56 214 72 206 86M218 48C224 60 224 70 220 80']],
 azoteas:[['#cdb9f5','M14 62L98 58L100 114L16 114Z'],['#7bc6dd','M206 46L286 50L288 114L208 114Z'],['#ff6f86','M150 14C158 14 162 20 161 26C160 33 154 36 149 35C142 34 139 29 140 23C141 17 145 14 150 14Z'],[null,'M11 59L95 55L97 112L13 112ZM203 43L283 47L285 112L205 112ZM28 74L40 73L41 86L29 86ZM60 72L72 71L73 84L61 85ZM222 62L234 62L234 75L222 75ZM254 63L266 64L266 77L254 76ZM147 11C155 11 159 17 158 23C157 30 151 33 146 32C139 31 136 26 137 20C138 14 142 11 147 11ZM100 48C112 34 122 28 132 25M164 25C178 27 190 34 199 44M120 66L114 80M146 58L140 72M172 66L166 80M132 88L126 102M160 90L154 104M184 84L178 98']],
 bocadillos:[['#7bc6dd','M28 18L166 12C174 12 178 17 178 25L180 62C180 70 176 74 168 74L78 78L54 98L57 79L32 80C24 80 20 76 20 68L18 30C18 22 21 18 28 18Z'],['#ffd23f','M176 50L272 46C280 46 284 50 284 58L286 88C286 95 282 99 275 99L262 100L266 116L240 101L178 103C170 103 166 99 166 92L165 62C165 54 168 50 176 50Z'],[null,'M25 15L163 9C171 9 175 14 175 22L176 42M162 71L75 75L51 95L54 76L29 77C21 77 17 73 17 65L15 27C15 19 18 15 25 15M173 47L269 43C277 43 281 47 281 55L283 85C283 92 279 96 272 96L259 97L263 113L237 98L175 100C167 100 163 96 163 89L162 59C162 51 165 47 173 47ZM40 34L150 29M41 53L118 50M186 65L262 62M187 81L232 79']],
 arbol:[['#ffd23f','M150 6L170 24L152 44L132 26Z'],['#ff6f86','M62 50L82 68L64 88L44 70Z'],['#7bc6dd','M151 58L171 76L153 96L133 78Z'],['#8fdc9f','M240 50L260 68L242 88L222 70Z'],[null,'M147 3L167 21L149 41L129 23ZM59 47L79 65L61 85L41 67ZM148 55L168 73L150 93L130 75ZM237 47L257 65L239 85L219 67ZM129 24C100 26 68 30 60 46M149 41L148 55M167 22C198 24 230 28 237 46M61 85C60 94 52 102 40 108M62 86C66 96 74 104 84 108M239 85C238 94 230 102 220 108M240 86C245 96 252 104 264 108M150 93L151 112']],
 vacia:[['#ffe9a8','M78 46L222 42L214 110L88 112Z'],['#ffb52e','M78 46L56 26L128 22L150 44Z'],['#ffb52e','M222 42L246 22L176 20L150 44Z'],[null,'M75 43L219 39L211 107L85 109ZM75 43L53 23L125 19L147 41ZM219 39L243 19L173 17L147 41M128 74L142 88M142 74L128 88M160 73L174 87M174 73L160 87M148 6L148 -4M176 4L182 -4M120 4L114 -4']],
 tienda:[['#fff8ea','M74 50L230 48L228 112L76 113Z'],['#ff6f86','M66 18L238 14L250 50L56 52Z'],['#ffe9a8','M100 15L126 14L124 51L92 52Z'],['#ffe9a8','M154 14L180 14L186 50L154 51Z'],['#ffe9a8','M208 14L236 13L248 50L216 50Z'],['#7bc6dd','M90 68L150 66L150 96L91 97Z'],['#ffd23f','M176 64L212 63L213 112L177 112Z'],[null,'M63 15L235 11L247 47C240 58 226 58 218 48C210 58 194 58 186 48C178 58 162 58 154 48C146 59 130 59 122 49C114 59 98 59 90 49C82 59 62 60 53 49ZM97 12L90 49M124 11L122 49M152 11L154 48M179 11L186 48M206 11L218 48M71 60L73 110L226 109L227 58M87 65L147 63L147 93L88 94ZM173 109L173 61L209 60L210 109M200 84L202 85']],
 reloj:[['#fff8ea','M150 12C178 11 200 32 200 60C200 88 178 110 150 110C122 110 100 88 100 60C100 32 122 12 150 12Z'],['#ff6f86','M150 60L150 20C172 20 190 38 191 60C191 82 172 100 150 100Z'],[null,'M147 9C175 8 197 29 197 57C197 85 175 107 147 107C119 107 97 85 97 57C97 29 119 9 147 9ZM147 24L147 57L147 92M147 15L147 19M189 57L185 57M147 101L147 97M105 57L109 57M58 34L78 40M50 60L72 60M58 88L78 80M242 32L220 40M248 58L224 58M240 86L220 80']],
 cafe:[['#7bc6dd','M100 44L190 42L184 104C182 110 178 112 172 112L118 112C111 112 108 109 107 103Z'],['#8a4b2a','M106 48L184 46L183 56L108 58Z'],[null,'M97 41L187 39L181 101C179 107 175 109 169 109L115 109C108 109 105 106 104 100ZM186 52C208 48 214 60 208 74C204 84 194 88 183 87M103 54L186 52M122 28C116 20 128 14 122 4M144 28C138 20 150 14 144 4M166 28C160 20 172 14 166 4']],
 birrete:[['#cdb9f5','M150 18L250 48L152 80L52 50Z'],['#a98be6','M96 66L98 94C120 110 184 110 206 92L206 64L152 80Z'],['#ffd23f','M232 86L246 86L250 112L229 113Z'],[null,'M147 15L247 45L149 77L49 47ZM93 62L95 91C117 107 181 107 203 89L203 60M147 46L236 60L237 84M229 84L244 84L248 110L226 111ZM236 92L236 106']],
 descarga:[['#ff6f86','M128 10L174 8L174 48L202 48L152 88L100 50L128 49Z'],['#fff8ea','M84 78L100 78L102 98L200 97L202 76L218 76L217 112L85 113Z'],[null,'M125 7L171 5L171 45L199 45L149 85L97 47L125 46ZM81 75L97 75L99 95L197 94L199 73L215 73L214 109L82 110ZM60 30L74 36M56 54L70 54M242 30L228 36M246 54L230 54']],
 olas:[['#7bc6dd','M10 96C22 82 34 82 44 96C56 78 70 78 82 94C94 72 112 72 124 92C138 66 158 66 170 90C186 58 208 58 220 88C238 50 262 48 290 86L290 114L10 114Z'],[null,'M8 93C20 79 32 79 42 93C54 75 68 75 80 91C92 69 110 69 122 89C136 63 156 63 168 87C184 55 206 55 218 85C236 47 260 45 288 83M244 62C256 58 266 62 268 72M194 68C202 64 210 68 211 76M146 74C152 71 158 74 159 80M24 108L52 108M92 107L132 107M172 106L224 106M250 108L280 108']]};
const nodo=(q,clase,texto)=>{const e=document.createElement(q);if(clase)e.className=clase;if(texto!==undefined)e.textContent=texto;return e};
function dibujo(k){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 300 120');s.setAttribute('class','garabato');s.setAttribute('aria-hidden','true');for(const [c,d] of D[k]){const p=document.createElementNS(NS,'path');p.setAttribute('d',d);if(c)p.setAttribute('fill',c);else{p.setAttribute('fill','none');p.setAttribute('stroke',T);p.setAttribute('stroke-width','3.6');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round')}s.append(p)}return s}
const donde=(e,f)=>/^https?:/.test(f)?f:BASE+(f.includes('/')?f:'diary/'+e.id+'/'+f); // un nombre suelto es un archivo de la carpeta de la entrada
const imagen=(e,f,alt='')=>{const i=nodo('img');i.src=donde(e,f);i.alt=alt;i.loading='lazy';i.draggable=false;return i};
const portada=(e,clase)=>{const c=nodo('div',clase);if(D[e.portada])c.append(dibujo(e.portada));else if(e.portada)c.append(imagen(e,e.portada));return c};
const quieta=c=>{const i=c.querySelector('img');if(i){i.loading='eager';i.decoding='sync'}return c}; // en el cuaderno, la foto lista antes de que se vea la hoja
const dia=(f,o={month:'long',day:'numeric',year:'numeric'})=>new Date(f+'T12:00').toLocaleDateString('en-US',o);
function sello(e,clase){const c=nodo('p',clase);c.style.setProperty('--col',e.col);if(e.version)c.append(nodo('b','',e.version));const t=nodo('time','',dia(e.fecha));t.dateTime=e.fecha;c.append(t);if(e.borrador)c.append(nodo('em','borrador','Draft'));return c}
function enlace(e,clase){const a=nodo('a',clase);a.href=WEB?`/diary/${e.id}/`:`#diary/${e.id}`;a.dataset.diario='diary/'+e.id;return a}
document.addEventListener('click',e=>{const a=e.target.closest?.('a[data-diario]');if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();C.ir(a.dataset.diario)});

/* ---------- Cuaderno: se pasa pulsando la hoja, deslizando de lado con el dedo o con las pestañas ---------- */
const libreta=document.querySelector('.cuaderno'),taco=libreta.querySelector('.taco'),guias=libreta.querySelector('.guias'),U=L.slice(0,ULTIMAS);let n=0;
const hojas=U.map((h,i)=>{const a=nodo('article','folio'),caras=[nodo('div','cara-f'),nodo('div','dorso-f')],cara=nodo('div','papel-f'),b=enlace(h,'leer');a.style.zIndex=U.length-i;a.setAttribute('aria-label',h.titulo);b.dataset.t='hitwave.diario.leer';b.textContent=C.textos?.hitwave?.diario?.leer||'Read it';b.setAttribute('aria-description',h.titulo);b.addEventListener('click',e=>e.preventDefault());
  a.style.setProperty('--col',h.col);cara.append(sello(h,'cab-f'),nodo('h3','',h.titulo),quieta(portada(h,'estampa')),nodo('p','resumen',h.resumen),b);const marca=k=>{const m=nodo('span','marca-f'+k);m.style.setProperty('--i',i);m.ariaHidden='true';m.append(nodo('i','',h.version||'\u2605'));return m};
  caras[0].append(cara);caras[1].append(nodo('div','papel-f'));a.append(...caras,marca(''),marca(' rev'));return a});
taco.replaceChildren(...hojas);
guias.replaceChildren(...U.map((h,i)=>{const b=nodo('button','guia');b.type='button';b.style.setProperty('--col',h.col);b.append(nodo('span','',h.version||'\u2605'));b.setAttribute('aria-label',h.titulo);b.addEventListener('click',()=>ir(i));return b}));
/* Si alguna hoja trae mucho texto, la letra se encoge en todas por igual hasta que cabe */
function encajar(){let k=1;const pon=()=>taco.style.setProperty('--k',k.toFixed(2));pon();while(k>.6&&hojas.some(a=>{const c=a.firstChild.firstChild;return c.scrollHeight>c.clientHeight+1})){k-=.03;pon()}}
function poner(desde){hojas.forEach((a,i)=>{const pasada=i<n,cambia=pasada!==a.classList.contains('pasada'),turno=Math.max(0,n>desde?i-desde:desde-1-i);a.style.setProperty('--esp',cambia?turno*PASO+'ms':'0ms');a.classList.toggle('pasada',pasada);a.inert=i!==n;a.ariaHidden=i===n?'false':'true';
    const g=guias.children[i];g.style.setProperty('--esp',cambia?turno*PASO+'ms':'0ms');g.classList.toggle('tras',pasada);if(cambia||pasada)g.classList.toggle('vuelve',!pasada)});
  [...guias.children].forEach((b,i)=>i===n?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
function ir(i){i=(i+hojas.length)%hojas.length;if(i===n)return;const de=n;n=i;poner(de);libreta.classList.add('tocada');const c=Math.min(4,Math.abs(i-de));for(let j=0;j<c;j++)C.suena?.('desplegar',{vol:.7-.1*j,tono:(i>de?1:.92)+j*.04,en:j*PASO/1000})}
taco.addEventListener('click',e=>{if(!e.target.closest('a'))ir(n+1)}); // en la última, vuelve a la primera
guias.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();ir(n+d);guias.children[n].focus({preventScroll:true})});
let dedo=null;taco.addEventListener('touchstart',e=>{dedo=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
taco.addEventListener('touchend',e=>{if(!dedo)return;const q=e.changedTouches[0],x=q.clientX-dedo.x,y=q.clientY-dedo.y;dedo=null;if(Math.abs(x)<36||Math.abs(x)<Math.abs(y)*1.3)return;const m=n-Math.sign(x);if(m>=0&&m<hojas.length)ir(m)},{passive:true});
encajar();poner(0);document.fonts?.ready.then(encajar);
C.alSalir(libreta,()=>{if(n&&!C.enVista(libreta)){n=0;libreta.classList.add('sin');poner(0);libreta.offsetWidth;libreta.classList.remove('sin')}}); // al volver, la más nueva encima

/* ---------- De entry.md a la página. Una línea en blanco separa párrafos ----------
   ## título     - lista     > nota a mano (>sandra para su letra)     **negrita**  *cursiva*  [texto](enlace)
   ![pie](foto.jpg)  foto o vídeo .mp4; varias en la misma línea salen una al lado de otra     un enlace de YouTube solo en su línea: el vídeo
   antes-despues: ![Before](a.jpg) ![After](b.jpg)     ::: Título  ...  :::  desplegable */
function letra(p,t){for(const m of t.matchAll(/\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)|([^*[]+|[*[])/g)){if(m[1])p.append(nodo('strong','',m[1]));else if(m[2])p.append(nodo('em','',m[2]));else if(m[3]){const a=nodo('a','',m[3]);if(/^(https?:|mailto:|\/)/.test(m[4]))a.href=m[4];if(/^http/.test(m[4])){a.target='_blank';a.rel='noopener'}p.append(a)}else p.append(m[5])}return p}
const fotosDe=t=>[...t.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map(m=>({pie:m[1],f:m[2]}));
function foto(e,{pie,f}){const g=nodo('figure'),m=nodo('div','foto-d');if(/\.(mp4|webm)$/.test(f)){const v=nodo('video');v.src=donde(e,f);v.muted=v.loop=v.playsInline=true;v.preload='metadata';if(C.quieto())v.controls=true;else v.autoplay=true;m.append(v)}else m.append(imagen(e,f,pie));g.append(m);if(pie)g.append(nodo('figcaption','',pie));return g}
function compara(e,[a,b]){const g=nodo('div','compara'),m=nodo('div','foto-d'),c=nodo('div','capas'),r=nodo('input');r.type='range';r.min=0;r.max=100;r.step=.5;r.value=50;r.setAttribute('aria-label',`${a.pie} / ${b.pie}`);
  const rot=[nodo('span','rotu',a.pie),nodo('span','rotu',b.pie)],pon=()=>{m.style.setProperty('--x',r.value+'%');rot[0].style.opacity=r.value<18?0:1;rot[1].style.opacity=r.value>82?0:1};r.addEventListener('input',pon);c.append(imagen(e,a.f,a.pie),imagen(e,b.f,b.pie),nodo('i','raya-d'),...rot,r);m.append(c);g.append(m);pon();return g}
function cuerpo(e,md){const F=document.createDocumentFragment(),l=md.split('\n');let p=null,u=null,en=F;const corta=()=>{p=u=null};
  for(const x of l){const t=x.trim();let m;
    if(!t)corta();
    else if(t.startsWith(':::')){corta();const q=t.slice(3).trim();if(q){const d=nodo('details','cambios');d.append(nodo('summary','',q));F.append(d);en=d}else en=F}
    else if(t.startsWith('## ')){corta();en.append(letra(nodo('h2'),t.slice(3)))}
    else if(t.startsWith('- ')){p=null;if(!u)en.append(u=nodo('ul'));u.append(letra(nodo('li'),t.slice(2)))}
    else if(m=t.match(/^>\s*(sandra\b)?\s*(.*)/)){corta();en.append(letra(nodo('blockquote',m[1]?'sandra':''),m[2]))}
    else if(t.startsWith('antes-despues:')){corta();const f=fotosDe(t);if(f.length===2)en.append(compara(e,f))}
    else if(t.startsWith('![')){corta();const c=nodo('div','fila');c.append(...fotosDe(t).map(f=>foto(e,f)));en.append(c)}
    else if(m=t.match(/^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})\S*$/)){corta();const c=nodo('div','fila'),g=nodo('figure'),w=nodo('div','foto-d'),v=nodo('iframe');v.src='https://www.youtube-nocookie.com/embed/'+m[1];v.allowFullscreen=true;v.loading='lazy';v.title='YouTube video';w.append(v);g.append(w);c.append(g);en.append(c)}
    else{u=null;if(p)p.append(' ');else en.append(p=nodo('p'));letra(p,t)}}
  return F}

/* ---------- Página: índice y entradas ---------- */
const pag=document.getElementById('diary'),caja=pag.querySelector('.dentro'),indice=pag.querySelector('.indice'),lista=pag.querySelector('.lista'),lectura=pag.querySelector('.lectura'),pliego=lectura.querySelector('.pliego-d'),vecinas=lectura.querySelector('.vecinas'),botones=[...pag.querySelectorAll('.filtros button')];
const giros=[-.8,.6,-.4,.9,-.6];let alto=0,abierta;
function ficha(e,i,primera){const a=enlace(e,'recorte'+(primera?' primera':'')),d=nodo('div','arrancada'),t=nodo('div');a.style.setProperty('--col',e.col);a.style.setProperty('--r',(primera?-.3:giros[i%giros.length])+'deg');t.append(sello(e,'sello'),nodo('h3','',e.titulo),nodo('p','',e.resumen));if(e.portada)d.append(portada(e,'lamina'));d.append(t);a.append(d);return a}
function listar(k){const V=L.filter(e=>k===0||(k===1)===!!e.version);let mes='',g=null,i=0;lista.replaceChildren();
  for(const e of V){const m=dia(e.fecha,{month:'long',year:'numeric'});if(m!==mes){mes=m;lista.append(nodo('h2','mes',m),g=nodo('div','monton'))}g.append(ficha(e,i,!i&&!!e.portada));i++}
  botones.forEach((b,j)=>b.setAttribute('aria-pressed',j===k))}
botones.forEach((b,k)=>b.addEventListener('click',()=>{listar(k);caja.scrollTop=0}));listar(0);
async function texto(e){if(e.md===undefined)e.md=(await(await fetch(donde(e,'entry.md'))).text()).replace(/\r/g,'').split('\n---\n').slice(1).join('\n---\n').trim();return e.md}
const cual=()=>(location.hash.slice(1)||(WEB?location.pathname:'')).split('/').filter(x=>x&&x!=='index.html');
async function mirar(){const [p,id]=cual();if(p!=='diary')return;const e=L.find(x=>x.id===id)||null;if(e===abierta)return;if(abierta===null)alto=caja.scrollTop;abierta=e;
  indice.hidden=!!e;lectura.hidden=!e;
  if(e){const i=L.indexOf(e),d=nodo('div','arrancada'),q=nodo('div');d.append(sello(e,'sello'),nodo('h1','',e.titulo),q);pliego.replaceChildren(d);const D=C.textos?.diario;
    vecinas.replaceChildren(...[[L[i+1],'antes',D?.anterior||'Before this'],[L[i-1],'despues',D?.siguiente||'After this']].filter(x=>x[0]).map(([v,c,t])=>{const a=enlace(v,'recorte '+c),k=nodo('div','arrancada');k.append(nodo('small','',t),nodo('h3','',v.titulo));a.append(k);return a}));
    caja.scrollTop=0;document.title=e.titulo+' | Dev diary | Chinchilla Works';
    try{const t=await texto(e);if(abierta===e)q.replaceChildren(cuerpo(e,t))}catch{q.replaceChildren(nodo('p','',e.resumen))}}
  else{caja.scrollTop=alto;document.title='Dev diary | Chinchilla Works'}
  if(document.activeElement===document.body||!caja.contains(document.activeElement)||document.activeElement.closest('[hidden]'))caja.focus({preventScroll:true})}
addEventListener('ruta',mirar);mirar();
})();
