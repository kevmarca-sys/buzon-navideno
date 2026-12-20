// =====================================================
//  NIEVE: copos suaves, con profundidad y viento
// =====================================================
const canvas = document.getElementById('nieve');
const ctx = canvas.getContext('2d');
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const pocoMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = 0, H = 0;
const copos = [];

const sprite = document.createElement('canvas');
sprite.width = sprite.height = 64;
(() => {
  const g = sprite.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.85)');
  grad.addColorStop(0.7, 'rgba(255,255,255,.25)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
})();

function nuevoCopo(arriba) {
  const bokeh = Math.random() < 0.03;
  const z = bokeh ? 1 : Math.pow(Math.random(), 1.7);
  return {
    x: Math.random() * W, y: arriba ? -20 : Math.random() * H, z,
    r: bokeh ? 7 + Math.random() * 5 : 0.7 + z * 3,
    a: bokeh ? 0.16 : 0.3 + z * 0.65,
    vy: 18 + z * 55, fase: Math.random() * Math.PI * 2, vaiven: 0.6 + Math.random() * 1.2
  };
}
function ajustarCanvas() {
  W = innerWidth; H = innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const cantidad = Math.round(Math.min(160, (W * H) / (W < 640 ? 9000 : 7500)) * (pocoMovimiento ? 0.3 : 1));
  while (copos.length < cantidad) copos.push(nuevoCopo(false));
  copos.length = cantidad;
}
ajustarCanvas();
addEventListener('resize', ajustarCanvas);

let viento = 0, vientoMeta = 0, ultimo = performance.now();
setInterval(() => { vientoMeta = (Math.random() - 0.45) * 40; }, 4500);
(function nevar(t) {
  const dt = Math.min((t - ultimo) / 1000, 0.05) || 0.016;
  ultimo = t;
  viento += (vientoMeta - viento) * dt * 0.6;
  ctx.clearRect(0, 0, W, H);
  for (const c of copos) {
    c.fase += dt * c.vaiven;
    c.y += c.vy * dt;
    c.x += (viento * (0.4 + c.z) + Math.sin(c.fase) * 12 * (0.3 + c.z)) * dt;
    if (c.y > H + 20 || c.x < -30 || c.x > W + 30) Object.assign(c, nuevoCopo(true));
    ctx.globalAlpha = c.a;
    const s = c.r * 4;
    ctx.drawImage(sprite, c.x - s / 2, c.y - s / 2, s, s);
  }
  requestAnimationFrame(nevar);
})(performance.now());

// =====================================================
//  GUIRNALDA DE PINO: ramas, luces, lazos y adornos colgantes
// =====================================================
const LUCES = [
  { c: '#ff4040', c2: '#9e0f1d', glow: 'rgba(255,60,60,.6)' },
  { c: '#ffc54d', c2: '#b06f12', glow: 'rgba(255,196,80,.6)' },
  { c: '#4aa8ff', c2: '#1450a3', glow: 'rgba(74,168,255,.6)' },
  { c: '#fff3c4', c2: '#d6b25e', glow: 'rgba(255,240,190,.6)' },
  { c: '#ff62c3', c2: '#9c1a6b', glow: 'rgba(255,98,195,.5)' }
];
const ESFERAS = [
  ['#ff4d5e', '#8e0f22'], ['#f7d26b', '#a8761a'], ['#5aa9ff', '#173f8a'],
  ['#e9eef5', '#8a97a8'], ['#3fcf7f', '#0c5a31'], ['#c46bff', '#5b1a8a']
];
const azar = (a, b) => a + Math.random() * (b - a);

