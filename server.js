// Arranque en tu PC:  npm start   (lee las variables del archivo .env)
if (process.argv.includes('--navidad')) process.env.SIMULAR_NAVIDAD = '1';

const app = require('./app');
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => console.log(`🎄 Buzón navideño en http://localhost:${PORT}`));
