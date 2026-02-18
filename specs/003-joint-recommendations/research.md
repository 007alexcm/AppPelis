# Research: Joint Movie Recommendations

**Feature**: 003-joint-recommendations
**Date**: 2026-02-18
**Researched for**: Implementation planning (Phase 0)

## Research Questions

This document resolves all NEEDS CLARIFICATION items from the Technical Context section of plan.md before proceeding to Phase 1 design.

---

## Q1: Backend Framework Decision (Node.js + Express vs Django)

**Decision**: **Node.js + Express**

**Rationale**:
- **JavaScript full-stack**: React frontend + Node backend = single language ecosystem, easier for MVP team ramp-up
- **Async by default**: Node.js non-blocking I/O perfect for handling TMDB API calls, database queries, and concurrent recommendation requests
- **Lightweight for mobile-first**: Express minimal overhead, faster cold starts, ideal for serverless deployment options later
- **Rich ecosystem**: npm packages for JWT (jsonwebtoken), bcrypt, PostgreSQL (pg), Redis (ioredis), rate limiting (express-rate-limit)
- **JSON-native**: Seamless JSON handling for REST API responses to React frontend

**Alternatives Considered**:
- **Django (Python)**: Strong ORM, built-in admin, but heavier runtime, requires separate language skillset
- **FastAPI (Python)**: Modern async Python, but ecosystem smaller than Express for MVP velocity

**Implications**:
- Use Express.js v4.18+ with async/await patterns
- Middleware: helmet (security headers), cors, express-rate-limit, body-parser
- ORM: Sequelize or direct pg driver (decision in Phase 1)

---

## Q2: Authentication Strategy (JWT vs Session-Based)

**Decision**: **JWT (JSON Web Tokens) with refresh token rotation**

**Rationale**:
- **Stateless**: No server-side session storage, scales horizontally for MVP growth
- **Mobile-first**: JWTs work seamlessly with mobile apps (future iOS/Android clients), stored in httpOnly cookies for web
- **Decoupled**: Frontend can make API calls with token in Authorization header, backend validates independently
- **Secure**: Access tokens (15min expiry) + refresh tokens (7 days expiry) minimize compromise window
- **Constitution compliance (IV.A)**: Tokens expire, short lifespans, rotation on refresh

**Alternatives Considered**:
- **Session-based (Express-Session + Redis)**: Requires Redis for session store, adds infrastructure complexity for MVP
- **OAuth2 delegation**: Overkill for MVP, no third-party identity providers needed yet

**Implications**:
- Use `jsonwebtoken` library (HS256 algorithm)
- JWT secret stored in `process.env.JWT_SECRET` (constitution IV.D)
- Access token payload: `{ userId, email, iat, exp }` (15min exp)
- Refresh token stored httpOnly cookie, rotated on each use
- Middleware: `authenticate` (validates JWT) applied to all protected routes

---

## Q3: Mobile-First CSS Framework

**Decision**: **Tailwind CSS with mobile-first breakpoints**

**Rationale**:
- **Mobile-first philosophy**: Tailwind default breakpoints start mobile (`sm:`, `md:`, `lg:`, `xl:`) - perfect alignment with requirement
- **Utility-first**: Rapid prototyping, no custom CSS files for MVP
- **Component-friendly**: Works seamlessly with React components
- **Small bundle**: PurgeCSS removes unused styles in production
- **Responsive by default**: Easy to build touch-friendly UI (44px+ tap targets, readable fonts, thumb-friendly navigation)

**Alternatives Considered**:
- **Bootstrap**: Mobile-first but heavier, more opinionated, harder to customize
- **Material-UI**: Component-heavy, larger bundle, overkill for MVP
- **Custom CSS**: Slower iteration, reinventing mobile breakpoints

**Implications**:
- Install `tailwindcss` + `postcss` + `autoprefixer`
- Configure breakpoints: `sm: 640px`, `md: 768px`, `lg: 1024px`
- Design tokens: Touch targets ≥44px, font-size ≥16px (avoid zoom on iOS)
- Mobile-first component structure: Stack vertically by default, horizontal on `md:` breakpoint

---

## Q4: Caching Strategy for TMDB & Preference Profiles

**Decision**: **PostgreSQL for TMDB cache + Redis for preference profiles**

**Rationale**:

**TMDB Cache (PostgreSQL)**:
- Already caching movies table per Feature 002-movie-rating (30-day expiry)
- Reuse existing schema: `movies`, `movie_genres`, `movie_actors`, `movie_directors`
- No additional infrastructure for MVP

**Preference Profiles (Redis)**:
- Pre-computed profiles expensive to calculate (aggregate user ratings)
- Updated asynchronously when ratings change (background job)
- Cache key: `profile:user:{userId}` → JSON with genre/actor/director affinities
- TTL: 1 hour (recompute if missing, update on rating events)
- Fast in-memory reads critical for <2s recommendation generation