function crearGuirnalda() {
  const cont = document.getElementById('guirnalda');
  const ancho = cont.clientWidth;
  if (!ancho) return;
  const movil = ancho < 640;
  const n = Math.max(2, Math.round(ancho / (movil ? 150 : 240)));
  const paso = ancho / n;
  const yA = 6, yC = movil ? 62 : 74;  // altura de amarre y de la curva
  const punto = (i, t) => {           // punto en la curva i (bezier cuadrática)
    const x0 = i * paso, x1 = (i + 1) * paso, cx = x0 + paso / 2;
    return {
      x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1,
      y: (1 - t) ** 2 * yA + 2 * (1 - t) * t * yC + t * t * yA
    };
  };

  let html = '';
  // 1) ramas de pino en tres capas para dar volumen
  ['atras', 'medio', 'frente'].forEach((capa, k) => {
    const cada = movil ? 7 : 8;
    for (let i = 0; i < n; i++) {
      const pasos = Math.ceil(paso / cada);
      for (let s = 0; s <= pasos; s++) {
        const p = punto(i, s / pasos);
        const tam = (k === 0 ? azar(34, 44) : k === 1 ? azar(26, 34) : azar(16, 24)) * (movil ? 0.85 : 1);
        html += `<span class="rama ${capa}" style="left:${(p.x + azar(-4, 4)).toFixed(1)}px;top:${(p.y + azar(-5, 6)).toFixed(1)}px;width:${tam.toFixed(0)}px;height:${tam.toFixed(0)}px;--g:${azar(0, 360).toFixed(0)}deg"></span>`;
      }
    }
  });

  // 2) luces entre las ramas
  let li = 0;
  for (let i = 0; i < n; i++) {
    const cuantas = movil ? 4 : 6;
    for (let s = 0; s < cuantas; s++) {
      const p = punto(i, (s + 0.5) / cuantas);
      const col = LUCES[li++ % LUCES.length];
      html += `<span class="foco${Math.random() < 0.25 ? ' fija' : ''}" style="left:${p.x.toFixed(1)}px;top:${(p.y + azar(-6, 8)).toFixed(1)}px;
        --c:${col.c};--c2:${col.c2};--glow:${col.glow};--r:${azar(-40, 40).toFixed(0)}deg;
        --t:${azar(1.4, 3.6).toFixed(2)}s;--d:${(-azar(0, 3)).toFixed(2)}s"><i class="vidrio"></i></span>`;
    }
  }

  // 3) adornos colgando (esferas y estrellas)
  for (let i = 0; i < n; i++) {
    const posiciones = [0.28, 0.5, 0.72];
    posiciones.forEach((t, j) => {
      const p = punto(i, t);
      const estrella = Math.random() < 0.25;
      const tam = estrella ? azar(movil ? 18 : 22, movil ? 24 : 30) : azar(movil ? 18 : 24, movil ? 26 : 36);
      const largo = j === 1 ? azar(movil ? 26 : 30, movil ? 56 : 70) : azar(10, movil ? 26 : 34);
      const [b1, b2] = ESFERAS[Math.floor(Math.random() * ESFERAS.length)];
      const forma = estrella
        ? `<i class="estrella" style="--tam:${tam.toFixed(0)}px"></i>`
        : `<i class="tapa"></i><i class="esfera${Math.random() < 0.4 ? ' franja' : ''}" style="--tam:${tam.toFixed(0)}px;--b1:${b1};--b2:${b2}"></i>`;
      html += `<span class="colgante" style="left:${(p.x - 12).toFixed(1)}px;top:${(p.y + 8).toFixed(1)}px;width:24px;
        --largo:${largo.toFixed(0)}px;--m:${azar(2.8, 5).toFixed(2)}s;--md:${(-azar(0, 4)).toFixed(2)}s">
        <i class="hilo"></i>${forma}</span>`;
    });
  }

  // 4) lazos en los puntos de amarre
  for (let i = 0; i <= n; i++) html += `<span class="lazo" style="left:${(i * paso).toFixed(1)}px;top:${yA}px"><i></i></span>`;

  cont.innerHTML = html;
}
crearGuirnalda();
let anchoPrevio = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === anchoPrevio) return;
  anchoPrevio = innerWidth;
  clearTimeout(crearGuirnalda.t);
  crearGuirnalda.t = setTimeout(crearGuirnalda, 200);
});

// =====================================================
//  UTILIDADES
// =====================================================
const $ = id => document.getElementById(id);
const escapar = t => String(t).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fechaLocal = () => new Date().toLocaleDateString('en-CA');

function textoFecha(f) {
  const [a, m, d] = f.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-EC', { day: 'numeric', month: 'long' });
}
function aviso(texto) {
  const a = $('aviso');
  a.textContent = texto;
  a.classList.add('visible');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => a.classList.remove('visible'), 4000);
}
function confeti() {
  const cols = ['#c41e3a', '#e9b949', '#1fa463', '#3d8bfd', '#fff'];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('div');
    c.className = 'confeti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = cols[i % cols.length];
    c.style.animationDuration = (Math.random() * 2 + 2.5) + 's';
    c.style.animationDelay = (Math.random() * 1.2) + 's';
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 5000);
  }
}
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); }
  catch {
    const t = document.createElement('textarea');
    t.value = texto; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
  }
}
async function pedir(url, opciones = {}) {
  const r = await fetch(url, opciones);
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(datos.error || 'Algo salió mal'), { status: r.status });
  return datos;
}

document.querySelectorAll('.anio').forEach(el => el.textContent = new Date().getFullYear());
$('fechaCarta').textContent = new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });

// =====================================================
//  MIS BUZONES (guardados en este navegador)
// =====================================================
const misBuzones = {
  todos() { try { return JSON.parse(localStorage.getItem('mis_buzones')) || []; } catch { return []; } },
  guardar(b) {
    const lista = this.todos().filter(x => x.slug !== b.slug);
    lista.unshift({ slug: b.slug, nombre: b.nombre, clave: b.clave });
    try { localStorage.setItem('mis_buzones', JSON.stringify(lista)); } catch {}
  },
  quitar(slug) { try { localStorage.setItem('mis_buzones', JSON.stringify(this.todos().filter(x => x.slug !== slug))); } catch {} },
  clave(slug) { return (this.todos().find(x => x.slug === slug) || {}).clave; }
};

