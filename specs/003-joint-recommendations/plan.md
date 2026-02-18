# Implementation Plan: Joint Movie Recommendations

**Branch**: `003-joint-recommendations` | **Date**: 2026-02-18 | **Spec**: [spec.md](spec.md)
**Architecture**: Mobile-first responsive web app (React + Node.js + PostgreSQL + Redis)

## Summary

Joint recommendation generation for two users maximizing mutual satisfaction while minimizing disagreement. Core feature of AppPelis MVP using weighted scoring algorithm:
- Individual Score = (genre_affinity × Wg) + (actor_affinity × Wa) + (director_affinity × Wd) + (TMDB_rating × Wr)
- Joint Score = (score_A + score_B) - λ × |score_A - score_B|
- Default balanced weights: Wg=0.25, Wa=0.25, Wd=0.25, Wr=0.25, λ=0.5
- Top 10 results with human-readable explanations in <2 seconds

**Technical Approach**: Invitation link workflow (User A generates shareable token → User B clicks → Real-time algorithm execution with Redis-cached preference profiles + TMDB cached candidate pool)

## Technical Context

**Language/Version**: JavaScript (Node.js 18+)
**Backend Framework**: Express.js 4.18+ (async middleware, RESTful API)
**Frontend Framework**: React 18+ (component-based, mobile-first Tailwind CSS)
**Database**: PostgreSQL 14+ (normalized schema with indexes)
**Cache Layer**: Redis 7+ (preference profiles, 1h TTL)
**External API**: TMDB Discover API v3 (100-candidate pool, rating ≥6.0 threshold)
**Authentication**: JWT with refresh token rotation (15min access, 7d refresh)
**Testing**: Manual testing acceptable for MVP (tests not explicitly requested in spec)
**Target Platform**: Web browsers (desktop + mobile responsive)
**Project Type**: Full-stack web application (frontend + backend separation)
**Performance Goals**: <2 seconds for recommendation generation (Constitution III), <10ms Redis hits, <100ms PostgreSQL queries
**Constraints**: Real-time generation (no pre-computation), stateless backend (scales horizontally), mobile-first responsive design
**Scale/Scope**: MVP = 2-user recommendations, 10k users initial, extensible architecture for future features

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

✅ **All Core Principles Compliant** | ✅ **All Security Principles Compliant** | No violations

### Core Principles Compliance

| Principle | Compliant? | Justification / Notes |
|-----------|------------|-----------------------|
| **I. MVP-First Development** | ☑ Yes | Core feature (joint recommendations for 2 users), explicitly in MVP scope. Social features, 3+ users, advanced AI deferred. |
| **II. Explainability is Mandatory** | ☑ Yes | FR-007, FR-018, FR-019 require human-readable explanations for every recommendation showing top factors (genre, actor, director, rating). No black-box scoring. |
| **III. Performance and Optimization** | ☑ Yes | <2s target (FR-006, SC-001). Optimizations: Redis-cached preference profiles, parallel TMDB requests, PostgreSQL indexes, early movie exclusion. Performance budget documented in data-model.md. |
| **IV. Security by Default** | ☑ Yes | **See detailed Security Principles table below** - All 9 subsections fully addressed |
| **V. Clean Architecture** | ☑ Yes | Clear layer separation: React frontend (presentation only) → Express backend (business logic + API) → PostgreSQL (persistence) + TMDB (external service). Diagram in data-model.md. |
| **VI. Data-Driven Decisions** | ☑ Yes | Algorithm configurable via config/recommendation-modes.json. Weights tunable without code changes. Three modes (balanced/rating/preference) with measurable parameter differences. Metrics tracked: processing time, candidate pool size, exclusion count. |

### Security Principles Compliance (Section IV Detail)

✅ **All 9 security subsections addressed with specific implementations**

