<!--
Sync Impact Report:
- Version change: Initial → 1.0.0
- Added sections: All core principles and governance
- Rationale: Initial constitution based on BRAINSTORMING.md priorities
- Templates status:
  ✅ spec-template.md - aligned with user story requirements
  ✅ plan-template.md - aligned with architecture decisions
  ✅ tasks-template.md - aligned with MVP and testing approach
-->

# AppPelis Constitution

## Core Principles

### I. MVP-First Development

Every feature MUST be evaluated against MVP scope before implementation:

- Core functionality (user registration, movie rating, profile generation, joint recommendations) takes absolute priority
- Social features (comments, followers, gamification, events) are explicitly OUT OF SCOPE for MVP
- Multi-user recommendations (>2 users) are deferred post-MVP
- New features MUST demonstrate clear value for the joint recommendation use case

**Rationale**: The product differentiator is joint recommendation optimization, not social tracking. Focus ensures timely delivery of the core value proposition.

### II. Explainability is Mandatory

Every recommendation MUST include a human-readable explanation:

- Explanations MUST show why a movie was recommended (genre affinity, actor match, director preference, rating contribution)
- Users MUST understand the scoring logic behind each recommendation
- The recommendation algorithm MUST be transparent and auditable
- No black-box AI without interpretable outputs

**Rationale**: Users need to trust the system's recommendations. Transparency builds confidence and allows users to understand how their preferences influence results.

### III. Performance and Optimization

Real-time recommendation generation is non-negotiable:

- Joint recommendations MUST be generated in real-time with acceptable latency (<2s for Top 10)
- Database queries MUST use proper indexing (especially genre-based searches)
- TMDB API calls MUST be cached locally to avoid rate limits and reduce latency
- Movies already watched by either user MUST be excluded early in the pipeline
- Aggregated statistics (genre/actor/director preferences) MUST be pre-computed and cached

**Rationale**: User experience depends on fast, responsive recommendations. Poor performance kills adoption.

### IV. Security by Default

Security MUST be baked into every layer. All features MUST comply with the following security principles:

#### IV.A. Authentication & Authorization

**Least Privilege**: Users, services, and tokens MUST have only the minimum permissions necessary for their function.

- User sessions MUST expire after reasonable inactivity periods
- JWT tokens (if used) MUST have short lifespans with refresh token rotation
- Backend services MUST validate authentication on every protected endpoint
- Frontend MUST NOT contain authorization logic (validation only in backend)
- Passwords MUST be hashed using bcrypt (cost factor ≥12) or equivalent secure algorithm
- Password reset flows MUST use time-limited, single-use tokens

**Rationale**: Limiting permissions reduces blast radius of compromised credentials. Authentication failures are the #1 OWASP vulnerability.

#### IV.B. Input Validation & Sanitization

**Server-Side Validation**: Frontend validation is UX only; backend validation is authoritative.

- All user input MUST be validated on the server before processing
- Database queries MUST use parameterized statements or ORM-protected methods
- SQL injection prevention MUST be enforced at all database interaction points
- Input length limits MUST match database column constraints
- Whitelist validation MUST be preferred over blacklist filtering
- File uploads (if added post-MVP) MUST validate type, size, and content

**Rationale**: Client-side validation can be bypassed. Server-side validation is the only trustworthy defense against injection attacks.

#### IV.C. Personal Identifiable Information (PII) Handling

**Minimize PII Exposure**: Treat user data with extreme care at all system boundaries.

- Authentication error messages MUST be generic ("Invalid credentials" - no username/email leaking)
- Application logs MUST NOT contain PII (emails, usernames, IP addresses require sanitization)
- Password reset confirmations MUST use generic messaging ("If the email exists, a link was sent")
- Frontend state MUST minimize stored PII (clear sensitive data on logout)
- Email addresses SHOULD be encrypted at rest if compliance requires it
- User deletion requests MUST cascade to all associated data (GDPR compliance)

**Rationale**: PII leaks enable phishing, credential stuffing, and privacy violations. Generic errors prevent account enumeration attacks.

#### IV.D. Secret Management

**No Hardcoded Secrets**: API keys, tokens, and connection strings MUST NEVER appear in code.

- All secrets MUST be loaded from environment variables or secure vaults
- Database connection strings MUST use environment-specific configuration
- JWT signing keys MUST be cryptographically random and stored securely
- TMDB API keys MUST be backend-only (never exposed to frontend)
- Development secrets MUST be different from production secrets
- .env files MUST be git-ignored and documented in .env.example

