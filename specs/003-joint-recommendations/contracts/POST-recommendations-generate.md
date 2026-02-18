# POST /api/v1/recommendations/generate

Generate joint movie recommendations for two users using the scoring algorithm.

---

## Authentication

**Required**: Yes (JWT)

**Authorization**:
- User making request must be either User A (creator) or User B (acceptor) from invitation
- User ID extracted from JWT payload

---

## Request

**Method**: `POST`
**Path**: `/api/v1/recommendations/generate`
**Headers**:
- `Authorization: Bearer {jwt_token}`
- `Content-Type: application/json`

**Body**:
```json
{
  "invitationToken": "550e8400-e29b-41d4-a716-446655440000",
  "filters": {
    "genres": [28, 12],
    "yearRange": {
      "min": 2015,
      "max": 2023
    },
    "maxDuration": 120
  },
  "mode": "balanced"
}
```

**Fields**:
- `invitationToken` (UUID, required): Validated invitation token
- `filters` (Object, optional): Optional filters to refine recommendations
  - `genres` (Array<Integer>, optional): TMDB genre IDs (FR-008)
  - `yearRange` (Object, optional): Release year range (FR-009)
    - `min` (Integer, 1900-2100): Minimum year
    - `max` (Integer, 1900-2100): Maximum year
  - `maxDuration` (Integer, optional): Maximum runtime in minutes (1-500) (FR-010)
- `mode` (String, optional): Recommendation mode (FR-015)
  - Allowed values: `"balanced"`, `"rating-focused"`, `"preference-focused"`
  - Default: `"balanced"`

---

## Response

### Success (200 OK)

```json
{
  "recommendations": [
    {
      "rank": 1,
      "movie": {
        "tmdbId": 550,
        "title": "Fight Club",
        "posterPath": "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",
        "releaseYear": 1999,
        "runtime": 139,
        "genres": ["Drama", "Thriller"],
        "director": "David Fincher",
        "tmdbRating": 8.4
      },
      "scores": {
        "userA": {
          "userId": 123,
          "username": "alice",
          "individualScore": 4.5,
          "breakdown": {
            "genreContribution": 1.2,
            "actorContribution": 0.8,
            "directorContribution": 1.5,
            "ratingContribution": 1.0
          }
        },
        "userB": {
          "userId": 456,
          "username": "bob",
          "individualScore": 4.2,
          "breakdown": {
            "genreContribution": 1.0,
            "actorContribution": 0.9,
            "directorContribution": 1.3,
            "ratingContribution": 1.0
          }
        },
        "jointScore": 8.4,
        "disagreementPenalty": -0.3
      },
      "explanation": {
        "summary": "Strong match for both of you!",
        "topFactors": [
          "Both of you love Drama (Alice: 4.5★, Bob: 4.2★)",
          "Alice loves director David Fincher (avg 4.8★)",
          "Bob enjoys Thriller movies (avg 4.0★)",
          "High TMDB rating (8.4/10)"
        ]
      }
    }
    // ... 9 more movies (total 10)
  ],
  "metadata": {
    "generatedAt": "2026-02-18T14:32:00Z",
    "mode": "balanced",
    "filtersApplied": {
      "genres": ["Action", "Adventure"],
      "yearRange": {"min": 2015, "max": 2023},
      "maxDuration": 120
    },
    "candidatePoolSize": 100,
    "excludedMoviesCount": 47,
    "processingTimeMs": 1180,
    "notice": null
  }
}
```

