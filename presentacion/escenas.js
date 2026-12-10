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

// El gris de lo que está «apagado» pero se tiene que seguir leyendo (--apagado en estilo.css).
const APAGADO = '#6e6e73';

// Números al azar que se repiten igual en cada carga: lo que se ensaya es lo que se ve en la defensa.
function azarFijo(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
  { n: '01', quien: 'Marta', texto: '¿Hola?' },
  { n: '02', quien: 'Número desconocido', texto: 'Buenas tardes, ¿hablo con la señora Marta Ruiz?' },
  { n: '03', quien: 'Marta', texto: 'Sí, ¿quién habla?' },
  { n: '04', quien: 'Número desconocido', texto: 'La llamo del banco. Hubo un problema con su cuenta y necesito confirmar unos datos con usted.' },
  { n: '05', quien: 'Marta', texto: 'Ah, no, no. Mire, yo no les voy a dar ningún dato.' },
  { n: '06', quien: 'Número desconocido', texto: 'No, señora, no queremos que nos comparta nada. Solo le leo los datos que tenemos y usted me confirma que está todo bien.' },
  { n: '07', quien: 'Marta', texto: 'Bueno… espere que busco la tarjeta.', pausa: 0.8 },
  { n: '08', quien: 'Número desconocido', texto: 'Tarjeta número cuatro, cinco, nueve, uno… terminada en ocho, cero, dos, seis.' },
  { n: '09', quien: 'Marta', texto: 'Sí, esa es.' },
  { n: '10', quien: 'Número desconocido', texto: 'Y el código de seguridad, los tres números de atrás: ocho, ocho, cinco.' },
  { n: '11', quien: 'Marta', texto: 'No, es ocho, siete, tres.' },
  { n: '12', quien: 'Número desconocido', texto: 'Perfecto, señora. Ya quedó resuelto.' },
];
const LINEA_CIERRE = { n: '13', quien: 'Marta', texto: '…Mire, mejor llamo yo al banco.' };

