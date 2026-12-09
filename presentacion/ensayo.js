// Modo ensayo: index.html?ensayo muestra, al lado de cada pantalla, quién habla, qué dice en este paso y qué hace
// el próximo clic. El texto sale de notas.js, que se arma con notas.py a partir del guion.
// Para practicar cuándo se aprieta: el texto de cada paso termina con la marca [→] (ahí va el clic), una barra
// muestra cuánto le falta a la animación en curso y el recuadro de abajo dice cuánto dura la del clic que sigue.

const COLORES_ORADOR = { Mateo: '#ff9f0a', Luciano: '#64d2ff', Ignacio: '#30d158', Evaristo: '#bf5af2' };

const Ensayo = (() => {
  if (!new URLSearchParams(location.search).has('ensayo') || typeof NOTAS === 'undefined') return null;

  window.ANCHO_PANEL = 640;
  document.body.classList.add('ensayo');

  const panel = document.createElement('aside');
  panel.id = 'ensayo';
  panel.innerHTML = `
    <div class="ens-cabecera"><span class="ens-donde"></span><span class="ens-reloj">00:00</span></div>
    <div class="ens-bloque"></div>
    <div class="ens-estado"><div class="ens-barra"><i></i></div><span class="ens-estado-texto"></span></div>
    <div class="ens-ahora"></div>
    <div class="ens-proximo"><div class="ens-titulo">Al terminar de decirlo: clic</div><div class="ens-cuerpo"></div></div>
    <div class="ens-pie">→ o clic avanza · ← o clic derecho retrocede · S corta la llamada · E cierra el guion · <a href="guion.html" target="_blank">hoja por orador</a></div>`;
  document.body.appendChild(panel);
  const $ = (sel) => panel.querySelector(sel);

  let inicio = null;
  const arrancarReloj = () => { if (!inicio) inicio = performance.now(); };
  document.addEventListener('keydown', arrancarReloj);
  document.addEventListener('click', arrancarReloj);
  setInterval(() => {
    if (!inicio) return;
    const s = Math.floor((performance.now() - inicio) / 1000);
    $('.ens-reloj').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }, 500);

  const escapar = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  // `clic` es la marca [→] al final de lo último que se dice en el paso: ahí se aprieta.
  function htmlPaso(segs, clic) {
    if (!segs || !segs.length) return `<p class="ens-nota">Nadie habla.${clic}</p>`;
    let anterior = null;
    let ultimoDicho = -1;
    segs.forEach((s, k) => { if (s.t) ultimoDicho = k; });
    const donde = ultimoDicho >= 0 ? ultimoDicho : segs.length - 1;
    return segs.map((s, k) => {
      const marca = k === donde ? clic : '';
      if (s.n) return `<p class="ens-nota">${escapar(s.n)}${marca}</p>`;
      const nombre = s.o !== anterior ? `<span class="ens-orador" style="--c:${COLORES_ORADOR[s.o] || '#f5f5f7'}">${s.o}</span>` : '';
      anterior = s.o;
      return `<p class="ens-texto">${nombre}${escapar(s.t)}${marca}</p>`;
    }).join('');
  }

  // Lo primero que pasa con el clic que sigue: lo que se mueve en pantalla, si el guion lo dice, y cómo empieza
  // lo que se dice encima.
  function primero(segs) {
    const lista = segs || [];
    if (!lista.length) return '<span class="ens-nota">Nadie habla.</span>';
    const corto = (t) => escapar(t.length > 140 ? `${t.slice(0, 140)}…` : t);
    const dicho = lista.find((x) => x.t);
    const nota = lista[0].n ? `<span class="ens-nota">${corto(lista[0].n)}</span>` : '';
    const texto = dicho ? `<span style="color:${COLORES_ORADOR[dicho.o] || '#f5f5f7'}">${dicho.o}:</span> ${corto(dicho.t)}` : '';
    return [nota, texto].filter(Boolean).join('<br>');
  }

  const segundos = (s) => `${s.toFixed(1).replace('.', ',')} s`;

  // Cuánto dura lo que mueve un clic: de la etiqueta a<k> a la p<k> de la línea de tiempo de la escena.
  function duracionClic(esc, k) {
    const e = esc.tl.labels;
    return (e[`p${k}`] ?? 0) - (e[`a${k}`] ?? 0);
  }

  // La barra de arriba: mientras la animación del último clic se mueve, cuánto le falta; después, que ya se puede
  // apretar. `animacion` y `estado` son de motor.js.
  let escenasMotor = null;
  setInterval(() => {
    if (!escenasMotor || typeof estado === 'undefined') return;
    const esc = escenasMotor[estado.i];
    const caja = $('.ens-estado');
    const barra = $('.ens-barra i');
    const texto = $('.ens-estado-texto');
    const anim = typeof animacion !== 'undefined' ? animacion : null;
    let modo = 'listo';
    if (esc.def.ocupada && esc.def.ocupada()) {
      modo = 'llamada';
      barra.style.transform = 'scaleX(1)';
      texto.textContent = 'Suena la llamada: no se toca nada';
    } else if (anim && anim.progress() < 1 && anim.duration() > 0.05) {
      modo = 'animando';
      barra.style.transform = `scaleX(${anim.progress()})`;
      texto.textContent = `Animación: ${segundos(anim.time())} de ${segundos(anim.duration())} · se habla encima`;
    } else {
      barra.style.transform = 'scaleX(1)';
      texto.textContent = 'Pantalla quieta: el clic va al terminar la frase';
    }
    caja.dataset.modo = modo;
  }, 80);

  function mostrar(id, paso, escenas, i) {
    escenasMotor = escenas;
    const nota = NOTAS[id];
    const total = escenas[i].pasos;
    const hayMas = paso + 1 < total || i + 1 < escenas.length;
    const clic = hayMas ? ' <span class="ens-clic">[→]</span>' : '';
    $('.ens-donde').textContent = `${i + 1}/${escenas.length} · ${id} · paso ${paso + 1}/${total}`;
    if (!nota) {
      $('.ens-bloque').textContent = '';
      $('.ens-ahora').innerHTML = '<p class="ens-aviso">Esta escena no está en el guion.</p>';
      $('.ens-proximo .ens-cuerpo').innerHTML = '';
      return;
    }
    $('.ens-bloque').textContent = `${nota.bloque} · ${nota.pantalla}`;
    let html = htmlPaso(nota.pasos[paso], clic);
    if (nota.pasos.length !== total) {
      html += `<p class="ens-aviso">El guion tiene ${nota.pasos.length} pasos para esta escena y la presentación ${total}.</p>`;
    }
    $('.ens-ahora').innerHTML = html;

    let proximo;
    const mueve = (d) => (d > 0.05 ? ` · se mueve ${segundos(d)}` : '');
    if (paso + 1 < total) {
      proximo = `<span class="ens-marca">[→] en esta pantalla${mueve(duracionClic(escenas[i], paso + 1))}</span>${primero(nota.pasos[paso + 1])}`;
    } else if (i + 1 < escenas.length) {
      const sig = escenas[i + 1].id;
      const ns = NOTAS[sig];
      proximo = `<span class="ens-marca">[→] pantalla siguiente: ${sig}${mueve(duracionClic(escenas[i + 1], 0))}</span>${ns ? primero(ns.pasos[0]) : ''}`;
    } else {
      proximo = '<span class="ens-nota">Fin.</span>';
    }
    $('.ens-proximo .ens-cuerpo').innerHTML = proximo;
  }

  return { mostrar };
})();