const enlacePublico = slug => `${location.origin}/?b=${slug}`;
const enlacePrivado = (slug, clave) => `${location.origin}/?b=${slug}&k=${clave}`;
const ICONO_WA = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';

function htmlCompartir(slug, clave) {
  const link = enlacePublico(slug);
  const texto = encodeURIComponent(`🎄 ¡Escríbeme una carta navideña! La abriré el 25 de diciembre 🎁\n${link}`);
  return `
    <div class="compartir">
      <a class="btn btn-whatsapp btn-grande btn-ancho" href="https://wa.me/?text=${texto}" target="_blank" rel="noopener">${ICONO_WA} Compartir en WhatsApp</a>
      <p class="texto-peq">Para tu <b>estado</b>: copia el enlace y pégalo en un estado de texto 📲</p>
      <div class="enlace-fila">
        <input type="text" value="${escapar(link)}" readonly aria-label="Enlace de tu buzón">
        <button type="button" class="btn btn-dorado btn-peq" data-copiar="${escapar(link)}">Copiar</button>
      </div>
      <button type="button" class="btn btn-oscuro btn-peq btn-ancho" data-compartir="${escapar(link)}">Compartir en otra app…</button>
      <div class="privado">
        🔑 <b>Tu enlace privado:</b> con él abres tu buzón desde otro celular o navegador. Guárdalo y no se lo pases a nadie.<br>
        <button type="button" data-copiar="${escapar(enlacePrivado(slug, clave))}" data-privado>Copiar enlace privado</button>
      </div>
    </div>`;
}

document.addEventListener('click', async e => {
  const bCopiar = e.target.closest('[data-copiar]');
  if (bCopiar) {
    await copiar(bCopiar.dataset.copiar);
    aviso(bCopiar.hasAttribute('data-privado') ? '🔑 Enlace privado copiado. Guárdalo bien.' : '🔗 ¡Enlace copiado!');
    return;
  }
  const bCompartir = e.target.closest('[data-compartir]');
  if (bCompartir) {
    const url = bCompartir.dataset.compartir;
    if (navigator.share) navigator.share({ title: 'Mi buzón navideño', text: '🎄 ¡Escríbeme una carta navideña!', url }).catch(() => {});
    else { await copiar(url); aviso('🔗 ¡Enlace copiado!'); }
  }
});

