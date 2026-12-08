// Escenas con comportamiento propio. Las demás se arman solas con data-paso / data-sale (motor.js).

const ESCENAS = {};

// ---------- Utilidades ----------

function enEscenario(nodo) {
  const r = nodo.getBoundingClientRect();
  const e = escenario.getBoundingClientRect();
  return {
    x: (r.left - e.left) / ESCALA,
    y: (r.top - e.top) / ESCALA,
    w: r.width / ESCALA,
    h: r.height / ESCALA,
    cx: (r.left + r.width / 2 - e.left) / ESCALA,
    cy: (r.top + r.height / 2 - e.top) / ESCALA,
  };
}

function coma(v) {
  return v.toFixed(1).replace('.', ',');
}

// Blanco por debajo del umbral; de ámbar a rojo a medida que el riesgo sube.
function colorRiesgo(v) {
  if (v < 0.3) return '#f5f5f7';
  const t = Math.min((v - 0.3) / 0.7, 1);
  const a = [255, 159, 10];
  const b = [255, 69, 58];
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * t));
  return `rgb(${c.join(',')})`;
}

// ---------- La llamada (apertura y cierre) ----------

const LINEAS = [
  { n: '01', quien: 'Elena', texto: '¿Hola?' },
  { n: '02', quien: 'Falso banco', texto: 'Buenas tardes, ¿hablo con la señora Elena Ruiz?' },
  { n: '03', quien: 'Elena', texto: 'Sí, ¿quién habla?' },
  { n: '04', quien: 'Falso banco', texto: 'La llamo del banco. Tenemos un problema con su cuenta y necesito confirmar unos datos con usted.' },
  { n: '05', quien: 'Elena', texto: 'Ah, no, no. Mire, yo por teléfono no doy ningún dato.' },
  { n: '06', quien: 'Falso banco', texto: 'Y hace muy bien, señora. No queremos que nos comparta nada: yo le leo los datos que tenemos y usted solo me confirma.' },
  { n: '07', quien: 'Elena', texto: 'Bueno… a ver, espere que busco la tarjeta.', pausa: 2 },
  { n: '08', quien: 'Falso banco', texto: 'Tarjeta número cuatro, cinco, nueve, uno… terminada en ocho, cero, dos, seis.' },
  { n: '09', quien: 'Elena', texto: 'Sí, esa es.' },
  { n: '10', quien: 'Falso banco', texto: 'Vencimiento, marzo del veintinueve.' },
  { n: '11', quien: 'Elena', texto: 'Sí.' },
  { n: '12', quien: 'Falso banco', texto: 'Y el código de seguridad, los tres números de atrás: ocho, ocho, cinco.' },
  { n: '13', quien: 'Elena', texto: 'No, es ocho, siete, tres.' },
  { n: '14', quien: 'Falso banco', texto: 'Perfecto, señora. Ya quedó resuelto. Que tenga buenas tardes.' },
];
const LINEA_CIERRE = { n: '15', quien: 'Elena', texto: '…Mire, mejor llamo yo al banco.' };

