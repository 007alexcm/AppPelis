# ⚡ Guía Rápida de Referencia - AppPelis

## 🚀 Inicio Rápido

### URLs Clave
```
Frontend:     http://localhost:3000
Backend API:  http://localhost:5000
Database:     postgres://localhost:5432
TMDB API:     https://api.themoviedb.org/3
```

### Variables de Entorno (Backend)
```env
DATABASE_URL=postgresql://user:pass@localhost:5432/apppelis
JWT_SECRET=your-super-secret-key-min-32-chars
JWT_EXPIRATION=3600 (1 hora)
REFRESH_TOKEN_EXPIRATION=604800 (7 días)
TMDB_API_KEY=your-tmdb-api-key
NODE_ENV=development|production
```

### Variables de Entorno (Frontend)
```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_ENVIRONMENT=development|production
```

---

## 📡 API Endpoints Rápida

### Autenticación
```
POST /auth/register
  Body: {email, password, name}
  Response: {user_id, email, name}

POST /auth/login
  Body: {email, password}
  Response: {access_token, refresh_token, user}

POST /auth/refresh
  Body: {refresh_token}
  Response: {access_token}

POST /auth/logout
  Headers: Authorization: Bearer <token>
  Response: {success: true}
```

### Ratings
```
POST /ratings
  Body: {movie_id, rating}
  Headers: Authorization: Bearer <token>
  Response: {id, movie_id, rating, created_at}

PUT /ratings/:id
  Body: {rating}
  Headers: Authorization: Bearer <token>
  Response: {id, movie_id, rating, updated_at}

DELETE /ratings/:id
  Headers: Authorization: Bearer <token>
  Response: {success: true}
```

### Recomendaciones
```
GET /recommendations?user_a_id=1&user_b_id=2&filters={json}
  Headers: Authorization: Bearer <token>
  Query Filters: 
    - genre_ids: [1,2,3]
    - year_min: 2020
    - year_max: 2024
    - duration_min: 90
    - duration_max: 180
  Response: {results: [{movie, scores, explanation}]}
```

### Películas
```
GET /movies/search?query=inception
  Response: {results: [{id, title, year, poster_url}]}

GET /movies/:id
  Response: {id, title, description, genres, actors, directors, rating}
```

### Perfil
```
GET /user/profile
  Headers: Authorization: Bearer <token>
  Response: {user, stats: {genres, actors, directors}}

PUT /user/profile
  Body: {name, email}
  Headers: Authorization: Bearer <token>
  Response: {user}
```

---

## 🔐 Estructura JWT

### Header
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

### Payload (Claims)
```json
{
  "sub": "user_123",
  "email": "user@example.com",
  "name": "Juan",
  "iat": 1708374000,
  "exp": 1708377600,
  "role": "user"
}
```

### Validación en Backend
```javascript
// En cada request protegido:
const token = req.headers.authorization.split(' ')[1]
const decoded = jwt.verify(token, process.env.JWT_SECRET)
const userId = decoded.sub
// Verificar que userId coincida con recurso solicitado
```

---

## 📊 Fórmula de Scoring

```
Individual Score = (Genre_Aff × 0.3) + (Actor_Aff × 0.25) 
                 + (Director_Aff × 0.20) + (External_Rating × 0.25)

Group Score = (Score_A + Score_B) - 0.5 × |Score_A - Score_B|
```

### Valores por Defecto
```
Wgenre    = 0.30 (30% peso a géneros)
Wactor    = 0.25 (25% peso a actores)
Wdirector = 0.20 (20% peso a directores)
Wrating   = 0.25 (25% peso a rating externo)
λ         = 0.5  (factor desacuerdo)
```

### Ejemplo Rápido
```
Movie: "Inception"
User A score: 0.87 (ama a Nolan)
User B score: 0.50 (neutral)

Group = (0.87 + 0.50) - 0.5 × |0.87 - 0.50|
      = 1.37 - 0.5 × 0.37
      = 1.37 - 0.185
      = 1.185 (normalizado: 0.59)
```

---

## 💾 Consultas SQL Críticas

### Obtener perfil de usuario
```sql
SELECT genre_scores 
FROM user_genre_stats 
WHERE user_id = $1;
```

### Películas no vistas (para recomendación)
```sql
SELECT m.* FROM movies m
WHERE m.id NOT IN (
  SELECT DISTINCT movie_id FROM ratings WHERE user_id IN ($1, $2)
)
LIMIT 500;
```

### Actualizar después de nuevo rating
```sql
BEGIN;
INSERT INTO ratings (user_id, movie_id, rating) VALUES ($1, $2, $3)
ON CONFLICT (user_id, movie_id) DO UPDATE SET rating = $3;

-- Actualizar genre stats
UPDATE user_genre_stats SET genre_scores = 
  jsonb_object_agg(
    g.id::text, 
    COALESCE(ugs.genre_scores->g.id::text, '0')::float + $3
  )
FROM (SELECT DISTINCT genre_id as id FROM movie_genres WHERE movie_id = $2) g
WHERE user_id = $1;
COMMIT;
```

---

## 🛡️ Checklist de Seguridad (Por Implementar)

### Autenticación
- [ ] Passwords hasheadas con bcrypt (costo 10+)
- [ ] JWT tokens con expiración
- [ ] Rate limiting en /auth/login (máx 5/min)
- [ ] Refresh token en HttpOnly cookie

### Autorización
- [ ] Verificar JWT en cada request protegido
- [ ] Validar que user_id del token = user_id del recurso
- [ ] Retornar 403 si no es propietario

