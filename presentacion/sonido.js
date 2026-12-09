// Sonidos: el tono de cortado y el aviso se sintetizan; las voces son archivos en audio/llamada/. El timbre es el
// tono del iPhone si está el archivo (audio/timbre-iphone.mp3, fuera de Git: ver README); si no, se sintetiza.

const Sonido = (() => {
  let ctx = null;
  let maestro = null;
  const voces = {};
  const activos = new Set();

  function habilitar() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      maestro = ctx.createGain();
      maestro.gain.value = 0.55;
      maestro.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function nota(frec, inicio, dur, { tipo = 'sine', vol = 0.3, ataque = 0.005 } = {}) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = frec;
    const t = ctx.currentTime + inicio;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(maestro);
    o.start(t);
    o.stop(t + dur + 0.05);
    activos.add(o);
    o.onended = () => activos.delete(o);
  }

  // El tono del iPhone, si está. No se sube al repositorio porque es de Apple: cada uno lo saca de su Mac.
  // Suena una sola vez (la frase dura 3,3 s): si nadie lo para, se termina solo.
  const tono = new Audio('audio/timbre-iphone.mp3');
  tono.preload = 'auto';
  let faltaTono = false;
  let apagado = null;
  tono.addEventListener('error', () => { faltaTono = true; });

  function timbre(veces = 2) {
    if (faltaTono) { timbreSintetizado(veces); return; }
    clearInterval(apagado);
    tono.currentTime = 0;
    tono.volume = 0.85;
    tono.play().catch(() => timbreSintetizado(veces));
  }

  // Al atender, el tono se apaga rápido en vez de cortarse en seco.
  function pararTimbre() {
    clearInterval(apagado);
    if (tono.paused) return;
    apagado = setInterval(() => {
      tono.volume = Math.max(0, tono.volume - 0.17);
      if (tono.volume <= 0) { clearInterval(apagado); tono.pause(); }
    }, 30);
  }

  // Sin el archivo: un arpegio tipo marimba que se repite cada 1,6 s.
  function timbreSintetizado(veces) {
    const arpegio = [1046.5, 1318.5, 1568, 1318.5, 1568, 2093];
    for (let v = 0; v < veces; v++) {
      arpegio.forEach((f, i) => {
        const t = v * 1.6 + i * 0.11;
        nota(f, t, 0.5, { vol: 0.22 });
        nota(f * 2, t, 0.2, { vol: 0.05 });
      });
    }
  }

  // Tono de ocupado de la Argentina: 425 Hz, tres pulsos.
  function cortado() {
    for (let i = 0; i < 3; i++) nota(425, i * 0.5, 0.3, { vol: 0.16, ataque: 0.01 });
  }

  function aviso() {
    nota(880, 0, 0.9, { vol: 0.25 });
    nota(1318.5, 0.16, 1.1, { vol: 0.22 });
  }

  function cargarVoz(nombre) {
    if (!voces[nombre]) {
      const a = new Audio(`audio/llamada/${nombre}.mp3`);
      a.preload = 'auto';
      voces[nombre] = a;
    }
    return voces[nombre];
  }

  // Reproduce una línea y resuelve cuando termina o cuando se cancela la corrida.
  function voz(nombre, corrida) {
    const a = cargarVoz(nombre);
    a.currentTime = 0;
    return new Promise((resolver) => {
      const fin = () => { limpiar(); resolver(); };
      const limpiar = () => {
        a.removeEventListener('ended', fin);
        a.removeEventListener('error', fin);
        corrida.alCancelar.delete(cancelar);
      };
      const cancelar = () => { a.pause(); limpiar(); resolver(); };
      a.addEventListener('ended', fin);
      a.addEventListener('error', fin);
      corrida.alCancelar.add(cancelar);
      a.play().catch(fin);
    });
  }

  function duracion(nombre) {
    const a = cargarVoz(nombre);
    return isFinite(a.duration) && a.duration > 0 ? a.duration : 3;
  }

  function callar() {
    activos.forEach((o) => { try { o.stop(); } catch (e) { /* ya terminó */ } });
    activos.clear();
    Object.values(voces).forEach((a) => a.pause());
    clearInterval(apagado);
    tono.pause();
  }

  return { habilitar, timbre, pararTimbre, cortado, aviso, voz, cargarVoz, duracion, callar };
})();

// Una corrida es una secuencia con tiempos propios (la llamada). Se puede cancelar en cualquier momento.
class Corrida {
  constructor() {
    this.cancelada = false;
    this.alCancelar = new Set();
  }
  cancelar() {
    this.cancelada = true;
    this.alCancelar.forEach((f) => f());
    this.alCancelar.clear();
  }
  esperar(segundos) {
    return new Promise((resolver) => {
      const id = setTimeout(() => { this.alCancelar.delete(cancelar); resolver(); }, segundos * 1000);
      const cancelar = () => { clearTimeout(id); resolver(); };
      this.alCancelar.add(cancelar);
    });
  }
}