// =====================================================
//  PANTALLAS
// =====================================================
const PANELES = ['pCrear', 'pCreado', 'pCarta', 'pEnviado', 'pDueno', 'pNoExiste'];
function mostrar(panel) {
  PANELES.forEach(p => $(p).hidden = p !== panel);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
// Convierte un texto en letras animadas (cada letra cae con un pequeño retraso)
function letrasAnimadas(texto, retrasoBase = 0, paso = 55) {
  let i = 0;
  return texto.split(' ').map(palabra =>
    `<span class="palabra">${[...palabra].map(l =>
      `<span class="letra" style="--d:${retrasoBase + (i++) * paso}ms">${escapar(l)}</span>`).join('')}</span>`
  ).join(' ');
}
function cabecera(pre, titulo, sub, chip) {
  $('hPre').textContent = pre;
  $('hTitulo').innerHTML = letrasAnimadas(titulo, 350);
  $('hTitulo').setAttribute('aria-label', titulo);
  $('hSub').innerHTML = sub;
  $('hChip').hidden = !chip;
  $('hChip').innerHTML = chip || '';
}

const params = new URLSearchParams(location.search);
const slugActual = params.get('b');
let buzon = null;
let hoyServidor = null;

// Si llega con la llave en el enlace, se guarda y se quita de la barra de direcciones
if (slugActual && params.get('k')) {
  misBuzones.guardar({ slug: slugActual, nombre: '', clave: params.get('k') });
  history.replaceState(null, '', `/?b=${slugActual}`);
}

function irACrear(desdeCarta) {
  $('miBuzonFlotante').hidden = true;
  cabecera(
    'Buzón navideño',
    desdeCarta ? '¡Tu propio buzón!' : '¡Feliz Navidad!',
    'Crea tu buzón y recibe cartas que <b>solo tú</b> podrás abrir el <b>25 de diciembre</b> 🎁'
  );
  const mio = misBuzones.todos()[0];
  $('yaTengo').hidden = !mio;
  if (mio) $('yaTengo').href = `/?b=${mio.slug}`;
  mostrar('pCrear');
}

// Botón flotante "Ir a mi buzón" cuando estoy viendo el buzón de otra persona
function mostrarAccesoMiBuzon() {
  const mio = misBuzones.todos().find(b => !buzon || b.slug !== buzon.slug);
  const flot = $('miBuzonFlotante');
  flot.hidden = !mio;
  if (!mio) return null;
  flot.href = `/?b=${mio.slug}`;
  $('miBuzonNombre').textContent = mio.nombre ? ` (${mio.nombre})` : '';
  return mio;
}

function irACarta() {
  mostrarAccesoMiBuzon();
  const n = escapar(buzon.nombre);
  cabecera('Buzón navideño de', buzon.nombre,
    `✉️ Escribe tu cartita de Navidad para <b>${n}</b>.<br>Quedará sellada y la abrirá el <b>25 de diciembre</b> 🎁`,
    buzon.total ? `💌 ${n} ya tiene <b>${buzon.total}</b> ${buzon.total === 1 ? 'cartita' : 'cartitas'}` : '');
  mostrar('pCarta');
}

function irAMiBuzon() {
  $('miBuzonFlotante').hidden = true;
  cabecera('Tu buzón navideño', `¡Hola, ${buzon.nombre}!`,
    esNavidad() ? '¡Llegó la Navidad! <b>Ya puedes abrir tus cartas</b> 🎄'
                : 'Comparte tu enlace para que te escriban. Abrirás tus cartas el <b>25 de diciembre</b> 🎁',
    `💌 Tienes <b>${buzon.total}</b> ${buzon.total === 1 ? 'carta' : 'cartas'}`);
  $('duenoCompartir').innerHTML = htmlCompartir(buzon.slug, misBuzones.clave(buzon.slug));
  mostrar('pDueno');
}

function nombresDueno() {
  document.querySelectorAll('.nombre-dueno').forEach(el => el.textContent = buzon ? buzon.nombre : '');
}

// =====================================================
//  CUENTA REGRESIVA
// =====================================================
function esNavidad() {
  const [, mes, dia] = (hoyServidor || fechaLocal()).split('-').map(Number);
  return mes === 12 && dia === 25;
}
function cuentaRegresiva() {
  if (esNavidad()) {
    ['dias', 'horas', 'minutos', 'segundos'].forEach(id => $(id).textContent = '🎁');
    $('cuentaTexto').innerHTML = '¡Hoy es Navidad! <b>Ya se pueden abrir las cartas</b>';
    return;
  }
  const ahora = new Date();
  let navidad = new Date(ahora.getFullYear(), 11, 25);
  if (ahora > navidad) navidad = new Date(ahora.getFullYear() + 1, 11, 25);
  const diff = navidad - ahora;
  $('dias').textContent = Math.floor(diff / 86400000);
  $('horas').textContent = Math.floor(diff / 3600000) % 24;
  $('minutos').textContent = Math.floor(diff / 60000) % 60;
  $('segundos').textContent = Math.floor(diff / 1000) % 60;
}

// =====================================================
//  CREAR BUZÓN
// =====================================================
$('formCrear').addEventListener('submit', async e => {
  e.preventDefault();
  const nombre = $('nombreBuzon').value.trim();
  if (!nombre) return;
  const boton = e.target.querySelector('button');
  boton.disabled = true;
  try {
    const nuevo = await pedir('/api/buzones', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, web: e.target.querySelector('.trampa').value })
    });
    misBuzones.guardar(nuevo);
    cabecera('Tu buzón está listo', `¡Listo, ${nuevo.nombre}!`,
      'Ahora compártelo para que tus amigos y familia te escriban 🎄');
    $('creadoCompartir').innerHTML = htmlCompartir(nuevo.slug, nuevo.clave);
    $('irMiBuzon').href = `/?b=${nuevo.slug}`;
    e.target.reset();
    mostrar('pCreado');
    await bienvenidaNombre(nuevo.nombre);
    confeti();
  } catch (err) {
    aviso('⚠️ ' + err.message);
  } finally {
    boton.disabled = false;
  }
});
$('btnCrearNoExiste').addEventListener('click', () => irACrear(false));
$('btnQuieroBuzon').addEventListener('click', () => irACrear(true));
$('btnOtraCarta').addEventListener('click', irACarta);

// =====================================================
//  ESCRIBIR Y ENVIAR CARTA
// =====================================================
$('mensaje').addEventListener('input', e => $('contador').textContent = e.target.value.length);

$('formCarta').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const carta = {
    de: $('de').value.trim(),
    mensaje: $('mensaje').value.trim(),
    color: form.querySelector('input[name=color]:checked').value,
    web: form.querySelector('.trampa').value
  };
  if (!carta.de || !carta.mensaje) return;

  const boton = form.querySelector('button[type=submit]');
  boton.disabled = true;
  let respuesta;
  try {
    respuesta = await pedir(`/api/buzones/${buzon.slug}/cartas`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(carta)
    });
  } catch (err) {
    aviso('⚠️ ' + err.message);
    boton.disabled = false;
    return;
  }

  // la hoja se dobla, entra al sobre, se sella y sale volando
  const sobre = $('sobreEnvio');
  sobre.className = 'sobre-envio ' + carta.color;
  sobre.hidden = false;
  form.classList.add('enviando');

  setTimeout(() => {
    form.classList.remove('enviando');
    sobre.hidden = true;
    form.reset();
    $('contador').textContent = 0;
    boton.disabled = false;
    buzon.total = respuesta.total;

    cabecera('Cartita enviada 💌', '¡Gracias!', `Tu cartita ya está en el buzón de <b>${escapar(buzon.nombre)}</b>.`);
    const mio = mostrarAccesoMiBuzon();          // si ya tiene buzón: ir al suyo en vez de crear otro
    $('btnQuieroBuzon').hidden = Boolean(mio);
    $('btnIrMio').hidden = !mio;
    if (mio) $('btnIrMio').href = `/?b=${mio.slug}`;
    $('enviadoPregunta').textContent = mio
      ? '¿Ya compartiste tu buzón? Entra y compártelo para que también te escriban 😉'
      : '¿Quieres que también te escriban a ti?';
    mostrar('pEnviado');
  }, 2800);
});

