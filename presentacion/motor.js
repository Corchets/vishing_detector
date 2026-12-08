// Motor de la presentación: escala, navegación por pasos y teclas.
// Cada escena es una <section class="escena">. Sus pasos salen de los atributos data-paso / data-sale
// y de la definición en escenas.js. Cada paso es una etiqueta (p0, p1, …) en una línea de tiempo de GSAP:
// avanzar reproduce hasta la etiqueta siguiente; retroceder salta a la anterior sin animar.

gsap.registerPlugin(SplitText, CustomEase);

let ESCALA = 1;
const escenario = document.getElementById('escenario');

function ajustarEscala() {
  ESCALA = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  escenario.style.transform = `scale(${ESCALA})`;
}
ajustarEscala();
window.addEventListener('resize', ajustarEscala);

// ---------- Construcción de escenas ----------

function revelar(tl, nodo, posicion) {
  const anim = nodo.dataset.anim || 'subir';
  if (anim === 'nada') return;
  if (anim === 'palabras') {
    const partes = new SplitText(nodo, { type: 'words', wordsClass: 'palabra' });
    tl.fromTo(partes.words,
      { opacity: 0, y: 46, filter: 'blur(14px)' },
      { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', stagger: 0.075 }, posicion);
  } else if (anim === 'zoom') {
    tl.fromTo(nodo,
      { opacity: 0, scale: 0.82, filter: 'blur(16px)' },
      { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.2, ease: 'expo.out' }, posicion);
  } else if (anim === 'linea') {
    tl.fromTo(nodo,
      { scaleX: 0, transformOrigin: '0% 50%' },
      { scaleX: 1, duration: 1.3, ease: 'expo.inOut' }, posicion);
  } else {
    tl.fromTo(nodo,
      { opacity: 0, y: 40, filter: 'blur(12px)' },
      { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'expo.out' }, posicion);
  }
}

function construirEscena(el) {
  const def = ESCENAS[el.id] || {};
  const tl = gsap.timeline({ paused: true });
  const entradas = [...el.querySelectorAll('[data-paso]')];
  const salidas = [...el.querySelectorAll('[data-sale]')];

  let ultimo = 0;
  entradas.forEach((n) => { ultimo = Math.max(ultimo, +n.dataset.paso); });
  salidas.forEach((n) => { ultimo = Math.max(ultimo, +n.dataset.sale); });
  if (def.pasos) ultimo = Math.max(ultimo, def.pasos - 1);

  if (def.preparar) def.preparar(el, tl);

  for (let p = 0; p <= ultimo; p++) {
    const inicio = `a${p}`;
    tl.addLabel(inicio, tl.duration());
    const salen = salidas.filter((n) => +n.dataset.sale === p);
    salen.forEach((n) => tl.to(n, { opacity: 0, y: -30, filter: 'blur(12px)', duration: 0.5, ease: 'power2.in' }, inicio));
    const desfase = salen.length ? 0.4 : 0;
    entradas.filter((n) => +n.dataset.paso === p).forEach((n) => {
      revelar(tl, n, `${inicio}+=${desfase + parseFloat(n.dataset.retraso || 0)}`);
    });
    if (def.paso) def.paso(tl, p, inicio, el);
    tl.addLabel(`p${p}`, tl.duration());
  }
  return { el, id: el.id, tl, pasos: ultimo + 1, def };
}

const escenas = [...document.querySelectorAll('.escena')].map(construirEscena);

// ---------- Navegación ----------

const estado = { i: 0, paso: 0 };
let animacion = null;

function terminarAnimacion() {
  if (animacion) {
    animacion.progress(1);
    animacion.kill();
    animacion = null;
  }
}

function irPaso(p, direccion) {
  const esc = escenas[estado.i];
  terminarAnimacion();
  if (direccion === 'adelante') {
    esc.tl.seek(`p${p - 1}`, false);
    animacion = esc.tl.tweenTo(`p${p}`);
  } else {
    esc.tl.seek(`p${p}`, false);
  }
  estado.paso = p;
  if (esc.def.alPaso) esc.def.alPaso(p, direccion, esc);
  actualizar();
}

function irEscena(i, p, direccion) {
  const vieja = escenas[estado.i];
  const nueva = escenas[i];
  terminarAnimacion();
  if (vieja !== nueva) {
    if (vieja.def.alSalir) vieja.def.alSalir(vieja);
    gsap.to(vieja.el, { autoAlpha: 0, duration: direccion === 'salto' ? 0 : 0.45, ease: 'power2.out' });
  }
  estado.i = i;
  estado.paso = p;
  gsap.killTweensOf(nueva.el);
  if (direccion === 'adelante') {
    nueva.tl.seek(0, false);
    gsap.fromTo(nueva.el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.15, ease: 'power2.out' });
    animacion = nueva.tl.tweenTo('p0');
  } else {
    nueva.tl.seek(`p${p}`, false);
    gsap.set(nueva.el, { autoAlpha: 1 });
  }
  if (nueva.def.alEntrar) nueva.def.alEntrar(nueva);
  if (nueva.def.alPaso) nueva.def.alPaso(p, direccion, nueva);
  actualizar();
}

function siguiente() {
  const esc = escenas[estado.i];
  if (esc.def.ocupada && esc.def.ocupada()) return;
  if (estado.paso < esc.pasos - 1) irPaso(estado.paso + 1, 'adelante');
  else if (estado.i < escenas.length - 1) irEscena(estado.i + 1, 0, 'adelante');
}

function anterior() {
  const esc = escenas[estado.i];
  if (estado.paso > 0) irPaso(estado.paso - 1, 'atras');
  else if (estado.i > 0) {
    const previa = escenas[estado.i - 1];
    irEscena(estado.i - 1, previa.pasos - 1, 'atras');
  }
}

function irBloque(n) {
  const i = escenas.findIndex((e) => e.el.dataset.bloque === String(n));
  if (i >= 0) irEscena(i, 0, 'adelante');
}

// ---------- Ayudas ----------

const hud = document.getElementById('hud');
const negro = document.getElementById('negro');
const inicio = document.getElementById('inicio');

function actualizar() {
  const esc = escenas[estado.i];
  history.replaceState(null, '', `#${esc.id}/${estado.paso}`);
  hud.textContent = `${estado.i + 1}/${escenas.length} · ${esc.id} · paso ${estado.paso + 1}/${esc.pasos}`;
}

let temporizadorCursor = null;
document.addEventListener('mousemove', () => {
  document.body.classList.remove('sin-cursor');
  clearTimeout(temporizadorCursor);
  temporizadorCursor = setTimeout(() => document.body.classList.add('sin-cursor'), 1500);
});

document.addEventListener('keydown', (e) => {
  Sonido.habilitar();
  if (inicio.style.display !== 'none') {
    inicio.style.display = 'none';
    if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.();
    return;
  }
  const k = e.key;
  if (['ArrowRight', ' ', 'PageDown', 'Enter', 'n'].includes(k)) { e.preventDefault(); siguiente(); }
  else if (['ArrowLeft', 'PageUp', 'Backspace', 'p'].includes(k)) { e.preventDefault(); anterior(); }
  else if (k === 'f' || k === 'F') {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen();
  }
  else if (k === 'h' || k === 'H') hud.classList.toggle('visible');
  else if (k === 'b' || k === 'B' || k === '.') negro.classList.toggle('activo');
  else if (k === 's' || k === 'S') { const esc = escenas[estado.i]; if (esc.def.saltar) esc.def.saltar(); }
  else if (k === 'Home') irEscena(0, 0, 'adelante');
  else if (/^[1-7]$/.test(k)) irBloque(+k);
});

// ---------- Arranque ----------

(function arrancar() {
  const [id, paso] = decodeURIComponent(location.hash.slice(1)).split('/');
  const i = escenas.findIndex((e) => e.id === id);
  if (i >= 0) {
    inicio.style.display = 'none';
    const p = Math.min(Math.max(parseInt(paso, 10) || 0, 0), escenas[i].pasos - 1);
    estado.i = i;
    irEscena(i, p, 'salto');
  } else {
    irEscena(0, 0, 'salto');
  }
})();