**Fields**:
- `recommendations` (Array): Top 10 ranked movies (FR-002)
  - `rank` (Integer): Position 1-10
  - `movie` (Object): Movie metadata from TMDB cache
    - `tmdbId` (Integer): TMDB movie ID
    - `title` (String): Movie title
    - `posterPath` (String): TMDB poster URL path (prefix with `https://image.tmdb.org/t/p/w342`)
    - `releaseYear` (Integer): Release year
    - `runtime` (Integer): Duration in minutes
    - `genres` (Array<String>): Genre names
    - `director` (String): Primary director name
    - `tmdbRating` (Decimal): TMDB vote average (0-10 scale)
  - `scores` (Object): Individual and joint scores (FR-018)
    - `userA/userB` (Object): Per-user breakdown
      - `userId` (Integer): User ID
      - `username` (String): Display name
      - `individualScore` (Decimal): 0-5 scale predicted score
      - `breakdown` (Object): Contribution of each factor (FR-019)
        - `genreContribution` (Decimal): Genre affinity × Wg
        - `actorContribution` (Decimal): Actor affinity × Wa
        - `directorContribution` (Decimal): Director affinity × Wd
        - `ratingContribution` (Decimal): TMDB rating normalized × Wr
    - `jointScore` (Decimal): Combined score (score_A + score_B - penalty)
    - `disagreementPenalty` (Decimal): λ × |score_A - score_B| (negative value)
  - `explanation` (Object): Human-readable explanation (FR-007)
    - `summary` (String): One-sentence assessment
    - `topFactors` (Array<String>): Top 3-4 reasons for recommendation (FR-019)
- `metadata` (Object): Request context
  - `generatedAt` (ISO 8601): Generation timestamp
  - `mode` (String): Recommendation mode used
  - `filtersApplied` (Object): Echo of filters from request
  - `candidatePoolSize` (Integer): Number of movies scored (FR-016)
  - `excludedMoviesCount` (Integer): Movies excluded (already rated by either user)
  - `processingTimeMs` (Integer): Backend processing time (for monitoring)
  - `notice` (String|null): Optional notice (e.g., opposite tastes fallback FR-021)

---

### Success with Opposite Tastes Notice (200 OK)

**Trigger**: Pearson correlation < 0.3 (FR-021)

Same structure as above, but:
```json
{
  "metadata": {
    // ... other fields
    "notice": "Your tastes differ significantly. Consider rating more movies or exploring new genres together."
  }
}
```

**Backend Behavior**:
- Automatically switch to fallback weights: `Wr=0.6, Wg=0.15, Wa=0.15, Wd=0.10` (rating-focused)
- Display notice in response (frontend shows banner)

---

### Error Responses

#### 400 Bad Request (Validation Errors)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": {
      "invitationToken": "Must be a valid UUID",
      "filters.yearRange.min": "Must be between 1900 and 2100",
      "mode": "Must be one of: balanced, rating-focused, preference-focused"
    }
  }
}
```

**Triggers**:
- `invitationToken` not UUID format
- `filters.genres` contains non-integer IDs
- `filters.yearRange.min/max` out of bounds (1900-2100)
- `filters.maxDuration` out of bounds (1-500 minutes)
- `mode` not in allowed list

---

#### 400 Bad Request (Insufficient Ratings - Cold Start)

```json
{
  "error": {
    "code": "INSUFFICIENT_RATINGS",
    "message": "Both users need at least 10 rated movies for recommendations",
    "details": {
      "userA": {
        "userId": 123,
        "username": "alice",
        "ratingsCount": 5
      },
      "userB": {
        "userId": 456,
        "username": "bob",
        "ratingsCount": 12
      },
      "minimumRequired": 10
    }
  }
}
```

**Trigger**: Either user has fewer than 10 ratings (FR-020)

---

#### 404 Not Found (No Recommendations Match Filters)

```json
{
  "error": {
    "code": "NO_RESULTS",
    "message": "No movies match your filters. Try broadening your criteria.",
    "details": {
      "candidatePoolSize": 0,
      "filtersApplied": {
        "genres": ["Documentary"],
        "yearRange": {"min": 1950, "max": 1960}
      }
    }
  }
}
```

**Trigger**: After filtering candidate pool and excluding rated movies, zero candidates remain (FR-012)

---

#### 401 Unauthorized (Missing/Invalid JWT)

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

---

#### 404 Not Found (Invalid Invitation Token)

```json
{
  "error": {
    "code": "INVITATION_NOT_FOUND",
    "message": "Invitation link is invalid or has expired"
  }
}
```

**Trigger**: Token doesn't exist or expired (same logic as GET /invitations/:token)

---

#### 429 Too Many Requests (Rate Limit Exceeded)

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many recommendation requests. Please try again in 30 minutes."
  }
}
```