// =====================================================
//  MIS CARTAS (solo el dueño)
// =====================================================
let cartasCache = [];
async function cargarMisCartas() {
  try {
    cartasCache = await pedir(`/api/buzones/${buzon.slug}/cartas`, { headers: { 'x-clave': misBuzones.clave(buzon.slug) } });
  } catch (err) {
    if (err.status === 403) { misBuzones.quitar(buzon.slug); irACarta(); return; }
    $('estadoBuzon').textContent = '⚠️ No se pudieron cargar tus cartas.';
    return;
  }
  const abiertas = cartasCache.filter(c => c.abierta).length;
  const selladas = cartasCache.length - abiertas;
  $('estadoBuzon').textContent = !cartasCache.length
    ? 'Aún no tienes cartitas. ¡Comparte tu enlace!'
    : selladas && !abiertas
      ? `${selladas} ${selladas === 1 ? 'carta sellada' : 'cartas selladas'} esperando la Navidad 🔒`
      : `${abiertas} ${abiertas === 1 ? 'carta lista' : 'cartas listas'} para leer. Toca un sobre 💌`;

  $('buzon').innerHTML = cartasCache.length ? cartasCache.map((c, i) => `
    <div class="sobre ${escapar(c.color)} ${c.abierta ? 'abierta' : 'sellada'}" data-id="${c.id}" style="animation-delay:${Math.min(i, 12) * 0.05}s">
      <div class="papel"></div><div class="solapa"></div>
      <div class="sello">${c.abierta ? '🎄' : '🔒'}</div>
      <div class="etiqueta">De: <b>${escapar(c.de)}</b>
        <span class="candado">${c.abierta ? '✨ ¡Ábrela!' : '🔒 Se abre el ' + textoFecha(c.abre_en)}</span></div>
    </div>`).join('')
    : '<div class="vacio">📭 Aún no tienes cartitas. Cuando tus amigos abran tu enlace, les saldrá la carta para escribirte.</div>';
}
$('buzon').addEventListener('click', e => {
  const sobre = e.target.closest('.sobre');
  const carta = sobre && cartasCache.find(c => String(c.id) === sobre.dataset.id);
  if (!carta) return;
  if (!carta.abierta) return aviso(`🔒 Paciencia… se abre el ${textoFecha(carta.abre_en)}.`);
  $('mDe').textContent = carta.de;
  $('mTexto').textContent = carta.mensaje;
  $('ocultarDe').checked = false;
  cartaAbierta = carta;
  $('modal').hidden = false;
});
// =====================================================
//  COMPARTIR UNA CARTA EN EL ESTADO (como imagen)
// =====================================================
let cartaAbierta = null;

function partirLineas(ctx, texto, ancho) {
  const lineas = [];
  for (const parrafo of texto.split('\n')) {
    let linea = '';
    for (const palabra of parrafo.split(' ')) {
      const prueba = linea ? linea + ' ' + palabra : palabra;
      if (ctx.measureText(prueba).width > ancho && linea) { lineas.push(linea); linea = palabra; }
      else linea = prueba;
    }
    lineas.push(linea);
  }
  return lineas;
}

