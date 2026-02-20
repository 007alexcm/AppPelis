# Permisos y Control de Acceso - AppPelis

## Matriz de Permisos (MVP)

```mermaid
graph TB
    subgraph Public["Acceso Público (No Autenticado)"]
        P1["GET /auth/login<br/>GET /auth/register"]
    end
    
    subgraph Auth["Acceso Autenticado (Usuario Regular)"]
        A1["GET /auth/logout<br/>POST /auth/refresh"]
        A2["GET /user/profile<br/>PUT /user/profile"]
        A3["GET /movies/search<br/>GET /movies/:id"]
        A4["POST /ratings<br/>PUT /ratings/:id<br/>DELETE /ratings/:id"]
        A5["GET /recommendations<br/>GET /recommendations/explain/:id"]
        A6["GET /user/stats"]
    end
    
    subgraph Admin["Acceso Administrador (Futuro)"]
        AD1["Gestionar usuarios"]
        AD2["Auditar accesos"]
        AD3["Configurar pesos del algoritmo"]
    end
    
    Public -.->|Transiciona a| Auth
    Auth -.->|Futuro| Admin
    
    style Public fill:#FFE5B4,stroke:#333,color:#000
    style Auth fill:#90EE90,stroke:#333,color:#000
    style Admin fill:#B0C4DE,stroke:#333,color:#000
```

## Control de Acceso por Endpoint

### Endpoints Públicos (Sin Autenticación)

```mermaid
graph LR
    Request["HTTP Request"]
    
    subgraph Public["Public Endpoints"]
        POST_Register["POST /auth/register<br/>{email, password, name}"]
        POST_Login["POST /auth/login<br/>{email, password}"]
    end
    
    Request -->|GET| Info["Info estática<br/>(términos, contacto)"]
    Request -->|POST| Public
    
    style Public fill:#FFE5B4,stroke:#333,color:#000
```

### Endpoints Protegidos (Requieren JWT)

```mermaid
graph LR
    Request["HTTP Request<br/>+ JWT Token"]
    
    Verify{"¿Token<br/>válido?"}
    
    subgraph Protected["Protected Endpoints"]
        Auth["Auth:<br/>- Logout<br/>- Refresh"]
        User["User:<br/>- Get Profile<br/>- Update Profile"]
        Movies["Movies:<br/>- Search<br/>- Get Details"]
        Ratings["Ratings:<br/>- Add (POST)<br/>- Update (PUT)<br/>- Delete"]
        Recs["Recommendations:<br/>- Get Top 10<br/>- Get Explanation"]
    end
    
    Request -->|Verify| Verify
    Verify -->|✓ Valid| Protected
    Verify -->|✗ Invalid| Error["❌ 401 Unauthorized"]
    
    style Protected fill:#90EE90,stroke:#333,color:#000
    style Error fill:#FF6B6B,stroke:#333,color:#fff
```

## Autorización a Nivel de Recurso

```mermaid
sequenceDiagram
    participant User as Usuario A
    participant API as Backend API
    participant DB as PostgreSQL

    User->>API: GET /ratings/123 (rating de usuario B)
    API->>API: Extraer user_id del JWT
    API->>DB: SELECT * FROM ratings WHERE id = 123
    DB-->>API: Rating (user_id = B)
    
    API->>API: Verificar: JWT.user_id == rating.user_id?
    
    alt Usuario es propietario
        API-->>User: {id, movie_id, rating, created_at}
    else Usuario NO es propietario
        API-->>User: 403 Forbidden
    end
```

## Flujo de Autorización en Rating

```mermaid
graph TB
    Request["POST /ratings<br/>{movie_id, rating}"]
    
    Extract["Extraer user_id<br/>del JWT token"]
    
    ValidateRating{"¿Rating<br/>entre 1-5?"}
    
    MovieExists{"¿Película<br/>existe?"}
    
    RatingExist{"¿Rating<br/>ya existe?"}
    
    UserCanRate{"¿Usuario puede<br/>crear/actualizar?"}
    
    subgraph Success["✓ Operación Permitida"]
        CreateRate["INSERT/UPDATE rating"]
        UpdateStats["Actualizar estadísticas<br/>user_*_stats"]
        Return["Retornar 200 OK"]
    end
    
    subgraph Failure["❌ Operación Denegada"]
        F1["400 Bad Request"]
        F2["404 Not Found"]
        F3["403 Forbidden"]
    end
    
    Request --> Extract
    Extract --> ValidateRating
    ValidateRating -->|❌| F1
    ValidateRating -->|✓| MovieExists
    MovieExists -->|❌| F2
    MovieExists -->|✓| RatingExist
    RatingExist -->|✓| UserCanRate
    UserCanRate -->|✓| Success
    UserCanRate -->|❌| F3
    RatingExist -->|❌| UserCanRate
    
    style Success fill:#90EE90,stroke:#333,color:#000
    style Failure fill:#FF6B6B,stroke:#333,color:#fff
```