// Quien llama es siempre «Número desconocido», en la apertura y en el cierre: que era un falso banco lo entiende
// el público, no se anuncia.
// La apertura espera un clic en negro antes de sonar. El cierre arranca solo al llegar desde la pantalla anterior:
// quien habla dice su frase sobre esa pantalla y el mismo clic que la pasa hace sonar el teléfono.
function escenaLlamada({ conAviso, arrancaSola = false }) {
  const pasoQueArranca = arrancaSola ? 0 : 1;
  let corrida = null;
  let ocupada = false;
  let banco, marta, cajaBanco, cajaMarta, subtitulo, reloj, detector;
  let uno = false; // variante con un solo teléfono: la conversación se acumula al costado

  function reiniciar() {
    clearInterval(reloj);
    gsap.killTweensOf([cajaBanco, cajaMarta, subtitulo]);
    gsap.set([cajaBanco, cajaMarta], { opacity: 0, scale: 1 });
    gsap.set([banco.querySelector('.halo'), marta.querySelector('.halo')], { opacity: 0 });
    gsap.set(marta.querySelector('.aviso'), { autoAlpha: 0, y: 0 });
    fijarEstado(banco, 'saliente');
    fijarEstado(marta, 'entrante');
    fijarReloj(banco, 0);
    fijarReloj(marta, 0);
    subtitulo.innerHTML = '';
    gsap.set(subtitulo, { opacity: 1 });
    estadoDetector(false);
    if (detector) gsap.set(detector, { autoAlpha: 0 });
  }

  // El detector al pie del teléfono de Marta: atento mientras escucha, en rojo cuando avisa.
  function estadoDetector(avisa) {
    if (!detector) return;
    detector.classList.toggle('avisa', avisa);
    detector.querySelector('.oye').classList.toggle('quieto', avisa);
    detector.querySelector('.texto-estado').textContent = avisa ? 'Posible estafa' : 'Detector escuchando';
  }

  function hablar(quien) {
    if (uno) {
      gsap.to(cajaMarta, { opacity: 1, duration: 0.4 });
      gsap.to(marta.querySelector('.halo'), { opacity: quien === 'Marta' ? 1 : 0, duration: 0.4 });
      return;
    }
    const [habla, escucha] = quien === 'Marta' ? [cajaMarta, cajaBanco] : [cajaBanco, cajaMarta];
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
      caja.className = `linea-chat ${linea.quien === 'Marta' ? 'de-marta' : ''}`;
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
    // La apertura arranca corta, para que el minuto en que nadie habla no se alargue: un segundo de silencio y el
    // timbre lo justo para reconocerlo. En el cierre, el aviso llega a poco más de un segundo de la frase, que es lo
    // que tarda el detector. Su silencio es el único negro entre la pantalla anterior y el timbre.
    const t = conAviso
      ? { silencio: 1.5, timbres: 1, suena: 2.4, antesDelAviso: 1.5, aviso: 5 }
      : { silencio: 1.2, timbres: 1, suena: 2.4 };
    await c.esperar(t.silencio);
    if (c.cancelada) return;

    gsap.to([cajaBanco, cajaMarta], { opacity: 1, duration: 1.1, ease: 'power2.out' });
    Sonido.timbre(t.timbres);
    const aceptar = marta.querySelector('.aceptar');
    gsap.fromTo(aceptar, { scale: 1 }, { scale: 1.1, duration: 0.4, repeat: Math.round(t.suena / 0.4) - 1, yoyo: true, ease: 'sine.inOut' });
    await c.esperar(t.suena);
    if (c.cancelada) return;
    Sonido.pararTimbre();

    fijarEstado(banco, 'en-llamada');
    fijarEstado(marta, 'en-llamada');
    const t0 = performance.now();
    reloj = setInterval(() => {
      const s = (performance.now() - t0) / 1000;
      fijarReloj(banco, s);
      fijarReloj(marta, s);
    }, 250);
    if (detector) gsap.to(detector, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' });
    await c.esperar(0.5);

    const lineas = conAviso ? LINEAS.slice(0, 4) : LINEAS;
    for (const linea of lineas) {
      if (c.cancelada) return;
      hablar(linea.quien);
      mostrarSubtitulo(linea);
      await Sonido.voz(linea.n, c);
      if (c.cancelada) return;
      await c.esperar(linea.pausa ?? 0.3);
    }

    if (conAviso) {
      gsap.to(subtitulo, { opacity: 0, duration: 0.4 });
      await c.esperar(t.antesDelAviso);
      if (c.cancelada) return;
      Sonido.aviso();
      estadoDetector(true);
      gsap.to(cajaMarta, { opacity: 1, scale: 1, duration: 0.4 });
      gsap.to(cajaBanco, { opacity: 0.25, duration: 0.4 });
      gsap.fromTo(marta.querySelector('.aviso'), { autoAlpha: 0, y: -40 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'back.out(1.5)' });
      subtitulo.innerHTML = `<div class="aviso-texto"><span class="titulo-aviso">POSIBLE ESTAFA</span>${AVISO.motivo}<strong>${AVISO.accion}</strong></div>`;
      gsap.fromTo(subtitulo, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.3, ease: 'expo.out' });
      await c.esperar(t.aviso);
      if (c.cancelada) return;
      gsap.to(subtitulo, { opacity: 0, duration: 0.4 });
      await c.esperar(0.5);
      gsap.set(subtitulo, { opacity: 1, y: 0 });
      subtitulo.innerHTML = '';
      hablar('Marta');
      mostrarSubtitulo(LINEA_CIERRE);
      await Sonido.voz(LINEA_CIERRE.n, c);
      if (c.cancelada) return;
      await c.esperar(0.4);
    }

    clearInterval(reloj);
    Sonido.cortado();
    fijarEstado(banco, 'finalizada');
    fijarEstado(marta, 'finalizada');
    gsap.to(subtitulo, { opacity: 0, duration: 0.4 });
    await c.esperar(1.6);
    if (c.cancelada) return;
    gsap.to([cajaBanco, cajaMarta, detector].filter(Boolean), { opacity: 0, duration: 1.2, ease: 'power2.in' });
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
    pasos: pasoQueArranca + 1,
    preparar(el) {
      uno = el.classList.contains('uno');
      cajaBanco = el.querySelector('.tel-izq');
      cajaMarta = el.querySelector('.tel-der');
      subtitulo = el.querySelector('.subtitulo');
      detector = el.querySelector('.estado-detector');
      // El teléfono de quien llama no muestra a quién llama: con «Marta Ruiz» ahí, se leía como el teléfono de ella.
      banco = crearIphone({ estado: 'saliente' });
      marta = crearIphone({ quien: '+54 11 •••• 4821', estado: 'entrante' });
      cajaBanco.prepend(banco);
      cajaMarta.prepend(marta);
      LINEAS.concat([LINEA_CIERRE]).forEach((l) => Sonido.cargarVoz(l.n));
      reiniciar();
    },
    alPaso(p, direccion) {
      cancelar();
      if (p === pasoQueArranca && direccion === 'adelante') {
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
ESCENAS.cierre = escenaLlamada({ conAviso: true, arrancaSola: true });

// ---------- La inmersión: de la llamada al procesador y al modelo ----------

// Los pasos del HTML van de p0 a p8; tres siguen solos al anterior (data-sigue en index.html), así que la escena
// tiene seis clics. En p5 y p6 (los clics 4 y 5) aparecen las primeras frases de la llamada en la conversación que
// lee el modelo.
// Entran seguidas y en silencio, porque el orador habla encima. Con `index.html?voces` además suenan, y cada una
// entra cuando empieza a sonar: ahí los tiempos se arman con estas duraciones, en segundos. Si se cambian los audios
// 01 a 04, se actualizan acá (con `?voces`, la consola avisa si no coinciden).
const CON_VOCES = new URLSearchParams(location.search).has('voces');
const DURACION_VOZ = { '01': 0.93, '02': 2.77, '03': 2.26, '04': 4.87 };
const PAUSA_VOZ = 0.35;
const ENTRE_FRASES = 0.7; // sin voces: lo que tarda en entrar una frase antes de la siguiente

function vocesDesde(inicio, nombres) {
  let t = inicio;
  return nombres.map((n) => {
    const v = { n, en: t };
    t += CON_VOCES ? DURACION_VOZ[n] + PAUSA_VOZ : ENTRE_FRASES;
    return v;
  });
}

function finVoces(voces) {
  const ultima = voces[voces.length - 1];
  return ultima.en + (CON_VOCES ? DURACION_VOZ[ultima.n] : ENTRE_FRASES);
}

ESCENAS.inmersion = (() => {
  const s = {};
  const riesgoAnterior = 0.1;
  const riesgoNuevo = 0.6;
  const umbral = 0.3;
  const voces = {
    5: vocesDesde(1.3, ['01', '02']), // «¿Hola?» · «Buenas tardes, ¿hablo con la señora Marta Ruiz?»
    6: vocesDesde(0.3, ['03', '04']), // «Sí, ¿quién habla?» · «La llamo del banco…»
  };

  async function hacerSonar(lista) {
    const c = new Corrida();
    s.corrida = c;
    s.hablando = true;
    const t0 = performance.now();
    for (const v of lista) {
      const espera = v.en - (performance.now() - t0) / 1000;
      if (espera > 0) await c.esperar(espera);
      if (c.cancelada) return;
      await Sonido.voz(v.n, c);
      if (c.cancelada) return;
    }
    s.hablando = false;
  }

  function callar() {
    if (s.corrida) s.corrida.cancelar();
    s.corrida = null;
    s.hablando = false;
  }

  return {
    pasos: 9,
    preparar(el) {
      s.el = el;
      if (CON_VOCES) Object.keys(DURACION_VOZ).forEach((n) => {
        const a = Sonido.cargarVoz(n);
        const revisar = () => {
          if (Math.abs(a.duration - DURACION_VOZ[n]) > 0.25) {
            console.warn(`Inmersión: la voz ${n} dura ${a.duration.toFixed(2)} s y DURACION_VOZ dice ${DURACION_VOZ[n]} s.`);
          }
        };
        if (a.readyState >= 1) revisar(); else a.addEventListener('loadedmetadata', revisar, { once: true });
      });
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
      // En «Escucha» el texto sale escrito palabra por palabra, del lado del teléfono opuesto al que entra la voz.
      s.palabrasTr = s.lineasTr.map((linea) =>
        new SplitText(linea.querySelector('.texto'), { type: 'words', wordsClass: 'palabra' }).words);
      s.vistaChip = el.querySelector('.vista-chip');
      s.die = el.querySelector('.die');
      s.vistaModelo = el.querySelector('.vista-modelo');
      s.avisoGrande = el.querySelector('.aviso-grande');
      s.movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
      s.pies = {
        entra: el.querySelector('.p-entra'), sale: el.querySelector('.p-sale'),
        asr: el.querySelector('.p-asr'), dentro: el.querySelector('.p-dentro'),
        chip: el.querySelector('.p-chip'), slm: el.querySelector('.p-slm'),
      };

      // El teléfono de Marta, en llamada.
      s.tel = crearIphone({ quien: '+54 11 •••• 4821', estado: 'en-llamada' });
      fijarReloj(s.tel, 14);
      s.frente.appendChild(s.tel);
      s.avisoTel = s.tel.querySelector('.aviso');

      // La voz que entra: barras finas que laten en el lugar, cada una con su alto. El latido llega cada vez un poco
      // más tarde hacia la derecha, así que las crestas viajan hacia el teléfono; el paso desparejo las vuelve
      // tramos de distinto largo, como palabras.
      const azarVoz = azarFijo(23);
      for (let i = 0; i < 71; i++) {
        const b = document.createElement('b');
        b.style.setProperty('--alto', (0.3 + 0.7 * azarVoz()).toFixed(2));
        b.style.animationDelay = `${(i * 0.05 + 0.35 * Math.sin(i * 0.23) - 10).toFixed(3)}s`;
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
      s.llCpu.innerHTML = '<div class="titulo">CPU</div><div class="modelo">Parakeet, de NVIDIA</div><div class="detalle">Convierte la llamada en texto.</div><div class="especificacion">2 núcleos de rendimiento · 4 de eficiencia</div>';
      s.llGpu.innerHTML = '<div class="titulo">GPU</div><div class="modelo">Gemma 4 E4B, de Google</div><div class="detalle">Lee la conversación, con Metal.</div><div class="especificacion">6 núcleos</div>';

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
      s.patron = [...el.querySelectorAll('.vista-modelo .patron')];

      // Aviso grande.
      s.avisoGrande.querySelector('.titulo-aviso').innerHTML = `${htmlAlerta()}POSIBLE ESTAFA`;
      s.avisoGrande.querySelector('.motivo').textContent = AVISO.motivo;
      s.avisoGrande.querySelector('.accion').textContent = AVISO.accion;

      // Estado inicial.
      gsap.set(s.progreso.concat(s.flechas), { color: APAGADO });
      gsap.set(el.querySelector('.progreso'), { opacity: 0 });
      gsap.set([s.ondas, ...s.lineasTr, s.avisoGrande, ...Object.values(s.pies)], { opacity: 0 });
      gsap.set([s.vistaChip, s.vistaModelo], { autoAlpha: 0 });
      gsap.set([s.llCpu, s.llGpu, s.chipRotulo, s.conversacion, s.salida, ...s.lineasModelo, s.alto], { autoAlpha: 0 });
      gsap.set([s.avisoTel, s.placa, s.trasera], { autoAlpha: 0 });
      gsap.set([s.nota1, s.nota2], { opacity: 0 });
      if (s.patron.length) gsap.set(s.patron, { backgroundSize: '0% 100%' });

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
        s.progreso.forEach((sp, k) => tl.to(sp, { color: k === i ? color : APAGADO, duration: 0.6 }, inicio));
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
        tl.to(s.pies.entra, { opacity: 1, duration: 0.8 }, `${inicio}+=0.6`);
      }
      if (p === 1) {
        // La voz sigue entrando por un lado y por el otro sale el texto: cada palabra asoma desde el borde del
        // teléfono, con quién la dijo. Debajo, quién lo escribe: entra al principio, cuando se dice «un reconocedor
        // de voz», porque el clic que sigue llega apenas termina la frase.
        tl.to(s.pies.sale, { opacity: 1, duration: 0.5 }, inicio);
        tl.to(s.pies.asr, { opacity: 1, duration: 0.6 }, `${inicio}+=0.3`);
        let t = 0.3;
        s.lineasTr.forEach((linea, k) => {
          const palabras = s.palabrasTr[k];
          tl.fromTo(linea, { opacity: 0 }, { opacity: 1, duration: 0.3 }, `${inicio}+=${t}`);
          tl.fromTo(palabras, { opacity: 0, x: -34, filter: 'blur(8px)' },
            { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.45, ease: 'power2.out', stagger: 0.11 },
            `${inicio}+=${t + 0.15}`);
          t += 0.15 + palabras.length * 0.11 + 0.45;
        });
      }
      if (p === 2) {
        tl.to([s.ondas, ...s.lineasTr, s.pies.entra, s.pies.sale, s.pies.asr], { opacity: 0, duration: 0.4 }, inicio);
        // Se abre y entra al procesador casi de corrido (la pausa está en data-sigue): la CPU tiene que quedar
        // encendida mientras todavía se dice la frase, que es corta.
        const pose = { duration: movimiento ? 1.2 : 0.01, ease: 'power3.inOut' };
        const abrir = `${inicio}+=0.15`;
        tl.to([s.placa, s.trasera], { autoAlpha: 1, duration: 0.52 }, abrir);
        tl.to(s.iphone3d, { ...s.abierto, ...pose }, abrir);
        tl.to(s.giro, { ...s.giroAbierto, ...pose }, abrir);
        tl.to(s.frente, { ...s.frenteAbierto, '--canto': 1, ...pose }, abrir);
        tl.to(s.trasera, { ...s.traseraAbierta, ...pose }, abrir);
        tl.to(s.estudio, { opacity: 1, duration: 1.1 }, abrir);
        tl.to(s.chip, { '--reflejo-chip': 1, duration: 0.7 }, `${inicio}+=0.6`);
        tl.to(s.pies.dentro, { opacity: 1, duration: 0.5 }, `${inicio}+=0.4`);
      }
      if (p === 3) {
        // «Todo pasa dentro del teléfono» se queda mientras arranca el acercamiento, para que se llegue a leer.
        tl.to(s.pies.dentro, { opacity: 0, duration: 0.25 }, `${inicio}+=0.35`);

        // El zoom toma como eje el A17 Pro del despiece y lleva ese punto al encapsulado.
        tl.set(s.camara, { transformOrigin: s.origenChip }, inicio);
        if (movimiento) {
          tl.to(s.camara, { ...s.hastaDie, scale: 6.4, duration: 0.87, ease: 'power2.inOut' }, inicio);
          tl.fromTo(s.die, { rotationX: 44, rotationZ: -39, scale: 0.42 },
            { ...s.planoCpu, duration: 0.96, ease: 'power3.out', immediateRender: false }, `${inicio}+=0.46`);
        }
        tl.to(s.camara, { opacity: 0, duration: 0.43 }, `${inicio}+=0.46`);
        tl.to(s.vistaChip, { autoAlpha: 1, duration: 0.41 }, `${inicio}+=0.46`);
        tl.to(s.chipRotulo, { autoAlpha: 1, duration: 0.43 }, `${inicio}+=0.77`);
        tl.to(s.pies.chip, { opacity: 1, duration: 0.41 }, `${inicio}+=0.85`);
        tl.to(s.die, { '--foco': 1, duration: 0.44 }, `${inicio}+=0.93`);
        tl.to(s.cpu, { '--luz': 1, duration: 0.44 }, `${inicio}+=0.93`);
        tl.to(s.llCpu, { autoAlpha: 1, duration: 0.41 }, `${inicio}+=0.99`);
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
        // Las frases entran de a una; el modelo lee cuando termina la de quien llama.
        voces[5].forEach((v, k) => tl.to(s.lineasModelo[k], { autoAlpha: 1, duration: 0.42 }, `${inicio}+=${v.en}`));
        const lee = finVoces(voces[5]) + 0.3;
        pulso(inicio, lee);
        tl.to(s.salida, { autoAlpha: 1, duration: 0.42 }, `${inicio}+=${lee + 1.08}`);
        tl.to(s.relleno, { scaleX: riesgoAnterior, duration: 0.44, ease: 'power2.out' }, `${inicio}+=${lee + 1.08}`);
        tl.to(s.nota1, { opacity: 1, duration: 0.42 }, `${inicio}+=${lee + 1.38}`);
      }
      if (p === 6) {
        tl.to(s.nota1, { opacity: 0, duration: 0.32 }, inicio);
        voces[6].forEach((v, k) => tl.to(s.lineasModelo[2 + k], { autoAlpha: 1, duration: 0.5 }, `${inicio}+=${v.en}`));
        const lee = finVoces(voces[6]) + 0.3;
        pulso(inicio, lee);

        const salida = lee + 1.11;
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
        // Alguien que dice ser del banco, un problema que preocupa y un pedido de datos.
        if (s.patron.length) {
          tl.to(s.patron, { backgroundSize: '100% 100%', duration: 0.45, ease: 'power2.out', stagger: 0.55 },
            `${inicio}+=${salida + duracion + 0.5}`);
        }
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
      callar();
      if (CON_VOCES && voces[p] && direccion === 'adelante') hacerSonar(voces[p]);
      if (p === 7 && direccion === 'adelante') setTimeout(() => Sonido.aviso(), 1600);
    },
    alSalir: callar,
    // Mientras suenan las voces, → no hace nada (como en la llamada); S las corta.
    ocupada: () => s.hablando,
    saltar: callar,
  };
})();

// ---------- Escenas con gráficos ----------

const duracionVisual = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1;

ESCENAS.chat = {
  paso(tl, p, inicio, el) {
    const d = duracionVisual;
    const [pregunta, respuesta] = el.querySelectorAll('.burbuja');
    const corriente = el.querySelector('.corriente');
    const turnos = [...el.querySelectorAll('.turno')];
    // Un chat: una pregunta y una respuesta que se escribe.
    tl.fromTo(pregunta, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5 * d, ease: 'expo.out' }, `${inicio}+=0.35`);
    tl.fromTo(respuesta, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5 * d, ease: 'expo.out' }, `${inicio}+=0.85`);
    tl.fromTo(respuesta.querySelectorAll('i'), { scaleX: 0 },
      { scaleX: 1, duration: 0.4 * d, stagger: 0.16 * d, ease: 'power2.out' }, `${inicio}+=1`);
    // Más que eso: la conversación llega turno por turno y el modelo la va leyendo.
    tl.to(el.querySelector('.burbujas'), { opacity: 0.4, duration: 0.5 * d }, `${inicio}+=2`);
    tl.fromTo(corriente, { opacity: 0 }, { opacity: 1, duration: 0.4 * d }, `${inicio}+=2`);
    turnos.forEach((turno, k) => {
      tl.fromTo(turno.querySelectorAll('i'), { scaleX: 0 },
        { scaleX: 1, duration: 0.5 * d, stagger: 0.14 * d, ease: 'power2.out' }, `${inicio}+=${2.15 + k * 0.5 * d}`);
    });
    // El último turno se entibia: ya ve hacia dónde va.
    tl.to(turnos[2].querySelectorAll('i'), { backgroundColor: getComputedStyle(el).getPropertyValue('--ambar').trim() || '#ff9f0a',
      duration: 0.5 * d }, `${inicio}+=${2.15 + 1.5 * d + 0.35}`);
  },
};

// El especialista: la llamada en tres pistas. Las dos voces se turnan; la tercera no habla.
ESCENAS.especialista = {
  preparar(el) {
    const azar = azarFijo(11);
    el.querySelectorAll('.onda').forEach((onda) => {
      for (let i = 0; i < 54; i++) {
        const barra = document.createElement('b');
        barra.style.setProperty('--alto', (0.18 + 0.82 * azar()).toFixed(2));
        barra.style.setProperty('--dur', `${(0.7 + azar() * 0.7).toFixed(2)}s`);
        barra.style.setProperty('--desde', `${(-azar() * 1.4).toFixed(2)}s`);
        onda.appendChild(barra);
      }
    });
    const silencio = el.querySelector('.silencio');
    for (let i = 0; silencio && i < 54; i++) silencio.appendChild(document.createElement('b'));
  },
};

// Detrás de «Le puede pasar a cualquiera»: una sala de puntos en la que cada tanto le toca a uno distinto.
ESCENAS.cualquiera = {
  preparar(el) {
    const caja = el.querySelector('.gente');
    if (!caja) return;
    const azar = azarFijo(7);
    for (let i = 0; i < 17 * 9; i++) {
      const punto = document.createElement('i');
      const cada = 26 + azar() * 22;
      punto.style.setProperty('--cada', `${cada.toFixed(1)}s`);
      punto.style.setProperty('--desde', `${(-azar() * cada).toFixed(1)}s`);
      caja.appendChild(punto);
    }
  },
};

// Los cuatro cambios: al aparecer uno nuevo, los anteriores se atenúan para que se siga el que se está contando.
ESCENAS.camino = {
  paso(tl, p, inicio, el) {
    const hitos = [...el.querySelectorAll('.hito')];
    if (p >= 2) tl.to(hitos.slice(0, p - 1), { opacity: 0.45, duration: 0.5 * duracionVisual }, inicio);
  },
};

ESCENAS.prompt = {
  paso(tl, p, inicio, el) {
    const fragmento = el.querySelectorAll('.fragmento')[p];
    const marcas = fragmento ? fragmento.querySelectorAll('.resaltar') : [];
    if (marcas.length) {
      tl.fromTo(marcas, { backgroundSize: '0% 0.32em' },
        { backgroundSize: '100% 0.32em', duration: 0.48 * duracionVisual, ease: 'power2.out', stagger: 0.3 * duracionVisual },
        `${inicio}+=${p === 0 ? 0.9 : 1}`);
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
      const desplazar = duracionVisual === 1;
      el.querySelectorAll('.fichas-corpus').forEach((grupo, indice) => {
        tl.fromTo(grupo.children, { opacity: 0, x: desplazar ? -8 : 0, y: desplazar ? 14 : 0 },
          {
            opacity: 1, x: 0, y: 0, duration: 0.38 * duracionVisual, ease: 'power2.out',
            stagger: (i) => (Math.floor(i / 12) * 0.05 + (i % 12) * 0.042) * duracionVisual,
          }, `${inicio}+=${0.27 + indice * 0.18 * duracionVisual}`);
      });
    }
    if (p === 1) {
      const [desarrollo, reserva] = el.querySelectorAll('.grupo-corpus');
      tl.to(desarrollo, { x: -36, duration: 0.72 * duracionVisual, ease: 'power3.inOut' }, inicio);
      tl.to(reserva, { x: 36, duration: 0.72 * duracionVisual, ease: 'power3.inOut' }, inicio);
      tl.to(reserva.querySelector('.fichas-corpus'), { opacity: 0.68, duration: 0.44 * duracionVisual }, `${inicio}+=0.23`);
    }
  },
};

ESCENAS.tamanos = {
  preparar(el) {
    const anguloDorado = Math.PI * (3 - Math.sqrt(5));
    const giro = -Math.PI / 6;
    const cosGiro = Math.cos(giro);
    const senGiro = Math.sin(giro);

    for (const esfera of el.querySelectorAll('.circulo')) {
      const grande = esfera.classList.contains('grande');
      const cantidad = grande ? 4200 : 96;
      const puntos = [];
      // Proyección ortográfica del hemisferio visible de una esfera de Fibonacci.
      for (let i = 0; i < cantidad; i++) {
        const z = 1 - 2 * (i + 0.5) / cantidad;
        const radioParalelo = Math.sqrt(1 - z * z);
        const x = Math.cos(i * anguloDorado) * radioParalelo;
        const y = Math.sin(i * anguloDorado) * radioParalelo;
        const profundidad = z * cosGiro - x * senGiro;
        if (profundidad <= 0) continue;

        const px = 500 + 495 * (x * cosGiro + z * senGiro);
        const py = 500 + 495 * y;
        const radio = (grande ? 4.2 : 16) * (0.35 + 0.65 * profundidad);
        const r = radio.toFixed(1);
        const diametro = (2 * radio).toFixed(1);
        puntos.push(`M${(px - radio).toFixed(1)} ${py.toFixed(1)}a${r} ${r} 0 1 0 ${diametro} 0a${r} ${r} 0 1 0 -${diametro} 0z`);
      }
      esfera.querySelector('path').setAttribute('d', puntos.join(''));
    }
  },
  paso(tl, p, inicio, el) {
    const esfera = el.querySelector(`.circulo[data-paso="${p}"]`);
    const desplazar = duracionVisual === 1;
    const chico = p === 0;
    tl.fromTo(esfera,
      { opacity: 0, scale: desplazar ? (chico ? 0.78 : 0.96) : 1, y: desplazar ? 16 : 0 },
      { opacity: 1, scale: 1, y: 0, duration: (chico ? 0.76 : 1.04) * duracionVisual, ease: 'power3.out' },
      `${inicio}+=${chico ? 0.16 : 0}`);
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
    if (p === 0) {
      const casillas = el.querySelectorAll('.cuatro i');
      tl.fromTo(el.querySelector('.cuatro'), { opacity: 0 }, { opacity: 1, duration: 0.45 * duracionVisual }, inicio);
      tl.to(casillas[0], { backgroundColor: getComputedStyle(el).getPropertyValue('--ambar').trim() || '#ff9f0a',
        duration: 0.4 * duracionVisual }, `${inicio}+=0.7`);
    }
  },
};

ESCENAS['ia-celular'] = ESCENAS.dentro = {
  preparar(el) {
    const tel = crearIphone({ estado: 'detector' });
    const chip = document.getElementById('telefono-defensa-chip');
    tel.classList.add('telefono-defensa', 'telefono-defensa--detector');
    tel.querySelector('.fondo').appendChild(chip.content.cloneNode(true));
    el.querySelector('.telefono-defensa-soporte').appendChild(tel);
  },
  paso(tl, p, inicio, el) {
    if (p !== 0) return;
    const soporte = el.querySelector('.telefono-defensa-soporte');
    const movimiento = duracionVisual === 1;
    tl.fromTo(soporte,
      { opacity: 0, y: movimiento ? 24 : 0, scale: movimiento ? 0.94 : 1 },
      { opacity: 1, y: 0, scale: 1, duration: 0.84 * duracionVisual, ease: 'expo.out' },
      `${inicio}+=${soporte.dataset.retraso || 0}`);
  },
};

// «≈ 1 s»: quien llama termina de hablar, la barra tarda un segundo de verdad en llenarse y aparece el riesgo.
ESCENAS.segundo = {
  preparar(el) {
    const voz = el.querySelector('.voz');
    const azar = azarFijo(3);
    for (let i = 0; i < 34; i++) {
      const barra = document.createElement('b');
      // Una frase: arranca, sube y se apaga al final.
      const envolvente = Math.sin(Math.PI * Math.min(1, (i + 2) / 30)) ** 0.6;
      barra.style.setProperty('--alto', (0.12 + 0.88 * envolvente * (0.35 + 0.65 * azar())).toFixed(2));
      voz.appendChild(barra);
    }
    const respuesta = el.querySelector('.respuesta');
    respuesta.textContent = coma(0.6);
    respuesta.style.color = colorRiesgo(0.6);
  },
  paso(tl, p, inicio, el) {
    if (p !== 0) return;
    const real = el.querySelector('.segundo-real');
    const lleno = el.querySelector('.espera i');
    const respuesta = el.querySelector('.respuesta');
    tl.fromTo(real, { opacity: 0 }, { opacity: 1, duration: 0.5 }, `${inicio}+=0.6`);
    tl.fromTo(real.querySelectorAll('.voz b'), { scaleY: 0 },
      { scaleY: 1, duration: 0.3, ease: 'power2.out', stagger: { amount: 1.2 * duracionVisual } }, `${inicio}+=0.8`);
    // 1,04 s de mediana en el iPhone 15 Pro Max: la barra tarda eso mismo.
    tl.fromTo(lleno, { scaleX: 0 }, { scaleX: 1, duration: 1.04, ease: 'none' }, `${inicio}+=2.4`);
    tl.fromTo(respuesta, { opacity: 0, scale: 0.8 },
      { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, `${inicio}+=3.44`);
  },
};