**Trigger**: User exceeds 20 recommendations/hour (SR-007)

**Headers**:
- `X-RateLimit-Limit: 20`
- `X-RateLimit-Remaining: 0`
- `X-RateLimit-Reset: 1676734800` (Unix timestamp)

---

#### 500 Internal Server Error (TMDB API Failure)

```json
{
  "error": {
    "code": "SERVER_ERROR",
    "message": "Unable to generate recommendations. Please try again later."
  }
}
```

**Trigger**: TMDB API timeout, 5xx errors, rate limit exceeded (SR-009)
**Security** (IV.H): Generic message, detailed logs server-side only

---

## Business Logic (Detailed Algorithm Flow)

### Step 1: Validate Invitation Token
```javascript
const invitation = await db.query(
  'SELECT creator_user_id FROM invitation_links WHERE token = ? AND expires_at > NOW()',
  [invitationToken]
);
if (!invitation) return 404 "Invitation link is invalid or has expired";

const userAId = invitation.creator_user_id;
const userBId = req.user.id; // From JWT
if (userAId === userBId) return 400 "Cannot create recommendations with yourself";
```

### Step 2: Check Cold Start (Minimum Ratings)
```javascript
const ratingsA = await db.query('SELECT COUNT(*) FROM user_movie WHERE user_id = ?', [userAId]);
const ratingsB = await db.query('SELECT COUNT(*) FROM user_movie WHERE user_id = ?', [userBId]);

if (ratingsA.count < 10 || ratingsB.count < 10) {
  return 400 "Both users need at least 10 rated movies for recommendations";
}
```

### Step 3: Fetch Preference Profiles (Redis Cache)
```javascript
let profileA = await redis.get(`profile:user:${userAId}`);
if (!profileA) {
  profileA = await computePreferenceProfile(userAId); // From PostgreSQL
  await redis.setex(`profile:user:${userAId}`, 3600, JSON.stringify(profileA));
}

let profileB = await redis.get(`profile:user:${userBId}`);
if (!profileB) {
  profileB = await computePreferenceProfile(userBId);
  await redis.setex(`profile:user:${userBId}`, 3600, JSON.stringify(profileB));
}
```

### Step 4: Detect Opposite Tastes
```javascript
const correlation = pearsonCorrelation(
  Object.values(profileA.genreAffinities),
  Object.values(profileB.genreAffinities)
);

let weights = modes[requestedMode]; // From config/recommendation-modes.json
let notice = null;

if (correlation < 0.3) {
  weights = modes['rating-focused']; // Fallback: Wr=0.6
  notice = "Your tastes differ significantly. Consider rating more movies or exploring new genres together.";
}
```

### Step 5: Fetch Excluded Movies (Already Rated)
```javascript
const excludedIds = await db.query(
  'SELECT DISTINCT movie_id FROM user_movie WHERE user_id IN (?, ?)',
  [userAId, userBId]
);
// Result: [1, 2, 5, 12, ...] (movie IDs)
```

### Step 6: Build TMDB Discover Query
```javascript
const topGenresA = Object.entries(profileA.genreAffinities)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 3)
  .map(([id]) => id);

const topGenresB = Object.entries(profileB.genreAffinities)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 3)
  .map(([id]) => id);

const targetGenres = [...new Set([...topGenresA, ...topGenresB])]; // Union

const tmdbParams = {
  with_genres: targetGenres.join(','),
  'vote_average.gte': 6.0,
  sort_by: 'popularity.desc',
  ...requestedFilters // Apply user filters (genres, year, duration)
};

// Fetch 100 candidates across 5 pages
const candidates = [];
for (let page = 1; page <= 5; page++) {
  const response = await tmdb.get('/discover/movie', { ...tmdbParams, page });
  candidates.push(...response.results);
}
```

