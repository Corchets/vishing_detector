// Modo ensayo: index.html?ensayo muestra, al lado de cada pantalla, quién habla, qué dice en este paso y qué hace
// el próximo clic. El texto sale de notas.js, que se arma con notas.py a partir del guion.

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
    <div class="ens-ahora"></div>
    <div class="ens-proximo"><div class="ens-titulo">Próximo clic</div><div class="ens-cuerpo"></div></div>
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

  function htmlPaso(segs) {
    if (!segs || !segs.length) return '<p class="ens-nota">Nadie habla.</p>';
    let anterior = null;
    return segs.map((s) => {
      if (s.n) return `<p class="ens-nota">${escapar(s.n)}</p>`;
      const nombre = s.o !== anterior ? `<span class="ens-orador" style="--c:${COLORES_ORADOR[s.o] || '#f5f5f7'}">${s.o}</span>` : '';
      anterior = s.o;
      return `<p class="ens-texto">${nombre}${escapar(s.t)}</p>`;
    }).join('');
  }

  function primero(segs) {
    const s = (segs || []).find((x) => x.t) || (segs || [])[0];
    if (!s) return '<span class="ens-nota">Nadie habla.</span>';
    const t = s.t || s.n;
    const corto = t.length > 140 ? `${t.slice(0, 140)}…` : t;
    return s.t ? `<span style="color:${COLORES_ORADOR[s.o] || '#f5f5f7'}">${s.o}:</span> ${escapar(corto)}`
      : `<span class="ens-nota">${escapar(corto)}</span>`;
  }

  function mostrar(id, paso, escenas, i) {
    const nota = NOTAS[id];
    const total = escenas[i].pasos;
    $('.ens-donde').textContent = `${i + 1}/${escenas.length} · ${id} · paso ${paso + 1}/${total}`;
    if (!nota) {
      $('.ens-bloque').textContent = '';
      $('.ens-ahora').innerHTML = '<p class="ens-aviso">Esta escena no está en el guion.</p>';
      $('.ens-proximo .ens-cuerpo').innerHTML = '';
      return;
    }
    $('.ens-bloque').textContent = `${nota.bloque} · ${nota.pantalla}`;
    let html = htmlPaso(nota.pasos[paso]);
    if (nota.pasos.length !== total) {
      html += `<p class="ens-aviso">El guion tiene ${nota.pasos.length} pasos para esta escena y la presentación ${total}.</p>`;
    }
    $('.ens-ahora').innerHTML = html;

    let proximo;
    if (paso + 1 < total) {
      proximo = `<span class="ens-marca">[→] en esta pantalla</span>${primero(nota.pasos[paso + 1])}`;
    } else if (i + 1 < escenas.length) {
      const sig = escenas[i + 1].id;
      const ns = NOTAS[sig];
      proximo = `<span class="ens-marca">Pantalla siguiente: ${sig}</span>${ns ? primero(ns.pasos[0]) : ''}`;
    } else {
      proximo = '<span class="ens-nota">Fin.</span>';
    }
    $('.ens-proximo .ens-cuerpo').innerHTML = proximo;
  }

  return { mostrar };
})();