function escenaLlamada({ conAviso }) {
  let corrida = null;
  let ocupada = false;
  let banco, elena, cajaBanco, cajaElena, subtitulo, reloj;
  let uno = false; // variante con un solo teléfono: la conversación se acumula al costado

  function reiniciar() {
    clearInterval(reloj);
    gsap.killTweensOf([cajaBanco, cajaElena, subtitulo]);
    gsap.set([cajaBanco, cajaElena], { opacity: 0, scale: 1 });
    gsap.set([banco.querySelector('.halo'), elena.querySelector('.halo')], { opacity: 0 });
    gsap.set(elena.querySelector('.aviso'), { autoAlpha: 0, y: 0 });
    fijarEstado(banco, 'saliente');
    fijarEstado(elena, 'entrante');
    fijarReloj(banco, 0);
    fijarReloj(elena, 0);
    subtitulo.innerHTML = '';
    gsap.set(subtitulo, { opacity: 1 });
  }

  function hablar(quien) {
    if (uno) {
      gsap.to(cajaElena, { opacity: 1, duration: 0.4 });
      gsap.to(elena.querySelector('.halo'), { opacity: quien === 'Elena' ? 1 : 0, duration: 0.4 });
      return;
    }
    const [habla, escucha] = quien === 'Elena' ? [cajaElena, cajaBanco] : [cajaBanco, cajaElena];
    gsap.to(habla, { opacity: 1, scale: 1, duration: 0.4, ease: 'power2.out' });
    gsap.to(escucha, { opacity: 0.32, scale: 0.97, duration: 0.4, ease: 'power2.out' });
    gsap.to(habla.querySelector('.halo'), { opacity: 1, duration: 0.4 });
    gsap.to(escucha.querySelector('.halo'), { opacity: 0, duration: 0.4 });
  }

  function mostrarSubtitulo(linea) {
    let caja = subtitulo;
    if (uno) {
      [...subtitulo.children].forEach((h) => gsap.to(h, { opacity: 0.28, duration: 0.4 }));
      while (subtitulo.children.length >= 4) subtitulo.firstElementChild.remove();
      caja = document.createElement('div');
      caja.className = `linea-chat ${linea.quien === 'Elena' ? 'de-elena' : ''}`;
      subtitulo.appendChild(caja);
      gsap.fromTo(caja, { y: 30 }, { y: 0, duration: 0.5, ease: 'expo.out' });
    }
    caja.innerHTML = `<div class="quien">${linea.quien}</div><div class="texto">${linea.texto}</div>`;
    const partes = new SplitText(caja.querySelector('.texto'), { type: 'words', wordsClass: 'palabra' });
    const dur = Sonido.duracion(linea.n);
    gsap.fromTo(caja.querySelector('.quien'), { opacity: 0 }, { opacity: 1, duration: 0.25 });
    gsap.fromTo(partes.words, { opacity: 0.16 }, {
      opacity: 1, duration: 0.18, ease: 'none',
      stagger: (dur * 0.88) / Math.max(partes.words.length, 1),
    });
  }

  async function correr(c) {
    ocupada = true;
    await c.esperar(2.2);
    if (c.cancelada) return;

    gsap.to([cajaBanco, cajaElena], { opacity: 1, duration: 1.1, ease: 'power2.out' });
    Sonido.timbre(2);
    const aceptar = elena.querySelector('.aceptar');
    gsap.fromTo(aceptar, { scale: 1 }, { scale: 1.1, duration: 0.4, repeat: 7, yoyo: true, ease: 'sine.inOut' });
    await c.esperar(3.4);
    if (c.cancelada) return;

    fijarEstado(banco, 'en-llamada');
    fijarEstado(elena, 'en-llamada');
    const t0 = performance.now();
    reloj = setInterval(() => {
      const s = (performance.now() - t0) / 1000;
      fijarReloj(banco, s);
      fijarReloj(elena, s);
    }, 250);
    await c.esperar(0.5);

    const lineas = conAviso ? LINEAS.slice(0, 4) : LINEAS;
    for (const linea of lineas) {
      if (c.cancelada) return;
      hablar(linea.quien);
      mostrarSubtitulo(linea);
      await Sonido.voz(linea.n, c);
      if (c.cancelada) return;
      await c.esperar(linea.pausa ?? 0.45);
    }

    if (conAviso) {
      gsap.to(subtitulo, { opacity: 0, duration: 0.4 });
      await c.esperar(3);
      if (c.cancelada) return;
      Sonido.aviso();
      gsap.to(cajaElena, { opacity: 1, scale: 1, duration: 0.4 });
      gsap.to(cajaBanco, { opacity: 0.25, duration: 0.4 });
      gsap.fromTo(elena.querySelector('.aviso'), { autoAlpha: 0, y: -40 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'back.out(1.5)' });
      subtitulo.innerHTML = `<div class="aviso-texto"><span class="titulo-aviso">POSIBLE ESTAFA</span>${AVISO.motivo}<strong>${AVISO.accion}</strong></div>`;
      gsap.fromTo(subtitulo, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.3, ease: 'expo.out' });
      await c.esperar(6);
      if (c.cancelada) return;
      gsap.to(subtitulo, { opacity: 0, duration: 0.4 });
      await c.esperar(0.5);
      gsap.set(subtitulo, { opacity: 1, y: 0 });
      subtitulo.innerHTML = '';
      hablar('Elena');
      mostrarSubtitulo(LINEA_CIERRE);
      await Sonido.voz(LINEA_CIERRE.n, c);
      if (c.cancelada) return;
      await c.esperar(0.4);
    }

    clearInterval(reloj);
    Sonido.cortado();
    fijarEstado(banco, 'finalizada');
    fijarEstado(elena, 'finalizada');
    gsap.to(subtitulo, { opacity: 0, duration: 0.4 });
    await c.esperar(1.6);
    if (c.cancelada) return;
    gsap.to([cajaBanco, cajaElena], { opacity: 0, duration: 1.2, ease: 'power2.in' });
    await c.esperar(1.3);
    ocupada = false;
  }

  function cancelar() {
    if (corrida) corrida.cancelar();
    corrida = null;
    ocupada = false;
    Sonido.callar();
    reiniciar();
  }

  return {
    pasos: 2,
    preparar(el) {
      uno = el.classList.contains('uno');
      cajaBanco = el.querySelector('.tel-izq');
      cajaElena = el.querySelector('.tel-der');
      subtitulo = el.querySelector('.subtitulo');
      banco = crearIphone({ quien: 'Elena Ruiz', estado: 'saliente' });
      elena = crearIphone({ quien: '+54 11 •••• 4821', estado: 'entrante' });
      cajaBanco.prepend(banco);
      cajaElena.prepend(elena);
      LINEAS.concat([LINEA_CIERRE]).forEach((l) => Sonido.cargarVoz(l.n));
      reiniciar();
    },
    alPaso(p, direccion) {
      cancelar();
      if (p === 1 && direccion === 'adelante') {
        corrida = new Corrida();
        correr(corrida);
      }
    },
    alSalir: cancelar,
    ocupada: () => ocupada,
    saltar() { cancelar(); },
  };
}