### Step 7: Enrich Candidates with PostgreSQL Cache
```javascript
const tmdbIds = candidates.map(c => c.id);
const enriched = await db.query(`
  SELECT m.*,
    array_agg(DISTINCT g.name) AS genres,
    array_agg(DISTINCT a.name) AS actors,
    d.name AS director
  FROM movies m
  LEFT JOIN movie_genres mg ON m.id = mg.movie_id
  LEFT JOIN genres g ON mg.genre_id = g.id
  LEFT JOIN movie_actors ma ON m.id = ma.movie_id
  LEFT JOIN actors a ON ma.actor_id = a.id
  LEFT JOIN movie_directors md ON m.id = md.movie_id
  LEFT JOIN directors d ON md.director_id = d.id
  WHERE m.tmdb_id IN (?)
  GROUP BY m.id, d.name
`, [tmdbIds]);
```

### Step 8: Score Each Candidate (In-Memory)
```javascript
const scored = enriched.map(movie => {
  // Individual score A
  const genreScoreA = calculateGenreScore(movie.genres, profileA.genreAffinities);
  const actorScoreA = calculateActorScore(movie.actors, profileA.actorAffinities);
  const directorScoreA = calculateDirectorScore(movie.director, profileA.directorAffinities);
  const ratingScoreA = (movie.vote_average / 10); // Normalize 0-10 to 0-1

  const individualScoreA =
    (genreScoreA * weights.Wg) +
    (actorScoreA * weights.Wa) +
    (directorScoreA * weights.Wd) +
    (ratingScoreA * weights.Wr);

  // Individual score B (same calculation)
  const individualScoreB = calculateIndividualScore(movie, profileB, weights);

  // Joint score
  const disagreement = Math.abs(individualScoreA - individualScoreB);
  const jointScore = (individualScoreA + individualScoreB) - (weights.lambda * disagreement);

  return {
    movie,
    scoreA: individualScoreA,
    scoreB: individualScoreB,
    jointScore,
    disagreementPenalty: -(weights.lambda * disagreement)
  };
});
```

### Step 9: Rank and Take Top 10
```javascript
const ranked = scored
  .sort((a, b) => b.jointScore - a.jointScore)
  .slice(0, 10);
```

### Step 10: Generate Explanations
```javascript
const recommendations = ranked.map((item, index) => {
  const topFactors = [];

  // Genre contribution
  if (item.movie.genres.some(g => profileA.genreAffinities[g] > 0.7 || profileB.genreAffinities[g] > 0.7)) {
    topFactors.push(`Both of you love ${item.movie.genres[0]} (Alice: ${profileA.genreAffinities[item.movie.genres[0]] * 5}★, Bob: ${profileB.genreAffinities[item.movie.genres[0]] * 5}★)`);
  }

  // Director contribution
  if (profileA.directorAffinities[item.movie.directorId] > 0.8) {
    topFactors.push(`Alice loves director ${item.movie.director} (avg ${profileA.directorAffinities[item.movie.directorId] * 5}★)`);
  }

  // TMDB rating
  if (item.movie.vote_average >= 8.0) {
    topFactors.push(`High TMDB rating (${item.movie.vote_average}/10)`);
  }

  return {
    rank: index + 1,
    movie: item.movie,
    scores: {
      userA: { individualScore: item.scoreA, breakdown: {...} },
      userB: { individualScore: item.scoreB, breakdown: {...} },
      jointScore: item.jointScore,
      disagreementPenalty: item.disagreementPenalty
    },
    explanation: {
      summary: item.jointScore > 8.0 ? "Strong match for both of you!" : "Good compromise",
      topFactors: topFactors.slice(0, 4)
    }
  };
});
```

