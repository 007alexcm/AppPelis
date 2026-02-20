# Flujo de Recomendación - AppPelis

## Flujo General de Obtención de Recomendaciones

```mermaid
sequenceDiagram
    participant User as Usuario A
    participant React as Frontend React
    participant API as Backend API
    participant RecSvc as Recommendation Service
    participant DB as PostgreSQL
    participant Cache as Cache (Redis/Memory)

    User->>React: Inicia sesión con Usuario B
    React->>React: Almacena user_ids en state
    
    User->>React: Click "Get Recommendations"
    React->>API: GET /recommendations?user_a_id=1&user_b_id=2&filters={}
    
    API->>RecSvc: calculateRecommendations(user_a_id, user_b_id, filters)
    
    RecSvc->>Cache: ¿Existe en cache?
    
    alt Existe en cache (< 1 minuto)
        Cache-->>RecSvc: Return cached results
    else Cache miss o expirado
        RecSvc->>DB: Obtener películas no vistas por A y B
        DB-->>RecSvc: movies[]
        
        RecSvc->>DB: Obtener prefil A (genres, actors, directors)
        DB-->>RecSvc: profile_a
        
        RecSvc->>DB: Obtener perfil B (genres, actors, directors)
        DB-->>RecSvc: profile_b
        
        RecSvc->>RecSvc: Calcular scores para cada película
        
        RecSvc->>RecSvc: Ordenar por group_score DESC
        
        RecSvc->>RecSvc: Generar explicaciones (Top 10)
        
        RecSvc->>Cache: Guardar resultados (TTL: 1 min)
    end
    
    API-->>React: {recommendations: [...], timestamp}
    React->>React: Renderizar resultados
    React->>React: Mostrar explicaciones
    User->>React: Ver película seleccionada
```

## Algoritmo de Scoring

### Paso 1: Calcular Scores Individuales

```mermaid
graph TB
    Movie["Película seleccionada"]
    
    Movie --> GenreAff["Genre Affinity<br/>Score_Genre = Wg × avg(genre_scores)"]
    Movie --> ActorAff["Actor Affinity<br/>Score_Actor = Wa × avg(actor_scores)"]
    Movie --> DirectorAff["Director Affinity<br/>Score_Director = Wd × avg(director_scores)"]
    Movie --> ExtRating["External Rating<br/>Score_External = Wr × (tmdb_rating / 10)"]
    
    GenreAff --> UserScore["Individual Score<br/>Score_User = Score_Genre<br/>+ Score_Actor<br/>+ Score_Director<br/>+ Score_External"]
    ActorAff --> UserScore
    DirectorAff --> UserScore
    ExtRating --> UserScore
    
    UserScore --> Output["Score_A o Score_B<br/>(0.0 - 1.0)"]
    
    style Movie fill:#FFE5B4,stroke:#333,color:#000
    style Output fill:#90EE90,stroke:#333,color:#000
```

### Paso 2: Calcular Score Grupal (Joint Score)

```
Fórmula:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Group_Score = (Score_A + Score_B) - λ × |Score_A - Score_B|
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Donde:
- Score_A: Puntuación de usuario A (0.0 - 1.0)
- Score_B: Puntuación de usuario B (0.0 - 1.0)
- λ (lambda): Factor de penalización por desacuerdo (default: 0.5)
  - λ = 0: Suma pura (ignora desacuerdo)
  - λ = 0.5: Balance entre satisfacción y consenso (DEFAULT)
  - λ = 1: Iguala plenamente el peso del desacuerdo

Objetivo:
- Maximizar satisfacción conjunta (Score_A + Score_B)
- Minimizar desacuerdo: |Score_A - Score_B|
```

### Paso 3: Aplicar Filtros

```mermaid
graph TB
    Results["Top 50 películas<br/>ordenadas por Group_Score"]
    
    GenreFilter["¿Filtro por género?<br/>Mantener solo películas<br/>en géneros seleccionados"]
    
    YearFilter["¿Filtro por año?<br/>year >= min_year<br/>AND year <= max_year"]
    
    DurationFilter["¿Filtro por duración?<br/>duration >= min_duration<br/>AND duration <= max_duration"]
    
    RatingFilter["¿Filtro por rating externo?<br/>external_rating >= min_rating"]
    
    LanguageFilter["¿Filtro por idioma?<br/>(Futuro: español, inglés, etc)"]
    
    Filtered["Películas que cumplen<br/>todos los filtros"]
    
    Top10["Top 10 resultados"]
    
    Results --> GenreFilter
    GenreFilter --> YearFilter
    YearFilter --> DurationFilter
    DurationFilter --> RatingFilter
    RatingFilter --> LanguageFilter
    LanguageFilter --> Filtered
    Filtered --> Top10
    
    style Results fill:#FFE5B4,stroke:#333,color:#000
    style Top10 fill:#90EE90,stroke:#333,color:#000
```

## Ejemplo de Cálculo Completo

```
Usuarios: A (ama dramas, Christopher Nolan) y B (ama comedias, acción)

Película: "Inception" (Nolan, Drama/Sci-Fi)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Usuario A:
- Drama affinity: 0.9, weight: 0.3 = 0.27
- Nolan affinity: 0.95, weight: 0.25 = 0.2375
- Actor affinity (DiCaprio): 0.7, weight: 0.2 = 0.14
- External rating: 8.8/10, weight: 0.25 = 0.22
Score_A = 0.27 + 0.2375 + 0.14 + 0.22 = 0.8675

Usuario B:
- Comedy affinity: 0.1, weight: 0.3 = 0.03
- Action affinity: 0.5, weight: 0.25 = 0.125
- Actor affinity (DiCaprio): 0.6, weight: 0.2 = 0.12
- External rating: 8.8/10, weight: 0.25 = 0.22
Score_B = 0.03 + 0.125 + 0.12 + 0.22 = 0.495

Group Score (λ = 0.5):
Group_Score = (0.8675 + 0.495) - 0.5 × |0.8675 - 0.495|
            = 1.3625 - 0.5 × 0.3725
            = 1.3625 - 0.18625
            = 1.17625 (normalizado a 0.588 en escala 0-1)

Interpretación:
✓ Score A muy alto (0.87) - Le encantará
△ Score B medio (0.50) - Le parecerá OK
✓ Group Score: 0.59 - Buen compromiso para ambos
```

