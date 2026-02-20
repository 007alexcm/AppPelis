# Modelo de Datos - AppPelis

## Diagrama Entidad-Relación

```mermaid
erDiagram
    USERS ||--o{ RATINGS : gives
    USERS ||--o{ USER_GENRE_STATS : has
    USERS ||--o{ USER_ACTOR_STATS : has
    USERS ||--o{ USER_DIRECTOR_STATS : has
    
    MOVIES ||--o{ RATINGS : receives
    MOVIES ||--o{ MOVIE_GENRES : has
    MOVIES ||--o{ MOVIE_ACTORS : has
    MOVIES ||--o{ MOVIE_DIRECTORS : has
    
    GENRES ||--o{ MOVIE_GENRES : categorizes
    ACTORS ||--o{ MOVIE_ACTORS : participates
    DIRECTORS ||--o{ MOVIE_DIRECTORS : directs
    
    USERS {
        int id PK
        string email UK "UNIQUE, NOT NULL"
        string password_hash "NOT NULL, bcrypt"
        string name "NOT NULL"
        timestamp created_at "NOT NULL, default NOW"
        timestamp updated_at "NOT NULL, default NOW"
    }
    
    MOVIES {
        int id PK
        int tmdb_id UK "UNIQUE, NOT NULL"
        string title "NOT NULL"
        string description
        int release_year
        int duration_minutes
        float external_rating "TMDB rating"
        string poster_url
        timestamp cached_at
        timestamp created_at "NOT NULL, default NOW"
    }
    
    GENRES {
        int id PK
        string name UK "UNIQUE, NOT NULL"
        string description
    }
    
    ACTORS {
        int id PK
        int tmdb_id UK "UNIQUE, NOT NULL"
        string name "NOT NULL"
        string profile_path
    }
    
    DIRECTORS {
        int id PK
        int tmdb_id UK "UNIQUE, NOT NULL"
        string name "NOT NULL"
        string profile_path
    }
    
    RATINGS {
        int id PK
        int user_id FK "NOT NULL"
        int movie_id FK "NOT NULL"
        int rating "NOT NULL, 1-5"
        timestamp created_at "NOT NULL, default NOW"
        timestamp updated_at "NOT NULL, default NOW"
        unique "user_id, movie_id"
    }
    
    MOVIE_GENRES {
        int id PK
        int movie_id FK "NOT NULL"
        int genre_id FK "NOT NULL"
        unique "movie_id, genre_id"
    }
    
    MOVIE_ACTORS {
        int id PK
        int movie_id FK "NOT NULL"
        int actor_id FK "NOT NULL"
        int billing_order "Orden en créditos"
        unique "movie_id, actor_id"
    }
    
    MOVIE_DIRECTORS {
        int id PK
        int movie_id FK "NOT NULL"
        int director_id FK "NOT NULL"
        unique "movie_id, director_id"
    }
    
    USER_GENRE_STATS {
        int id PK
        int user_id FK "NOT NULL, UNIQUE"
        json genre_scores "Afinidad por género"
        timestamp updated_at "NOT NULL, default NOW"
    }
    
    USER_ACTOR_STATS {
        int id PK
        int user_id FK "NOT NULL, UNIQUE"
        json actor_scores "Afinidad por actor"
        timestamp updated_at "NOT NULL, default NOW"
    }
    
    USER_DIRECTOR_STATS {
        int id PK
        int user_id FK "NOT NULL, UNIQUE"
        json director_scores "Afinidad por director"
        timestamp updated_at "NOT NULL, default NOW"
    }
```

## Índices Críticos para Rendimiento

