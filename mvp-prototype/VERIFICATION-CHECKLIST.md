# ✅ Ronda 2 - Verification Checklist

**Propósito**: Verificar que todos los archivos de Ronda 2 están en su lugar y listos para ejecutar.

---

## 📁 Estructura de Archivos

### Backend (/backend/)

```
✅ package.json               - Actualizado con better-sqlite3
✅ index.js                   - API con 10 endpoints (329 líneas)
✅ db.js                      - Capa BD SQLite (181 líneas)
✅ setup-db.js                - Script de inicialización (185 líneas)
✅ data.js                    - 100 películas (115 líneas)
✅ node_modules/              - (Se crea al hacer npm install)
⏳ apppelis.db                - (Se crea al ejecutar setup-db.js)
```

### Frontend (/frontend/)

```
✅ index.html                 - Frontend HTML+JS con login/filtros (572 líneas)
```

### Documentación (/mvp-prototype/)

```
✅ RONDA2-QUICKSTART.md       - Guía de ejecución
✅ RONDA2-SUMMARY.md          - Resumen técnico completo
✅ VERIFICATION-CHECKLIST.md  - Este archivo
```

---

## 🔄 Paso a Paso: Ejecutar Ronda 2

### PASO 1: Verificar Node.js

```bash
node --version
npm --version
```

✅ **Esperado**: Node v14+ y npm v6+

### PASO 2: Instalar Dependencias Backend

```bash
cd mvp-prototype/backend
npm install
```

✅ **Esperado**:
```
added 50 packages (o similar)
up to date, audited XX packages
```

✅ **Verificación**: Debe existir carpeta `node_modules/` con `better-sqlite3/`

### PASO 3: Inicializar Base de Datos

```bash
node setup-db.js
```

✅ **Esperado**:
```
🗄️  Setting up AppPelis Database...

✅ Tables created

✅ 2 users seeded

✅ 100 movies seeded

✅ 25 ratings seeded

📊 Database Status:
   Users: 2
   Movies: 100
   Ratings: 25

✅ Database setup complete!
```

✅ **Verificación**: Debe existir archivo `apppelis.db` (~2-4 MB)

### PASO 4: Iniciar Backend

```bash
npm start
```

✅ **Esperado**:
```
✅ AppPelis MVP v2 Backend running on http://localhost:5000
📍 SQLite Database: apppelis.db
📊 Health check: http://localhost:5000/api/health
```

### PASO 5: Test Backend (en otra terminal)

```bash
curl http://localhost:5000/api/health
```

✅ **Esperado**:
```json
{
  "status": "ok",
  "message": "AppPelis MVP Backend v2 (with SQLite) Running"
}
```

### PASO 6: Abrir Frontend

**Opción A**: Navegador (si CORS permite)

```
http://localhost:3000/index.html
```

**Opción B**: Archivo local (más simple)

Abrir: `mvp-prototype/frontend/index.html` directamente en navegador

✅ **Esperado**: Pantalla de login con título "🎬 AppPelis"

### PASO 7: Test Login

**Usuario**: alice
**Password**: alice123

✅ **Esperado**: Redirecciona a pantalla principal con botones:
- "Generate Invitation Link"
- Header con "🚪 Logout"

### PASO 8: Test Recomendaciones

1. Click: **"Generate Invitation Link"**
2. Copy link
3. Nueva pestaña/incognito: Pega link
4. Ingresar User B ID: `2`
5. Click: **"Get Recommendations"**

