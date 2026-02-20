# 🎬 Resumen Visual Completo - AppPelis

## Vista Panorámica (50,000 pies)

```mermaid
graph TB
    subgraph User["👤 Usuario (Pareja)"]
        UA["Usuario A<br/>(Ej: Juan)"]
        UB["Usuario B<br/>(Ej: María)"]
    end
    
    subgraph Frontend["🖥️ Frontend (React)"]
        Auth["🔐 Auth Pages<br/>Login/Register"]
        Home["🏠 Home<br/>Dashboard"]
        Ratings["⭐ Rating<br/>Sistema"]
        Recs["🎬 Recommendations<br/>Top 10 + Explicaciones"]
        Profile["👤 Profile<br/>Estadísticas"]
    end
    
    subgraph Backend["🔧 Backend (Node.js/Express)"]
        AuthSvc["🔐 Auth Service<br/>JWT, bcrypt"]
        RatingSvc["⭐ Rating Service<br/>Actualizar perfil"]
        RecSvc["🎬 Recommendation<br/>Motor de scoring"]
        FilterSvc["🔍 Filter Service<br/>Género, año, etc"]
    end
    
    subgraph Database["💾 Base de Datos (PostgreSQL)"]
        Users["👥 users"]
        Movies["🎬 movies"]
        Ratings["⭐ ratings"]
        Stats["📊 user_*_stats"]
        Metadata["🏷️ genres, actors<br/>directors"]
    end
    
    subgraph Cache["⚡ Cache"]
        ResultCache["Resultados<br/>(1 min TTL)"]
        TMDBCache["TMDB Data<br/>(24h TTL)"]
    end
    
    subgraph External["🌐 Externos"]
        TMDB["📺 TMDB API<br/>Movie Data"]
    end
    
    UA -->|Login/Register| Auth
    UB -->|Login/Register| Auth
    Auth -->|Tokens| Frontend
    
    Home -->|Ver películas| Ratings
    Ratings -->|Nuevo rating| RatingSvc
    RatingSvc -->|Actualizar| Stats
    RatingSvc -->|Invalidar| ResultCache
    
    Home -->|Get Top 10| RecSvc
    RecSvc -->|Check| ResultCache
    RecSvc -->|Query| Database
    RecSvc -->|Use Affinity| Stats
    RecSvc -->|Cache result| ResultCache
    RecSvc -->|Obtener metadata| TMDBCache
    TMDBCache -->|Fetch missing| TMDB
    
    Recs -->|Mostrar| Frontend
    Profile -->|Mostrar stats| Frontend
    
    style Frontend fill:#61dafb,stroke:#333,color:#000
    style Backend fill:#68a063,stroke:#333,color:#fff
    style Database fill:#336791,stroke:#333,color:#fff
    style TMDB fill:#3498db,stroke:#333,color:#fff
```

---

## Ciclo de Vida Completo: De Pareja a Recomendación

```mermaid
journey
    title Viaje de Usuario en AppPelis
    section Onboarding
      Descubren app: 5: Usuario A, Usuario B
      Registran cuentas: 4: Usuario A, Usuario B
      Login con credenciales: 5: Usuario A, Usuario B
    
    section Construcción de Perfil
      Usuario A valora películas: 3: Usuario A
      Usuario B valora películas: 3: Usuario B
      Sistema aprende preferencias: 5: Sistema
      Se actualizan estadísticas: 5: Sistema
    
    section Búsqueda de Consenso
      Solicitan recomendación: 4: Usuario A, Usuario B
      Sistema calcula scores: 5: Sistema
      Genera explicaciones: 5: Sistema
      Reciben Top 10: 5: Usuario A, Usuario B
    
    section Acción
      Eligen película: 5: Usuario A, Usuario B
      Ven película juntos: 5: Usuario A, Usuario B
      Valoran la experiencia: 4: Usuario A, Usuario B
```

---

## Stack Tecnológico

```mermaid
graph LR
    subgraph Frontend["Frontend"]
        React["⚛️ React<br/>SPA"]
        Context["🎯 Context API<br/>State"]
        HTTP["🌐 HTTP Client<br/>Axios"]
    end
    
    subgraph Backend["Backend"]
        Express["🚀 Express.js<br/>REST API"]
        Auth["🔐 JWT<br/>Middleware"]
        BC["🔒 bcrypt<br/>Password"]
    end
    
    subgraph Database["Database"]
        PG["🐘 PostgreSQL<br/>ACID"]
        Schema["📊 Schema<br/>Normalizado"]
    end
    
    subgraph Cache["Cache"]
        Redis["⚡ Redis/Memory<br/>TTL"]
    end
    
    subgraph External["External"]
        TMDB["🎬 TMDB API<br/>REST"]
    end
    
    React -->|HTTPS| Express
    Express -->|Query| PG
    Express -->|Cache| Redis
    Express -->|Fetch| TMDB
    
    Auth -->|Validate| Express
    BC -->|Hash| Backend
    
    style Frontend fill:#61dafb
    style Backend fill:#68a063
    style Database fill:#336791
    style Cache fill:#FFD700
    style External fill:#3498db
```