```sql
-- Búsquedas de usuario
CREATE INDEX idx_users_email ON users(email);

-- Búsquedas de películas
CREATE INDEX idx_movies_tmdb_id ON movies(tmdb_id);
CREATE INDEX idx_movies_year_duration ON movies(release_year, duration_minutes);

-- Ratings por usuario (perfil)
CREATE INDEX idx_ratings_user_id ON ratings(user_id);
CREATE INDEX idx_ratings_movie_id ON ratings(movie_id);
CREATE INDEX idx_ratings_user_movie ON ratings(user_id, movie_id);

-- Relaciones película-categorías
CREATE INDEX idx_movie_genres_genre_id ON movie_genres(genre_id);
CREATE INDEX idx_movie_genres_movie_id ON movie_genres(movie_id);
CREATE INDEX idx_movie_actors_actor_id ON movie_actors(actor_id);
CREATE INDEX idx_movie_directors_director_id ON movie_directors(director_id);

-- Stats por usuario (actualización rápida)
CREATE INDEX idx_user_genre_stats_user_id ON user_genre_stats(user_id);
CREATE INDEX idx_user_actor_stats_user_id ON user_actor_stats(user_id);
CREATE INDEX idx_user_director_stats_user_id ON user_director_stats(user_id);
```

## Flujo de Actualización de Estadísticas

```mermaid
sequenceDiagram
    participant React as Frontend
    participant API as Backend API
    participant DB as PostgreSQL

    React->>API: POST /ratings {user_id, movie_id, rating}
    
    API->>DB: BEGIN TRANSACTION
    
    API->>DB: INSERT/UPDATE ratings
    DB-->>API: OK
    
    API->>DB: Obtener géneros de película
    DB-->>API: genre_ids[]
    
    API->>DB: UPDATE user_genre_stats<br/>Para cada género: score += rating
    DB-->>API: OK
    
    API->>DB: Obtener actores de película
    DB-->>API: actor_ids[]
    
    API->>DB: UPDATE user_actor_stats<br/>Para cada actor: score += rating
    DB-->>API: OK
    
    API->>DB: Obtener directores de película
    DB-->>API: director_ids[]
    
    API->>DB: UPDATE user_director_stats<br/>Para cada director: score += rating
    DB-->>API: OK
    
    API->>DB: Invalidar cache de recomendaciones
    DB-->>API: OK
    
    API->>DB: COMMIT TRANSACTION
    DB-->>API: OK
    
    API-->>React: {success: true, updated_stats: {...}}
    React->>React: Actualizar UI con feedback
```

## Consultas Críticas

### 1. Obtener perfil de usuario (géneros favoritos)
```sql
SELECT g.id, g.name, ugs.genre_scores->g.id::text AS score
FROM genres g
JOIN user_genre_stats ugs ON ugs.user_id = ?
WHERE ugs.genre_scores->>g.id::text IS NOT NULL
ORDER BY (ugs.genre_scores->>g.id::text)::float DESC
LIMIT 10;
```

### 2. Películas no vistas (para recomendación)
```sql
SELECT m.id, m.title, m.external_rating, m.release_year
FROM movies m
WHERE m.id NOT IN (
    SELECT DISTINCT movie_id FROM ratings WHERE user_id = ?
)
AND m.cached_at IS NOT NULL
ORDER BY m.external_rating DESC;
```

### 3. Estadísticas de un usuario
```sql
SELECT 
    COUNT(DISTINCT r.movie_id) as total_rated,
    AVG(r.rating) as avg_rating,
    COUNT(DISTINCT mg.genre_id) as total_genres_seen
FROM ratings r
LEFT JOIN movie_genres mg ON r.movie_id = mg.movie_id
WHERE r.user_id = ?;
```

## Constraints y Validaciones

### En Base de Datos
- `CHECK rating >= 1 AND rating <= 5`
- `CHECK duration_minutes > 0`
- `CHECK release_year > 1800 AND release_year <= CURRENT_YEAR + 1`
- `NOT NULL` en campos críticos
- `UNIQUE` constraints para evitar duplicados

### En Aplicación
- Validación de email (regex)
- Validación de password (minLength 8, complejidad)
- Rango de rating (1-5)
- Validación de filtros (años válidos, duración lógica)
