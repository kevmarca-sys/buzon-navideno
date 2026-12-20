// Conexión a PostgreSQL (Railway en producción, o tu PostgreSQL local)
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

if (!process.env.DATABASE_URL) {
  throw new Error('Falta DATABASE_URL. Cópiala desde Railway y ponla en el archivo .env (local) o en Vercel (producción).');
}

const esLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: esLocal ? false : { rejectUnauthorized: false }, // Railway usa SSL
  max: 3,                                               // pocas conexiones: Vercel abre muchas instancias
  idleTimeoutMillis: 10000
});

// Crea las tablas una sola vez por instancia del servidor
let listo = null;
function iniciar() {
  if (!listo) {
    listo = pool.query(fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf8'))
      .catch(err => { listo = null; throw err; });
  }
  return listo;
}

async function consulta(sql, valores) {
  await iniciar();
  return pool.query(sql, valores);
}

module.exports = { consulta };
