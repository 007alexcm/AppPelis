# Data Model: Joint Movie Recommendations

**Feature**: 003-joint-recommendations
**Date**: 2026-02-18
**Database**: PostgreSQL 14+

## Overview

This data model supports joint recommendation generation for two users. It extends the existing schema from Feature 002-movie-rating with invitation links and pre-computed preference profiles cached in Redis.

**Design Principles**:
- **Normalized schema**: Avoid duplication, enforce referential integrity
- **Indexed for performance**: All foreign keys and query-heavy columns indexed
- **Constitution compliance**: Clean architecture (IV.I), secure by default (IV.B parameterized queries)

---

## Entity-Relationship Diagram

```text
users (from 001-user-auth)
  ↓ 1:N
invitation_links ────┐
  ↓ N:1              ├─→ Generate joint recommendations
user_movie ──────────┘    (ephemeral, not stored)
  ↑ N:1
users
  ↓ 1:N
user_genre_stats (from 002-movie-rating)
user_actor_stats (from 002-movie-rating)
user_director_stats (from 002-movie-rating)

movies (from 002-movie-rating) ← TMDB cache
  ↓ 1:N
movie_genres
movie_actors
movie_directors
```

**Key Relationships**:
- **User A** creates `invitation_links` → generates shareable token
- **User B** clicks invitation link → validated against `invitation_links` table
- Both users' `user_movie` ratings → excluded from candidate pool
- Both users' preference stats (genre/actor/director affinities) → scoring algorithm inputs
- `movies` table → TMDB-cached metadata for candidate pool

---

## PostgreSQL Tables

### Table: `invitation_links` (NEW)

Stores shareable invitation tokens for joint recommendation sessions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | Auto-increment ID |
| `token` | UUID | NOT NULL, UNIQUE | Invitation link token (UUID v4) |
| `creator_user_id` | INTEGER | NOT NULL, FOREIGN KEY → users(id) | User A who created the link |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Link generation timestamp |
| `expires_at` | TIMESTAMP | NOT NULL | Expiration timestamp (24h from creation) |

**Indexes**:
- `CREATE INDEX idx_invitation_token ON invitation_links(token);` ← Fast validation lookup
- `CREATE INDEX idx_invitation_creator ON invitation_links(creator_user_id);` ← User's link history

**Validation Rules**:
- `expires_at` MUST be 24 hours after `created_at` (enforced in application logic)
- `token` MUST be UUID v4 format (generated with `uuid` npm package)
- Expired links (NOW() > expires_at) rejected during validation

**Lifecycle**:
1. User A clicks "Find movies together" → INSERT new row with fresh UUID token, expires_at = NOW() + INTERVAL '24 hours'
2. User B clicks link → SELECT where token = ? AND expires_at > NOW()
3. If valid: Proceed to recommendation generation
4. If expired/invalid: Return 404 "Invitation link expired or invalid"

**Cleanup**:
- Cron job deletes expired links weekly: `DELETE FROM invitation_links WHERE expires_at < NOW() - INTERVAL '7 days'`

---

### Table: `user_genre_stats` (FROM 002-movie-rating, EXTENDED)

Pre-computed genre affinities for each user based on their ratings.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | Auto-increment ID |
| `user_id` | INTEGER | NOT NULL, FOREIGN KEY → users(id) | User reference |
| `genre_id` | INTEGER | NOT NULL | TMDB genre ID (e.g., 28 = Action) |
| `affinity_score` | DECIMAL(3,2) | NOT NULL, CHECK (affinity_score BETWEEN 0 AND 1) | Normalized affinity (0.0 = disliked, 1.0 = loved) |
| `avg_rating` | DECIMAL(2,1) | NOT NULL, CHECK (avg_rating BETWEEN 1 AND 5) | Average star rating for this genre |
| `total_rated` | INTEGER | NOT NULL, CHECK (total_rated >= 0) | Count of movies rated in this genre |
| `last_updated` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last recomputation timestamp |

**Indexes**:
- `CREATE UNIQUE INDEX idx_user_genre ON user_genre_stats(user_id, genre_id);` ← Prevent duplicates, fast lookups
- `CREATE INDEX idx_genre_affinity ON user_genre_stats(user_id, affinity_score DESC);` ← Top genres query