### Step 11: Return Response
```javascript
return {
  recommendations,
  metadata: {
    generatedAt: new Date().toISOString(),
    mode: requestedMode,
    filtersApplied: requestedFilters,
    candidatePoolSize: candidates.length,
    excludedMoviesCount: excludedIds.length,
    processingTimeMs: Date.now() - startTime,
    notice
  }
};
```

---

## Performance Target

**Constitution III**: <2s (FR-006)

**Breakdown**:
- Invitation validation: ~20ms
- Cold start check: ~30ms
- Redis profile fetch: ~10ms (cache hit) or ~200ms (cache miss)
- Exclude query: ~50ms
- TMDB Discover API (5 parallel pages): ~800ms
- PostgreSQL enrich: ~150ms
- Scoring (100 movies): ~100ms
- Ranking + explanations: ~50ms
- **Total**: ~1210ms (buffer: ~790ms)

**Monitoring**:
- Log `processingTimeMs` for every request
- Alert if p95 latency > 1800ms

---

## Validation Rules

### Input Validation (IV.B)
- `invitationToken`: Must be valid UUID (regex: `/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i`)
- `filters.genres`: Array of integers, max 5 genres
- `filters.yearRange.min/max`: Integers 1900-2100, min ≤ max
- `filters.maxDuration`: Integer 1-500
- `mode`: Must be in `["balanced", "rating-focused", "preference-focused"]`

### Business Validation
- User A ≠ User B (no self-recommendations)
- Both users have ≥ 10 ratings (cold start protection)
- Invitation token valid and not expired

---

## Rate Limiting (SR-007)

- **Limit**: 20 requests/hour per user
- **Scope**: This endpoint only (most expensive operation)
- **Implementation**: `express-rate-limit` with Redis store
- **Headers**:
  - `X-RateLimit-Limit: 20`
  - `X-RateLimit-Remaining: 15`
  - `X-RateLimit-Reset: 1676738400` (Unix timestamp)

---

## Security Considerations

| Principle | Implementation |
|-----------|----------------|
| **IV.A Authentication** | JWT validated, user ID extracted for scoring |
| **IV.B Input Validation** | Schema validation (Joi/Zod), parameterized queries, whitelist mode values |
| **IV.C PII Handling** | No PII logged (user IDs only, no emails), generic TMDB error messages |
| **IV.D Secret Management** | TMDB API key from `process.env.TMDB_API_KEY`, weights from config file |
| **IV.E API Security** | Rate limiting 20/hour, algorithm weights not exposed in response |
| **IV.H Error Handling** | Generic 500 errors, no stack traces, detailed logs server-side only |
| **IV.I Separation** | Algorithm logic in `RecommendationService` class, not in route handler |

**Algorithm Weights Protection** (SR-012):
- Weights (Wg, Wa, Wd, Wr, λ) NEVER sent to frontend
- Frontend only receives final scores and breakdowns
- Config file `recommendation-modes.json` backend-only

---

## Example Request

```bash
curl -X POST https://apppelis.com/api/v1/recommendations/generate \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "invitationToken": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "filters": {
      "genres": [28, 12],
      "yearRange": {"min": 2015, "max": 2023},
      "maxDuration": 120
    },
    "mode": "balanced"
  }'
```

## Example Response (Truncated)