ESCENAS.apertura = escenaLlamada({ conAviso: false });
ESCENAS.cierre = escenaLlamada({ conAviso: true });

// ---------- La inmersión: de la llamada al procesador y al modelo ----------

ESCENAS.inmersion = (() => {
  const s = {};
  return {
    pasos: 9,
    preparar(el) {
      s.el = el;
      s.progreso = [...el.querySelectorAll('.progreso span')];
      s.flechas = [...el.querySelectorAll('.progreso i')];
      s.camara = el.querySelector('.camara');
      s.ondas = el.querySelector('.ondas');
      s.esc3d = el.querySelector('.escena-3d');
      s.iphone3d = el.querySelector('.iphone3d');
      s.giro = el.querySelector('.giro');
      s.frente = el.querySelector('.capa-frente');
      s.placa = el.querySelector('.capa-placa');
      s.trasera = el.querySelector('.capa-trasera');
      s.chip = el.querySelector('.chip');
      s.lineasTr = [...el.querySelectorAll('.transcripcion .linea-tr')];
      s.vistaChip = el.querySelector('.vista-chip');
      s.die = el.querySelector('.die');
      s.vistaModelo = el.querySelector('.vista-modelo');
      s.avisoGrande = el.querySelector('.aviso-grande');
      s.pies = {
        asr: el.querySelector('.p-asr'), dentro: el.querySelector('.p-dentro'),
        chip: el.querySelector('.p-chip'), slm: el.querySelector('.p-slm'),
      };

      // El teléfono de Elena, en llamada.
      s.tel = crearIphone({ quien: '+54 11 •••• 4821', estado: 'en-llamada' });
      fijarReloj(s.tel, 14);
      s.frente.appendChild(s.tel);
      s.avisoTel = s.tel.querySelector('.aviso');

      // Ondas de voz.
      for (let i = 0; i < 46; i++) {
        const b = document.createElement('b');
        b.style.setProperty('--alto', (0.2 + Math.random() * 0.8).toFixed(2));
        b.style.animationDelay = `${(-Math.random() * 1.1).toFixed(2)}s`;
        b.style.animationDuration = `${(0.8 + Math.random() * 0.6).toFixed(2)}s`;
        s.ondas.appendChild(b);
      }

      // El procesador, esquemático: A17 Pro, CPU de 6 núcleos, GPU de 6 y Neural Engine de 16.
      const O = 26;
      const bloque = (x, y, w, h, rotulo, clase) => {
        const d = document.createElement('div');
        d.className = `bloque ${clase || ''}`;
        Object.assign(d.style, { left: `${O + x}px`, top: `${O + y}px`, width: `${w}px`, height: `${h}px` });
        d.innerHTML = `<span>${rotulo}</span>`;
        s.die.appendChild(d);
        return d;
      };
      const nucleo = (padre, x, y, w, h) => {
        const n = document.createElement('div');
        n.className = 'nucleo';
        Object.assign(n.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
        padre.appendChild(n);
        return n;
      };
      s.cpu = bloque(0, 0, 380, 250, 'CPU', 'b-cpu');
      [[16, 44, 110, 186], [136, 44, 110, 186]].forEach((r) => nucleo(s.cpu, ...r));
      [[262, 44], [318, 44], [262, 140], [318, 140]].forEach(([x, y]) => nucleo(s.cpu, x, y, 48, 90));
      const ne = bloque(396, 0, 272, 250, 'Neural Engine');
      for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) nucleo(ne, 14 + c * 62, 44 + f * 50, 52, 42);
      s.gpu = bloque(0, 266, 450, 270, 'GPU', 'b-gpu');
      for (let f = 0; f < 2; f++) for (let c = 0; c < 3; c++) nucleo(s.gpu, 16 + c * 142, 46 + f * 112, 130, 100);
      bloque(466, 266, 202, 270, 'Imagen');
      const cache = bloque(0, 552, 668, 116, 'Caché del sistema');
      for (let i = 0; i < 12; i++) nucleo(cache, 14 + i * 54, 44, 46, 58);
      s.chipRotulo = el.querySelector('.chip-rotulo');
      s.chipRotulo.textContent = 'A17 Pro';
      s.llCpu = el.querySelector('.ll-cpu');
      s.llGpu = el.querySelector('.ll-gpu');

      // La red: 6 capas de 7 nodos.
      const red = el.querySelector('.red svg');
      const ns = 'http://www.w3.org/2000/svg';
      const X = (i) => 20 + i * 80;
      const Y = (j) => 30 + j * 70;
      s.capasLineas = [];
      s.capasNodos = [];
      for (let i = 0; i < 5; i++) {
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('stroke', 'rgba(255,255,255,.08)');
        g.setAttribute('stroke-width', '1.2');
        for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) {
          const l = document.createElementNS(ns, 'line');
          l.setAttribute('x1', X(i)); l.setAttribute('y1', Y(a));
          l.setAttribute('x2', X(i + 1)); l.setAttribute('y2', Y(b));
          g.appendChild(l);
        }
        red.appendChild(g);
        s.capasLineas.push(g);
      }
      for (let i = 0; i < 6; i++) {
        const capa = [];
        for (let j = 0; j < 7; j++) {
          const c = document.createElementNS(ns, 'circle');
          c.setAttribute('cx', X(i)); c.setAttribute('cy', Y(j)); c.setAttribute('r', 9);
          c.setAttribute('fill', 'rgba(255,255,255,.28)');
          red.appendChild(c);
          capa.push(c);
        }
        s.capasNodos.push(capa);
      }
      s.l2 = el.querySelector('.modelo-conversacion .l2');
      s.l3 = el.querySelector('.modelo-conversacion .l3');
      s.l4 = el.querySelector('.modelo-conversacion .l4');
      s.fichas = el.querySelector('.fichas');
      s.numero = el.querySelector('.riesgo .numero');
      s.relleno = el.querySelector('.medidor .relleno');
      s.umbral = el.querySelector('.medidor .umbral');
      s.nota1 = el.querySelector('.riesgo .n1');
      s.nota2 = el.querySelector('.riesgo .n2');
      s.riesgo = { v: 0 };

      // Aviso grande.
      s.avisoGrande.querySelector('.titulo-aviso').innerHTML = `${htmlAlerta()}POSIBLE ESTAFA`;
      s.avisoGrande.querySelector('.motivo').textContent = AVISO.motivo;
      s.avisoGrande.querySelector('.accion').textContent = AVISO.accion;

      // Estado inicial.
      gsap.set(s.progreso.concat(s.flechas), { color: '#424245' });
      gsap.set(el.querySelector('.progreso'), { opacity: 0 });
      gsap.set([s.ondas, ...s.lineasTr, s.avisoGrande, ...Object.values(s.pies)], { opacity: 0 });
      gsap.set([s.vistaChip, s.vistaModelo], { autoAlpha: 0 });
      gsap.set([s.llCpu, s.llGpu, s.l2, s.l3, s.l4], { opacity: 0 });
      gsap.set(s.avisoTel, { autoAlpha: 0 });
      gsap.set([s.nota1, s.nota2], { opacity: 0 });

      // Dónde queda el chip con el teléfono abierto, para hacer zoom ahí.
      const abierto = { rotationX: 58, scale: 0.74, y: 40 };
      const giro = { rotationZ: -38 };
      gsap.set(s.iphone3d, abierto);
      gsap.set(s.giro, giro);
      gsap.set(s.frente, { z: 330 });
      gsap.set(s.trasera, { z: -300 });
      const c = enEscenario(s.chip);
      s.origenChip = `${c.cx}px ${c.cy}px`;
      s.abierto = abierto;
      s.giroAbierto = giro;
      gsap.set(s.iphone3d, { rotationX: 0, scale: 1, y: 0 });
      gsap.set(s.giro, { rotationZ: 0 });
      gsap.set([s.frente, s.trasera], { z: 0 });
      const g = enEscenario(s.gpu);
      s.origenGpu = `${g.cx}px ${g.cy}px`;
    },

    paso(tl, p, inicio) {
      const luz = (i, color = '#f5f5f7') => {
        s.progreso.forEach((sp, k) => tl.to(sp, { color: k === i ? color : '#424245', duration: 0.6 }, inicio));
      };
      const fichas = (lineas, en) => {
        // Las palabras viajan de la conversación a la red.
        const destinoX = 800 + 20;
        lineas.forEach((linea, li) => {
          const caja = enEscenario(linea.querySelector('.texto'));
          linea.querySelector('.texto').textContent.split(/\s+/).slice(0, 14).forEach((w, k) => {
            const f = document.createElement('div');
            f.className = 'ficha';
            f.textContent = w;
            s.fichas.appendChild(f);
            const x0 = caja.x + Math.random() * Math.max(caja.w - 120, 40);
            const y0 = caja.y + Math.random() * Math.max(caja.h - 30, 10);
            const y1 = 300 + 20 + Math.random() * 440;
            tl.fromTo(f,
              { x: x0, y: y0, opacity: 0, scale: 1 },
              { keyframes: [
                { opacity: 1, duration: 0.15 },
                { x: destinoX - 30, y: y1, scale: 0.6, duration: 0.9, ease: 'power2.in' },
                { opacity: 0, duration: 0.15 },
              ] }, `${en}+=${li * 0.25 + k * 0.05}`);
          });
        });
      };
      const pulso = (en) => {
        s.capasNodos.forEach((capa, i) => {
          tl.to(capa, { attr: { r: 12 }, fill: '#ffffff', duration: 0.25, ease: 'power2.out' }, `${en}+=${i * 0.14}`);
          tl.to(capa, { attr: { r: 9 }, fill: 'rgba(255,255,255,.28)', duration: 0.5 }, `${en}+=${i * 0.14 + 0.3}`);
          if (s.capasLineas[i]) {
            tl.to(s.capasLineas[i], { attr: { stroke: 'rgba(255,255,255,.35)' }, duration: 0.25 }, `${en}+=${i * 0.14 + 0.1}`);
            tl.to(s.capasLineas[i], { attr: { stroke: 'rgba(255,255,255,.08)' }, duration: 0.5 }, `${en}+=${i * 0.14 + 0.4}`);
          }
        });
      };
      const riesgo = (v, en) => {
        tl.to(s.riesgo, {
          v, duration: 1.2, ease: 'power2.out',
          onUpdate: () => { s.numero.textContent = coma(s.riesgo.v); },
        }, en);
        tl.to(s.numero, { color: colorRiesgo(v), duration: 1.2 }, en);
        tl.to(s.relleno, { width: `${v * 100}%`, backgroundColor: colorRiesgo(v), duration: 1.2, ease: 'power2.out' }, en);
      };

      if (p === 0) {
        tl.to(s.el.querySelector('.progreso'), { opacity: 1, duration: 0.8 }, inicio);
        luz(0);
        tl.fromTo(s.esc3d, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'expo.out' }, inicio);
        tl.to(s.ondas, { opacity: 1, duration: 1 }, `${inicio}+=0.4`);
        tl.to(s.pies.asr, { opacity: 1, duration: 0.8 }, `${inicio}+=0.6`);
      }
      if (p === 1) {
        tl.to(s.ondas, { opacity: 0.3, duration: 0.6 }, inicio);
        tl.fromTo(s.lineasTr, { opacity: 0, y: 30, filter: 'blur(10px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out', stagger: 0.45 }, inicio);
      }
      if (p === 2) {
        tl.to([s.ondas, ...s.lineasTr, s.pies.asr], { opacity: 0, duration: 0.5 }, inicio);
        tl.to(s.iphone3d, { ...s.abierto, duration: 1.8, ease: 'expo.inOut' }, `${inicio}+=0.2`);
        tl.to(s.giro, { ...s.giroAbierto, duration: 1.8, ease: 'expo.inOut' }, `${inicio}+=0.2`);
        tl.to(s.frente, { z: 330, duration: 1.8, ease: 'expo.inOut' }, `${inicio}+=0.2`);
        tl.to(s.trasera, { z: -300, duration: 1.8, ease: 'expo.inOut' }, `${inicio}+=0.2`);
        tl.to(s.chip, { boxShadow: '0 0 0 0.25em #1d2120, 0 0 3em rgba(255,159,10,.85)', duration: 0.8 }, `${inicio}+=1.6`);
        tl.to(s.pies.dentro, { opacity: 1, duration: 0.8 }, `${inicio}+=1.2`);
      }
      if (p === 3) {
        tl.to(s.pies.dentro, { opacity: 0, duration: 0.4 }, inicio);
        tl.set(s.camara, { transformOrigin: s.origenChip }, inicio);
        tl.to(s.camara, { scale: 9, opacity: 0, duration: 1.3, ease: 'expo.in' }, inicio);
        tl.fromTo(s.vistaChip, { autoAlpha: 0, scale: 0.3, transformOrigin: '960px 550px' },
          { autoAlpha: 1, scale: 1, duration: 1.3, ease: 'expo.out' }, `${inicio}+=1.0`);
        tl.to(s.pies.chip, { opacity: 1, duration: 0.6 }, `${inicio}+=1.8`);
        tl.to(s.cpu, { borderColor: 'rgba(255,255,255,.9)', backgroundColor: 'rgba(255,255,255,.08)', boxShadow: '0 0 60px rgba(255,255,255,.18)', duration: 0.6 }, `${inicio}+=2.1`);
        tl.fromTo(s.llCpu, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' }, `${inicio}+=2.2`);
      }
      if (p === 4) {
        luz(1);
        tl.to(s.cpu, { borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.025)', boxShadow: '0 0 0 rgba(255,255,255,0)', duration: 0.5 }, inicio);
        tl.to(s.llCpu, { opacity: 0.35, duration: 0.5 }, inicio);
        tl.to(s.gpu, { borderColor: 'rgba(255,255,255,.9)', backgroundColor: 'rgba(255,255,255,.08)', boxShadow: '0 0 60px rgba(255,255,255,.18)', duration: 0.6 }, `${inicio}+=0.2`);
        tl.fromTo(s.llGpu, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out' }, `${inicio}+=0.3`);
      }
      if (p === 5) {
        tl.to(s.pies.chip, { opacity: 0, duration: 0.4 }, inicio);
        tl.set(s.vistaChip, { transformOrigin: s.origenGpu }, inicio);
        tl.to(s.vistaChip, { scale: 7, autoAlpha: 0, duration: 1.2, ease: 'expo.in' }, inicio);
        tl.fromTo(s.vistaModelo, { autoAlpha: 0, scale: 0.4, transformOrigin: '960px 540px' },
          { autoAlpha: 1, scale: 1, duration: 1.2, ease: 'expo.out' }, `${inicio}+=0.9`);
        tl.to(s.pies.slm, { opacity: 1, duration: 0.6 }, `${inicio}+=1.5`);
        tl.fromTo(s.l2, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, `${inicio}+=1.6`);
        fichas([s.l2], `${inicio}+=2.3`);
        pulso(`${inicio}+=3.3`);
        riesgo(0.1, `${inicio}+=4.1`);
        tl.to(s.nota1, { opacity: 1, duration: 0.6 }, `${inicio}+=4.2`);
      }
      if (p === 6) {
        tl.to(s.nota1, { opacity: 0, duration: 0.3 }, inicio);
        tl.fromTo(s.l3, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, inicio);
        tl.fromTo(s.l4, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, `${inicio}+=0.5`);
        fichas([s.l2, s.l3, s.l4], `${inicio}+=1.2`);
        pulso(`${inicio}+=2.6`);
        riesgo(0.6, `${inicio}+=3.4`);
        tl.to(s.umbral, { backgroundColor: '#ff453a', duration: 0.3 }, `${inicio}+=3.7`);
        tl.to(s.nota2, { opacity: 1, duration: 0.6 }, `${inicio}+=4.3`);
      }
      if (p === 7) {
        luz(2, '#ff453a');
        tl.to([s.vistaModelo, s.pies.slm], { autoAlpha: 0, scale: 0.7, duration: 0.8, ease: 'expo.in', transformOrigin: '960px 540px' }, inicio);
        tl.set(s.iphone3d, { rotationX: 0, scale: 1, y: 0 }, inicio);
        tl.set(s.giro, { rotationZ: 0 }, inicio);
        tl.set([s.frente, s.trasera], { z: 0 }, inicio);
        tl.set(s.camara, { transformOrigin: '960px 540px' }, inicio);
        tl.fromTo(s.camara, { scale: 1.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.2, ease: 'expo.out', immediateRender: false }, `${inicio}+=0.7`);
        tl.fromTo(s.avisoTel, { autoAlpha: 0, y: -40 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'back.out(1.5)', immediateRender: false }, `${inicio}+=1.6`);
      }
      if (p === 8) {
        tl.to(s.esc3d, { x: -440, duration: 1.2, ease: 'expo.inOut' }, inicio);
        tl.fromTo(s.avisoGrande.children, { opacity: 0, y: 30, filter: 'blur(10px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out', stagger: 0.25 }, `${inicio}+=0.6`);
        tl.set(s.avisoGrande, { opacity: 1 }, `${inicio}+=0.6`);
      }
    },

    alPaso(p, direccion) {
      if (p === 7 && direccion === 'adelante') setTimeout(() => Sonido.aviso(), 1600);
    },
  };
})();

// ---------- Escenas con gráficos ----------

const duracionVisual = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1;

ESCENAS.chat = {
  paso(tl, p, inicio, el) {
    tl.fromTo(el.querySelectorAll('.transcripcion-visual i'),
      { opacity: 0, scaleX: 0.25, transformOrigin: 'left' },
      { opacity: 1, scaleX: 1, duration: 0.55 * duracionVisual, stagger: 0.12 * duracionVisual, ease: 'power3.out' }, `${inicio}+=0.3`);
  },
};

ESCENAS.prompt = {
  paso(tl, p, inicio, el) {
    if (p === 0) {
      tl.fromTo(el.querySelectorAll('.resaltar'), { backgroundSize: '0% 0.32em' },
        { backgroundSize: '100% 0.32em', duration: 0.48 * duracionVisual, ease: 'power2.out', stagger: 0.26 * duracionVisual }, `${inicio}+=0.62`);
    }
  },
};

ESCENAS.corpus = {
  pasos: 2,
  preparar(el) {
    for (const grupo of el.querySelectorAll('.fichas-corpus')) {
      for (let i = 0; i < 144; i++) grupo.appendChild(document.createElement('i'));
    }
  },
  paso(tl, p, inicio, el) {
    if (p === 0) {
      tl.fromTo(el.querySelectorAll('.fichas-corpus'), { clipPath: 'inset(0 0 100% 0)', opacity: 0 },
        { clipPath: 'inset(0 0 0% 0)', opacity: 1, duration: 0.98 * duracionVisual, ease: 'power3.out' }, `${inicio}+=0.22`);
    }
    if (p === 1) {
      const [desarrollo, reserva] = el.querySelectorAll('.grupo-corpus');
      tl.to(desarrollo, { x: -36, duration: 0.72 * duracionVisual, ease: 'power3.inOut' }, inicio);
      tl.to(reserva, { x: 36, duration: 0.72 * duracionVisual, ease: 'power3.inOut' }, inicio);
      tl.to(reserva.querySelector('.fichas-corpus'), { opacity: 0.68, duration: 0.44 * duracionVisual }, `${inicio}+=0.23`);
    }
  },
};

ESCENAS.cuando = {
  paso(tl, p, inicio, el) {
    const avance = el.querySelector('.avance-tiempo');
    if (p === 1) {
      tl.to(avance, { scaleX: 1 / 3, duration: 0.52 * duracionVisual, ease: 'power2.inOut' }, inicio);
    }
    if (p === 2) {
      tl.to(avance, { scaleX: 1, duration: 0.75 * duracionVisual, ease: 'power2.inOut' }, inicio);
      tl.to(el.querySelector('.margen-tiempo'), { scaleX: 1, duration: 0.52 * duracionVisual, ease: 'power2.inOut' }, `${inicio}+=0.28`);
    }
  },
};

ESCENAS.nueve = {
  preparar(el) {
    const caja = el.querySelector('.puntos');
    for (let i = 0; i < 100; i++) caja.appendChild(document.createElement('i'));
  },
  paso(tl, p, inicio, el) {
    if (p === 0) {
      const puntos = [...el.querySelectorAll('.puntos i')];
      tl.fromTo(el.querySelector('.puntos'), { opacity: 0 }, { opacity: 1, duration: 0.45 * duracionVisual }, inicio);
      tl.to(puntos.slice(0, 88), {
        backgroundColor: '#f5f5f7', duration: 0.15 * duracionVisual,
        stagger: { amount: 0.72 * duracionVisual, grid: [10, 10], axis: 'y' },
      }, `${inicio}+=0.32`);
    }
  },
};

ESCENAS.falsas = {
  paso(tl, p, inicio, el) {
    const barras = el.querySelectorAll('.barra .llenado');
    if (barras[p]) {
      const escala = parseFloat(barras[p].dataset.ancho) / 100;
      tl.fromTo(barras[p], { scaleX: 0 },
        { scaleX: escala, duration: 0.94 * duracionVisual, ease: 'power3.out' }, `${inicio}+=0.22`);
    }
  },
};

ESCENAS.segundo = {
  preparar(el) {
    const tel = crearIphone({ quien: '+54 11 •••• 4821', estado: 'en-llamada' });
    fijarReloj(tel, 64);
    el.querySelector('.tel-segundo').appendChild(tel);
  },
};

// ---------- Curva de riesgo: el diálogo de la apertura, frase por frase (anexo B del guion) ----------

ESCENAS.curva = (() => {
  const ns = 'http://www.w3.org/2000/svg';
  const X = (n) => 70 + (n - 1) * (930 / 13);
  const Y = (v) => 560 - v * 500;
  const PUNTOS = [[2, 0.1], [4, 0.6], [6, 0.7], [8, 0.8], [10, 0.8], [12, 0.95], [14, 0.95]];
  const s = {};
  const nuevo = (tag, attrs, padre) => {
    const e = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    (padre || s.svg).appendChild(e);
    return e;
  };
  const marca = (n, texto, color, yInicio, ancla = 'middle', dx = 0) => {
    const g = nuevo('g', { class: 'marca', opacity: 0 });
    nuevo('line', { x1: X(n), x2: X(n), y1: yInicio, y2: 560, stroke: color, 'stroke-width': 1.5, 'stroke-dasharray': '4 8' }, g);
    const t = nuevo('text', { x: X(n) + dx, y: 644, 'text-anchor': ancla }, g);
    t.style.fill = color;
    t.textContent = texto;
    return g;
  };
  return {
    preparar(el) {
      s.svg = el.querySelector('svg.grafico');
      s.ejes = nuevo('g', {});
      for (const y of [60, 160, 260, 360, 460, 560]) {
        nuevo('line', { x1: 40, x2: 1030, y1: y, y2: y, stroke: y === 560 ? '#55555b' : '#222225' }, s.ejes);
      }
      for (let n = 1; n <= 14; n++) {
        const t = nuevo('text', { x: X(n), y: 600, 'text-anchor': 'middle' }, s.ejes);
        t.textContent = n;
      }
      s.umbral = nuevo('g', {});
      nuevo('line', { x1: 40, x2: 1030, y1: Y(0.3), y2: Y(0.3), stroke: 'rgba(255,255,255,.55)', 'stroke-width': 2, 'stroke-dasharray': '10 10' }, s.umbral);
      const tu = nuevo('text', { x: 42, y: Y(0.3) - 16 }, s.umbral);
      tu.textContent = 'umbral 0,3';
      s.mAviso = marca(4, 'Aviso', '#ff453a', Y(0.6));
      s.mPedido = marca(12, 'Pide el código', '#f5f5f7', Y(0.95), 'end', -10);
      s.mEntrega = marca(13, 'Lo dicta', '#a1a1a6', Y(0.95), 'start', 10);
      s.segmentos = [];
      for (let i = 0; i < PUNTOS.length - 1; i++) {
        const [n1, v1] = PUNTOS[i];
        const [n2, v2] = PUNTOS[i + 1];
        const l = nuevo('line', { x1: X(n1), y1: Y(v1), x2: X(n2), y2: Y(v2), stroke: colorRiesgo(v2), 'stroke-width': 4, 'stroke-linecap': 'butt' });
        const largo = Math.hypot(X(n2) - X(n1), Y(v2) - Y(v1));
        l.style.strokeDasharray = largo;
        l.style.strokeDashoffset = largo;
        s.segmentos.push(l);
      }
      s.puntos = PUNTOS.map(([n, v]) => {
        const g = nuevo('g', { opacity: 0 });
        const anillo = nuevo('circle', { cx: X(n), cy: Y(v), r: 17, fill: '#000', stroke: colorRiesgo(v), 'stroke-width': 1.5 }, g);
        nuevo('circle', { cx: X(n), cy: Y(v), r: 7, fill: colorRiesgo(v) }, g);
        const t = nuevo('text', { x: X(n) - (n === 2 ? 19 : 0), y: Y(v) - 26, 'text-anchor': 'middle' }, g);
        t.style.fill = '#f5f5f7';
        t.style.fontSize = '24px';
        t.textContent = v === 0.95 ? '0,95' : coma(v);
        return { g, anillo };
      });
      gsap.set([s.ejes, s.umbral], { opacity: 0 });
    },
    paso(tl, p, inicio) {
      const punto = (i, en) => {
        if (i > 0) {
          tl.to(s.segmentos[i - 1], { strokeDashoffset: 0, duration: 0.48 * duracionVisual, ease: 'power2.inOut' }, en);
          tl.to(s.puntos[i - 1].anillo, { opacity: 0, duration: 0.24 * duracionVisual }, en);
        }
        tl.to(s.puntos[i].g, { opacity: 1, duration: 0.28 * duracionVisual, ease: 'power2.out' },
          `${en}+=${i > 0 ? 0.34 * duracionVisual : 0}`);
      };
      if (p === 0) {
        tl.to(s.ejes, { opacity: 1, duration: 0.8 }, `${inicio}+=0.3`);
        tl.to(s.umbral, { opacity: 1, duration: 0.8 }, `${inicio}+=0.6`);
      }
      if (p === 1) punto(0, `${inicio}+=0.3`);
      if (p === 2) {
        punto(1, `${inicio}+=0.3`);
        tl.to(s.mAviso, { opacity: 1, duration: 0.6 }, `${inicio}+=1.1`);
      }
      if (p === 3) {
        punto(2, `${inicio}+=0.32`);
        punto(3, `${inicio}+=0.86`);
        punto(4, `${inicio}+=1.40`);
      }
      if (p === 4) {
        punto(5, `${inicio}+=0.3`);
        tl.to(s.mPedido, { opacity: 1, duration: 0.6 }, `${inicio}+=1.1`);
      }
      if (p === 5) {
        tl.to(s.mEntrega, { opacity: 1, duration: 0.6 }, `${inicio}+=0.3`);
        punto(6, `${inicio}+=0.5`);
      }
    },
  };
})();