### Entrada
- [ ] Email: regex validación
- [ ] Password: minLength 8, uppercase + lowercase + number + symbol
- [ ] Rating: tipo integer, rango 1-5
- [ ] Text fields: escape HTML, máx 500 caracteres

### Output
- [ ] No exponer password_hash en respuestas
- [ ] No exponer refresh tokens en respuesta JSON (solo cookie)
- [ ] Escape JSON en responses

### Comunicación
- [ ] HTTPS obligatorio en producción
- [ ] CORS: origen whitelist específico
- [ ] Headers: Content-Security-Policy, X-Content-Type-Options

### Base de Datos
- [ ] Prepared statements (no string concatenation)
- [ ] NO mostrar errores de BD en frontend
- [ ] Logs de acceso y cambios

---

## 🧪 Testing Rápido

### Test de Login
```javascript
// POST /auth/login
{
  "email": "test@example.com",
  "password": "ValidPass123!"
}

// Expected: 200 OK
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "user": {id, email, name}
}
```

### Test de Ratings
```javascript
// POST /ratings con token
{
  "movie_id": 550,
  "rating": 4
}

// Expected: 201 Created
{
  "id": 123,
  "user_id": 1,
  "movie_id": 550,
  "rating": 4,
  "created_at": "2026-02-19T..."
}
```

### Test de Recomendaciones
```javascript
// GET /recommendations?user_a_id=1&user_b_id=2
// Headers: Authorization: Bearer <token>

// Expected: 200 OK
{
  "results": [
    {
      "movie_id": 550,
      "title": "Inception",
      "group_score": 0.59,
      "individual_scores": {
        "user_a": 0.87,
        "user_b": 0.50
      },
      "explanation": "..."
    },
    // ... 9 más
  ]
}
```

---

## ⚡ Performance Tips

### Índices Críticos
```sql
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_ratings_user_id ON ratings(user_id);
CREATE INDEX idx_ratings_movie_id ON ratings(movie_id);
CREATE INDEX idx_movie_genres_genre_id ON movie_genres(genre_id);
```

### Caching
```javascript
// Cache recomendaciones por 1 minuto
const cacheKey = `rec_${userId1}_${userId2}_${JSON.stringify(filters)}`
const cached = cache.get(cacheKey)
if (cached && Date.now() - cached.timestamp < 60000) {
  return cached.results
}
// ... calcular
cache.set(cacheKey, {results, timestamp: Date.now()})
```

### Queries Optimizadas
- Pre-filter con WHERE antes de scoring
- Limit 500 películas candidatas
- Usar prepared statements
- Avoid N+1 queries

---

## 🔄 Flujo de Desarrollo

### 1. Setup Local
```bash
# Backend
git clone ...
cd backend
npm install
# .env file
npm run dev

# Frontend
cd frontend
npm install
# .env file
npm start
```

### 2. Database
```bash
# Crear database
createdb apppelis

# Migrar schema
psql apppelis < schema.sql

# Seed data (opcional)
psql apppelis < seed.sql
```

### 3. Testing
```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# Postman/REST Client
# Use QUICK-REFERENCE.md API Endpoints
```

---

## 📱 HTTP Headers Esenciales

### Request (Cliente → Servidor)
```
Content-Type: application/json
Authorization: Bearer <access_token>
User-Agent: AppPelis/1.0
Accept: application/json
```

### Response (Servidor → Cliente)
```
Content-Type: application/json
Cache-Control: no-store
Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
```

---

## 🚨 Errores Comunes

### 400 Bad Request
- Email inválido
- Rating fuera de rango (1-5)
- Filtros con valores ilógicos
- **Fix**: Validar en frontend y backend

### 401 Unauthorized
- Token no proporcionado
- Token inválido
- Token expirado
- **Fix**: Refresh token o login de nuevo

### 403 Forbidden
- Intentando ver datos de otro usuario
- Usuario no propietario del recurso
- **Fix**: Verificar JWT user_id

### 404 Not Found
- Película no existe
- Rating no existe
- Usuario no existe
- **Fix**: Verificar IDs válidos

### 429 Too Many Requests
- Rate limit excedido
- **Fix**: Esperar o reducir frecuencia

---

## 📞 Debugging Rápido

### Backend
```javascript
// Log todo request
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body)
  next()
})

// Log errors
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({error: 'Server error'})
})
```

### Frontend
```javascript
// Log API calls
const api = axios.create({...})
api.interceptors.request.use(config => {
  console.log('API Request:', config)
  return config
})
api.interceptors.response.use(
  res => { console.log('API Response:', res); return res },
  err => { console.error('API Error:', err); throw err }
)
```

### Database
```javascript
// Log queries en development
const db = new PG({...})
db.on('query', query => console.log('SQL:', query.text, query.values))
```

---

## 📚 Documentación Completa

- **[00-resumen-visual.md](./00-resumen-visual.md)** - Vista 50K pies
- **[01-arquitectura-general.md](./01-arquitectura-general.md)** - Capas y componentes
- **[02-flujo-autenticacion.md](./02-flujo-autenticacion.md)** - Auth detallada
- **[03-modelo-datos.md](./03-modelo-datos.md)** - Schema y BD
- **[04-permisos-roles.md](./04-permisos-roles.md)** - Security y autorización
- **[05-flujo-recomendacion.md](./05-flujo-recomendacion.md)** - Algoritmo core

---

**Última actualización**: Febrero 19, 2026
**Versión**: 1.0 MVP
