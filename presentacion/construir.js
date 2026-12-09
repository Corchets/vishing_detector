// Escala del escenario y construcción de escenas.
// Cada escena es una <section class="escena">. Sus pasos salen de los atributos data-paso / data-sale
// y de la definición en escenas.js. Cada paso es una etiqueta (p0, p1, …) en una línea de tiempo de GSAP.

gsap.registerPlugin(SplitText, CustomEase);

let ESCALA = 1;
const escenario = document.getElementById('escenario');

function ajustarEscala() {
  // En el modo ensayo, el panel del guion ocupa la derecha (ensayo.js).
  ESCALA = Math.min((window.innerWidth - (window.ANCHO_PANEL || 0)) / 1920, window.innerHeight / 1080);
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

