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
  const riesgoAnterior = 0.1;
  const riesgoNuevo = 0.6;
  const umbral = 0.3;
  return {
    pasos: 9,
    preparar(el) {
      s.el = el;
      s.progreso = [...el.querySelectorAll('.progreso span')];
      s.flechas = [...el.querySelectorAll('.progreso i')];
      s.camara = el.querySelector('.camara');
      s.estudio = document.createElement('div');
      s.estudio.className = 'luz-estudio';
      s.estudio.setAttribute('aria-hidden', 'true');
      el.prepend(s.estudio);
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
      s.movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      const bloque = (x, y, w, h, rotulo, cuenta = '') => {
        const d = document.createElement('div');
        d.className = 'bloque';
        Object.assign(d.style, { left: `${O + x}px`, top: `${O + y}px`, width: `${w}px`, height: `${h}px` });
        d.innerHTML = `<span>${rotulo}<small>${cuenta}</small></span>`;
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
      s.cpu = bloque(0, 0, 380, 250, 'CPU', '6 núcleos');
      [[16, 44, 110, 186], [136, 44, 110, 186]].forEach((r) => nucleo(s.cpu, ...r));
      [[262, 44], [318, 44], [262, 140], [318, 140]].forEach(([x, y]) => nucleo(s.cpu, x, y, 48, 90));
      const ne = bloque(396, 0, 272, 250, 'Neural Engine', '16 núcleos');
      for (let f = 0; f < 4; f++) for (let c = 0; c < 4; c++) nucleo(ne, 14 + c * 62, 44 + f * 50, 52, 42);
      s.gpu = bloque(0, 266, 450, 270, 'GPU', '6 núcleos');
      for (let f = 0; f < 2; f++) for (let c = 0; c < 3; c++) nucleo(s.gpu, 16 + c * 142, 46 + f * 112, 130, 100);
      bloque(466, 266, 202, 270, 'Imagen');
      const cache = bloque(0, 552, 668, 116, 'Caché del sistema');
      for (let i = 0; i < 12; i++) nucleo(cache, 14 + i * 54, 44, 46, 58);
      s.chipRotulo = el.querySelector('.chip-rotulo');
      s.chipRotulo.textContent = 'A17 Pro';
      s.llCpu = el.querySelector('.ll-cpu');
      s.llGpu = el.querySelector('.ll-gpu');

      // La alternativa con scroll también arma esta escena con el mismo código.
      [s.chipRotulo, s.llCpu, s.llGpu].forEach((nodo) => nodo.removeAttribute('style'));
      s.llCpu.innerHTML = '<div class="titulo">CPU</div><div class="detalle">Parakeet, de NVIDIA, convierte la llamada en texto.</div><div class="especificacion">2 núcleos de rendimiento · 4 de eficiencia</div>';
      s.llGpu.innerHTML = '<div class="titulo">GPU</div><div class="detalle">Gemma 4 E4B, de Google, lee la conversación con Metal.</div><div class="especificacion">6 núcleos</div>';

      // Las láminas representan el procesamiento de forma esquemática.
      const red = el.querySelector('.red svg');
      red.setAttribute('viewBox', '0 0 560 610');
      red.innerHTML = `
        <defs>
          <linearGradient id="silicio-modelo" x2="100%" y2="100%">
            <stop stop-color="#535359"/><stop offset=".38" stop-color="#252528"/>
            <stop offset=".73" stop-color="#151517"/><stop offset="1" stop-color="#39393c"/>
          </linearGradient>
          <linearGradient id="canto-modelo" x2="100%" y2="100%">
            <stop stop-color="#d3d3d8"/><stop offset=".43" stop-color="#77777d"/><stop offset="1" stop-color="#515156"/>
          </linearGradient>
          <pattern id="malla-modelo" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 3H5V8H12" fill="none" stroke="#bcbcc0" stroke-opacity=".23"/>
            <circle cx="5" cy="8" r="1" fill="#ceced3" fill-opacity=".36"/>
          </pattern>
          <path id="perfil-modelo" d="M16 0H195L212 17V306L197 322H16L0 306V16Z"/>
          <g id="plano-modelo">
            <use href="#perfil-modelo" x="5" y="5" fill="#111113" stroke="#525256" stroke-width="2"/>
            <use href="#perfil-modelo" fill="url(#silicio-modelo)" stroke="url(#canto-modelo)" stroke-width="2"/>
            <path d="M14 34V19L22 11H187L201 25V299L191 311H22L11 301V79" fill="none" stroke="#a4a4a8" stroke-opacity=".42"/>
            <rect x="27" y="39" width="158" height="230" rx="3" fill="url(#malla-modelo)" stroke="#bcbcc1" stroke-opacity=".19"/>
            <path d="M13 91H40L59 110H94L126 142H177L199 120
              M13 116H40L56 132H89L118 161H176L199 138
              M13 209H40L68 181H127L151 205H199
              M13 229H44L71 202H121L151 232H199
              M22 288H69L83 274H136L152 290H193" fill="none" stroke="#c9c9cc" stroke-opacity=".45"/>
          </g>
        </defs>
        <path class="senal-modelo entrada" d="M0 272H37L76 304"/>
        <path class="senal-modelo salida" d="M495 339H514L540 314H560"/>
        ${Array.from({ length: 5 }, (_, capa) => {
          const i = 4 - capa;
          return `<g transform="translate(${76 + i * 52} ${168 + i * 20}) matrix(1 -.25 0 1 0 0)">
            <use href="#plano-modelo"/>
            <use class="pulso-silicio" href="#perfil-modelo" fill="#b2b2b9" stroke="#fff" stroke-width="2" opacity="0"/>
          </g>`;
        }).join('')}
      `;
      s.senalEntrada = red.querySelector('.entrada');
      s.senalSalida = red.querySelector('.salida');
      s.laminas = [...red.querySelectorAll('.pulso-silicio')].reverse();
      const conversacion = el.querySelector('.modelo-conversacion');
      conversacion.insertAdjacentHTML('afterbegin', `
        <div class="etiqueta contexto">Conversación hasta el momento</div>
        <div class="linea-tr"><div class="quien">${LINEAS[0].quien}</div><div class="texto">${LINEAS[0].texto}</div></div>
      `);
      s.lineasModelo = [...conversacion.querySelectorAll('.linea-tr')];
      s.conversacion = conversacion;
      s.salida = el.querySelector('.riesgo');
      const numero = el.querySelector('.riesgo .numero');
      numero.innerHTML = `<span>${coma(riesgoAnterior)}</span><span>${coma(riesgoNuevo)}</span>`;
      [s.bajo, s.alto] = numero.children;
      s.relleno = el.querySelector('.medidor .relleno');
      s.umbral = el.querySelector('.medidor .umbral');
      s.umbral.style.left = `${umbral * 100}%`;
      s.umbral.firstElementChild.textContent = `umbral ${coma(umbral)}`;
      s.ambar = getComputedStyle(el).getPropertyValue('--ambar').trim();
      s.nota1 = el.querySelector('.riesgo .n1');
      s.nota2 = el.querySelector('.riesgo .n2');

      // Aviso grande.
      s.avisoGrande.querySelector('.titulo-aviso').innerHTML = `${htmlAlerta()}POSIBLE ESTAFA`;
      s.avisoGrande.querySelector('.motivo').textContent = AVISO.motivo;
      s.avisoGrande.querySelector('.accion').textContent = AVISO.accion;

      // Estado inicial.
      gsap.set(s.progreso.concat(s.flechas), { color: '#424245' });
      gsap.set(el.querySelector('.progreso'), { opacity: 0 });
      gsap.set([s.ondas, ...s.lineasTr, s.avisoGrande, ...Object.values(s.pies)], { opacity: 0 });
      gsap.set([s.vistaChip, s.vistaModelo], { autoAlpha: 0 });
      gsap.set([s.llCpu, s.llGpu, s.chipRotulo, s.conversacion, s.salida, ...s.lineasModelo, s.alto], { autoAlpha: 0 });
      gsap.set([s.avisoTel, s.placa, s.trasera], { autoAlpha: 0 });
      gsap.set([s.nota1, s.nota2], { opacity: 0 });

      // Los centros se miden con el mismo encuadre que tendrá cada punto de partida.
      s.plegado = { rotationX: 0, scale: 1, x: 0, y: 0 };
      s.abierto = { rotationX: 57, scale: 0.94, x: 316, y: 17 };
      s.giroAbierto = { rotationZ: -40 };
      s.frenteAbierto = { z: 308, x: -80, y: -15 };
      s.traseraAbierta = { z: -253, x: 72, y: 31 };
      gsap.set(s.iphone3d, s.abierto);
      gsap.set(s.giro, s.giroAbierto);
      gsap.set(s.frente, s.frenteAbierto);
      gsap.set(s.trasera, s.traseraAbierta);
      const c = enEscenario(s.chip);
      s.origenChip = `${c.cx}px ${c.cy}px`;
      gsap.set(s.iphone3d, s.plegado);
      gsap.set(s.giro, { rotationZ: 0 });
      gsap.set([s.frente, s.trasera], { z: 0, x: 0, y: 0 });

      const die = enEscenario(s.die);
      s.hastaDie = { x: die.cx - c.cx, y: die.cy - c.cy };
      s.planoCpu = { rotationX: 15, rotationZ: -11, x: 0, y: 0, scale: 1 };
      s.planoGpu = { rotationX: 9, rotationZ: -5, x: -26, y: 8, scale: 1.04 };
      gsap.set(s.die, s.planoGpu);
      const g = enEscenario(s.gpu);
      s.origenGpu = `${g.cx}px ${g.cy}px`;
      s.hastaModelo = { x: 960 - g.cx, y: 540 - g.cy };
      gsap.set(s.die, s.planoCpu);
    },

    paso(tl, p, inicio) {
      const luz = (i, color = '#f5f5f7') => {
        s.progreso.forEach((sp, k) => tl.to(sp, { color: k === i ? color : '#424245', duration: 0.6 }, inicio));
      };
      const movimiento = !s.movimientoReducido;
      const pulso = (en, desde) => {
        tl.to(s.conversacion, { '--lectura': 1, duration: 0.2 }, `${en}+=${desde}`);
        tl.to(s.senalEntrada, { opacity: 1, duration: 0.18 }, `${en}+=${desde + 0.1}`);
        tl.to(s.senalEntrada, { opacity: 0.25, duration: 0.32 }, `${en}+=${desde + 0.28}`);
        tl.to(s.laminas, { opacity: 0.72, duration: 0.18, stagger: 0.13 }, `${en}+=${desde + 0.2}`);
        tl.to(s.laminas, { opacity: 0, duration: 0.42, stagger: 0.13 }, `${en}+=${desde + 0.38}`);
        tl.to(s.senalSalida, { opacity: 1, duration: 0.16 }, `${en}+=${desde + 0.88}`);
        tl.to(s.senalSalida, { opacity: 0.25, duration: 0.4 }, `${en}+=${desde + 1.04}`);
        tl.to(s.conversacion, { '--lectura': 0, duration: 0.45 }, `${en}+=${desde + 0.74}`);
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
        tl.to([s.ondas, ...s.lineasTr, s.pies.asr], { opacity: 0, duration: 0.4 }, inicio);
        const pose = { duration: movimiento ? 1.45 : 0.01, ease: 'power3.inOut' };
        const abrir = `${inicio}+=0.25`;
        tl.to([s.placa, s.trasera], { autoAlpha: 1, duration: 0.52 }, abrir);
        tl.to(s.iphone3d, { ...s.abierto, ...pose }, abrir);
        tl.to(s.giro, { ...s.giroAbierto, ...pose }, abrir);
        tl.to(s.frente, { ...s.frenteAbierto, '--canto': 1, ...pose }, abrir);
        tl.to(s.trasera, { ...s.traseraAbierta, ...pose }, abrir);
        tl.to(s.estudio, { opacity: 1, duration: 1.1 }, abrir);
        tl.to(s.chip, { '--reflejo-chip': 1, duration: 0.7 }, `${inicio}+=0.95`);
        tl.to(s.pies.dentro, { opacity: 1, duration: 0.65 }, `${inicio}+=0.65`);
      }
      if (p === 3) {
        tl.to(s.pies.dentro, { opacity: 0, duration: 0.34 }, inicio);

        // El zoom toma como eje el A17 Pro del despiece y lleva ese punto al encapsulado.
        tl.set(s.camara, { transformOrigin: s.origenChip }, inicio);
        if (movimiento) {
          tl.to(s.camara, { ...s.hastaDie, scale: 6.4, duration: 1.18, ease: 'power2.inOut' }, inicio);
          tl.fromTo(s.die, { rotationX: 44, rotationZ: -39, scale: 0.42 },
            { ...s.planoCpu, duration: 1.3, ease: 'power3.out', immediateRender: false }, `${inicio}+=0.62`);
        }
        tl.to(s.camara, { opacity: 0, duration: 0.58 }, `${inicio}+=0.62`);
        tl.to(s.vistaChip, { autoAlpha: 1, duration: 0.55 }, `${inicio}+=0.63`);
        tl.to(s.chipRotulo, { autoAlpha: 1, duration: 0.58 }, `${inicio}+=1.04`);
        tl.to(s.pies.chip, { opacity: 1, duration: 0.55 }, `${inicio}+=1.15`);
        tl.to(s.cpu, { '--luz': 1, duration: 0.6 }, `${inicio}+=1.26`);
        tl.to(s.llCpu, { autoAlpha: 1, duration: 0.55 }, `${inicio}+=1.35`);
      }
      if (p === 4) {
        luz(1);
        tl.to(s.die, { ...s.planoGpu, duration: movimiento ? 1.05 : 0.01, ease: 'power2.inOut' }, inicio);
        tl.to(s.cpu, { '--luz': 0, duration: 0.46 }, inicio);
        tl.to(s.llCpu, { autoAlpha: 0, duration: 0.3 }, inicio);
        tl.to(s.gpu, { '--luz': 1, duration: 0.72 }, `${inicio}+=0.2`);
        tl.to(s.llGpu, { autoAlpha: 1, duration: 0.5 }, `${inicio}+=0.32`);
      }
      if (p === 5) {
        tl.to([s.pies.chip, s.chipRotulo, s.llGpu], { opacity: 0, duration: 0.35 }, inicio);

        // El segundo acercamiento parte del grupo de seis núcleos iluminado.
        tl.set(s.vistaChip, { transformOrigin: s.origenGpu }, inicio);
        if (movimiento) {
          tl.to(s.vistaChip, { ...s.hastaModelo, scale: 5, duration: 1.15, ease: 'power2.inOut' }, inicio);
          tl.fromTo(s.vistaModelo, { scale: 0.62, transformOrigin: '960px 540px' },
            { scale: 1, duration: 1.16, ease: 'power3.out', immediateRender: false }, `${inicio}+=0.6`);
        }
        tl.to(s.vistaChip, { autoAlpha: 0, duration: 0.48 }, `${inicio}+=0.62`);
        tl.to(s.vistaModelo, { autoAlpha: 1, duration: 0.54 }, `${inicio}+=0.62`);
        tl.to(s.pies.slm, { opacity: 1, duration: 0.55 }, `${inicio}+=1`);
        tl.to(s.conversacion, { autoAlpha: 1, duration: 0.5 }, `${inicio}+=1.08`);
        tl.to(s.lineasModelo.slice(0, 2), { autoAlpha: 1, duration: 0.42, stagger: 0.14 }, `${inicio}+=1.22`);
        pulso(inicio, 1.8);
        tl.to(s.salida, { autoAlpha: 1, duration: 0.42 }, `${inicio}+=2.88`);
        tl.to(s.relleno, { scaleX: riesgoAnterior, duration: 0.44, ease: 'power2.out' }, `${inicio}+=2.88`);
        tl.to(s.nota1, { opacity: 1, duration: 0.42 }, `${inicio}+=3.18`);
      }
      if (p === 6) {
        tl.to(s.nota1, { opacity: 0, duration: 0.32 }, inicio);
        tl.to(s.lineasModelo.slice(2), { autoAlpha: 1, duration: 0.5, stagger: 0.32 }, inicio);
        pulso(inicio, 0.94);

        const salida = 2.05;
        const duracion = 0.95;
        const cruce = salida + duracion * (umbral - riesgoAnterior) / (riesgoNuevo - riesgoAnterior);
        const color = colorRiesgo(riesgoNuevo);
        tl.to(s.relleno, { scaleX: riesgoNuevo, duration: duracion, ease: 'none' }, `${inicio}+=${salida}`);
        tl.set(s.relleno, { backgroundColor: s.ambar }, `${inicio}+=${cruce}`);
        tl.to(s.relleno, { backgroundColor: color, duration: 0.52 }, `${inicio}+=${cruce}`);
        tl.to(s.umbral, { '--cruce': 1, duration: 0.16 }, `${inicio}+=${cruce}`);
        tl.to(s.umbral, { '--cruce': 0.22, duration: 0.7 }, `${inicio}+=${cruce + 0.18}`);
        tl.set(s.umbral, { '--marca': 'var(--rojo)' }, `${inicio}+=${cruce}`);
        tl.set(s.bajo, { autoAlpha: 0 }, `${inicio}+=${cruce}`);
        tl.set(s.alto, { autoAlpha: 1, color }, `${inicio}+=${cruce}`);
        tl.to(s.nota2, { opacity: 1, duration: 0.5 }, `${inicio}+=${cruce + 0.14}`);
      }
      if (p === 7) {
        luz(2, '#ff453a');
        tl.to(s.estudio, { opacity: 0, duration: 0.8 }, inicio);
        tl.to(s.pies.slm, { opacity: 0, duration: 0.4 }, inicio);
        tl.to(s.vistaModelo, { autoAlpha: 0, scale: movimiento ? 0.7 : 1, duration: 0.82, ease: 'power2.in' }, inicio);
        tl.set(s.iphone3d, s.plegado, `${inicio}+=0.56`);
        tl.set(s.giro, { rotationZ: 0 }, `${inicio}+=0.56`);
        tl.set([s.placa, s.trasera], { autoAlpha: 0 }, `${inicio}+=0.56`);
        tl.set([s.frente, s.trasera], { z: 0, x: 0, y: 0 }, `${inicio}+=0.56`);
        tl.set(s.frente, { '--canto': 0 }, `${inicio}+=0.56`);
        tl.set(s.camara, { x: 0, y: 0, transformOrigin: '960px 540px' }, `${inicio}+=0.56`);
        tl.fromTo(s.camara, { scale: movimiento ? 1.48 : 1, opacity: 0 },
          { scale: 1, opacity: 1, duration: 1.2, ease: 'expo.out', immediateRender: false }, `${inicio}+=0.7`);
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
