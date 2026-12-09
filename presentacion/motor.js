// Navegación por pasos y teclas: avanzar reproduce hasta la etiqueta siguiente;
// retroceder salta a la anterior sin animar.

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
  if (esc.def.alPaso) esc.def.alPaso(esc.tramos[p][0], direccion, esc); // el primer paso del HTML de ese clic
  actualizar();
}

function irEscena(i, p, direccion) {
  const vieja = escenas[estado.i];
  const nueva = escenas[i];
  terminarAnimacion();
  if (vieja !== nueva) {
    if (vieja.def.alSalir) vieja.def.alSalir(vieja);
    gsap.to(vieja.el, { autoAlpha: 0, duration: direccion === 'salto' ? 0 : 0.45, ease: 'power2.out' });
    vieja.el.classList.remove('activa');
  }
  nueva.el.classList.add('activa'); // lo que late (el punto que escucha) solo se mueve en la escena visible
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
  if (nueva.def.alPaso) nueva.def.alPaso(nueva.tramos[p][0], direccion, nueva);
  actualizar();
}

// Un doble clic del clicker no tiene que saltear un paso: dos avances seguidos necesitan un respiro.
let ultimoAvance = 0;

function siguiente() {
  const esc = escenas[estado.i];
  if (esc.def.ocupada && esc.def.ocupada()) return;
  const ahora = performance.now();
  if (ahora - ultimoAvance < 300) return;
  ultimoAvance = ahora;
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
  if (typeof Ensayo !== 'undefined' && Ensayo) Ensayo.mostrar(esc.id, estado.paso, escenas, estado.i);
}

let temporizadorCursor = null;
document.addEventListener('mousemove', () => {
  document.body.classList.remove('sin-cursor');
  document.body.classList.add('con-mouse');
  clearTimeout(temporizadorCursor);
  temporizadorCursor = setTimeout(() => {
    document.body.classList.add('sin-cursor');
    document.body.classList.remove('con-mouse');
  }, 1500);
});

// Para ensayar: mientras suena la llamada (o las voces de la inmersión), al mover el mouse aparece un botón que
// la saltea y sigue. En la defensa nadie mueve el mouse, así que no se ve. La tecla S la corta sin avanzar.
const saltear = document.getElementById('saltear');
if (saltear) {
  setInterval(() => {
    const esc = escenas[estado.i];
    document.body.classList.toggle('con-audio', !!(esc.def.ocupada && esc.def.ocupada()));
  }, 200);
  saltear.addEventListener('click', () => {
    const esc = escenas[estado.i];
    if (esc.def.saltar) esc.def.saltar();
    ultimoAvance = 0;
    siguiente();
    saltear.blur();
  });
}

document.addEventListener('keydown', (e) => {
  Sonido.habilitar();
  if (inicio.style.display !== 'none') {
    inicio.style.display = 'none';
    if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.();
    return;
  }
  const k = e.key;
  if (e.repeat) return; // una tecla o un botón que quedó apretado no recorre la presentación
  if (['ArrowRight', ' ', 'PageDown', 'Enter', 'n'].includes(k)) { e.preventDefault(); siguiente(); }
  else if (['ArrowLeft', 'PageUp', 'Backspace', 'p'].includes(k)) { e.preventDefault(); anterior(); }
  else if (k === 'f' || k === 'F') {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen();
  }
  else if (k === 'h' || k === 'H') hud.classList.toggle('visible');
  else if (k === 'e' || k === 'E') {
    // Abre o cierra el modo ensayo (el guion al lado), en la misma pantalla y el mismo paso.
    const url = new URL(location.href);
    if (url.searchParams.has('ensayo')) url.searchParams.delete('ensayo'); else url.searchParams.set('ensayo', '1');
    location.href = url.toString();
  }
  else if (k === 'b' || k === 'B' || k === '.') negro.classList.toggle('activo');
  else if (k === 's' || k === 'S') { const esc = escenas[estado.i]; if (esc.def.saltar) esc.def.saltar(); }
  else if (k === 'Home') irEscena(0, 0, 'adelante');
  else if (/^[1-7]$/.test(k)) irBloque(+k);
});

// El mouse también maneja la presentación: clic avanza y clic derecho retrocede, como → y ←. Los clics en un botón,
// un enlace o el panel del modo ensayo hacen lo suyo y no cambian de paso.
function clicDeMouse(e, accion) {
  if (e.target.closest('a, button, input, select, textarea, #ensayo')) return;
  e.preventDefault();
  Sonido.habilitar();
  if (inicio.style.display !== 'none') { inicio.style.display = 'none'; return; }
  accion();
}
document.addEventListener('click', (e) => { if (e.button === 0) clicDeMouse(e, siguiente); });
document.addEventListener('contextmenu', (e) => clicDeMouse(e, anterior));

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