**Rationale**: Hardcoded secrets in version control are permanent security liabilities. Rotation becomes impossible once secrets are committed.

#### IV.E. API Security

**Controlled Exposure**: APIs MUST enforce authentication, rate limiting, and CORS policies.

- All API endpoints MUST require authentication (except public login/register)
- Rate limiting MUST be enforced per user/IP (e.g., 100 requests/15min for authenticated, 10/15min for unauthenticated)
- CORS MUST be configured for specific frontend origins (no wildcard `*` in production)
- API responses MUST include appropriate security headers (X-Content-Type-Options, X-Frame-Options, etc.)
- API versioning MUST be implemented to allow backward-compatible changes
- Paginated endpoints MUST enforce maximum page size limits

**Rationale**: Unprotected APIs enable abuse, DoS attacks, and unauthorized data access. CORS misconfigurations allow cross-origin exploits.

#### IV.F. Secure Communication

**Encryption in Transit**: All network communication MUST use secure protocols.

- Production MUST enforce HTTPS (HTTP requests redirected to HTTPS)
- Session cookies MUST have Secure and HttpOnly flags set
- Database connections MUST use TLS/SSL in production
- TMDB API calls MUST use HTTPS endpoints
- WebSocket connections (if added) MUST use WSS (secure WebSockets)
- HSTS headers SHOULD be enabled to enforce HTTPS in browsers

**Rationale**: Unencrypted traffic allows man-in-the-middle attacks. Cookie theft via JavaScript (XSS) is prevented by HttpOnly flag.

#### IV.G. Data Protection at Rest

**Encryption at Rest**: Sensitive data MUST be protected when stored.

- Passwords MUST be hashed (bcrypt/argon2) - never encrypted or plaintext
- Database backups MUST be encrypted (operational responsibility)
- Sensitive fields (if any beyond passwords) SHOULD use application-level encryption
- Email addresses MAY be encrypted if regulatory requirements demand it
- Cache layers MUST NOT store unencrypted passwords or tokens
- Database encryption settings MUST be documented in deployment guides

**Rationale**: Database breaches happen. Encrypted data at rest limits damage. Hashing passwords ensures even admins can't read them.

#### IV.H. Error Handling & Fail-Safe Defaults

**Fail Securely**: System errors MUST default to denying access, not granting it.

- Authentication failures MUST deny access (never fail open)
- Unhandled exceptions MUST NOT expose stack traces to users
- Error responses MUST use generic messages for security-sensitive operations
- Database errors MUST NOT leak schema information
- Frontend MUST display user-friendly errors (technical details logged server-side only)
- Critical operations MUST fail loudly (log alerts for investigation)

**Rationale**: Verbose error messages leak attack surface information. Fail-open errors (granting access on failure) are catastrophic security bugs.

#### IV.I. Separation of Responsibilities

**Layer Isolation**: Security logic MUST respect architectural boundaries.

- Frontend MUST NOT contain password hashing, JWT signing, or authorization rules
- Backend MUST NOT trust frontend validation (always re-validate)
- Database access MUST go through service/repository layer (no raw SQL in controllers)
- TMDB API calls MUST be encapsulated in dedicated service modules
- Business logic MUST NOT be duplicated across frontend and backend
- Security-critical operations MUST have single, authoritative implementations

**Rationale**: Security bugs multiply when logic is duplicated. Clear boundaries enable security audits and prevent bypass vulnerabilities.

---

**Section IV Summary**: These nine principles establish defense-in-depth. No single principle is sufficient; all MUST be implemented together.

### V. Clean Architecture

Code MUST maintain clear separation of concerns:

- Frontend (React) handles presentation and user interaction only
- Backend (Node.js + Express or Django) handles business logic, data access, and external API integration
- Database (PostgreSQL) stores persistent data with normalized schema
- External services (TMDB API) are isolated behind service layer abstractions
- Each layer MUST have clear boundaries and interfaces
- Avoid tight coupling between layers

**Rationale**: Clean architecture enables testing, maintainability, and future scaling. Monolithic tangles become unmaintainable quickly.

### VI. Data-Driven Decisions

The recommendation algorithm MUST be based on quantifiable metrics:

- Individual scores MUST combine genre affinity, actor affinity, director affinity, and external ratings with configurable weights
- Group scores MUST penalize disagreement using a tunable λ parameter
- Different recommendation modes (balanced, rating-focused, preference-focused) change weights predictably
- Algorithm changes MUST be testable and measurable
- Performance metrics (query time, cache hit rate, recommendation quality) MUST be tracked