async function imagenCarta(carta, ocultar) {
  await Promise.all(['700 90px "Mountains of Christmas"', '700 60px Caveat', '400 30px Poppins', '600 30px Poppins']
    .map(f => document.fonts.load(f).catch(() => {})));
  const W = 1080, H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');

  // cielo y nieve
  const cielo = x.createLinearGradient(0, 0, 0, H);
  cielo.addColorStop(0, '#030a15'); cielo.addColorStop(0.45, '#0a1a2f'); cielo.addColorStop(1, '#16345a');
  x.fillStyle = cielo; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) {
    x.globalAlpha = 0.3 + Math.random() * 0.6; x.fillStyle = '#fff';
    x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 4, 0, 7); x.fill();
  }
  x.globalAlpha = 1;

  // guirnalda
  const n = 5, paso = W / n, yA = 10, yC = 130;
  const punto = (i, t) => ({ x: i * paso + t * paso, y: (1 - t) ** 2 * yA + 2 * (1 - t) * t * yC + t * t * yA });
  x.lineCap = 'round';
  for (const [grosor, color] of [[46, '#0e3d24'], [30, '#1f6b3d'], [14, '#36925a']]) {
    x.strokeStyle = color; x.lineWidth = grosor; x.beginPath();
    for (let i = 0; i < n; i++) { x.moveTo(i * paso, yA); x.quadraticCurveTo(i * paso + paso / 2, yC, (i + 1) * paso, yA); }
    x.stroke();
  }
  const colores = ['#ff4040', '#ffc54d', '#4aa8ff', '#fff3c4', '#ff62c3'];
  let k = 0;
  for (let i = 0; i < n; i++) for (let t = 0.1; t < 1; t += 0.2) {
    const p = punto(i, t), col = colores[k++ % 5];
    x.globalAlpha = 0.35; x.fillStyle = col; x.beginPath(); x.arc(p.x, p.y, 26, 0, 7); x.fill();
    x.globalAlpha = 1; x.beginPath(); x.ellipse(p.x, p.y, 9, 13, 0, 0, 7); x.fill();
  }
  for (let i = 0; i <= n; i++) {                       // lazos
    x.fillStyle = '#c41e3a';
    x.beginPath(); x.ellipse(i * paso - 22, yA + 10, 26, 17, -0.3, 0, 7); x.fill();
    x.beginPath(); x.ellipse(i * paso + 22, yA + 10, 26, 17, 0.3, 0, 7); x.fill();
  }

  // título
  x.textAlign = 'center';
  x.fillStyle = '#e9b949'; x.font = '600 34px Poppins';
  x.fillText('B U Z Ó N   N A V I D E Ñ O', W / 2, 280);
  const oro = x.createLinearGradient(0, 300, 0, 420);
  oro.addColorStop(0, '#fff6d6'); oro.addColorStop(0.55, '#e9b949'); oro.addColorStop(1, '#d9962f');
  x.fillStyle = oro; x.font = '700 104px "Mountains of Christmas"';
  x.shadowColor = 'rgba(233,185,73,.5)'; x.shadowBlur = 30;
  x.fillText('Mi cartita de Navidad', W / 2, 400);
  x.shadowBlur = 0;

  // hoja de papel
  const px = 90, py = 480, pw = W - 180, ph = 1120;
  x.save(); x.translate(W / 2, py + ph / 2); x.rotate(-0.012); x.translate(-W / 2, -(py + ph / 2));
  x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 60; x.shadowOffsetY = 30;
  x.fillStyle = '#fbf5e6'; x.fillRect(px, py, pw, ph);
  x.shadowColor = 'transparent';
  x.fillStyle = 'rgba(200,40,60,.35)'; x.fillRect(px + 80, py, 4, ph);          // margen rojo

  // texto (se achica si la carta es larga)
  x.textAlign = 'left';
  const ancho = pw - 160, izq = px + 110;
  let tam = 62, lineas;
  do {
    x.font = `700 ${tam}px Caveat`;
    lineas = partirLineas(x, carta.mensaje, ancho);
    if (lineas.length * tam * 1.3 <= ph - 420) break;
    tam -= 4;
  } while (tam > 34);
  const alto = Math.round(tam * 1.3);
  let y = py + 150;
  x.strokeStyle = 'rgba(60,100,170,.22)'; x.lineWidth = 2;                   // renglones
  for (let ry = y + 18; ry < py + ph - 40; ry += alto) { x.beginPath(); x.moveTo(px + 30, ry); x.lineTo(px + pw - 30, ry); x.stroke(); }

  x.fillStyle = '#22304a'; x.font = `700 ${tam + 6}px Caveat`;
  const saludo = 'Querido/a ';
  x.fillText(saludo, izq, y);
  x.fillStyle = '#c41e3a';
  x.fillText((buzon ? buzon.nombre : '') + ',', izq + x.measureText(saludo).width, y);
  y += alto * 1.2;
  x.fillStyle = '#22304a'; x.font = `700 ${tam}px Caveat`;
  for (const linea of lineas) { x.fillText(linea, izq, y); y += alto; }

  x.textAlign = 'right';
  x.font = `700 ${tam}px Caveat`;
  x.fillText('Con cariño,', px + pw - 60, py + ph - 130);
  x.fillStyle = ocultar ? '#8a7a6a' : '#22304a';
  x.fillText(ocultar ? 'alguien especial 🤫' : carta.de, px + pw - 60, py + ph - 60);

  // estampilla
  x.fillStyle = '#fff'; x.fillRect(px + pw - 170, py + 30, 130, 150);
  x.fillStyle = '#146b45'; x.fillRect(px + pw - 160, py + 40, 110, 130);
  x.font = '64px sans-serif'; x.textAlign = 'center'; x.fillText('🎄', px + pw - 105, py + 128);
  x.restore();

  // pie: invitación
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '600 40px Poppins';
  x.fillText('🎄 ¿Quieres recibir cartitas tú también?', W / 2, 1710);
  x.fillStyle = '#e9b949'; x.font = '600 40px Poppins';
  x.fillText('Crea tu buzón en ' + location.host, W / 2, 1775);

  return new Promise(r => c.toBlob(r, 'image/png'));
}

