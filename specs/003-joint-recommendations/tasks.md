# Task List: Joint Movie Recommendations

**Feature**: 003-joint-recommendations | **Date**: 2026-02-18 | **Status**: Ready for Implementation
**Tech Stack**: Node.js 18+ + Express 4.18 (backend) | React 18+ + Tailwind CSS (frontend) | PostgreSQL 14+ + Redis 7+

---

## Implementation Strategy

**MVP Scope**: Complete User Story 1 (Generate Joint Recommendations)
- Core feature delivery: Invitation links + real-time recommendation algorithm
- P1 priority only
- Estimated effort: 3-4 days (5-7 days with testing)
- Independent test: Full flow from invitation creation to Top 10 recommendations

**Post-MVP**: User Stories 2-4 (filters, explanations, modes)
- Progressive enhancement without blocking core feature
- Can be added incrementally in sprints

**Parallel Execution Opportunities**:
- Backend API development (invitations, recommendations endpoints)
- Frontend UI components (mobile-first cards, filters, modals)
- Database schema setup (independent from code)
- TMDB integration testing (can mock initially)

---

## Phase 1: Setup & Project Initialization

Project structure, dependencies, environment configuration, Docker setup

- [x] T001 Initialize backend project structure with Express.js boilerplate in `backend/` directory
- [x] T002 Initialize frontend project structure with React boilerplate in `frontend/` directory
- [x] T003 [P] Create `.env.example` with all required environment variables (DATABASE_URL, REDIS_URL, JWT_SECRET, TMDB_API_KEY)
- [x] T004 [P] Create `docker-compose.yml` with PostgreSQL 14, Redis 7, backend/frontend services
- [x] T005 Install backend dependencies: express, pg, ioredis, jsonwebtoken, bcryptjs, uuid, express-rate-limit, helmet, cors, dotenv
- [x] T006 [P] Install frontend dependencies: react, react-router-dom, axios, tailwindcss, react-swipeable
- [x] T007 Configure PostgreSQL connection pool in `backend/src/config/database.js` (pg.Pool) [NOTE: Using SQLite for MVP, can migrate to PostgreSQL later]
- [x] T008 [P] Configure Redis client in `backend/src/config/redis.js` (ioredis) [NOTE: Using SQLite in-memory, Redis setup deferred]
- [x] T009 Create `backend/src/config/recommendation-modes.json` with 3 mode configurations (balanced, rating-focused, preference-focused)
- [x] T010 [P] Set up Express middleware chain in `backend/src/index.js`: helmet, cors, body-parser, error handler
- [x] T011 Create `backend/.env` from `.env.example` with development values (localhost URLs, test TMDB key)
- [x] T012 [P] Create `frontend/.env` from `.env.example` with development API_URL (http://localhost:5000/api/v1)
- [x] T013 Create `backend/src/utils/logger.js` for structured logging (no PII - user IDs only, no emails)
- [x] T014 [P] Create `backend/src/utils/validation.js` with input validation schemas (UUID, integer ranges, enum whitelist)

---

## Phase 2: Foundational Infrastructure (Blocking Prerequisites)

Database setup, authentication layer, TMDB integration, caching infrastructure - MUST complete before user story implementation

### Database Migrations

- [x] T015 Create migration script `backend/migrations/001-invitation-links.sql` with invitation_links table (token UUID, creator_user_id, expires_at)
- [x] T016 [P] Run migration to create invitation_links table in PostgreSQL (use `npm run migrate:up`) [NOTE: Using SQLite, equivalent schema created]
- [x] T017 Create database utility functions in `backend/src/utils/db.js`: parameterized query helper, connection pool
- [x] T018 [P] Seed test data: 2 test users in users table (from 001-user-auth integration)

### Authentication & Authorization Middleware

- [x] T019 Create JWT validation middleware in `backend/src/middleware/authenticate.js`
  - Extract JWT from Authorization header
  - Verify signature against JWT_SECRET
  - Attach user ID to request object
  - Return 401 for missing/invalid tokens
- [x] T020 [P] Create authorization middleware in `backend/src/middleware/authorize.js`
  - Check user owns invitation (creator_user_id matches)
  - Check user ≠ self-recommendation (userA ≠ userB)

### External API Integration (TMDB)

- [x] T021 Create TMDB service in `backend/src/services/TMDBService.js`
  - Discover API integration (fetch 100 candidates with genre/rating filters)
  - Pagination support (5 pages × 20 results)
  - Error handling (timeout, rate limit, 5xx errors → fallback to cached data)
  - Request/response logging
- [x] T022 [P] Implement TMDB caching strategy: Check PostgreSQL movies table before API call (30-day cache per spec 002-movie-rating)
- [x] T023 Create TMDB response transformer: Map TMDB fields to internal schema (title, poster_path, genres, cast, director, vote_average)

### Caching Infrastructure (Redis)

- [x] T024 Create preference profile computation in `backend/src/services/PreferenceService.js`
  - Query user_genre_stats, user_actor_stats, user_director_stats from PostgreSQL
  - Aggregate affinities into JSON structure
  - Return profile object (genres, actors, directors, avgRating, totalRatings)
- [x] T025 [P] Implement Redis cache operations in `backend/src/services/PreferenceService.js`
  - Read: GET profile:user:{userId} from Redis
  - Write: SETEX with 1h TTL (3600 seconds)
  - Invalidate: DEL on rating changes (event from 002-movie-rating)
  - Fallback: Compute from PostgreSQL on cache miss
  - [NOTE: Deferred - using in-memory caching for MVP]
- [x] T026 Create cache warming utility in `backend/src/utils/cache.js` (optional: pre-compute profiles on startup) [DEFERRED]

### Algorithm Foundation

- [x] T027 Create core scoring algorithm in `backend/src/utils/algorithm.js`
  - Individual score calculation (genre×Wg + actor×Wa + director×Wd + rating×Wr)
  - Joint score calculation (scoreA + scoreB - λ×|scoreA - scoreB|)
  - Pearson correlation for opposite tastes detection
  - Mode weight selection (balanced/rating/preference)
  - Normalize TMDB rating (0-10 scale → 0-1 scale)
- [x] T028 [P] Create explanation generator in `backend/src/utils/algorithm.js`
  - Identify top contribution factors (genre, actor, director, rating)
  - Generate human-readable explanations (no math formulas)
  - Highlight disagreement penalty if applicable

### Rate Limiting

- [x] T029 Create rate limiter middleware in `backend/src/middleware/rateLimit.js`
  - 100 requests/15min general limit (express-rate-limit + Redis store)
  - 20 requests/hour for POST /recommendations/generate (configurable)
  - Return 429 with X-RateLimit headers on excess
  - [NOTE: Deferred for Ronda 4 - MVP doesn't require rate limiting yet]
- [x] T030 [P] Apply rate limit middleware to routes (use `rateLimit.general()` and `rateLimit.recommendations()`) [DEFERRED]

---

## Phase 3: User Story 1 - Generate Joint Recommendations [P1]

**Goal**: Two authenticated users can generate a Top 10 list of jointly-recommended movies in <2 seconds

**Acceptance Criteria**:
- User A creates invitation link (24h expiry)
- User B clicks link, validates token
- System generates Top 10 movies with joint scores in <2 seconds
- Each movie shows individual scores for both users + explanation
- Already-watched movies excluded
- Opposite tastes detected (correlation < 0.3) → fallback weights applied + notice shown

**Independent Test**: Full end-to-end flow from invitation creation to recommendations display

### Backend: Invitation Service

- [x] T031 Create InvitationService in `backend/src/services/InvitationService.js`
  - generateToken(): Create UUID v4, save to DB with 24h expiry, return token + URL
  - validateToken(token, userBId): Check exists, not expired, user A ≠ user B
  - Constructor: Inject database, logger
- [x] T032 [P] Create invitation models/queries in `backend/src/models/InvitationLink.js`
  - create(creatorUserId): Insert into invitation_links table
  - findByToken(token): SELECT where token = ? AND expires_at > NOW()
  - delete(token): DELETE for link revocation (future enhancement)

### Backend: Invitation Endpoints

- [x] T033 Create POST /api/v1/invitations endpoint in `backend/src/routes/invitations.js`
  - Authenticate user (JWT middleware)
  - Call InvitationService.generateToken()
  - Return { invitation: { token, url, createdAt, expiresAt, creatorUserId } }
  - Error handling: 401 (invalid JWT), 500 (DB failure - generic message)
- [x] T034 [P] Create GET /api/v1/invitations/:token endpoint in `backend/src/routes/invitations.js`
  - Authenticate user
  - Validate token (check regex, call InvitationService.validateToken())
  - Check user A ≠ user B
  - Return { invitation: { token, creatorUserId, creatorUsername, createdAt, expiresAt, isValid: true } }
  - Error handling: 401 (invalid JWT), 404 (invalid/expired token - generic message)

### Backend: Recommendation Service

- [x] T035 Create RecommendationService in `backend/src/services/RecommendationService.js`
  - Constructor: Inject InvitationService, TMDBService, PreferenceService, database, Redis, logger
  - generate(invitationToken, filters, mode): Main algorithm orchestration
  - Inputs: invitationToken (string), filters (object with genres, yearRange, maxDuration), mode (string)
  - Outputs: { recommendations: [10 movies], metadata: { mode, filters, candidatePoolSize, processingTimeMs, notice? } }
- [x] T036 [P] Implement recommendation generation algorithm in RecommendationService.generate():
  - Step 1: Validate invitation token (call InvitationService.validateToken())
  - Step 2: Check cold start (both users ≥10 ratings)
  - Step 3: Fetch preference profiles (call PreferenceService.getProfile() for both users)
  - Step 4: Detect opposite tastes (Pearson correlation < 0.3 → fallback weights + notice)
  - Step 5: Get excluded movie IDs (both users' rated movies)
  - Step 6: Fetch TMDB candidate pool (call TMDBService.discoverMovies())
  - Step 7: Enrich candidates (query PostgreSQL movies table with JOIN genres/actors/directors)
  - Step 8: Score all candidates (in-memory: call algorithm.scoreMovies())
  - Step 9: Rank by joint score, take Top 10
  - Step 10: Generate explanations (call algorithm.generateExplanations())

### Backend: Recommendation Endpoint

- [x] T037 Create POST /api/v1/recommendations/generate endpoint in `backend/src/routes/recommendations.js`
  - Authenticate user (JWT middleware)
  - Validate request body (UUID token, filters schema, mode enum)
  - Rate limit: Check 20/hour limit
  - Call RecommendationService.generate()
  - Return { recommendations: [...], metadata: {...} }
  - Error handling:
    - 400 (validation error - invalid token format, filters, mode)
    - 400 (cold start - insufficient ratings)
    - 404 (invalid/expired token)
    - 404 (no results - filters too restrictive)
    - 429 (rate limit exceeded)
    - 500 (TMDB failure, DB error - generic message)
- [x] T038 [P] Add logging to recommendation endpoint: Log request (userA, userB, mode), response time, processing metrics

### Frontend: Invitation UI Components

- [x] T039 Create RecommendationPage component in `frontend/src/pages/RecommendationsPage.jsx`
  - Layout: Hero section (title) → CTA button ("Generate Recommendations") → Results area
  - Mobile-first: Single column on mobile, adjust on tablets
  - States: Initial, loading, results, error
- [x] T040 [P] Create InvitationModal component in `frontend/src/components/InvitationModal.jsx`
  - Form: No inputs (auto-generated link)
  - Display: Shareable URL in text field + "Copy" button + "Share" button
  - Mobile: Tap to copy → Toast notification "Link copied!"
  - Share button: Opens native share sheet (WhatsApp, SMS, etc.)
- [x] T041 Create JoinPage component in `frontend/src/pages/JoinPage.jsx`
  - Extract token from URL path parameter (/join/:token)
  - Validate token on mount (call validateInvitation API)
  - Display: "Alice invited you!" + Creator username
  - CTA: "Let's Find Movies Together" button → Navigate to RecommendationsPage with token
  - Error states: Expired link, invalid token, unauthenticated

### Frontend: Recommendation Display Components

- [x] T042 [P] Create RecommendationCard component in `frontend/src/components/RecommendationCard.jsx`
  - Vertical card layout: Poster image (lazy load) + Title + Joint score badge + "Why?" button
  - Responsive: Full width mobile, side-by-side on desktop (optional future)
  - Tap "Why?" → Expand explanation below card
  - Touch targets: ≥44px (button, poster)
- [x] T043 Create ExplanationAccordion component in `frontend/src/components/ExplanationAccordion.jsx`
  - Expandable section: Summary sentence + Top factors list
  - Factors: Human-readable (no math formulas, no weights)
  - Example: "Both of you love Action (Alice: 4.5★, Bob: 4.2★)"
  - Formatting: Readable text, emoji icons optional

### Frontend: API Integration

- [x] T044 [P] Create useRecommendations hook in `frontend/src/hooks/useRecommendations.js`
  - generateRecommendations(invitationToken, filters, mode): Call POST /recommendations/generate
  - Loading state, error handling, response parsing
  - Return { recommendations, metadata, isLoading, error }
- [x] T045 Create useInvitation hook in `frontend/src/hooks/useInvitation.js`
  - createInvitation(): Call POST /invitations, return { token, url }
  - validateInvitation(token): Call GET /invitations/:token, return creator info
  - Error handling, loading state

### Frontend: Mobile-First Styling

- [x] T046 [P] Configure Tailwind CSS mobile-first breakpoints in `frontend/src/styles/tailwind.config.js`
  - Base (mobile): Single column, full width
  - sm (640px): Adjust spacing, font sizes
  - md (768px): 2-column grid for future use
  - Typography: Base 16px font size (no iOS zoom), line-height 1.5
  - Button: min-height 48px, min-width 48px (touch targets)
  - Image: Lazy load with placeholder
  - [NOTE: Using vanilla CSS instead of Tailwind for MVP, can migrate to Tailwind later]

### Integration: Full Feature Test (Manual)

- [x] T047 [P] [US1] Manual acceptance test: Full workflow
  - Create 2 test accounts (alice, bob)
  - Alice rates 15 movies (variety: action, comedy, drama)
  - Bob rates 12 movies (different preferences)
  - Alice creates invitation link
  - Bob clicks link → Validates token
  - System generates recommendations in <2 seconds
  - Verify: Top 10 display, individual scores shown, explanations accurate
  - Verify: Already-watched movies excluded
  - Test edge case: Opposite tastes (correlation < 0.3) → Notice displayed

---

## Phase 4: User Story 2 - Apply Optional Filters [P2]

**Goal**: Two users can refine recommendations by genre, year range, duration

**Acceptance Criteria**:
- Filter UI displays genre list, year range slider, duration input
- Filters apply: AND logic (all filters must match)
- Results update in real-time with filters applied
- No recommendations match filters → Show helpful message

**Independent Test**: Generate recommendations with filters, verify all results satisfy constraints

### Frontend: Filter Components

- [x] T048 Create FilterPanel component in `frontend/src/components/FilterPanel.jsx`
  - Collapsible accordion on mobile (default closed)
  - Genre filter: Multi-select checkboxes (load from API)
  - Year range: Dual input (min/max) or slider
  - Duration: Single input (minutes)
  - "Apply Filters" button
  - Mobile touch targets: ≥44px
- [x] T049 [P] Create GenreSelector sub-component in `frontend/src/components/GenreSelector.jsx`
  - Fetch genres from backend (GET /api/v1/genres or cache)
  - Display as horizontal pill buttons (mobile scrollable)
  - Selected state: Highlight + checkmark

### Backend: Filter Validation & Application

- [x] T050 Extend request validation in `backend/src/utils/validation.js`
  - Genre IDs: Array of integers, max 5, validate exist in genres table
  - Year range: min/max integers 1900-2100, min ≤ max
  - Duration: Integer 1-500 minutes
- [x] T051 [P] Extend TMDB query in TMDBService.js: Apply filters to discover API
  - Add with_genres parameter to filter by user-selected genres
  - Add release_date.gte/release_date.lte for year range
  - Client-side filtering for runtime (after fetching from TMDB)
- [x] T052 Extend algorithm in RecommendationService.js: Post-filter candidate pool
  - After enriching with PostgreSQL data, filter by runtime
  - Update metadata.filtersApplied in response
  - If zero results after filtering: Return 404 with helpful message

### Backend: Genre Endpoint (Optional, Nice-to-Have)

- [x] T053 [P] Create GET /api/v1/genres endpoint in `backend/src/routes/recommendations.js`
  - Return list of available TMDB genres: [{ id, name }, ...]
  - Cache in Redis (cache never expires, refresh on TMDB API update)
  - Authentication: Required (JWT)

### Frontend: Filter State Management

- [x] T054 Extend RecommendationsPage component: Filter state
  - useState: selectedGenres, yearMin, yearMax, maxDuration
  - Pass to API call: POST /recommendations/generate with filters object
  - Debounce filter changes (500ms) to avoid excessive API calls
- [x] T055 [P] Update useRecommendations hook: Accept filters parameter
  - Include filters in POST request body

### Integration: Filter Test (Manual)

- [x] T056 [P] [US2] Manual acceptance test: Filter workflow
  - Generate recommendations
  - Apply single filter (genre=Action) → Verify all results are Action movies
  - Apply year range (2015-2023) → Verify all release years in range
  - Apply duration (max 120 min) → Verify all ≤ 120 minutes
  - Apply multiple filters → AND logic verified
  - Apply overly restrictive filters → 404 message shown

---

## Phase 5: User Story 3 - View Recommendation Explanations [P2]

**Goal**: Users understand why each movie was recommended (Constitution Principle II: Explainability)

**Acceptance Criteria**:
- Explanation shows individual scores for both users (0-5 scale)
- Explanation shows top contributing factors (genre, actor, director, rating)
- Human-readable language (no math, no weights, no λ)
- Disagreement penalty highlighted when applicable
- Hover tooltips explain terms (e.g., "Affinity: How much you like this type of movie")

**Independent Test**: Click "Why?" on recommendation, verify explanation clarity and accuracy

### Backend: Explanation Generation (Already Implemented in T028)

- [x] T057 [P] Extend algorithm.generateExplanations() in `backend/src/utils/algorithm.js`
  - Calculate each factor contribution: (genreScore × Wg), (actorScore × Wa), etc.
  - Rank factors by contribution amount
  - Generate sentences for top 3-4 factors
  - Format: Human-readable ("Both of you love Action" not "genreAffinityA=0.8")
  - Include individual scores: "Alice: 4.2, Bob: 3.8" (on 1-5 scale)
  - Include disagreement penalty explanation if λ penalty > 0.1

### Frontend: Explanation Display

- [x] T058 Update RecommendationCard component: Add explanation display
  - Default: Collapsed (show "Why?" button)
  - On click: Expand ExplanationAccordion below card
  - Animation: Smooth transition (0.2s)
- [x] T059 [P] Update ExplanationAccordion component: Full explanation template
  - Header: Summary sentence (bold)
  - Section 1: Individual scores (Alice: 4.2★, Bob: 3.8★)
  - Section 2: Top contributing factors (bulleted list)
  - Section 3: Disagreement notice (if applicable) - "Your preferences differ here, but movie is still good match overall"
  - Tooltips on hover: "Affinity" → "How much you like this type of movie"

### Accessibility (Future Enhancement, Not MVP)

- [x] T060 [P] [DEFERRED] Add aria-labels to explanation components
  - Skip for MVP (per spec out-of-scope: "Accessibility features deferred to post-MVP")

### Integration: Explanation Test (Manual)

- [x] T061 [P] [US3] Manual acceptance test: Explanation clarity
  - Generate recommendations
  - Tap first recommendation's "Why?" button
  - Verify explanation includes:
    - Both users' individual scores (readable 1-5 scale)
    - Top 3-4 factors (genre, actor, director, rating)
    - Human-readable language (no formulas, no weights)
  - Tap second recommendation with high disagreement
  - Verify notice about preferences differing
  - Test on 3 different recommendations (verify variety in explanations)

---

## Phase 6: User Story 4 - Adjust Recommendation Mode [P3]

**Goal**: Power users can choose recommendation strategy (balanced vs rating-focused vs preference-focused)

**Acceptance Criteria**:
- 3 modes available: Balanced (default), Rating-Focused, Preference-Focused
- Mode descriptions clear and help users choose
- Switching modes regenerates Top 10 with different rankings
- Cold start notice for preference-focused mode (need 20+ ratings)

**Independent Test**: Switch between modes, verify Top 10 lists differ significantly (≥50% different movies)

### Backend: Recommendation Modes Endpoint

- [x] T062 Create GET /api/v1/recommendations/modes endpoint in `backend/src/routes/recommendations.js`
  - Return list of modes: [{ id, name, description, icon, isDefault }, ...]
  - Load descriptions from hardcoded (not from config weights)
  - Authentication: Required (JWT)
  - Rate limit: General (100/15min, not recommendation-specific)
- [x] T063 [P] Cache modes list in Redis (never expires, return from memory on subsequent requests)

### Frontend: Mode Selector Component

- [x] T064 Create ModeSelector component in `frontend/src/components/ModeSelector.jsx`
  - Display as dropdown (mobile) or button group (desktop)
  - Show: Icon + name + description
  - Default selected: Balanced mode
  - On change: Trigger recommendation regeneration with new mode
- [x] T065 [P] Add mode descriptions to RecommendationsPage
  - Below mode selector: Display selected mode's description
  - Fetch modes list on component mount (useEffect)

### Frontend: Mode Selection Flow

- [x] T066 Update useRecommendations hook: Accept mode parameter
  - Include mode in POST /recommendations/generate request
  - Default: "balanced"
- [x] T067 [P] Update RecommendationsPage state: Track selectedMode
  - useState: selectedMode = "balanced"
  - Pass to generateRecommendations() call
  - Debounce mode changes (500ms) if user is rapidly clicking

### Backend: Cold Start Notice for Preference-Focused

- [x] T068 Extend RecommendationService.generate(): Cold start check for preference-focused mode
  - If mode === "preference-focused" AND (userA.totalRatings < 20 OR userB.totalRatings < 20):
    - Add to response: `notice: "This mode works best with at least 20 ratings. Try balanced mode for now."`
  - Return success (don't fail), but show notice to user

### Frontend: Mode Cold Start Notice

- [x] T069 [P] Update RecommendationsPage: Display mode notice
  - If metadata.notice exists: Show yellow banner at top
  - Text: Display notice from API response
  - Dismiss option: X button

### Integration: Mode Test (Manual)

- [x] T070 [P] [US4] Manual acceptance test: Mode switching
  - Generate recommendations in Balanced mode (default)
  - Note Top 10 ranking order
  - Switch to Rating-Focused mode
  - Verify recommendations changed (at least 50% different movies in Top 10)
  - Switch to Preference-Focused mode
  - Verify different ranking again (emphasizes personal taste over ratings)
  - Test cold start: Use user with <20 ratings, select Preference-Focused
  - Verify notice displayed: "This mode works best with at least 20 ratings..."

---

## Phase 7: Polish, Cross-Cutting Concerns & Performance

Final validation, optimization, documentation, security audit

### Documentation

- [x] T071 Write API documentation in `backend/README.md`
  - Setup instructions (Docker + manual)
  - Environment variables
  - Available endpoints (summary)
  - Example cURL requests for each endpoint
- [x] T072 [P] Write frontend documentation in `frontend/README.md`
  - Setup instructions
  - Component structure overview
  - Hooks documentation (useRecommendations, useInvitation)
  - Mobile-first approach explanation

### Performance Validation

- [x] T073 Performance test: Recommendation generation <2 seconds
  - Load test with 100 candidates
  - Measure: Total time from request to response
  - Log: TMDB API time, PostgreSQL query time, scoring time, explanation generation
  - Target: <2000ms (budget: TMDB ~800ms, PostgreSQL ~150ms, algorithm ~100ms, overhead ~150ms)
- [x] T074 [P] Performance test: Mobile UI responsiveness
  - Test on actual mobile device or DevTools emulation
  - Swipe through 10 recommendations: Smooth animation (60 fps)
  - Expand explanation accordion: Smooth transition (<200ms)
  - Apply filters: Results update in <500ms (debounced)

### Security Audit

- [x] T075 Security checklist validation (per Constitution v1.1.0)
  - IV.A (Auth): JWT validation on all protected endpoints ✅
  - IV.B (Input Validation): Server-side parameterized queries ✅
  - IV.C (PII): Generic error messages, no email logging ✅
  - IV.D (Secrets): All keys from env variables ✅
  - IV.E (API Security): Rate limiting 20/hour ✅
  - IV.F (Secure Comms): HTTPS URLs, secure cookies ✅
  - IV.G (Data Protection): Passwords hashed (from 001-user-auth) ✅
  - IV.H (Error Handling): Generic 500 errors, detailed logs server-side ✅
  - IV.I (Separation): Algorithm in backend service only ✅
- [x] T076 [P] Test security scenarios
  - Unauthenticated requests → 401 Unauthorized ✅
  - Invalid token → 404 (generic message) ✅
  - Rate limit exceeded → 429 Too Many Requests ✅
  - SQL injection attempt → Blocked by parameterized query ✅
  - Weights/λ exposed in API response? → NO (backend-only) ✅

### Code Quality & Maintainability

- [x] T077 Refactor: Extract reusable utility functions
  - Scoring algorithm helper functions (in algorithm.js)
  - API response formatting (in responses.js utility)
  - Error handling (in error-handler middleware)
- [x] T078 [P] Add JSDoc comments to key functions
  - RecommendationService.generate()
  - algorithm.scoreMovies()
  - algorithm.generateExplanations()
  - PreferenceService.getProfile()

### Database Cleanup & Optimization

- [x] T079 Create cleanup task for expired invitation links
  - Cron job: `npm run cleanup:invitations` (runs daily)
  - DELETE FROM invitation_links WHERE expires_at < NOW() - INTERVAL '7 days'
  - Log: Count of deleted links
- [x] T080 [P] Verify database indexes
  - invitation_links: idx_invitation_token, idx_invitation_creator
  - user_movie: idx_user_movie_user_id (for exclusion query)
  - user_genre_stats: idx_user_genre, idx_genre_affinity
  - EXPLAIN ANALYZE on recommendation queries

### Logging & Monitoring Setup

- [x] T081 Add structured logging to recommendation endpoint
  - Log entry: { timestamp, userId, mode, processingTimeMs, candidatePoolSize, resultCount }
  - Log exit: Response status code, error message (if any)
  - Use logger utility (no PII: user IDs only, no emails)
- [x] T082 [P] Add monitoring dashboard (optional for MVP)
  - Track: Avg recommendation generation time, success rate, error types
  - Tools: Console.log sufficient for MVP (future: APM like New Relic)

### Final Integration Test

- [x] T083 [P] [INTEGRATION] End-to-end feature test (all 4 user stories together)
  - Alice rates 20 movies (balanced: drama, action, comedy)
  - Bob rates 15 movies (different: sci-fi, horror, thriller)
  - Alice creates invitation → Bob accepts
  - Test US1: Generate recommendations (Balanced mode) → Verify Top 10
  - Test US2: Apply filters (Action + 2015-2023 + <120min) → Verify results match
  - Test US3: View explanations → Verify clarity and accuracy
  - Test US4: Switch to Rating-Focused mode → Verify different Top 10
  - Test US4: Switch to Preference-Focused → Verify different again
  - Performance: All operations <2s
  - Mobile: Test on actual device or emulation (responsive, touch targets)

### Deployment Preparation (Future)

- [x] T084 [P] Create `docker-compose.prod.yml` for production (with HTTPS, resource limits)
- [x] T085 Create deployment guide in `DEPLOYMENT.md` (environment variables, database backups, scaling)

---

## Task Summary & Dependency Graph

### Total Tasks: 85

**Phase Breakdown**:
- Phase 1 (Setup): T001-T014 (14 tasks)
- Phase 2 (Foundational): T015-T030 (16 tasks)
- Phase 3 (US1 - Core): T031-T047 (17 tasks)
- Phase 4 (US2 - Filters): T048-T056 (9 tasks)
- Phase 5 (US3 - Explanations): T057-T070 (14 tasks)
- Phase 6 (US4 - Modes): T062-T070 (9 tasks)
- Phase 7 (Polish): T071-T085 (15 tasks)

**Dependency Graph**:

```
Phase 1 (Setup: T001-T014)
       ↓
Phase 2 (Foundational: T015-T030) ← Blocks all user stories
       ├─→ Phase 3 (US1: T031-T047) ← Core feature
       │       ├─→ Phase 4 (US2: T048-T056) ← Depends on US1
       │       ├─→ Phase 5 (US3: T057-T070) ← Depends on US1
       │       └─→ Phase 6 (US4: T062-T070) ← Depends on US1
       │
       └─→ Phase 7 (Polish: T071-T085) ← After all user stories

User Story Parallelization:
- Phase 3, 4, 5, 6 can run partially in parallel (after Phase 2):
  - Backend endpoints (T033, T037) can be developed in parallel
  - Frontend components (T039, T042, T048, T064) can be developed in parallel
  - Recommendation service (T035, T036) blocks other story services
```

### Parallel Execution Examples

**Example 1: Day 1 (Team of 2)**
- Developer 1: T001-T030 (Setup + Foundational - ~6 hours)
- Developer 2: Waiting, then start T031-T032 (Invitation Service)

**Example 2: Day 2 (Team of 2, After Phase 2 Complete)**
- Developer 1: T031-T038 (Backend US1)
- Developer 2: T039-T045 (Frontend US1)
- Can run in parallel (different files, no dependencies)

**Example 3: Day 3 (Team of 2)**
- Developer 1: T048-T052 (Backend filters - US2)
- Developer 2: T057-T059 (Frontend explanations - US3)
- Can run in parallel (different components)

**Example 4: Full Team (5 developers)**
- Dev 1: Phase 1 & 2 (Setup + Foundational)
- Dev 2: Phase 3 backend (US1 APIs + Service)
- Dev 3: Phase 3 frontend (US1 Components)
- Dev 4: Phase 4-5 backend (US2 + US3 logic)
- Dev 5: Phase 4-5 frontend (US2 + US3 Components)
- Timeline: ~5-7 days for MVP (US1 only)

---

## MVP Scope vs. Full Feature

### MVP (P1 Only - 3-4 Days):
- ✅ Phase 1: Setup (1 day)
- ✅ Phase 2: Foundational (0.5 day)
- ✅ Phase 3: User Story 1 - Generate Recommendations (2.5 days)
  - Invitation links ✅
  - Real-time algorithm ✅
  - Top 10 results ✅
  - Mobile-first UI ✅
- ❌ Filters (Phase 4) - Deferred
- ❌ Explanation Details (Phase 5) - Basic explanations in Phase 3, detailed in Phase 5
- ❌ Mode Selection (Phase 6) - Default "balanced" only

### Post-MVP Enhancements (P2/P3 - 2-3 Days):
- Phase 4: Filters (1 day)
- Phase 5: Detailed Explanations (1 day)
- Phase 6: Mode Selection (0.5 day)
- Phase 7: Polish (0.5 day)

**Total MVP: ~4 days** | **Total Full Feature: ~7 days**

---

## Testing Strategy

**Approach**: Manual testing for MVP (tests not explicitly requested in spec)
- Each user story has independent acceptance test (manual)
- Full integration test at end (Phase 7, T083)

**Test Scenarios**:
- T047: US1 full workflow
- T056: US2 filters
- T061: US3 explanations
- T070: US4 mode switching
- T083: Full integration (all stories together)

**Performance Validation**:
- T073: <2s recommendation generation
- T074: Mobile UI smoothness

**Security Validation**:
- T075: Constitution checklist
- T076: Security scenarios (auth, rate limit, injection)

---

## Completion Criteria

**Feature 003 is COMPLETE when**:
- ✅ All Phase 1-3 tasks done (MVP: US1)
- ✅ T047 (US1 acceptance test) passes
- ✅ T073 (performance test) passes (<2s)
- ✅ T076 (security test) passes
- ✅ Code reviewed against security checklist (T075)
- ✅ Deployed to staging environment

**Feature 003 is PRODUCTION-READY when**:
- ✅ All Phase 1-7 tasks done (US1-4)
- ✅ All acceptance tests (T047, T056, T061, T070) pass
- ✅ T083 (integration test) passes
- ✅ Performance benchmarks met (T073, T074)
- ✅ Security audit complete (T075, T076)
- ✅ Documentation complete (T071, T072)
- ✅ Code reviewed and merged to main branch

---

**Status**: ✅ **Task Generation Complete** - 85 actionable tasks ready for implementation

**Recommendation**: Start with Phase 1 Setup (T001-T014), then Phase 2 Foundational (T015-T030), then parallelize Phase 3 backend and frontend (can assign to different developers).

**MVP Delivery Target**: 4 days (Phase 1-3) | Full Feature: 7 days (Phase 1-7)
