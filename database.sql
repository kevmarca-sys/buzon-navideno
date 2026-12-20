-- Base de datos: Buzón Navideño (PostgreSQL)
-- Se ejecuta sola la primera vez que arranca el servidor.

CREATE TABLE IF NOT EXISTS tradiciones (
  id          SERIAL PRIMARY KEY,
  pais        TEXT NOT NULL,
  titulo      TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  emoji       TEXT DEFAULT '🎄'
);

-- Cada persona crea su propio buzón.
-- "slug" es el código público que va en el enlace para compartir.
-- "clave_hash" es la llave secreta del dueño (guardada como hash SHA-256).
CREATE TABLE IF NOT EXISTS buzones (
  id         SERIAL PRIMARY KEY,
  slug       TEXT NOT NULL UNIQUE,
  nombre     TEXT NOT NULL,
  clave_hash TEXT NOT NULL,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mensajes que otras personas dejan en un buzón.
-- Solo el dueño puede leerlos, y solo desde la fecha "abre_en".
CREATE TABLE IF NOT EXISTS mensajes_buzon (
  id        SERIAL PRIMARY KEY,
  buzon_id  INTEGER NOT NULL REFERENCES buzones(id) ON DELETE CASCADE,
  de        TEXT NOT NULL,
  mensaje   TEXT NOT NULL,
  color     TEXT NOT NULL DEFAULT 'rojo',
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  abre_en   DATE NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mensajes_buzon ON mensajes_buzon(buzon_id);

-- Protección contra spam: huella anónima (hash) de quién crea o escribe
ALTER TABLE buzones        ADD COLUMN IF NOT EXISTS ip_hash TEXT;
ALTER TABLE mensajes_buzon ADD COLUMN IF NOT EXISTS ip_hash TEXT;
CREATE INDEX IF NOT EXISTS idx_buzones_ip  ON buzones(ip_hash, creado_en);
CREATE INDEX IF NOT EXISTS idx_mensajes_ip ON mensajes_buzon(ip_hash, creado_en);

-- Datos iniciales (solo si la tabla está vacía)
INSERT INTO tradiciones (pais, titulo, descripcion, emoji)
SELECT * FROM (VALUES
  ('Ecuador', 'Pase del Niño Viajero', 'Desfile en Cuenca cada 24 de diciembre, con carros alegóricos, niños disfrazados y música tradicional.', '🎺'),
  ('México', 'Las Posadas', 'Del 16 al 24 de diciembre se recrea la búsqueda de posada de María y José, con cantos, piñatas y ponche.', '🪅'),
  ('Venezuela', 'Las hallacas', 'Masa de maíz rellena de guiso y envuelta en hojas de plátano que se prepara en familia para Navidad.', '🫔'),
  ('España', 'Día de Reyes', 'El 6 de enero los Reyes Magos traen los regalos y se comparte el roscón de Reyes.', '👑'),
  ('Alemania', 'Mercados navideños', 'Ferias con puestos de adornos, dulces y vino caliente que se instalan durante el Adviento.', '🎁')
) AS t(pais, titulo, descripcion, emoji)
WHERE NOT EXISTS (SELECT 1 FROM tradiciones);