| Principle | Applicable? | Compliance Approach | Plan Section Reference |
|-----------|-------------|---------------------|------------------------|
| **IV.A: Authentication & Authorization** | ☑ Yes | JWT validation on all protected endpoints (POST /invitations, POST /recommendations/generate). User ID extracted from token payload. SR-001, SR-002: Both users authenticated, can only request own recommendations. | contracts/POST-invitations.md, contracts/POST-recommendations-generate.md |
| **IV.B: Input Validation & Sanitization** | ☑ Yes | Server-side authoritative validation: UUID regex for tokens, integer ranges for year/duration, enum whitelist for modes. Parameterized queries for all DB operations. SR-003, SR-004, SR-005 implemented in service layer. | contracts/POST-recommendations-generate.md, data-model.md (Validation section) |
| **IV.C: PII Handling** | ☑ Yes | Generic error messages (404 "Invitation invalid or expired" for both expired and nonexistent tokens). No email logging. User IDs only in logs, never email addresses. SR-002 (no PII in responses). | contracts/README.md (Error Format), contracts/GET-invitations-token.md |
| **IV.D: Secret Management** | ☑ Yes | TMDB API key backend-only (never frontend). JWT secret from process.env.JWT_SECRET. Redis connection string from process.env.REDIS_URL. Config file (weights) backend-only. All secrets loaded at startup, never hardcoded. SR-006 enforced. | Technical Context, research.md (Config Storage) |
| **IV.E: API Security** | ☑ Yes | Rate limiting 20 requests/hour for POST /recommendations/generate (SR-007). CORS configured for frontend origin. Helmet security headers (X-Content-Type-Options, X-Frame-Options, X-XSS-Protection) on all responses. SR-008 CORS whitelist implemented. | contracts/README.md (Rate Limiting, Security Headers) |
| **IV.F: Secure Communication** | ☑ Yes | HTTPS enforced in production (frontend returns HTTPS URLs only from POST /invitations). Session cookies have Secure + HttpOnly flags. PostgreSQL TLS in production, TMDB API calls over HTTPS. SR-009 implemented. | Technical Context, contracts/POST-invitations.md |
| **IV.G: Data Protection at Rest** | ☑ Yes | No passwords stored in this feature (auth handled by 001-user-auth with bcrypt). Affinity scores not sensitive data. No unencrypted credentials in cache. Redis AUTH password from env vars. Database backups encrypted (ops responsibility). | data-model.md (Security Considerations) |
| **IV.H: Error Handling & Fail-Safe** | ☑ Yes | Generic error messages to frontend for all security-sensitive failures (401/404/500). Database errors return generic 500 without schema leakage. Auth failures deny access (fail-secure). Detailed logs server-side only. SR-010 implemented. | contracts/README.md (Error Format), contracts/POST-recommendations-generate.md (Error Responses) |
| **IV.I: Separation of Responsibilities** | ☑ Yes | Frontend: presentation + JWT storage in httpOnly cookies only. Backend service layer: RecommendationService class for algorithm logic (never in routes). Repository pattern for DB access (no SQL in controllers). TMDB calls encapsulated. SR-011, SR-012: Algorithm never exposed to frontend, weights backend-only. | data-model.md (Architecture), Project Structure (below) |

### Security Violations

✅ **No violations** - Full compliance with Constitution v1.1.0 (9 security principles)

## Project Structure

### Documentation (this feature)

```text
specs/003-joint-recommendations/
├── plan.md                              # This file (Implementation plan)
├── spec.md                              # Feature specification (user stories, requirements)
├── research.md                          # Phase 0 research (tech stack decisions)
├── data-model.md                        # Phase 1 design (PostgreSQL schema, Redis cache, entities)
├── quickstart.md                        # Phase 1 design (developer setup & local dev)
├── contracts/                           # Phase 1 design (API endpoint specifications)
│   ├── README.md                        # API overview, global headers, errors
│   ├── POST-invitations.md              # Create invitation link (User A)
│   ├── GET-invitations-token.md         # Validate token (User B)
│   ├── POST-recommendations-generate.md # Core endpoint: Generate joint recommendations
│   └── GET-recommendations-modes.md     # List recommendation modes
├── checklists/                          # Quality validation
│   └── requirements.md                  # Specification quality checklist (passed)
└── tasks.md                             # Phase 2 output (/speckit.tasks command - NOT created by plan)
```

### Source Code (repository root)

**Structure**: Full-stack web application (Option 2: Frontend + Backend separation)