**Affinity Calculation** (Background Job):
```text
affinity_score = (avg_rating - 1) / 4  ← Normalize 1-5 stars to 0-1 scale
  - 1 star → 0.0 affinity
  - 3 stars → 0.5 affinity (neutral)
  - 5 stars → 1.0 affinity (loved)

Examples:
  - User rates 10 action movies, avg 4.5 stars → affinity = (4.5 - 1) / 4 = 0.875
  - User rates 3 horror movies, avg 2.0 stars → affinity = (2.0 - 1) / 4 = 0.25
```

**Usage in Algorithm**:
- Fetch User A and User B genre affinities: `SELECT genre_id, affinity_score FROM user_genre_stats WHERE user_id IN (?, ?)`
- For candidate movie with genres [28, 12] (Action, Adventure):
  - User A score contribution: `(affinity_action × Wg) + (affinity_adventure × Wg) / 2` ← Average if multiple genres
  - User B score contribution: Same calculation
- **Opposite tastes detection**: Pearson correlation on affinity_score vectors across all genres

---

### Table: `user_actor_stats` (FROM 002-movie-rating, EXTENDED)

Pre-computed actor affinities for each user based on their ratings.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | Auto-increment ID |
| `user_id` | INTEGER | NOT NULL, FOREIGN KEY → users(id) | User reference |
| `actor_id` | INTEGER | NOT NULL | TMDB actor ID |
| `affinity_score` | DECIMAL(3,2) | NOT NULL, CHECK (affinity_score BETWEEN 0 AND 1) | Normalized affinity (same formula as genres) |
| `avg_rating` | DECIMAL(2,1) | NOT NULL, CHECK (avg_rating BETWEEN 1 AND 5) | Average star rating for movies with this actor |
| `total_rated` | INTEGER | NOT NULL, CHECK (total_rated >= 0) | Count of movies rated with this actor |
| `last_updated` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last recomputation timestamp |

**Indexes**:
- `CREATE UNIQUE INDEX idx_user_actor ON user_actor_stats(user_id, actor_id);`
- `CREATE INDEX idx_actor_affinity ON user_actor_stats(user_id, affinity_score DESC);` ← Top actors query

**Usage in Algorithm**:
- Fetch User A and User B actor affinities for candidate movie's cast (top 5 billed actors)
- Weight contribution: `(affinity_actor1 + affinity_actor2 + ... + affinity_actor5) / 5 × Wa`

---

### Table: `user_director_stats` (FROM 002-movie-rating, EXTENDED)

Pre-computed director affinities for each user based on their ratings.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | SERIAL | PRIMARY KEY | Auto-increment ID |
| `user_id` | INTEGER | NOT NULL, FOREIGN KEY → users(id) | User reference |
| `director_id` | INTEGER | NOT NULL | TMDB director ID |
| `affinity_score` | DECIMAL(3,2) | NOT NULL, CHECK (affinity_score BETWEEN 0 AND 1) | Normalized affinity (same formula as genres) |
| `avg_rating` | DECIMAL(2,1) | NOT NULL, CHECK (avg_rating BETWEEN 1 AND 5) | Average star rating for movies by this director |
| `total_rated` | INTEGER | NOT NULL, CHECK (total_rated >= 0) | Count of movies rated by this director |
| `last_updated` | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last recomputation timestamp |

**Indexes**:
- `CREATE UNIQUE INDEX idx_user_director ON user_director_stats(user_id, director_id);`
- `CREATE INDEX idx_director_affinity ON user_director_stats(user_id, affinity_score DESC);`

**Usage in Algorithm**:
- Fetch User A and User B director affinities for candidate movie's director (primary director only)
- Weight contribution: `affinity_director × Wd`

---

### Table: `user_movie` (FROM 002-movie-rating, REFERENCE ONLY)

User ratings for movies. Used to exclude already-watched movies from recommendations.

**Query for Exclusion**:
```sql
-- Get all movie IDs rated by User A OR User B
SELECT DISTINCT movie_id
FROM user_movie
WHERE user_id IN (?, ?)
```

**Performance**: Indexed on `(user_id, movie_id)` for fast lookups.

