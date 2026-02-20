# Arquitectura General - AppPelis

## Diagrama de Capas

```mermaid
graph TB
    subgraph Client["Frontend (Cliente)"]
        React["React UI<br/>- Login/Register<br/>- Movie Ratings<br/>- Recommendations<br/>- Filters"]
    end
    
    subgraph API["API Gateway & Middleware"]
        Auth["Authentication<br/>(JWT/Session)"]
        Validate["Input Validation<br/>Security Headers"]
    end
    
    subgraph Backend["Backend (Node.js + Express/Django)"]
        AuthSvc["Auth Service<br/>- Register<br/>- Login<br/>- Token Mgmt"]
        RatingSvc["Rating Service<br/>- Add Rating<br/>- Update Profile"]
        RecSvc["Recommendation Service<br/>- Calculate Scores<br/>- Generate Top 10<br/>- Explain Results"]
        CacheSvc["Cache Service<br/>- Local TMDB Cache<br/>- Query Results"]
    end
    
    subgraph Data["Data Layer"]
        PG["PostgreSQL<br/>- Users<br/>- Movies<br/>- Ratings<br/>- Preferences"]
        Cache["Redis/Memory Cache<br/>TMDB Data"]
    end
    
    subgraph External["External Services"]
        TMDB["TMDB API<br/>Movie Database"]
    end
    
    React -->|HTTP/HTTPS| Auth
    Auth -->|Validate| Validate
    Validate -->|Route| AuthSvc
    Validate -->|Route| RatingSvc
    Validate -->|Route| RecSvc
    
    AuthSvc -->|Query/Store| PG
    RatingSvc -->|Update| PG
    RatingSvc -->|Invalidate| Cache
    RecSvc -->|Read| PG
    RecSvc -->|Check| Cache
    
    CacheSvc -->|Fetch if Missing| TMDB
    CacheSvc -->|Store| Cache
    RecSvc -->|Use| CacheSvc
    
    style React fill:#61dafb,stroke:#333,color:#000
    style Backend fill:#68a063,stroke:#333,color:#fff
    style PG fill:#336791,stroke:#333,color:#fff
    style TMDB fill:#3498db,stroke:#333,color:#fff
```

## Componentes Principales

### Frontend (React)
- **Pages**: Login, Register, Home, Recommendations, User Profile
- **Components**: MovieCard, Filter, RecommendationList, ExplanationPanel
- **State Management**: Context API o Redux (por decidir)

### Backend (Express/Django)
- **Controllers**: Auth, Movies, Ratings, Recommendations
- **Services**: Business logic separado
- **Models**: ORM para PostgreSQL
- **Middleware**: Authentication, validation, error handling

### Base de Datos (PostgreSQL)
- **Core Tables**: users, movies, ratings
- **Relation Tables**: movie_genres, movie_actors, movie_directors
- **Aggregation Tables**: user_genre_stats, user_actor_stats, user_director_stats

### External Integration (TMDB API)
- Fetch movie data
- Cache locally to reduce API calls
- Rate limiting compliance
