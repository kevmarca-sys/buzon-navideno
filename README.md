# 🎄 Buzón Navideño

Cada persona crea **su propio buzón**, lo comparte en WhatsApp y sus amigos le dejan mensajes.
Los mensajes quedan **sellados** y **solo el dueño** puede leerlos, a partir del **25 de diciembre**.
Quien escribe una carta puede crear su propio buzón y compartirlo también, así se va pasando de persona en persona.

**Tecnologías:** HTML, CSS, JavaScript · Node.js + Express · PostgreSQL
**Publicación:** Vercel (página y API) + Railway (base de datos)

---

## Estructura
```
├── views/index.html   # La página (el servidor le pone la vista previa de WhatsApp)
├── public/            # style.css, script.js, música, iconos, imagen de vista previa
├── api/index.js       # Entrada para Vercel (todas las rutas /api/*)
├── app.js             # Rutas de la API (Express)
├── db.js              # Conexión a PostgreSQL
├── database.sql       # Tablas (se crean solas la primera vez)
├── server.js          # Para correrlo en tu PC
├── vercel.json        # Configuración de Vercel
└── .env.example       # Ejemplo de variables
```

---

## Publicarlo en internet

### 1. Base de datos en Railway
1. Entra a https://railway.com e inicia sesión con GitHub.
2. **New Project → Database → PostgreSQL**.
3. Abre la base → pestaña **Variables** → copia **`DATABASE_PUBLIC_URL`**.

### 2. Probar en tu PC (opcional)
1. Copia `.env.example` como `.env` y pega la URL:
   ```
   DATABASE_URL=postgresql://postgres:...@....proxy.rlwy.net:12345/railway
   ```
2. Ejecuta:
   ```bash
   npm install
   npm start
   ```
3. Abre http://localhost:3000. Las tablas se crean solas en Railway.

### 3. Subir el código a GitHub
```bash
git init
git add .
git commit -m "Buzón navideño"
git branch -M main
git remote add origin https://github.com/kevmarca-sys/buzon-navideno.git
git push -u origin main
```
> El archivo `.env` **no se sube** (está en `.gitignore`), así tu contraseña queda protegida.

### 4. Publicar en Vercel
1. Entra a https://vercel.com e inicia sesión con GitHub.
2. **Add New → Project →** importa `buzon-navideno`.
3. Framework Preset: **Other** (no cambies nada más).
4. En **Environment Variables** agrega:
   - `DATABASE_URL` = la URL de Railway (la misma del paso 1)
   - `ZONA_HORARIA` = `America/Guayaquil`
5. **Deploy**. Te dará un enlace como `https://buzon-navideno.vercel.app` 🎉

Cada vez que hagas `git push`, Vercel se actualiza solo.

---

## Cómo funciona
1. **Crear buzón:** escribes tu nombre y obtienes:
   - un **enlace público** (`/?b=codigo`) para compartir en WhatsApp;
   - un **enlace privado** (`/?b=codigo&k=llave`) para abrir tu buzón desde otro celular.
2. **Escribir:** quien abre tu enlace ve "Buzón navideño de Kevin" y te deja una carta.
3. **Seguir la cadena:** después de escribir le aparece "¿Quieres crear tu buzón?".
4. **Leer:** el dueño ve cuántas cartas tiene y de quién son; el texto aparece el 25 de diciembre.

## Extras
- **Entrada animada** tipo video al abrir la página.
- **Música de fondo** (`public/musica.mp3`), empieza con el primer toque.
- **Vista previa en WhatsApp:** al compartir `/?b=codigo` aparece una tarjeta con imagen y
  "💌 Escríbele una cartita de Navidad a *Nombre*".
- **Instalable como app** (manifest + iconos). Al abrirla desde el icono va directo a tu buzón.

## Seguridad
- **Anti-spam:** máximo 3 cartas cada 10 minutos por persona a un mismo buzón, 20 por hora en total,
  y 5 buzones por hora. Se guarda solo un hash de la IP, nunca la IP real.
- **Campo trampa invisible** para frenar bots.
- La llave del dueño se guarda como **hash SHA-256**, nunca en texto plano.
- Sin la llave (cabecera `x-clave`) el servidor responde **403** al pedir las cartas.
- Antes del 25 el servidor **no envía el texto** de las cartas, ni siquiera al dueño.
- La fecha se calcula en hora de Ecuador (`ZONA_HORARIA`), aunque Vercel use otra zona.
- Los textos se escapan antes de mostrarse (evita inyección de HTML).

## Base de datos
| Tabla | Columnas |
|---|---|
| `buzones` | id, slug, nombre, clave_hash, creado_en |
| `mensajes_buzon` | id, buzon_id, de, mensaje, color, creado_en, abre_en |
| `tradiciones` | id, pais, titulo, descripcion, emoji |

## API
| Método | Ruta | Acción |
|---|---|---|
| POST | /api/buzones | Crear buzón `{ nombre }` → `{ slug, nombre, clave }` |
| GET | /api/buzones/:slug | Nombre y total de cartas (público) |
| POST | /api/buzones/:slug/cartas | Enviar carta `{ de, mensaje, color }` |
| GET | /api/buzones/:slug/cartas | Cartas del dueño (cabecera `x-clave`) |
| GET | /api/tradiciones | Tradiciones navideñas |
| GET | /api/estado | Fecha actual |

## Probar el 25 de diciembre
```bash
npm run navidad
```
Simula que hoy es 25 para ver cómo se abren las cartas.