```text
backend/
├── src/
│   ├── routes/
│   │   ├── invitations.js          # POST /invitations, GET /invitations/:token
│   │   ├── recommendations.js       # POST /recommendations/generate, GET /recommendations/modes
│   │   └── index.js                # Route aggregation
│   ├── services/
│   │   ├── RecommendationService.js # Core algorithm: individual scores, joint scores, explanations
│   │   ├── InvitationService.js     # Token generation, validation, expiration
│   │   ├── TMDBService.js           # Discover API integration, caching
│   │   └── PreferenceService.js     # Compute/cache user affinities (genre, actor, director)
│   ├── models/
│   │   ├── InvitationLink.js        # Data model for invitation_links table
│   │   ├── UserGenreStats.js        # Preference profile (genre affinities)
│   │   ├── UserActorStats.js        # Preference profile (actor affinities)
│   │   └── UserDirectorStats.js     # Preference profile (director affinities)
│   ├── middleware/
│   │   ├── authenticate.js          # JWT validation middleware
│   │   ├── rateLimit.js             # Rate limiting (20/hour recommendations)
│   │   ├── errorHandler.js          # Global error handling (generic user messages)
│   │   └── securityHeaders.js       # Helmet security headers
│   ├── config/
│   │   ├── recommendation-modes.json # Algorithm weights (balanced, rating-focused, preference-focused)
│   │   ├── database.js              # PostgreSQL connection pool
│   │   └── redis.js                 # Redis client config
│   ├── utils/
│   │   ├── algorithm.js             # Pearson correlation, scoring functions
│   │   ├── validation.js            # Input validation schemas (Joi/Zod)
│   │   └── logger.js                # Structured logging (no PII)
│   └── index.js                      # Express app setup, middleware chain
│
├── tests/                              # (Manual testing for MVP, automated optional)
├── package.json
├── .env.example                        # Environment variable template
└── README.md                           # Backend setup & API docs

frontend/
├── src/
│   ├── pages/
│   │   ├── RecommendationsPage.jsx  # Main feature: Recommendation display + swipe UI
│   │   ├── InvitationPage.jsx       # Create invitation link (User A)
│   │   └── JoinPage.jsx             # Click invitation link (User B)
│   ├── components/
│   │   ├── RecommendationCard.jsx   # Vertical card: poster, title, score, "Why?" button
│   │   ├── ExplanationAccordion.jsx  # Expandable explanation (top factors)
│   │   ├── FilterPanel.jsx           # Genre, year, duration filters (collapsible)
│   │   ├── ModeSelector.jsx          # Dropdown: Balanced/Rating/Preference modes
│   │   └── LoadingSpinner.jsx        # <2s recommendation loading state
│   ├── services/
│   │   └── api.js                    # HTTP client (fetch + JWT handling)
│   ├── hooks/
│   │   ├── useRecommendations.js     # Fetch recommendations, handle errors, loading
│   │   ├── useInvitation.js          # Create/validate invitation links
│   │   └── useAuth.js                # JWT from localStorage, auto-refresh
│   ├── styles/
│   │   └── tailwind.config.js        # Mobile-first breakpoints (sm, md, lg, xl)
│   └── index.jsx                     # React app entry
│
├── tests/                              # (Manual testing for MVP, automated optional)
├── package.json
└── README.md                           # Frontend setup & local dev

config/
├── recommendation-modes.json           # Algorithm weights (backend + frontend reference)
└── environment.example.env             # All required env vars documented

docker-compose.yml                      # Local development: PostgreSQL, Redis, backend, frontend
.env.example                            # Root env file template
CLAUDE.md                               # Updated with references to Constitution v1.1.0 & security guidelines
```

**Structure Decision**: Full-stack separation (React frontend, Express backend) enables:
- Mobile-first responsive design (Tailwind CSS)
- Clean architecture (no business logic in frontend)
- Horizontal scaling (stateless backend with Redis cache)
- Independent deployment (frontend static assets, backend services)
- API-first design (contracts enable future mobile apps)

## Planning Phases Summary

### Phase 0: Research ✅ Complete

**Output**: `research.md`

**Decisions Resolved**:
- Backend: Node.js + Express (async, lightweight, JS full-stack)
- Auth: JWT with refresh tokens (stateless, mobile-ready)
- CSS: Tailwind CSS mobile-first (responsive breakpoints)
- Cache: PostgreSQL (TMDB) + Redis (preference profiles)
- Tokens: UUID v4 + database table for 24h expiry
- Config: JSON file (recommendation-modes.json)
- TMDB Pool: 100 candidates, rating ≥6.0 threshold
- Opposite Tastes: Pearson correlation < 0.3 → fallback weights
- Performance: <2s with multi-layer optimization
- Mobile UI: Vertical card stack + swipe gestures

### Phase 1: Design ✅ Complete

**Outputs**: `data-model.md`, `contracts/`, `quickstart.md`

**Data Model**:
- New table: `invitation_links` (token, creator_user_id, expires_at)
- Extended: `user_genre_stats`, `user_actor_stats`, `user_director_stats` (affinity scores)
- Redis cache: `profile:user:{userId}` (1h TTL)
- Indexes on foreign keys and query-heavy columns
- Migration script (DDL) included

**API Contracts** (4 endpoints):
1. `POST /invitations` - Create invitation link (User A)
2. `GET /invitations/:token` - Validate token (User B)
3. `POST /recommendations/generate` - Core: Generate Top 10 recommendations
4. `GET /recommendations/modes` - List available recommendation modes

