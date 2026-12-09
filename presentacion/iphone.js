// iPhone dibujado en HTML y CSS. Mide 25em × 52,1em: el tamaño se fija con font-size en el contenedor.

const ICONOS = {
  tel: '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>',
  mic: '<path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z"/><path d="M3.3 2.3 21.7 20.7" stroke="#fff" stroke-width="2"/>',
  teclado: '<circle cx="6" cy="5" r="1.7"/><circle cx="12" cy="5" r="1.7"/><circle cx="18" cy="5" r="1.7"/><circle cx="6" cy="11" r="1.7"/><circle cx="12" cy="11" r="1.7"/><circle cx="18" cy="11" r="1.7"/><circle cx="6" cy="17" r="1.7"/><circle cx="12" cy="17" r="1.7"/><circle cx="18" cy="17" r="1.7"/><circle cx="12" cy="22" r="1.4"/>',
  altavoz: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  mas: '<path d="M11 4h2v16h-2z"/><path d="M4 11h16v2H4z"/>',
  video: '<rect x="2" y="6" width="13" height="12" rx="3"/><path d="M16 10.5 22 7v10l-6-3.5z"/>',
  contacto: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0z"/>',
  alerta: '<path d="M12 2 1 21h22L12 2zm1 15h-2v-2h2v2zm0-4h-2V9h2v4z"/>',
};

function svg(nombre) {
  return `<svg viewBox="0 0 24 24">${ICONOS[nombre]}</svg>`;
}

const SENAL = '<svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="#fff"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="#fff"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#fff"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#fff"/></svg>';
const BATERIA = '<svg viewBox="0 0 27 12"><rect x="0.5" y="0.5" width="23" height="11" rx="3.2" fill="none" stroke="rgba(255,255,255,.45)"/><rect x="2" y="2" width="15" height="8" rx="1.8" fill="#fff"/><rect x="24.5" y="4" width="2" height="4" rx="1" fill="rgba(255,255,255,.45)"/></svg>';

const AVISO = {
  motivo: 'Los bancos nunca llaman sin previo aviso para pedir datos o confirmar problemas de cuenta.',
  accion: 'Cortá y llamá vos al número oficial.',
};

// Sin `quien`, la cabecera muestra una silueta: un teléfono del que no se sabe de quién es.
function crearIphone({ quien = '', estado = 'en-llamada', hora = '19:02' } = {}) {
  const el = document.createElement('div');
  el.className = 'iphone';
  el.dataset.estado = estado;
  el.innerHTML = `
    <div class="halo"></div>
    <div class="iphone-marco">
      <div class="boton b-accion"></div><div class="boton b-vol1"></div><div class="boton b-vol2"></div><div class="boton b-encendido"></div>
      <div class="iphone-bisel">
        <div class="iphone-pantalla">
          <div class="fondo"></div>
          <div class="barra-estado"><span class="hora">${hora}</span><span>${SENAL}${BATERIA}</span></div>
          <div class="isla"></div>
          <div class="cabecera">
            ${quien ? `<div class="quien-llama">${quien}</div>` : `<div class="silueta">${svg('contacto')}</div>`}
            <div class="estado-llamada">
              <span data-solo="entrante">llamada entrante</span>
              <span data-solo="saliente">llamando…</span>
              <span data-solo="en-llamada" class="reloj">00:00</span>
              <span data-solo="finalizada">llamada finalizada</span>
            </div>
          </div>
          <div class="entrante" data-solo="entrante">
            <div class="btn"><div class="circ rojo grande">${svg('tel').replace('<svg', '<svg style="transform:rotate(135deg)"')}</div>Rechazar</div>
            <div class="btn"><div class="circ verde grande aceptar">${svg('tel')}</div>Aceptar</div>
          </div>
          <div class="en-curso" data-solo="saliente en-llamada">
            <div class="grilla">
              <div class="btn"><div class="circ">${svg('mic')}</div>silenciar</div>
              <div class="btn"><div class="circ">${svg('teclado')}</div>teclado</div>
              <div class="btn"><div class="circ">${svg('altavoz')}</div>altavoz</div>
              <div class="btn"><div class="circ">${svg('mas')}</div>agregar</div>
              <div class="btn"><div class="circ">${svg('video')}</div>FaceTime</div>
              <div class="btn"><div class="circ">${svg('contacto')}</div>contactos</div>
            </div>
            <div class="btn cortar"><div class="circ rojo grande">${svg('tel')}</div></div>
          </div>
          <div class="aviso">
            <div class="aviso-titulo">${svg('alerta')}POSIBLE ESTAFA</div>
            <div class="aviso-motivo">${AVISO.motivo}</div>
            <div class="aviso-accion">${AVISO.accion}</div>
          </div>
          <div class="reflejo"></div>
        </div>
      </div>
    </div>`;
  return el;
}

function fijarEstado(iphone, estado) {
  iphone.dataset.estado = estado;
}

function fijarReloj(iphone, segundos) {
  const m = String(Math.floor(segundos / 60)).padStart(2, '0');
  const s = String(Math.floor(segundos % 60)).padStart(2, '0');
  iphone.querySelector('.reloj').textContent = `${m}:${s}`;
}

function htmlAlerta() {
  return svg('alerta');
}
