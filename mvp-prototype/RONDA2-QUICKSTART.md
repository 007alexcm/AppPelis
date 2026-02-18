# 🎬 AppPelis MVP - Ronda 2 Quickstart

**Ronda 2**: Backend SQLite + User Auth + Filters + 100 Movies

---

## ✅ Cambios en Ronda 2

### Backend
- ✅ **SQLite Database** (mejor-sqlite3) en lugar de datos en memoria
- ✅ **4 Tablas**: users, movies, ratings, invitations
- ✅ **Autenticación**: Login/Register con username/password
- ✅ **Filtros**: Género, año, duración en recomendaciones
- ✅ **100 Películas**: Dataset expandido con 10 géneros
- ✅ **Afinidad por Género**: Cálculo normalizado de preferencias
- ✅ **Algoritmo Mejorado**: Weighted scoring (60% rating + 40% genre affinity)
- ✅ **Sistema de Invitaciones**: Tokens UUID con expiración 24h

### Frontend
- ✅ **Login/Register Screen**: Autenticación real con BD
- ✅ **Persistencia**: Datos de usuario en localStorage
- ✅ **Filtros Interactivos**: Dropdown de géneros, input de año/duración
- ✅ **Logout**: Botón para salir
- ✅ **Mejor UX**: Validaciones, errores claros, loading states
- ✅ **Información Expandida**: Año, duración, TMDB rating en películas

---

## 🚀 Pasos de Ejecución

### 1. Instalar Dependencias Backend

```bash
cd mvp-prototype/backend
npm install
```

**Dependencias instaladas**:
- express (API REST)
- cors (CORS para frontend)
- uuid (tokens de invitación)
- better-sqlite3 (BD SQLite)

### 2. Inicializar Base de Datos

```bash
node setup-db.js
```

**Output esperado**:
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

**Usuarios pre-cargados**:
- Username: `alice` / Password: `alice123`
- Username: `bob` / Password: `bob123`

### 3. Iniciar Backend

```bash
npm start
```

**Output esperado**:
```
✅ AppPelis MVP v2 Backend running on http://localhost:5000
📍 SQLite Database: apppelis.db
📊 Health check: http://localhost:5000/api/health
```

### 4. Abrir Frontend

Abre navegador en:
```
http://localhost:3000/index.html
```