## Separación de Responsabilidades

```mermaid
graph TB
    subgraph Client["Frontend (React)"]
        UI["UI Layer<br/>Renderiza datos"]
        State["State Management<br/>Guarda tokens"]
    end
    
    subgraph API["Backend API"]
        Controller["Controller<br/>Valida requests"]
        Auth["Middleware Auth<br/>Verifica JWT"]
        Service["Business Logic<br/>Autorización"]
        Model["Data Model<br/>Acceso BD"]
    end
    
    subgraph DB["Database"]
        Data["PostgreSQL<br/>Data at rest"]
    end
    
    Client -->|JWT en header| API
    Auth -->|user_id| Service
    Service -->|Verifica owner| Model
    Model -->|Query| DB
    
    Note["Principio: No confiar en user_id<br/>del cliente, siempre verificar<br/>en backend con token JWT"]
    
    style Client fill:#61dafb,stroke:#333,color:#000
    style API fill:#90EE90,stroke:#333,color:#000
    style DB fill:#336791,stroke:#333,color:#fff
```

## Validación de Entrada (OWASP)

```mermaid
graph LR
    Request["Input Data"]
    
    Sanitize["1. Sanitización<br/>- Trim espacios<br/>- Escape HTML<br/>- Remove null bytes"]
    
    Validate["2. Validación<br/>- Email: regex RFC 5322<br/>- Password: minLength, complexity<br/>- Rating: 1-5<br/>- Text: maxLength"]
    
    TypeCheck["3. Type Check<br/>- Email: string<br/>- Rating: integer<br/>- Duration: integer"]
    
    AuthCheck["4. Autorización<br/>- Usuario propietario?<br/>- Token válido?"]
    
    Execute["✓ Ejecutar operación"]
    Error["❌ Rechazar + log"]
    
    Request --> Sanitize
    Sanitize --> Validate
    Validate -->|❌| Error
    Validate -->|✓| TypeCheck
    TypeCheck -->|❌| Error
    TypeCheck -->|✓| AuthCheck
    AuthCheck -->|❌| Error
    AuthCheck -->|✓| Execute
    
    style Execute fill:#90EE90,stroke:#333,color:#000
    style Error fill:#FF6B6B,stroke:#333,color:#fff
```

## Seguridad en Tránsito

```mermaid
graph TB
    Browser["Browser<br/>(HTTPS obligado)"]
    
    Headers["Headers de Seguridad:<br/>- Content-Security-Policy<br/>- X-Content-Type-Options<br/>- X-Frame-Options<br/>- Strict-Transport-Security"]
    
    CORS["CORS Configurado:<br/>- origins whitelist<br/>- methods: GET,POST,PUT,DELETE<br/>- credentials: true"]
    
    RateLimit["Rate Limiting:<br/>- Auth: 5 requests/min<br/>- General: 100 requests/min<br/>- Search: 30 requests/min"]
    
    Backend["Backend API<br/>(Node.js/Django)"]
    
    Browser -->|HTTPS| Headers
    Headers -->|CORS check| CORS
    CORS -->|Rate limit check| RateLimit
    RateLimit -->|Procesar| Backend
    
    style Browser fill:#61dafb,stroke:#333,color:#000
    style Backend fill:#90EE90,stroke:#333,color:#000
```

## Política de Contraseñas

```
Requisitos:
- Longitud mínima: 8 caracteres
- Debe contener: mayúscula, minúscula, número, símbolo
- No puede contener: email, nombre del usuario
- Hash: bcrypt con cost factor 10+
- Verificación: 1 segundo máximo en login

Expiración:
- Tokens access: 1 hora
- Tokens refresh: 7 días
- Sesiones: 30 días inactivos
```

## Registro de Auditoría (Futuro)

```sql
CREATE TABLE audit_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(50),
    resource VARCHAR(100),
    status VARCHAR(20),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Eventos a registrar:
-- - LOGIN (exitoso/fallido)
-- - LOGOUT
-- - RATING_CREATE
-- - RATING_UPDATE
-- - RATING_DELETE
-- - RECOMMENDATION_VIEW
-- - FILTER_APPLY
```
