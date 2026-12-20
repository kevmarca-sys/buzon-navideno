// Aplicación Express: la usan server.js (en tu PC) y api/index.js (en Vercel)
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { consulta } = require('./db');

const app = express();
const COLORES = ['rojo', 'verde', 'dorado', 'azul'];
const ZONA = process.env.ZONA_HORARIA || 'America/Guayaquil';

app.set('trust proxy', true);
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// ---------- Fechas (en hora de Ecuador, aunque Vercel use otra zona) ----------
// Para probar cómo se ve el 25 de diciembre:  npm run navidad
function hoy() {
  const fecha = new Date().toLocaleDateString('en-CA', { timeZone: ZONA }); // AAAA-MM-DD
  if (process.env.SIMULAR_NAVIDAD === '1') return `${fecha.slice(0, 4)}-12-25`;
  return fecha;
}
// Escrita hasta el 24 → se abre el 25 de ese año; escrita del 25 en adelante → la próxima Navidad
function fechaApertura(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return `${mes === 12 && dia >= 25 ? anio + 1 : anio}-12-25`;
}
const aTexto = d => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

// ---------- Seguridad ----------
const sha256 = texto => crypto.createHash('sha256').update(String(texto)).digest('hex');

function claveValida(buzon, clave) {
  if (!clave || typeof clave !== 'string') return false;
  const a = Buffer.from(sha256(clave), 'hex');
  const b = Buffer.from(buzon.clave_hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789'; // sin letras que se confunden (l, 1, o, 0)
const generarSlug = () => Array.from(crypto.randomBytes(8), b => LETRAS[b % LETRAS.length]).join('');

async function buscarBuzon(slug) {
  const { rows } = await consulta('SELECT * FROM buzones WHERE slug = $1', [String(slug)]);
  return rows[0];
}
async function totalCartas(id) {
  const { rows } = await consulta('SELECT COUNT(*)::int AS n FROM mensajes_buzon WHERE buzon_id = $1', [id]);
  return rows[0].n;
}

// Envuelve las rutas async para que los errores lleguen al manejador final
const ruta = fn => (req, res, next) => fn(req, res, next).catch(next);

// ---------- Anti-spam ----------
// Se guarda solo un hash de la IP (no la IP real), suficiente para contar envíos.
const SAL = process.env.SECRETO || 'buzon-navideno';
function huella(req) {
  const ip = String(req.get('x-forwarded-for') || req.ip || req.socket.remoteAddress || '').split(',')[0].trim();
  return sha256(ip + SAL).slice(0, 32);
}
async function contar(sql, valores) {
  const { rows } = await consulta(sql, valores);
  return rows[0].n;
}
const esBot = req => Boolean(String(req.body.web || '').trim()); // campo trampa invisible

// ---------- Página principal (con vista previa para WhatsApp) ----------
const PLANTILLA = fs.readFileSync(path.join(__dirname, 'views', 'index.html'), 'utf8');
const attr = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

app.get('/', ruta(async (req, res) => {
  const base = `${req.get('x-forwarded-proto') || req.protocol}://${req.get('host')}`;
  let titulo = 'Buzón Navideño 🎄 ¡Escríbeme una cartita!';
  let descripcion = 'Crea tu buzón navideño y recibe cartitas que solo tú podrás abrir el 25 de diciembre 💌';
  if (req.query.b) {
    const buzon = await buscarBuzon(req.query.b).catch(() => null);
    if (buzon) {
      titulo = `💌 Escríbele una cartita de Navidad a ${buzon.nombre}`;
      descripcion = `${buzon.nombre} la abrirá el 25 de diciembre 🎄 ¡Toca aquí para escribirle!`;
    }
  }
  const url = base + (req.query.b ? `/?b=${encodeURIComponent(req.query.b)}` : '/');
  res.set('Cache-Control', 'no-store');
  res.type('html').send(PLANTILLA
    .replaceAll('{{TITULO}}', attr(titulo))
    .replaceAll('{{DESCRIPCION}}', attr(descripcion))
    .replaceAll('{{URL_BASE}}', attr(base))
    .replaceAll('{{URL}}', attr(url)));
}));

// ---------- Rutas ----------
app.get('/api/estado', (req, res) => {
  res.json({ hoy: hoy(), proximaApertura: fechaApertura(hoy()) });
});

// Cuántos buzones y cartas hay en total (solo números, nada privado)
app.get('/api/estadisticas', ruta(async (req, res) => {
  const { rows } = await consulta(`SELECT (SELECT COUNT(*) FROM buzones)::int AS buzones,
                                          (SELECT COUNT(*) FROM mensajes_buzon)::int AS cartas`);
  res.set('Cache-Control', 'public, max-age=30, s-maxage=60');
  res.json(rows[0]);
}));

app.get('/api/tradiciones', ruta(async (req, res) => {
  const { rows } = await consulta('SELECT * FROM tradiciones ORDER BY id');
  res.json(rows);
}));

// Crear un buzón → devuelve el código público y la llave secreta (solo esta vez)
app.post('/api/buzones', ruta(async (req, res) => {
  const nombre = String(req.body.nombre || '').trim().slice(0, 30);
  if (!nombre) return res.status(400).json({ error: 'Escribe tu nombre' });
  if (esBot(req)) return res.status(400).json({ error: 'No se pudo crear el buzón' });

  const ip = huella(req);
  const creadosHora = await contar(
    `SELECT COUNT(*)::int AS n FROM buzones WHERE ip_hash = $1 AND creado_en > now() - interval '1 hour'`, [ip]);
  if (creadosHora >= 5) return res.status(429).json({ error: 'Ya creaste varios buzones. Intenta más tarde 🙂' });

  const clave = crypto.randomBytes(16).toString('hex');
  for (let intento = 0; intento < 5; intento++) {
    const slug = generarSlug();
    const { rowCount } = await consulta(
      'INSERT INTO buzones (slug, nombre, clave_hash, ip_hash) VALUES ($1, $2, $3, $4) ON CONFLICT (slug) DO NOTHING',
      [slug, nombre, sha256(clave), ip]
    );
    if (rowCount) return res.status(201).json({ slug, nombre, clave });
  }
  res.status(500).json({ error: 'No se pudo crear el buzón, intenta otra vez' });
}));

// Datos públicos de un buzón (nombre y cuántas cartas tiene, nunca el contenido)
app.get('/api/buzones/:slug', ruta(async (req, res) => {
  const buzon = await buscarBuzon(req.params.slug);
  if (!buzon) return res.status(404).json({ error: 'Este buzón no existe' });
  res.json({ slug: buzon.slug, nombre: buzon.nombre, total: await totalCartas(buzon.id), abre_en: fechaApertura(hoy()) });
}));

// Cualquiera puede dejar una carta en un buzón
app.post('/api/buzones/:slug/cartas', ruta(async (req, res) => {
  const buzon = await buscarBuzon(req.params.slug);
  if (!buzon) return res.status(404).json({ error: 'Este buzón no existe' });

  const de = String(req.body.de || '').trim().slice(0, 40);
  const mensaje = String(req.body.mensaje || '').trim().slice(0, 500);
  const color = COLORES.includes(req.body.color) ? req.body.color : 'rojo';
  if (!de || !mensaje) return res.status(400).json({ error: 'Escribe tu nombre y tu mensaje' });

  const abre_en = fechaApertura(hoy());
  // Un bot llenó el campo invisible: se le responde "ok" pero no se guarda nada
  if (esBot(req)) return res.status(201).json({ ok: true, abre_en, total: await totalCartas(buzon.id) });

  const ip = huella(req);
  const aEsteBuzon = await contar(
    `SELECT COUNT(*)::int AS n FROM mensajes_buzon
      WHERE ip_hash = $1 AND buzon_id = $2 AND creado_en > now() - interval '10 minutes'`, [ip, buzon.id]);
  const enLaHora = await contar(
    `SELECT COUNT(*)::int AS n FROM mensajes_buzon WHERE ip_hash = $1 AND creado_en > now() - interval '1 hour'`, [ip]);
  if (aEsteBuzon >= 3 || enLaHora >= 20) {
    return res.status(429).json({ error: 'Estás enviando muchas cartitas muy rápido. Espera unos minutos 🙂' });
  }

  await consulta(
    'INSERT INTO mensajes_buzon (buzon_id, de, mensaje, color, abre_en, ip_hash) VALUES ($1, $2, $3, $4, $5, $6)',
    [buzon.id, de, mensaje, color, abre_en, ip]
  );
  res.status(201).json({ ok: true, abre_en, total: await totalCartas(buzon.id) });
}));

// Solo el dueño (con su llave) ve sus cartas; el texto llega solo desde el 25 de diciembre
app.get('/api/buzones/:slug/cartas', ruta(async (req, res) => {
  const buzon = await buscarBuzon(req.params.slug);
  if (!buzon) return res.status(404).json({ error: 'Este buzón no existe' });
  if (!claveValida(buzon, req.get('x-clave'))) return res.status(403).json({ error: 'Este buzón no es tuyo' });

  const { rows } = await consulta(
    `SELECT id, de, mensaje, color, to_char(abre_en, 'YYYY-MM-DD') AS abre_en
       FROM mensajes_buzon WHERE buzon_id = $1 ORDER BY id DESC`, [buzon.id]);
  const fechaHoy = hoy();
  res.json(rows.map(c => {
    const abierta = fechaHoy >= aTexto(c.abre_en);
    return { id: c.id, de: c.de, color: c.color, abre_en: aTexto(c.abre_en), abierta, mensaje: abierta ? c.mensaje : null };
  }));
}));

// Errores
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error del servidor, intenta de nuevo' });
});

module.exports = app;