$('btnCompartirCarta').addEventListener('click', async () => {
  if (!cartaAbierta) return;
  const boton = $('btnCompartirCarta');
  boton.disabled = true;
  try {
    const blob = await imagenCarta(cartaAbierta, $('ocultarDe').checked);
    const archivo = new File([blob], 'mi-cartita-de-navidad.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      await navigator.share({ files: [archivo], text: `💌 Mi cartita de Navidad 🎄 Crea tu buzón en ${location.origin}` }).catch(() => {});
    } else {                                    // computadora o navegador sin compartir: se descarga
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = archivo.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      aviso('🖼️ Imagen descargada. Súbela a tu estado de WhatsApp 📲');
    }
  } finally {
    boton.disabled = false;
  }
});

document.querySelectorAll('[data-cerrar]').forEach(el => el.addEventListener('click', () => $('modal').hidden = true));
addEventListener('keydown', e => { if (e.key === 'Escape') $('modal').hidden = true; });

// =====================================================
//  MÚSICA DE FONDO (automática)
//  Intenta sonar sola al abrir. Si el navegador la bloquea,
//  empieza sola con el primer toque o tecla en la página.
// =====================================================
const musica = $('musica');
musica.volume = 0.35;
function tocarMusica() { return musica.play().catch(() => {}); }
tocarMusica();

['pointerdown', 'touchstart', 'keydown'].forEach(evento =>
  document.addEventListener(evento, function activar() {
    if (musica.paused) tocarMusica();
  }, { passive: true })
);
// se pausa si cambian de app o pestaña, y sigue al volver
document.addEventListener('visibilitychange', () => {
  if (document.hidden) musica.pause(); else tocarMusica();
});

// =====================================================
//  INSTALAR COMO APP
// =====================================================
let avisoInstalar = null;
const yaInstalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
window.addEventListener('beforeinstallprompt', e => {   // Android / Chrome
  e.preventDefault();
  avisoInstalar = e;
  document.querySelectorAll('.btn-instalar').forEach(b => b.hidden = false);
});
document.querySelectorAll('.btn-instalar').forEach(b => b.addEventListener('click', async () => {
  if (!avisoInstalar) return;
  avisoInstalar.prompt();
  const { outcome } = await avisoInstalar.userChoice;
  if (outcome === 'accepted') aviso('🎄 ¡Listo! Ya tienes tu buzón en la pantalla de inicio');
  avisoInstalar = null;
  document.querySelectorAll('.btn-instalar').forEach(x => x.hidden = true);
}));
window.addEventListener('appinstalled', () => document.querySelectorAll('.btn-instalar').forEach(x => x.hidden = true));
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !yaInstalada) {   // iPhone: instrucciones
  document.querySelectorAll('.ayuda-ios').forEach(p => p.hidden = false);
}

// =====================================================
//  BIENVENIDA: el nombre crece en grande al crear el buzón
// =====================================================
function bienvenidaNombre(nombre) {
  return new Promise(listo => {
    const capa = $('bienvenida');
    $('bienvenidaNombre').textContent = nombre;
    let html = '';
    for (let i = 0; i < 36; i++) {
      const ang = Math.random() * Math.PI * 2, dist = 80 + Math.random() * 280;
      html += `<i style="--x:${(Math.cos(ang) * dist).toFixed(0)}px;--y:${(Math.sin(ang) * dist * 0.7).toFixed(0)}px;--t:${(1 + Math.random()).toFixed(2)}s;--d:${(Math.random() * 1.2).toFixed(2)}s;--s:${(0.6 + Math.random()).toFixed(2)}"></i>`;
    }
    $('bienvenidaBrillos').innerHTML = html;
    capa.classList.remove('saliendo');
    capa.hidden = false;
    const cerrar = () => {
      if (capa.classList.contains('saliendo')) return;
      capa.classList.add('saliendo');
      setTimeout(() => { capa.hidden = true; capa.classList.remove('saliendo'); listo(); }, 900);
    };
    capa.onclick = cerrar;
    setTimeout(cerrar, pocoMovimiento ? 600 : 2700);
  });
}

// =====================================================
//  TRINEO DE PAPÁ NOEL (cruza el cielo cada cierto tiempo)
// =====================================================
const trineo = $('trineo');
function vuelaTrineo() {
  if (pocoMovimiento || document.hidden || trineo.classList.contains('volando')) return;
  trineo.classList.add('volando');
  const estela = setInterval(() => {                 // brillitos que va dejando
    const r = trineo.getBoundingClientRect();
    if (!r.width) return;
    const c = document.createElement('i');
    c.className = 'chispa';
    c.style.left = (r.left + r.width * 0.78 + window.scrollX) + 'px';
    c.style.top = (r.top + r.height * 0.75 + window.scrollY) + 'px';
    c.style.setProperty('--dx', (Math.random() * -40) + 'px');
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 1500);
  }, 70);
  setTimeout(() => { clearInterval(estela); trineo.classList.remove('volando'); }, 9200);
}
setTimeout(vuelaTrineo, 6500);
setInterval(vuelaTrineo, 32000);