---

### Table: `movies` (FROM 002-movie-rating, REFERENCE ONLY)

TMDB-cached movie metadata. Used for candidate pool and scoring.

**Relevant Columns**:
- `tmdb_id` (INTEGER, UNIQUE) ← TMDB movie ID
- `title` (VARCHAR) ← Display name
- `poster_path` (VARCHAR) ← TMDB image URL
- `release_year` (INTEGER) ← For year filter
- `runtime_minutes` (INTEGER) ← For duration filter
- `vote_average` (DECIMAL) ← TMDB rating (0-10 scale) → normalized to 0-1 for algorithm
- `cached_at` (TIMESTAMP) ← 30-day cache expiry per 002-movie-rating

**Related Tables**:
- `movie_genres` → Many-to-many with `genres` table
- `movie_actors` → Many-to-many with `actors` table
- `movie_directors` → Many-to-many with `directors` table

---

## Redis Cache: Preference Profiles

**Why Redis?**
- Fast in-memory reads (<10ms) critical for <2s recommendation target
- Pre-computed profiles expensive to calculate (aggregate queries across ratings)
- TTL-based expiration (1 hour) with async recomputation on rating events

**Key Structure**:
```text
Key: profile:user:{userId}
Value: JSON string
TTL: 3600 seconds (1 hour)
```

**JSON Schema**:
```json
{
  "userId": 123,
  "genreAffinities": {
    "28": 0.875,   // Action
    "12": 0.625,   // Adventure
    "35": 0.250    // Comedy
  },
  "actorAffinities": {
    "31": 0.950,   // Tom Hanks
    "1245": 0.800  // Scarlett Johansson
  },
  "directorAffinities": {
    "525": 0.900,  // Christopher Nolan
    "7879": 0.700  // Steven Spielberg
  },
  "avgRating": 4.2,
  "totalRatings": 47,
  "lastUpdated": "2026-02-18T14:32:00Z"
}
```

**Cache Operations**:

1. **Read (Recommendation Generation)**:
   ```javascript
   const profileA = await redis.get(`profile:user:${userAId}`);
   if (!profileA) {
     // Cache miss → Compute from PostgreSQL, store in Redis
     const profile = await computePreferenceProfile(userAId);
     await redis.setex(`profile:user:${userAId}`, 3600, JSON.stringify(profile));
     return profile;
   }
   return JSON.parse(profileA);
   ```

2. **Invalidate (On Rating Change)**:
   ```javascript
   // When user creates/updates/deletes a rating:
   await redis.del(`profile:user:${userId}`);
   // Next recommendation request triggers recomputation
   ```

3. **Background Recomputation (Optional Optimization)**:
   - Node.js cron job runs every 5 minutes
   - Scans `user_movie` table for users with `updated_at` > last computation
   - Recomputes profiles proactively, updates Redis cache
   - Avoids cache miss latency on first post-rating recommendation request

---

## Data Flow: Recommendation Generation

```text
1. User B clicks invitation link → Validate token in `invitation_links`
   ├─ Query: SELECT creator_user_id FROM invitation_links WHERE token = ? AND expires_at > NOW()
   └─ Result: User A ID (creator) + User B ID (authenticated)

2. Fetch preference profiles from Redis (both users)
   ├─ Cache hit: Parse JSON → genre/actor/director affinities
   └─ Cache miss: Compute from PostgreSQL → Store in Redis

3. Fetch already-rated movies (exclude from candidates)
   └─ Query: SELECT DISTINCT movie_id FROM user_movie WHERE user_id IN (?, ?)

4. Fetch candidate pool from TMDB Discover API (100 movies)
   ├─ Genres: Union of User A + User B top 3 genres
   ├─ Rating threshold: vote_average ≥ 6.0
   ├─ Exclude: Already-rated movie IDs (step 3)
   └─ Result: 100 candidate movies with TMDB IDs

5. Enrich candidates with PostgreSQL cache
   └─ Query: SELECT * FROM movies WHERE tmdb_id IN (?, ?, ..., ?) ← 100 IDs
        JOIN movie_genres, movie_actors, movie_directors

6. Score each candidate (in-memory computation)
   ├─ For each movie:
   │   ├─ Individual score A = (genre_affinity × Wg) + (actor_affinity × Wa) + (director_affinity × Wd) + (tmdb_rating × Wr)
   │   ├─ Individual score B = (same calculation for User B)
   │   └─ Joint score = (score_A + score_B) - λ × |score_A - score_B|
   └─ Result: 100 movies with joint scores

7. Rank by joint score descending → Take Top 10
   └─ Sort: ORDER BY joint_score DESC LIMIT 10

8. Generate explanations for Top 10
   ├─ For each movie: Calculate contribution of genre (Wg × affinity), actor (Wa × affinity), director (Wd × affinity), rating (Wr × tmdb_rating)
   └─ Highlight top contributor (e.g., "Strong genre match: +1.2")

9. Return JSON response to frontend
```