## Generación de Explicaciones

```mermaid
sequenceDiagram
    participant RecSvc as Recommendation Service
    participant DB as PostgreSQL
    participant Template as Explanation Engine

    RecSvc->>DB: Obtener película con top score
    DB-->>RecSvc: Movie data (title, genres, actors, directors)
    
    RecSvc->>Template: Generar explicación personalizada
    
    Template->>Template: Identificar razones principales<br/>- Si score_A >> score_B:<br/>"Perfecto para [User A]"<br/>- Si ambos altos:<br/>"Les encantará a ambos"<br/>- Si hay desacuerdo:<br/>"Compromiso perfecto"
    
    Template->>Template: Construir texto<br/>- Pronombre personalizado (tú/ustedes)<br/>- Mención de preferencias<br/>- Puntuación explicada<br/>- Género/Actor principal
    
    Template-->>RecSvc: Explanation text
    
    RecSvc-->>Service: {<br/>movie_id,<br/>group_score: 0.59,<br/>score_a: 0.87,<br/>score_b: 0.50,<br/>explanation: "...",<br/>reasons: ["reason1", "reason2"]<br/>}
```

## Estructura de Explicación

```json
{
  "movie_id": 550,
  "title": "Inception",
  "group_score": 0.59,
  "individual_scores": {
    "user_a": 0.87,
    "user_b": 0.50
  },
  "explanation": "¡Inception es casi perfecta para ustedes! A [User A] le encantará el trabajo de Christopher Nolan y los dramas de ciencia ficción, mientras que [User B] disfrutará de la acción y el ritmo emocionante. Es un gran compromiso donde ambos encontrarán algo que les guste.",
  "reasons": {
    "user_a": [
      "Dirección de Christopher Nolan (+0.24)",
      "Género Drama/Sci-Fi (+0.27)",
      "Rating externo: 8.8/10 (+0.22)"
    ],
    "user_b": [
      "Secuencias de acción (+0.125)",
      "Rating externo: 8.8/10 (+0.22)",
      "Elenco de renombre internacional (+0.12)"
    ]
  },
  "agreement_level": "Buen consenso",
  "agreement_score": 0.63
}
```

## Modos de Recomendación (Data-Driven)

```mermaid
graph TB
    subgraph Balanced["Modo Balanced (DEFAULT)"]
        B["Wg=0.30, Wa=0.25<br/>Wd=0.20, Wr=0.25<br/>λ=0.5<br/>Objetivo: Armonía"]
    end
    
    subgraph RatingFocused["Modo Rating-Focused"]
        RF["Wg=0.15, Wa=0.15<br/>Wd=0.15, Wr=0.55<br/>λ=0.8<br/>Objetivo: Películas bien<br/>evaluadas globalmente"]
    end
    
    subgraph PreferenceFocused["Modo Preference-Focused"]
        PF["Wg=0.40, Wa=0.30<br/>Wd=0.25, Wr=0.05<br/>λ=0.3<br/>Objetivo: Satisfacción<br/>personal máxima"]
    end
    
    User{"Seleccionar modo"}
    
    User -->|Pareja equilibrada| Balanced
    User -->|Búsqueda segura| RatingFocused
    User -->|Aventura| PreferenceFocused
    
    style Balanced fill:#90EE90,stroke:#333,color:#000
    style RatingFocused fill:#87CEEB,stroke:#333,color:#000
    style PreferenceFocused fill:#FFB6C1,stroke:#333,color:#000
```

## Optimización de Rendimiento

```mermaid
graph LR
    Request["GET /recommendations<br/>(1000 películas sin ver)"]
    
    PreFilter["1. Pre-filter<br/>- Excluir películas<br/>vistas por A o B<br/>Resultado: ~500 películas"]
    
    Cache["2. Check cache<br/>- ¿Resultado previo<br/>< 1 min?<br/>Cache hit: Return"]
    
    BulkCalc["3. Bulk score calculation<br/>- SQL: Calcular scores<br/>en DB (vectorizado)<br/>Resultado: ~500 tuplas"]
    
    Sort["4. Sort + Limit<br/>- ORDER BY GROUP_SCORE<br/>- LIMIT 10<br/>Resultado: Top 10"]
    
    Explain["5. Generate explanations<br/>- 10 películas × query<br/>de detalles<br/>Resultado: Explicaciones"]
    
    Cache2["6. Cache result<br/>- TTL: 1 minuto<br/>- Key: hash(A, B, filters)"]
    
    Return["Return Top 10<br/>+ Explanations"]
    
    Request --> PreFilter
    PreFilter --> Cache
    Cache -->|miss| BulkCalc
    Cache -->|hit| Return
    BulkCalc --> Sort
    Sort --> Explain
    Explain --> Cache2
    Cache2 --> Return
    
    style Return fill:#90EE90,stroke:#333,color:#000
```

## Target: <2 segundos

```
Desglose de tiempo estimado:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Pre-filter + DB query: 200ms
- Scoring cálculo: 300ms
- Sort + Top 10: 100ms
- Explicaciones: 400ms
- Serialización + network: 200ms
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total: ~1.2 segundos ✓

Con cache hit: 50ms (muy rápido)
```