// =====================================================
//  CONTADOR EN VIVO (buzones y cartitas en total)
// =====================================================
async function contadorEnVivo() {
  try {
    const { buzones, cartas } = await pedir('/api/estadisticas');
    if (buzones < 10) return;                        // se muestra cuando ya hay varios
    const el = $('enVivo');
    el.hidden = false;
    const inicio = performance.now();
    (function subir(t) {                              // los números suben como contador
      const k = Math.min((t - inicio) / 1500, 1), e = 1 - Math.pow(1 - k, 3);
      $('enVivoTexto').innerHTML = `Ya hay <b>${Math.round(buzones * e)}</b> buzones y <b>${Math.round(cartas * e)}</b> cartitas esperando la Navidad 🎄`;
      if (k < 1) requestAnimationFrame(subir);
    })(inicio);
  } catch { /* sin contador si falla */ }
}

// =====================================================
//  ENTRADA ANIMADA (tipo video)
// =====================================================
const intro = $('intro');
$('introTitulo').innerHTML = letrasAnimadas('¡Feliz Navidad!', 450, 85);
(() => {                                    // destellos alrededor del título
  let html = '';
  for (let i = 0; i < 40; i++) {
    const ang = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 260;
    html += `<i style="--x:${(Math.cos(ang) * dist).toFixed(0)}px;--y:${(Math.sin(ang) * dist * 0.6).toFixed(0)}px;
      --t:${(1.2 + Math.random() * 1.2).toFixed(2)}s;--d:${(0.5 + Math.random() * 1.6).toFixed(2)}s;--s:${(0.5 + Math.random()).toFixed(2)}"></i>`;
  }
  $('introBrillos').innerHTML = html;
})();
let introTerminada = false;
let alTerminarIntro;
const introLista = new Promise(r => { alTerminarIntro = r; });
function terminarIntro() {
  if (introTerminada) return;
  introTerminada = true;
  intro.classList.add('saliendo');
  document.body.classList.add('entrada', 'revelando');
  const visibles = document.querySelectorAll('.panel:not([hidden])');
  visibles.forEach(p => p.classList.add('revelar'));
  setTimeout(() => {
    document.body.classList.remove('revelando');
    visibles.forEach(p => p.classList.remove('revelar'));
  }, 3200);
  setTimeout(() => { intro.remove(); alTerminarIntro(); }, 900);
}
intro.addEventListener('click', terminarIntro);
const minIntro = new Promise(r => setTimeout(r, pocoMovimiento ? 300 : 3400));
function subIntro(html) { $('introSub').innerHTML = html; $('introSub').classList.add('visible'); }

// =====================================================
//  INICIO
// =====================================================
(async function iniciar() {
  introLista.then(contadorEnVivo);
  await arrancar();
  await minIntro;
  terminarIntro();
})();

async function arrancar() {
  try { hoyServidor = (await pedir('/api/estado')).hoy; }
  catch { aviso('⚠️ No se pudo conectar con el servidor'); }
  cuentaRegresiva();
  setInterval(cuentaRegresiva, 1000);

  // Abierto desde el icono de la app: ir directo a mi buzón
  const comoApp = params.get('app') === '1' || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!slugActual && comoApp && misBuzones.todos()[0]) {
    location.replace(`/?b=${misBuzones.todos()[0].slug}`);
    return;
  }

  if (!slugActual) {                               // página principal: crear buzón
    subIntro('🎁 Crea tu buzón y recibe cartitas');
    return irACrear(false);
  }

  try {
    buzon = await pedir(`/api/buzones/${encodeURIComponent(slugActual)}`);
  } catch {
    misBuzones.quitar(slugActual);                 // si era mío y ya no existe, lo olvido
    cabecera('Buzón navideño', 'Ups…', 'Este buzón no existe o el enlace está incompleto.');
    subIntro('Este buzón no existe 😕');
    return mostrar('pNoExiste');
  }
  nombresDueno();

  if (misBuzones.clave(buzon.slug)) {               // es mi buzón
    misBuzones.guardar({ ...buzon, clave: misBuzones.clave(buzon.slug) });
    subIntro(`📬 Hola, <b>${escapar(buzon.nombre)}</b>: este es tu buzón`);
    irAMiBuzon();
    await cargarMisCartas();
    if (esNavidad()) introLista.then(confeti);
  } else {                                          // buzón de otra persona: directo a la carta
    subIntro(`✉️ Escribe tu cartita para <b>${escapar(buzon.nombre)}</b>`);
    irACarta();
  }
}