---

## Estados de Seguridad

```mermaid
stateDiagram-v2
    [*] --> NotAuthenticated
    
    NotAuthenticated --> Authenticating: POST /auth/login
    NotAuthenticated --> Registering: POST /auth/register
    
    Registering --> NotAuthenticated: Usuario ya existe
    Registering --> NotAuthenticated: Email inválido
    Registering --> Authenticated: ✓ Registro exitoso
    
    Authenticating --> NotAuthenticated: ❌ Credenciales inválidas
    Authenticating --> Authenticated: ✓ Login exitoso
    
    Authenticated --> TokenRefresh: Token próximo a expirar
    TokenRefresh --> Authenticated: ✓ Refresh exitoso
    TokenRefresh --> NotAuthenticated: ❌ Refresh expirado
    
    Authenticated --> NotAuthenticated: POST /auth/logout
    Authenticated --> NotAuthenticated: Token expirado (sin refresh)
    
    NotAuthenticated --> [*]
    Authenticated --> [*]
```

---

## Flujo de Datos: De Rating a Recomendación

```mermaid
sequenceDiagram
    autonumber
    
    box RGB(200, 150, 255) Usuario
    actor UA as Usuario A
    end
    
    box RGB(135, 206, 250) Frontend
    participant React
    end
    
    box RGB(104, 160, 99) Backend
    participant API
    participant RecEngine
    end
    
    box RGB(51, 103, 145) Database
    participant DB as PostgreSQL
    end
    
    UA->>React: 1. Valora película (⭐⭐⭐⭐)
    React->>API: 2. POST /ratings {movie, rating}
    API->>DB: 3. INSERT rating + UPDATE stats
    DB->>API: 4. Confirmación
    API->>React: 5. Rating guardado
    
    Note over UA,React: *** Más adelante ***
    
    UA->>React: 6. "Get recommendations para pareja"
    React->>API: 7. GET /recommendations?user_a=1&user_b=2
    API->>RecEngine: 8. calculateJointRecommendations()
    RecEngine->>DB: 9. Query películas no vistas
    DB->>RecEngine: 10. movies[] + user_*_stats
    RecEngine->>RecEngine: 11. Calcular scores<br/>(Individual + Group)
    RecEngine->>RecEngine: 12. Ordenar + Filter + Top 10
    RecEngine->>RecEngine: 13. Generar explicaciones
    RecEngine->>API: 14. Return results + explanations
    API->>React: 15. JSON con Top 10
    React->>UA: 16. Render UI con películas
```

---

## Modelo de Scoring Simplificado

```mermaid
graph TB
    subgraph Input["📥 INPUT"]
        MovieA["Película A<br/>(Géneros, Actores, Director)"]
        ProfileA["Perfil User A<br/>(Afinidades por género/actor/director)"]
        ProfileB["Perfil User B<br/>(Afinidades por género/actor/director)"]
        ExtRate["Rating Externo<br/>(TMDB)"]
    end
    
    subgraph Calculate["🧮 CÁLCULO"]
        ScoreA["Score User A<br/>(0.0-1.0)"]
        ScoreB["Score User B<br/>(0.0-1.0)"]
        GroupScore["Group Score<br/>= Sum - λ×Disagreement"]
    end
    
    subgraph Filter["🔍 FILTROS"]
        YearFilter["Año?<br/>2020-2024"]
        GenreFilter["Género?<br/>Drama, Acción"]
        DurationFilter["Duración?<br/>90-180 min"]
    end
    
    subgraph Output["📤 OUTPUT"]
        Top10["Top 10<br/>Películas"]
        Explain["Explicaciones<br/>Personalizadas"]
    end
    
    MovieA --> ScoreA
    ProfileA --> ScoreA
    ExtRate --> ScoreA
    
    MovieA --> ScoreB
    ProfileB --> ScoreB
    ExtRate --> ScoreB
    
    ScoreA --> GroupScore
    ScoreB --> GroupScore
    
    GroupScore --> YearFilter
    YearFilter --> GenreFilter
    GenreFilter --> DurationFilter
    DurationFilter --> Top10
    
    Top10 --> Explain
    
    style Input fill:#FFE5B4
    style Calculate fill:#90EE90
    style Filter fill:#87CEEB
    style Output fill:#FFB6C1
```

---

## Matriz de Operaciones CRUD

```
Recurso       Create          Read            Update          Delete
────────────────────────────────────────────────────────────────────────────
User          ✓ /register     ✓ /profile      ✓ /profile      (No - privacidad)
Rating        ✓ POST          ✓ GET (own)     ✓ PUT (own)      ✓ DELETE (own)
Recommendation✓ GET (gen)     ✓ GET (own)     ✗ (read-only)   ✗ (read-only)
Movie         ✗ (from TMDB)   ✓ GET/Search    ✗ (from TMDB)   ✗ (from TMDB)
Statistics    (Auto-gen)      ✓ GET (own)     (Auto-updated)  ✗ (calculated)
────────────────────────────────────────────────────────────────────────────

Leyenda:
✓ Permitido     ✗ No permitido     (Nota especial)
```