```json
{
  "recommendations": [
    {
      "rank": 1,
      "movie": {
        "tmdbId": 299536,
        "title": "Avengers: Infinity War",
        "posterPath": "/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg",
        "releaseYear": 2018,
        "runtime": 149,
        "genres": ["Action", "Adventure", "Science Fiction"],
        "director": "Anthony Russo",
        "tmdbRating": 8.3
      },
      "scores": {
        "userA": {
          "userId": 123,
          "username": "alice",
          "individualScore": 4.6,
          "breakdown": {
            "genreContribution": 1.3,
            "actorContribution": 0.9,
            "directorContribution": 1.2,
            "ratingContribution": 1.2
          }
        },
        "userB": {
          "userId": 456,
          "username": "bob",
          "individualScore": 4.4,
          "breakdown": {
            "genreContribution": 1.1,
            "actorContribution": 1.0,
            "directorContribution": 1.1,
            "ratingContribution": 1.2
          }
        },
        "jointScore": 8.9,
        "disagreementPenalty": -0.1
      },
      "explanation": {
        "summary": "Strong match for both of you!",
        "topFactors": [
          "Both of you love Action (Alice: 4.5★, Bob: 4.2★)",
          "Alice loves director Anthony Russo (avg 4.8★)",
          "High TMDB rating (8.3/10)",
          "Both enjoy Sci-Fi movies"
        ]
      }
    }
    // ... 9 more movies
  ],
  "metadata": {
    "generatedAt": "2026-02-18T14:32:15.234Z",
    "mode": "balanced",
    "filtersApplied": {
      "genres": ["Action", "Adventure"],
      "yearRange": {"min": 2015, "max": 2023},
      "maxDuration": 120
    },
    "candidatePoolSize": 100,
    "excludedMoviesCount": 47,
    "processingTimeMs": 1210,
    "notice": null
  }
}
```

---

## Frontend Integration (Mobile-First)

**React Usage**:
```javascript
const generateRecommendations = async () => {
  setLoading(true);

  const response = await fetch('/api/v1/recommendations/generate', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('jwt')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      invitationToken: token,
      filters: {
        genres: selectedGenres,
        yearRange: { min: 2015, max: 2023 },
        maxDuration: 120
      },
      mode: 'balanced'
    })
  });

  const data = await response.json();

  if (response.ok) {
    setRecommendations(data.recommendations);
    if (data.metadata.notice) {
      showNotice(data.metadata.notice); // Banner component
    }
  } else if (response.status === 400 && data.error.code === 'INSUFFICIENT_RATINGS') {
    showError("Rate at least 10 movies to get recommendations");
  }

  setLoading(false);
};
```

**Mobile UI**:
- Loading state: Spinner with "Finding perfect movies..." text
- Results: Vertical card stack (1 card/row on mobile)
- Each card: Poster image + title + joint score badge + "Why?" button
- Tap "Why?" → Accordion expands to show explanation
- Notice banner (opposite tastes): Yellow background, top of page

---

## Testing Scenarios

### Happy Path
1. POST with valid invitation token + filters → 200 OK with Top 10 movies
2. Scores sum correctly: `jointScore ≈ scoreA + scoreB - disagreementPenalty`
3. All movies satisfy filter constraints (genres, year, duration)
4. Processing time < 2000ms

### Edge Cases
1. **Opposite Tastes**: Correlation < 0.3 → Fallback weights applied, notice displayed
2. **Restrictive Filters**: Filters exclude all candidates → 404 "No movies match your filters"
3. **Cold Start**: User has 5 ratings → 400 "Insufficient ratings"
4. **Self-Invitation**: User A clicks own link → 400 "Cannot create recommendations with yourself"

### Performance
1. **Redis Cache Hit**: Profile fetch < 10ms
2. **TMDB Parallel Requests**: 5 pages fetched concurrently < 1s
3. **Scoring 100 Movies**: In-memory computation < 150ms

### Security
1. **Unauthenticated**: POST without JWT → 401 Unauthorized
2. **Invalid Token**: POST with expired invitation → 404 Not Found
3. **Rate Limit**: 21st request within hour → 429 Too Many Requests
4. **SQL Injection**: Malformed genre ID → Blocked by parameterized query

---

**Status**: ✅ Specification Complete - Core Feature Endpoint
