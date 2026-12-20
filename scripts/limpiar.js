// Borra TODOS los buzones y cartas (para empezar de cero después de las pruebas).
// Uso:  npm run limpiar
const { consulta } = require('../db');

(async () => {
  try {
    const { rows } = await consulta(`
      SELECT (SELECT COUNT(*) FROM buzones)::int AS buzones,
             (SELECT COUNT(*) FROM mensajes_buzon)::int AS cartas`);
    console.log(`Encontrados: ${rows[0].buzones} buzones y ${rows[0].cartas} cartas.`);
    await consulta('TRUNCATE mensajes_buzon, buzones RESTART IDENTITY CASCADE');
    console.log('🧹 Listo: la base de datos quedó vacía y lista para usarse.');
    process.exit(0);
  } catch (err) {
    console.error('❌ No se pudo limpiar:', err.message);
    process.exit(1);
  }
})();