**Performance Budget**:
- Step 1 (invitation validation): ~20ms
- Step 2 (Redis profiles): ~10ms (cache hit) or ~200ms (cache miss + compute)
- Step 3 (exclude query): ~50ms
- Step 4 (TMDB API): ~800ms (5 parallel pages)
- Step 5 (PostgreSQL enrich): ~150ms (indexed query)
- Step 6 (scoring): ~100ms (in-memory)
- Step 7 (ranking): ~10ms
- Step 8 (explanations): ~50ms
- **Total**: ~1190ms (buffer: ~810ms for network overhead)

---

## Security Considerations (Constitution IV Compliance)

| Principle | Implementation in Data Model |
|-----------|------------------------------|
| **IV.A Authentication** | `invitation_links.creator_user_id` foreign key → ensures User A exists; User B validated via JWT before accepting link |
| **IV.B Input Validation** | CHECK constraints on ratings (1-5), affinity scores (0-1); Parameterized queries for all SELECT/INSERT |
| **IV.D Secret Management** | Redis connection string in `process.env.REDIS_URL`; PostgreSQL connection in `process.env.DATABASE_URL` |
| **IV.F Secure Communication** | PostgreSQL TLS connections in production; Redis AUTH password from env vars |
| **IV.G Data Protection** | No passwords stored in these tables (handled by 001-user-auth); Affinity scores not sensitive (derived stats) |
| **IV.I Separation** | Data model agnostic to frontend; Business logic in service layer (scoring algorithm never in SQL) |

---

## Migration Script (PostgreSQL DDL)

```sql
-- Feature 003: Joint Movie Recommendations
-- Migration: Add invitation_links table

BEGIN;

-- Table: invitation_links
CREATE TABLE invitation_links (
    id SERIAL PRIMARY KEY,
    token UUID NOT NULL UNIQUE,
    creator_user_id INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP NOT NULL,
    CONSTRAINT fk_invitation_creator
        FOREIGN KEY (creator_user_id)
        REFERENCES users(id)
        ON DELETE CASCADE  -- If user deleted, delete their invitation links
);

-- Indexes
CREATE INDEX idx_invitation_token ON invitation_links(token);
CREATE INDEX idx_invitation_creator ON invitation_links(creator_user_id);

-- Validate expires_at is in future (optional check constraint)
ALTER TABLE invitation_links ADD CONSTRAINT chk_expiry_future
    CHECK (expires_at > created_at);

COMMIT;
```

**Rollback**:
```sql
BEGIN;
DROP TABLE IF EXISTS invitation_links CASCADE;
COMMIT;
```

---

## Testing Strategy

**Unit Tests** (Data Layer):
- `invitation_links` CRUD operations (create, validate, delete)
- Preference profile computation from `user_genre_stats` (edge cases: no ratings, single rating)
- Exclusion query (User A + User B rated movies)

**Integration Tests** (Full Flow):
- Create invitation link → Validate token → Fetch profiles → Generate recommendations
- Expired link rejection (set `expires_at` to past timestamp)
- Cache miss fallback (Redis empty → Compute from PostgreSQL)

**Performance Tests**:
- Recommendation generation with 100 candidates < 2s
- Redis cache hit latency < 10ms
- PostgreSQL exclusion query with 1000 rated movies < 100ms

---

## Data Model Status

✅ **Phase 1 Complete** - Ready for API contracts definition