**Alternatives Considered**:
- **All PostgreSQL**: Slower reads for preference profiles, adds latency to recommendation endpoint
- **All Redis**: TMDB cache in Redis wastes memory (movie metadata rarely changes, large dataset)

**Implications**:
- Add Redis to infrastructure (Docker Compose for development)
- Use `ioredis` client library
- Preference profile JSON structure: `{ userId, genreAffinities: {}, actorAffinities: {}, directorAffinities: {}, avgRating, totalRatings, lastUpdated }`
- Background job (Node.js cron or separate worker) recomputes profiles on rating changes

---

## Q5: Invitation Link Token Generation

**Decision**: **UUID v4 + database table for link metadata**

**Rationale**:
- **Secure randomness**: UUID v4 provides 122 bits entropy, collision-resistant
- **Stateful links**: Store link metadata in database for expiration tracking (24h TTL per FR-022)
- **Revocable**: User A can delete link before expiration if needed (future enhancement)
- **Simple validation**: Backend checks `invitation_links` table for valid token + expiry

**Alternatives Considered**:
- **JWT-based links**: Harder to revoke, requires blacklist infrastructure
- **Short codes (6 digits)**: Lower entropy, brute-forceable

**Implications**:
- Add `invitation_links` table: `{ id, token (UUID), creator_user_id, created_at, expires_at }`
- Token generated with `uuid` npm package
- Link format: `https://apppelis.com/join/{token}`
- Endpoint: `GET /api/join/:token` → validates token, redirects authenticated User B to recommendations page

---

## Q6: Algorithm Weight Configuration Storage

**Decision**: **JSON config file (`config/recommendation-modes.json`) loaded at app startup**

**Rationale**:
- **Clarification answer**: User selected "Configuration file/env - Store in config file (e.g., config.json, .env), require app restart to change"
- **Version controlled**: Config changes tracked in git
- **Simple for MVP**: No database table for modes, no admin UI complexity
- **Restart to apply**: Acceptable for MVP (modes rarely change)

**Alternatives Considered**:
- **Environment variables**: Less readable for multi-value configs (weights have 5 params per mode)
- **Database table**: Over-engineering for MVP (3 modes only)

**Implications**:
- Create `config/recommendation-modes.json`:
  ```json
  {
    "balanced": { "Wg": 0.25, "Wa": 0.25, "Wd": 0.25, "Wr": 0.25, "lambda": 0.5 },
    "rating-focused": { "Wg": 0.15, "Wa": 0.15, "Wd": 0.10, "Wr": 0.60, "lambda": 0.3 },
    "preference-focused": { "Wg": 0.35, "Wa": 0.30, "Wd": 0.25, "Wr": 0.10, "lambda": 0.7 }
  }
  ```
- Load config on server startup: `const modes = require('./config/recommendation-modes.json')`
- Validation: Ensure weights sum to 1.0, lambda ≥ 0

---

## Q7: TMDB Candidate Pool Fetching Strategy

**Decision**: **TMDB Discover API with multi-genre filter + rating threshold ≥6.0, paginated fetch (100 candidates)**

**Rationale**:
- **Clarification answer**: User selected "Medium pool - 100 candidates (balanced performance and variety)"
- **TMDB Discover API**: Supports genre filters, rating thresholds, release date filters
- **Rating threshold (6.0)**: Excludes universally disliked movies per FR-016
- **Pagination**: Fetch 5 pages × 20 results/page = 100 candidates
- **Genre targeting**: Use union of User A + User B top 3 genres for targeted discovery

**Alternatives Considered**:
- **Top Rated endpoint**: Fixed list, less variety, doesn't respect user preferences
- **Search API**: Requires keywords, not suitable for discovery

**Implications**:
- Endpoint: `GET https://api.themoviedb.org/3/discover/movie`
- Query params: `with_genres={genreIds}`, `vote_average.gte=6.0`, `page={1-5}`, `sort_by=popularity.desc`
- Exclude already-rated movies: Filter candidate pool by `user_movie` table (User A + User B rated movie IDs)
- Fetch 100, score all, rank by joint score, return Top 10

---

## Q8: Opposite Tastes Detection & Fallback

**Decision**: **Pearson correlation coefficient on genre affinities, threshold < 0.3 triggers fallback**

**Rationale**:
- **Clarification answer**: User selected "Weighted fallback - Increase TMDB rating weight to 0.6, reduce preference weights, show notice"
- **Pearson correlation**: Measures linear relationship between User A and User B genre affinity vectors
- **Threshold 0.3**: Below this indicates weak or negative correlation (opposite tastes)
- **Fallback weights**: Shift to rating-focused mode (Wr=0.6) to find objectively good movies both might tolerate

**Alternatives Considered**:
- **Cosine similarity**: Doesn't detect negative correlation (opposite tastes), only orthogonality
- **No fallback**: Returns poor recommendations, bad UX