**Contracts Detail**:
- Request/response schemas with validation rules
- Error responses (401, 404, 400, 429, 500) with examples
- Business logic walkthrough (10-step algorithm flow)
- Performance budget breakdown (<2s target)
- Security considerations per principle (IV.A-IV.I)
- Frontend integration examples
- Testing scenarios (happy path, edge cases, security)

**Quick Start**:
- Docker Compose setup (15 min)
- Manual setup guide (30 min)
- Test workflows (invitation creation, API testing, error cases)
- Development tips (debugging, mobile testing)

### Phase 2: Task Generation (Next)

**Command**: `/speckit.tasks`

**Expected Output**: `tasks.md`
- Breakdown specification into actionable tasks
- Dependency ordering (invitations before recommendations)
- Estimate effort per task (P0=critical, P1=high, P2=nice-to-have)
- Include security validation phase (TSEC tasks)

---

## Next Steps

1. **Run Phase 2**: Generate task list
   ```bash
   /speckit.tasks
   ```

2. **Execute implementation**: `/speckit.implement` (when Phase 2 complete)
   - Implement backend (services, routes, middleware)
   - Implement frontend (components, pages, hooks)
   - Run manual tests against acceptance criteria
   - Code review security checklist

3. **Validate**: Run `/speckit.analyze` post-implementation
   - Consistency check (spec ↔ plan ↔ tasks ↔ code)
   - Security audit against Constitution v1.1.0
   - Performance validation (<2s benchmark)

---

## Design Decisions Log

### Why Invitation Links (vs Direct User Search)?

- **Chosen**: Invitation link (User A generates UUID token → User B clicks)
- **Alternative Rejected**: Direct user search ("Find bob@example.com")
  - Reason: Privacy (no email enumeration), simpler UX (no contact lookups), matches typical pair-pairing pattern

### Why Redis for Preference Profiles?

- **Chosen**: Redis (in-memory, 1h TTL, async recompute)
- **Alternative Rejected**: PostgreSQL-only caching
  - Reason: Affinity aggregation queries expensive, Redis hits <10ms vs PostgreSQL 50-100ms, critical for <2s target

### Why Config File for Weights (vs Database)?

- **Chosen**: `config/recommendation-modes.json` (backend-only, require restart)
- **Alternative Rejected**: Database table with admin UI
  - Reason: MVP simplicity, modes rarely change, version control tracks config, UI over-engineering for 3 modes

### Why Pearson Correlation for Opposite Tastes?

- **Chosen**: Pearson correlation on genre affinity vectors, threshold < 0.3
- **Alternative Rejected**: Cosine similarity
  - Reason: Pearson detects negative correlation (opposite tastes), cosine only detects orthogonality

---

## Constitution Compliance Summary

✅ **MVP-First** (I): Feature is core, social features deferred
✅ **Explainability** (II): Every recommendation includes top factors + individual scores
✅ **Performance** (III): <2s target with optimization budget documented
✅ **Security** (IV): All 9 subsections (IV.A-IV.I) addressed with specific implementations
✅ **Clean Architecture** (V): Frontend/Backend/DB/TMDB boundaries clear, service layer encapsulation
✅ **Data-Driven** (VI): Configurable weights, three measurable modes, metrics tracked

✅ **No violations** - Full compliance, ready for implementation

---

## Risks & Mitigations

| Risk | Probability | Mitigation |
|------|-------------|-----------|
| TMDB API rate limiting | Medium | Caching 100 candidates, local movie metadata, fallback to cached data |
| Opposite tastes → no recommendations | Low | Fallback weights (Wr=0.6) + user notice ensures valid results |
| PostgreSQL connection pool exhaustion | Low | Connection pooling configured, timeout handling in service layer |
| Redis cache miss latency | Low | Async recomputation on rating events, pre-warm cache on startup |
| Mobile UI performance (scrolling) | Low | Virtual scrolling for large lists, image lazy loading, optimized rendering |

---

## Phase 1 Status: ✅ COMPLETE

**Artifacts Delivered**:
- ✅ research.md (10 questions resolved)
- ✅ data-model.md (PostgreSQL + Redis, 1 new table, security analysis)
- ✅ contracts/ (4 endpoints, 50+ pages of specification)
- ✅ quickstart.md (Docker + manual setup, 3 test workflows)
- ✅ plan.md (this file, complete with all sections)

**Quality Gates Passed**:
- ✅ Constitution Check (all 6 core + all 9 security principles)
- ✅ Security Violations (none)
- ✅ Architecture Review (clean separation, documented)
- ✅ API Design Review (contracts complete, testable)

**Ready for Phase 2**: Task generation and implementation