O simplemente abre `mvp-prototype/frontend/index.html` directamente en el navegador (si la máquina permite file:// con fetch).

---

## 🔐 Flujo de Uso

### Usuario A (Crea Invitación)

1. **Login** con `alice` / `alice123`
2. Click **"Generate Invitation Link"**
3. Copiar link (ej: `http://localhost:3000/index.html?token=abc123...`)
4. Compartir link con User B

### Usuario B (Acepta Invitación)

1. Recibe link con token (click en link o pega en navegador)
2. Frontend detecta token en URL
3. Click **"Seleccionar Usuario"** y se salta al paso de selección
4. Ingresar ID del usuario B (ej: `2` para Bob)
5. Opcionalmente aplicar filtros:
   - **Género**: Comedy, Drama, Action, etc.
   - **Año**: Año mínimo
   - **Duración**: Duración máxima en minutos
6. Click **"Get Recommendations"**
7. Ver **Top 10** con:
   - Ranking (#1-#10)
   - Título, género, año, duración, TMDB rating
   - Scores individuales (Alice: 4.2, Bob: 3.8)
   - Joint Score (3.95)
   - Explicación: "Alice loves Action", "High TMDB rating", etc.

---

## 📊 Endpoints API (Ronda 2)

```
GET  /api/health                           - Health check

POST /api/auth/register                    - Registrar usuario
POST /api/auth/login                       - Login (retorna user id + username)

GET  /api/movies                           - Lista películas (con filtros opcionales)
     ?genre=Action&minYear=2015&maxYear=2023&maxDuration=150
GET  /api/genres                           - Lista géneros distintos

POST /api/ratings                          - Agregar/actualizar rating
GET  /api/ratings/:userId                  - Ver ratings de usuario

POST /api/invitations                      - Crear link (requiere userId)
GET  /api/invitations/:token               - Validar link (existencia + expiración)

POST /api/recommendations/generate         - CORE: Recomendaciones Top 10
     {
       token,
       userBId,
       genre?,
       minYear?,
       maxYear?,
       maxDuration?
     }
```

---

## 🎮 Casos de Prueba

### Test 1: Login + Recomendaciones Básicas

```
1. Login: alice / alice123
2. Click: Generate Invitation Link
3. Copy link
4. Open new tab / incognito
5. Paste link (detecta token automáticamente)
6. User B ID: 2 (bob)
7. Click: Get Recommendations
✅ Esperado: Top 10 con movies que no ha visto Bob
```

### Test 2: Filtrar por Género

```
1. Repetir Test 1 hasta paso 5
2. Género: Drama
3. Click: Get Recommendations
✅ Esperado: Top 10 filtrando solo películas Drama
```

### Test 3: Filtrar por Año

```
1. Repetir Test 1 hasta paso 5
2. Min Year: 2015
3. Click: Get Recommendations
✅ Esperado: Top 10 solo movies desde 2015 en adelante
```

### Test 4: Registro Nuevo Usuario

```
1. Click: Register
2. Username: charlie
3. Password: charlie123
4. Confirm: charlie123
5. Login: charlie / charlie123
✅ Esperado: Nuevo usuario en BD, puede generar invitaciones
```

### Test 5: Invitación Expirada (Manual)

```
1. Crear invitación con Alice
2. Esperar 24+ horas (o editar expiración en BD para teste rápido)
3. Intentar acceder con token
✅ Esperado: Error "Invitation link is invalid or has expired"
```

---

## 📁 Estructura de Archivos Ronda 2

```
mvp-prototype/
├── backend/
│   ├── package.json          ← Agregado: better-sqlite3
│   ├── index.js              ← ACTUALIZADO: 9 endpoints + algoritmo
│   ├── db.js                 ← NUEVO: Capa BD SQLite (~30 funciones)
│   ├── data.js               ← REEMPLAZADO: 100 movies
│   ├── setup-db.js           ← NUEVO: Script de inicialización
│   ├── apppelis.db           ← GENERADO: BD SQLite (crear con setup)
│   └── node_modules/         ← npm install
│
└── frontend/
    └── index.html            ← ACTUALIZADO: Login + Filtros + Real API
```

---

## 🔧 Debugging

### Error: "Cannot find module 'better-sqlite3'"

```bash
# Solución:
cd mvp-prototype/backend
npm install
```

### Error: "CORS error" en browser

Backend ya tiene CORS configurado. Verificar:
- Backend en `http://localhost:5000`
- Frontend `http://localhost:3000` o `file://`

Si sigue dando error, agregar header en requests:

```javascript
headers: {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*'
}
```

### Error: "Invalid username or password" (login)

Verificar que setup-db.js fue ejecutado correctamente:

```bash
node setup-db.js
# Debe mostrar: ✅ 2 users seeded
```

Si no aparece, checar que la BD está limpia:

```bash
rm apppelis.db  # Eliminar BD vieja
node setup-db.js  # Crear nueva
```

### Frontend no carga endpoints

Verificar que backend está corriendo:

```bash
curl http://localhost:5000/api/health
# Debe retornar JSON con status: ok
```

---

## 📝 Notas Técnicas

### Algoritmo de Scoring (Ronda 2)

Para cada película no vista:

```
genreAffinityA = (avg_rating_de_alice_en_ese_genero - 1) / 4  // 0-1
genreAffinityB = (avg_rating_de_bob_en_ese_genero - 1) / 4    // 0-1

weightedScoreA = (ratingA * 0.6) + (genreAffinityA * 5 * 0.4)  // 60% rating, 40% genre
weightedScoreB = (ratingB * 0.6) + (genreAffinityB * 5 * 0.4)

disagreement = |weightedScoreA - weightedScoreB|
λ = 0.5  // Penalidad por desacuerdo
jointScore = (weightedScoreA + weightedScoreB) / 2 - (λ * disagreement)
```

### Explicaciones

Cada recomendación incluye:
- "`alice loves Action`" (si genreAffinity > 0.6)
- "`bob loves Drama`" (si genreAffinity > 0.6)
- "`High TMDB rating (8.5/10)`" (si tmdbRating >= 8.5)
- Por defecto: "`Both might enjoy Comedy movies`"

### Base de Datos

**Tablas principales**:

```sql
users (id, username, password, createdAt)
movies (id, tmdbId, title, genre, tmdbRating, releaseYear, runtime, poster)
ratings (id, userId, movieId, rating[1-5], ratedAt)
invitations (id, token[UUID], creatorUserId, createdAt, expiresAt[+24h])
```

**Indices creados**:
- `idx_ratings_userId`
- `idx_ratings_movieId`
- `idx_invitations_token`
- `idx_movies_genre`

---

## 🎯 Próximas Rondas (Roadmap)

**Ronda 3**:
- [ ] React frontend en lugar de HTML vanilla
- [ ] Componentes reutilizables
- [ ] State management mejor

**Ronda 4**:
- [ ] Modo de recomendación configurable (balanced, rating-focused, preference-focused)
- [ ] Historial de recomendaciones
- [ ] Guardar películas favoritas

---

## 📞 Soporte

Para issues o preguntas:
1. Verificar logs del backend: `console.log()` en index.js
2. Abrir DevTools del navegador: F12 → Console
3. Probar endpoints manualmente: `curl http://localhost:5000/api/health`

---

**Status Ronda 2**: ✅ COMPLETO

Backend: ✅ Node.js + Express + SQLite + 100 movies + Auth + Filtros + Algoritmo
Frontend: ✅ HTML + JS + Login/Register + Filters + Real API + localStorage

**Tiempo estimado**: 2-3 horas (incluye testing)

**Próximo**: Ronda 3 (React + componentes)