**Implications**:
- Calculate correlation before scoring: `pearsonCorrelation(userA.genreAffinities, userB.genreAffinities)`
- If correlation < 0.3: Use fallback weights, prepend notice to response: "Your tastes differ significantly. Consider rating more movies or exploring new genres together."
- Library: Implement Pearson formula manually (numerator: covariance, denominator: product of std devs)

---

## Q9: Performance Optimization for <2s Target (FR-006)

**Decision**: **Multi-layer optimization strategy**

**Rationale**:
- **Constitution III**: <2s non-negotiable for real-time UX
- **Budget breakdown**:
  - TMDB API calls (100 candidates): ~800ms (5 paginated requests @ 160ms each, parallel)
  - Database queries (preference profiles, rated movies): ~200ms (indexed, Redis-cached profiles)
  - Scoring algorithm (100 candidates): ~100ms (in-memory computation)
  - Ranking & filtering: ~50ms
  - Total: ~1150ms (buffer: ~850ms for network overhead)

**Optimizations**:
1. **Redis-cached preference profiles**: Avoid recalculating aggregations on every request
2. **Parallel TMDB requests**: Fetch 5 pages concurrently using `Promise.all()`
3. **Early exclusion**: Filter already-rated movies BEFORE scoring (reduce computation)
4. **Database indexes**: `user_movie(user_id, movie_id)`, `movies(tmdb_id)`, `user_genre_stats(user_id, genre_id)`
5. **Connection pooling**: PostgreSQL connection pool (pg.Pool) to avoid connection overhead

**Alternatives Considered**:
- **Pre-compute candidate pool**: Stale data, doesn't respect filters
- **Reduce candidate pool to 50**: Less variety, lower recommendation quality

**Implications**:
- Monitor endpoint latency with logging: `console.time('recommendation-generation')`
- If exceeds 2s in production: Add APM (e.g., New Relic) for bottleneck identification

---

## Q10: Mobile-First UI/UX Patterns for Recommendations

**Decision**: **Vertical card stack with swipe gestures (mobile), grid view (desktop)**

**Rationale**:
- **Mobile-first requirement**: Touch-friendly, thumb-zone optimized
- **Card-based UI**: Each recommended movie = card with poster, title, scores, "Why recommended?" button
- **Swipeable**: Use `react-swipeable` for horizontal swipe to next/prev movie on mobile
- **Responsive grid**: 1 card/row (mobile), 2 cards/row (tablet), 3 cards/row (desktop)

**UX Flow (Mobile)**:
1. User A clicks "Find movies together" → Generates invitation link
2. Copies link, sends to User B (SMS, WhatsApp, etc.)
3. User B clicks link → Opens AppPelis, authenticates if not logged in
4. Loads recommendation page with filters (collapsible accordion on mobile)
5. Applies filters (optional), clicks "Get Recommendations"
6. Sees loading spinner (<2s)
7. Top 10 cards appear vertically, swipe up/down to scroll
8. Tap "Why recommended?" → Expands explanation below card

**Alternatives Considered**:
- **List view**: Less visual, harder to scan on mobile
- **Full-page modals for explanations**: Disruptive, requires back navigation

**Implications**:
- React components: `RecommendationCard`, `ExplanationAccordion`, `FilterPanel`
- Touch targets: ≥44px (Apple HIG), buttons min 48px (Material Design)
- Typography: Base font-size 16px (avoid iOS zoom), line-height 1.5
- Images: Lazy load movie posters, use TMDB image CDN with width param (w342 for mobile)

---

## Research Summary

All technical decisions resolved for Phase 1 design:

| Decision Area | Choice | Key Rationale |
|---------------|--------|---------------|
| Backend | Node.js + Express | Async, lightweight, JS full-stack |
| Auth | JWT with refresh tokens | Stateless, mobile-ready, Constitution IV.A compliant |
| CSS Framework | Tailwind CSS | Mobile-first, utility-first, fast prototyping |
| TMDB Cache | PostgreSQL (existing schema) | Reuse 002-movie-rating cache, 30-day TTL |
| Preference Cache | Redis | Fast in-memory reads, 1h TTL, async updates |
| Invitation Links | UUID v4 + database table | Secure, stateful, 24h expiry tracking |
| Algorithm Config | JSON config file | Version controlled, restart-to-apply |
| Candidate Pool | TMDB Discover API (100 movies) | Genre-targeted, rating ≥6.0 threshold |
| Opposite Tastes | Pearson correlation < 0.3 → fallback | Detects negative correlation, shifts to rating-focused |
| Performance | Multi-layer optimization (Redis, parallel TMDB, indexes) | <2s target with 850ms buffer |
| Mobile UI | Vertical card stack + swipe gestures | Touch-friendly, thumb-zone optimized |

**Phase 0 Status**: ✅ Complete - Ready for Phase 1 (Data Model & Contracts)