---

## Flujo de Decisión: ¿Mostrar Película?

```mermaid
flowchart TD
    Movie["🎬 Película candidata"]
    
    Watched{"¿Vista por<br/>User A o B?"}
    IsInCache{"¿En cache<br/>de TMDB?"}
    PassFilter{"¿Pasa<br/>filtros?"}
    CalcScore["Calcular scores<br/>(A, B, Group)"]
    
    RankTop10{"¿Está en<br/>Top 10?"}
    GenExplain["Generar<br/>explicación"]
    Show["✓ MOSTRAR"]
    Hide["✗ OCULTAR"]
    
    Movie --> Watched
    Watched -->|Sí| Hide
    Watched -->|No| IsInCache
    IsInCache -->|No| Hide
    IsInCache -->|Sí| PassFilter
    PassFilter -->|No| Hide
    PassFilter -->|Sí| CalcScore
    CalcScore --> RankTop10
    RankTop10 -->|No| Hide
    RankTop10 -->|Sí| GenExplain
    GenExplain --> Show
    
    style Show fill:#90EE90,stroke:#333,color:#000
    style Hide fill:#FF6B6B,stroke:#333,color:#fff
```

---

## Indicadores Clave (KPIs)

```
PERFORMANCE:
├─ Tiempo recomendación: < 2 segundos ⚡
├─ Cache hit rate: > 70% 📈
└─ Query time: < 500ms 🚀

QUALITY:
├─ Acuerdo Users: Score > 0.5 ✓
├─ Explicaciones claras: 100% 💡
└─ Películas vistas: > 60% 🎬

SECURITY:
├─ Failed logins logged: 100% 📝
├─ Tokens validated: 100% 🔐
└─ HTTPS enforced: 100% 🔒

BUSINESS:
├─ Users registered: ↑ 📊
├─ Ratings per user: ↑ ⭐
└─ Recommendations per week: ↑ 🎯
```

---

## Checklist de Implementación

```markdown
## 🛠️ TODO Lista - MVP Implementation

### Autenticación
- [ ] Endpoint /auth/register (password hashing, validación)
- [ ] Endpoint /auth/login (JWT generation)
- [ ] Endpoint /auth/refresh (token refresh)
- [ ] Endpoint /auth/logout
- [ ] Middleware de autenticación
- [ ] Rate limiting en auth endpoints

### Datos de Película
- [ ] Schema PostgreSQL (users, movies, ratings, etc)
- [ ] Índices de performance
- [ ] TMDB API integration
- [ ] Caching de TMDB responses
- [ ] Endpoint /movies/search
- [ ] Endpoint GET /movies/:id

### Sistema de Rating
- [ ] Endpoint POST /ratings (crear)
- [ ] Endpoint PUT /ratings/:id (actualizar)
- [ ] Endpoint DELETE /ratings/:id
- [ ] Update user_*_stats (atomic transaction)
- [ ] Validación: 1-5 rating

### Recomendaciones
- [ ] Calcular Individual Scores (género, actor, director)
- [ ] Calcular Group Score (fórmula con λ)
- [ ] Pre-filter (películas no vistas)
- [ ] Aplicar filtros (año, género, duración)
- [ ] Generar explicaciones personalizadas
- [ ] Cache de resultados (1 min TTL)
- [ ] Endpoint GET /recommendations

### Frontend
- [ ] Login/Register pages
- [ ] Home dashboard
- [ ] Rating component
- [ ] Recommendations display
- [ ] Filter UI
- [ ] User profile page

### Testing & Security
- [ ] Tests unitarios (scoring algorithm)
- [ ] Tests de integración (API)
- [ ] OWASP validation checklist
- [ ] Security headers (CORS, CSP, etc)
- [ ] SQL injection prevention (prepared statements)
- [ ] XSS prevention (sanitización)
```

---

## 🎯 Resumen de Valores Clave

| Aspecto | Valor |
|---------|-------|
| **Objetivo** | Recomendaciones conjuntas que maximicen satisfacción mutua |
| **Target Tiempo** | < 2 segundos para Top 10 |
| **Tech Stack** | React + Node/Express + PostgreSQL + TMDB API |
| **Auth** | JWT con tokens corta duración |
| **Escalabilidad** | Índices BD, caching inteligente, scoring vectorizado |
| **Seguridad** | Passwords hasheadas, HTTPS, CORS, rate limiting, validación |
| **Datos** | Normalizado, con stats agregadas para perfil usuario |
| **Algoritmo** | Scoring individual + Group Score con factor λ |

---

✨ **AppPelis: Encontrando la película perfecta para ambos.** ✨

Última actualización: Febrero 19, 2026