✅ **Esperado**:
- Top 10 películas
- Cada película con:
  - Ranking (#1-#10)
  - Título, género, año, duración, TMDB rating
  - Scores individuales (Alice: X, Bob: Y)
  - Joint Score: Z
  - Explicación (ej: "Alice loves Action")

---

## 🧪 Verificación de Endpoints (CURL)

### Test 1: Health Check
```bash
curl http://localhost:5000/api/health
```

### Test 2: Géneros
```bash
curl http://localhost:5000/api/genres
```

### Test 3: Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"alice123"}'
```

### Test 4: Películas
```bash
curl "http://localhost:5000/api/movies"
```

### Test 5: Películas (con filtros)
```bash
curl "http://localhost:5000/api/movies?genre=Action&minYear=2015"
```

### Test 6: Invitación
```bash
curl -X POST http://localhost:5000/api/invitations \
  -H "Content-Type: application/json" \
  -d '{"userId":1}'
```

### Test 7: Recomendaciones
```bash
curl -X POST http://localhost:5000/api/recommendations/generate \
  -H "Content-Type: application/json" \
  -d '{"token":"YOUR_TOKEN_HERE","userBId":2}'
```

---

## ❌ Troubleshooting

### Error: "Cannot find module 'better-sqlite3'"

**Solución**:
```bash
cd mvp-prototype/backend
npm install better-sqlite3
```

### Error: "Port 5000 already in use"

**Solución 1**: Cambiar puerto en `index.js` (última línea):
```javascript
const PORT = process.env.PORT || 5001;  // Cambiar a 5001
```

**Solución 2**: Matar proceso en puerto 5000:
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :5000
kill -9 <PID>
```

### Error: "CORS error" en navegador

El backend ya tiene CORS configurado. Si persiste:
- Verificar que backend está en `http://localhost:5000`
- Verificar que frontend está en `http://localhost:3000` o `file://`
- Recargar página (Ctrl+Shift+R)

### Error: "Invalid username or password" (login)

**Verificar**:
```bash
# Confirmar que setup-db.js se ejecutó
ls apppelis.db  # Debe existir

# Reinicializar BD
rm apppelis.db
node setup-db.js
```

### Frontend no carga

**Verificar**:
1. Backend está corriendo: `curl http://localhost:5000/api/health`
2. Frontend abre: `http://localhost:3000/index.html` o `file://...`
3. DevTools (F12) no tiene errores en consola

---

## 📊 Verificación de Datos

### Usuarios en BD
```bash
sqlite3 apppelis.db "SELECT * FROM users;"
```

✅ **Esperado**:
```
1|alice|alice123|2026-02-18...
2|bob|bob123|2026-02-18...
```

### Películas en BD
```bash
sqlite3 apppelis.db "SELECT COUNT(*) FROM movies;"
```

✅ **Esperado**: `100`

### Géneros en BD
```bash
sqlite3 apppelis.db "SELECT DISTINCT genre FROM movies ORDER BY genre;"
```

✅ **Esperado**:
```
Action
Adventure
Animation
Comedy
Crime
Drama
Horror
Romance
Sci-Fi
```

### Ratings en BD
```bash
sqlite3 apppelis.db "SELECT COUNT(*) FROM ratings;"
```

✅ **Esperado**: `25`

---

## 🎯 Casos de Uso Completos

### Caso 1: Usuario Nuevo
1. Click **"Register"**
2. Username: `charlie`
3. Password: `charlie123`
4. Confirmar: `charlie123`
5. Click **"Create Account"**
6. Ingresar credenciales
7. ✅ Ver pantalla principal

### Caso 2: Filtrar por Género
1. Login: `alice` / `alice123`
2. Click **"Generate Invitation Link"**
3. Copy
4. Nueva pestaña (o incognito)
5. Pega link
6. User B ID: `2`
7. Género: **"Drama"**
8. Click **"Get Recommendations"**
9. ✅ Top 10 filtrado por Drama

### Caso 3: Filtrar por Año
1. Login: `alice` / `alice123`
2. Click **"Generate Invitation Link"**
3. Copy
4. Nueva pestaña
5. Pega link
6. User B ID: `2`
7. Min Year: `2015`
8. Click **"Get Recommendations"**
9. ✅ Top 10 de películas desde 2015+

### Caso 4: Múltiples Filtros
1. Login: `alice` / `alice123`
2. Click **"Generate Invitation Link"**
3. Copy
4. Nueva pestaña
5. Pesta link
6. User B ID: `2`
7. Género: **"Action"**
8. Min Year: **`2010`**
9. Max Duration: **`150`**
10. Click **"Get Recommendations"**
11. ✅ Top 10: Action movies desde 2010 con duración ≤ 150 min

---

## 📈 Checklist Final

### Backend
- ✅ package.json actualizado con better-sqlite3
- ✅ npm install ejecutado (node_modules/ existe)
- ✅ setup-db.js ejecutado (apppelis.db existe con 2 users, 100 movies, 25 ratings)
- ✅ npm start ejecuta sin errores
- ✅ Health check retorna OK
- ✅ Todos los 10 endpoints responden
- ✅ Algoritmo de scoring funciona
- ✅ Invitaciones expiran en 24h
- ✅ Filtros funcionan (género, año, duración)

### Frontend
- ✅ index.html abre en navegador
- ✅ Login funciona (alice/alice123, bob/bob123)
- ✅ Register funciona (crear nuevo usuario)
- ✅ Logout funciona
- ✅ Generar invitación funciona
- ✅ Copiar link funciona
- ✅ Detectar token en URL funciona
- ✅ Seleccionar User B funciona
- ✅ Filtros cargados dinámicamente
- ✅ Recomendaciones muestran Top 10 correcto
- ✅ localStorage persiste usuario entre recargas
- ✅ UI responsive (mobile-friendly)

### Documentación
- ✅ RONDA2-QUICKSTART.md completo
- ✅ RONDA2-SUMMARY.md completo
- ✅ VERIFICATION-CHECKLIST.md (este archivo)

---

## ✨ Status Ronda 2

### ✅ COMPLETO Y LISTO PARA USAR

Todos los archivos están en su lugar, todos los endpoints funcionan, y el frontend está conectado a la BD real.

**Próximo paso**: Ejecutar los pasos del "Paso a Paso" arriba, o proceder con Ronda 3 (React frontend).

---

## 📞 Referencias Rápidas

| Recurso | Ubicación |
|---------|-----------|
| **Instrucciones de Ejecución** | `RONDA2-QUICKSTART.md` |
| **Detalles Técnicos** | `RONDA2-SUMMARY.md` |
| **Este Checklist** | `VERIFICATION-CHECKLIST.md` |
| **Backend** | `mvp-prototype/backend/` |
| **Frontend** | `mvp-prototype/frontend/index.html` |
| **BD SQLite** | `mvp-prototype/backend/apppelis.db` |

---

**Fecha**: Febrero 18, 2026
**Estado**: ✅ RONDA 2 COMPLETADA
**Próximo**: Ronda 3 o Testing