**Rationale**: Without data and measurement, we're guessing. The product value depends on recommendation quality, which must be quantifiable and improvable.

## Technical Standards

### Technology Stack (MVP)

- **Frontend**: React (chosen for component-based UI and ecosystem maturity)
- **Backend**: Node.js + Express OR Django (decision deferred - document in plan.md)
- **Database**: PostgreSQL (relational model fits normalized movie/user/rating schema)
- **External API**: TMDB with local caching layer
- **Authentication**: JWT or session-based (decision deferred - document in plan.md)

### Database Design Requirements

All database schemas MUST follow these guidelines:

- Normalized structure to avoid data duplication
- Proper foreign key constraints for referential integrity
- Indexes on frequently queried fields (genre_id, user_id, movie_id)
- Aggregated statistics tables (user_genre_stats, user_actor_stats, user_director_stats) updated on rating changes
- Timestamps (created_at, updated_at) on all tables for audit trails

### API Integration Guidelines

External API calls (TMDB) MUST:

- Use a caching layer to minimize external requests
- Handle rate limiting gracefully (retry with backoff)
- Validate and transform responses before persisting
- Log all external API calls for monitoring
- Fail gracefully with user-friendly error messages

## Development Workflow

### Feature Development Process

1. **Specification**: Document user stories and acceptance criteria in spec.md
2. **Planning**: Research technical approach and create plan.md
3. **Design**: Define data models and API contracts
4. **Task Generation**: Break down into actionable tasks in tasks.md
5. **Implementation**: Execute tasks in priority order (P1 → P2 → P3)
6. **Testing**: Validate against acceptance criteria
7. **Review**: Code review for security, performance, and architecture compliance

### Testing Strategy (Optional Unless Specified)

Tests are NOT mandatory for MVP unless explicitly requested in feature specs:

- If tests are requested, follow Test-First approach: write tests → validate they fail → implement → validate they pass
- Contract tests validate API endpoint behavior
- Integration tests validate user journeys end-to-end
- Unit tests validate business logic in isolation
- Manual testing is acceptable for MVP if tests are not explicitly requested

**Rationale**: For MVP speed, manual testing may suffice. Automated tests add value but require upfront investment. Let feature specs drive test requirements.

### Code Review Standards

All code changes MUST be reviewed for:

- Constitution compliance (are we violating any principles?)
- Security vulnerabilities (OWASP Top 10)
- Performance implications (N+1 queries, missing indexes, unoptimized loops)
- Architecture alignment (clean separation of concerns)
- Code clarity (readable, maintainable, documented where necessary)

## Governance

### Amendment Process

This constitution can be amended when project needs evolve:

1. **Propose**: Document the proposed change with rationale
2. **Review**: Assess impact on existing principles and templates
3. **Update**: Increment version following semantic versioning (MAJOR.MINOR.PATCH)
4. **Propagate**: Update dependent templates and documentation
5. **Communicate**: Notify all team members of constitution changes

### Versioning Policy

- **MAJOR** (X.0.0): Backward-incompatible changes (removing principles, redefining core values)
- **MINOR** (0.X.0): New principles added or significant expansions to existing ones
- **PATCH** (0.0.X): Clarifications, typo fixes, non-semantic refinements

### Compliance Review

- All feature specifications MUST reference this constitution
- All implementation plans MUST include a "Constitution Check" section
- Code reviews MUST verify compliance with principles
- Violations MUST be justified in the "Complexity Tracking" section of plan.md
- Unjustified violations MUST be refactored before merge

### Complexity Justification

Any deviation from these principles MUST be explicitly justified:

- Document the specific need that requires the deviation
- Explain why simpler alternatives were rejected
- Include the justification in plan.md Complexity Tracking section
- Obtain explicit approval before implementation

<!--
Amendment History:
- v1.1.0 (2026-02-18): Expanded Section IV "Security by Default" from 6 basic principles to 9 detailed subsections (IV.A-IV.I)
  - Added: IV.C (PII Handling), IV.F (Secure Communication), IV.G (Data Protection at Rest), IV.H (Error Handling), IV.I (Separation of Responsibilities)
  - Expanded: IV.A (Authentication), IV.B (Input Validation), IV.D (Secret Management), IV.E (API Security)
  - Rationale: Establish comprehensive security governance before feature implementations
- v1.0.0 (2026-02-17): Initial constitution ratified
-->

**Version**: 1.1.0 | **Ratified**: 2026-02-17 | **Last Amended**: 2026-02-18
