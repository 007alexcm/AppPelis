# Feature Specification: Joint Movie Recommendations

**Feature Branch**: `003-joint-recommendations`
**Created**: 2026-02-18
**Status**: Draft
**Input**: User description: "Sistema de recomendaciones conjuntas - Algoritmo de recomendación para dos usuarios que maximiza satisfacción mutua"

## Clarifications

### Session 2026-02-18

- Q: Where should the algorithm weight configurations (Wg, Wa, Wd, Wr, λ) be stored and managed? → A: Configuration file/env - Store in config file (e.g., config.json, .env), require app restart to change
- Q: What should be the default weight values for balanced mode? → A: Truly balanced - Wg=0.25, Wa=0.25, Wd=0.25, Wr=0.25, λ=0.5 (equal weights, moderate disagreement penalty)
- Q: How many candidate movies should the system fetch from TMDB before applying scoring and filtering to Top 10? → A: Medium pool - 100 candidates (balanced performance and variety)
- Q: What should the system do when users have completely opposite tastes with minimal overlap? → A: Weighted fallback - Increase TMDB rating weight to 0.6, reduce preference weights, show notice "Your tastes differ significantly. Consider rating more movies or exploring new genres together."
- Q: How should User A select User B to generate joint recommendations? → A: Invitation link - User A generates a shareable link, User B clicks it to start joint recommendation session

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Generate Joint Recommendations (Priority: P1)

Two logged-in users want to find movies to watch together. User A generates a shareable invitation link, User B clicks the link to start a joint recommendation session, and the system generates a Top 10 list of movies that maximizes their combined satisfaction while minimizing disagreement between their preferences.

**Why this priority**: This is the core value proposition of AppPelis - the unique feature that differentiates it from other movie recommendation apps. Without this, AppPelis has no reason to exist. This directly addresses the "what should we watch together?" problem for couples and pairs.

**Independent Test**: Can be fully tested by having two users with different rating histories request joint recommendations and verifying they receive a ranked Top 10 list with explanations for why each movie was recommended. Delivers immediate value by solving the core user problem.

**Acceptance Scenarios**:

1. **Given** two logged-in users (User A and User B) both have rated at least 10 movies, **When** User A requests joint recommendations with User B, **Then** the system generates a Top 10 list of movies ranked by joint score in under 2 seconds
2. **Given** User A loves action movies (avg 4.5 stars) and User B loves comedies (avg 4.2 stars), **When** they request joint recommendations, **Then** the Top 10 includes both action and comedy movies, with action-comedy hybrids ranked higher
3. **Given** both users have already watched a movie together, **When** they request recommendations, **Then** that movie is excluded from the Top 10 results
4. **Given** User A has rated 50 movies and User B has rated only 5 movies, **When** they request recommendations, **Then** the system still generates valid recommendations (doesn't fail due to sparse data)
5. **Given** two users request recommendations, **When** the results are displayed, **Then** each movie shows why it was recommended (e.g., "Both of you like Sci-Fi, User A likes Director X, high TMDB rating")

---

### User Story 2 - Apply Optional Filters (Priority: P2)

Two users want to refine their joint recommendations by applying filters such as genre, release year range, or maximum movie duration to match their current mood or time constraints.

**Why this priority**: Enhances the core recommendation but isn't essential for MVP. Users can manually filter the Top 10 results themselves if needed. Improves user experience but doesn't block the primary use case.

**Independent Test**: Can be fully tested by requesting recommendations with filters applied (e.g., "only comedies from 2015-2023 under 120 minutes") and verifying the Top 10 respects all filter constraints. Delivers value for users with specific viewing contexts.

**Acceptance Scenarios**:

1. **Given** two users request recommendations with genre filter "Comedy", **When** results are generated, **Then** all Top 10 movies are comedies (or comedy hybrids)
2. **Given** users apply year range filter "2018-2023", **When** results are generated, **Then** all recommended movies were released between 2018 and 2023
3. **Given** users set maximum duration filter "90 minutes", **When** results are generated, **Then** all movies are 90 minutes or shorter
4. **Given** users apply multiple filters (Comedy + 2020-2023 + under 120 min), **When** results are generated, **Then** all movies satisfy all three constraints simultaneously
5. **Given** users apply filters that are too restrictive (e.g., only 1950s comedies when neither user has rated any), **When** results are generated, **Then** the system shows a message "No movies match your filters. Try broadening your criteria."

---

### User Story 3 - View Recommendation Explanations (Priority: P2)

Users want to understand why each movie was recommended so they can trust the system's suggestions and learn about each other's preferences.

**Why this priority**: Critical for trust and transparency (Constitution Principle II: Explainability is Mandatory), but can be implemented as a polish step after core algorithm works. Users can still use recommendations without explanations, though trust will be lower.

**Independent Test**: Can be fully tested by clicking on any recommended movie and verifying a clear, human-readable explanation appears showing contribution factors (genre match, actor affinity, director preference, TMDB rating, disagreement penalty). Delivers value through transparency.

**Acceptance Scenarios**:

1. **Given** a movie is recommended, **When** the user views its explanation, **Then** they see the individual scores for each user (e.g., "User A: 4.2, User B: 3.8, Joint Score: 7.6")
2. **Given** a movie is ranked #1, **When** explanation is shown, **Then** it indicates which factors contributed most (e.g., "Strong genre match: +1.2, Both like Director Nolan: +0.8, High TMDB rating: +0.6")
3. **Given** a movie has high disagreement (User A: 5 stars predicted, User B: 2 stars predicted), **When** explanation is shown, **Then** it indicates the disagreement penalty was applied (e.g., "Disagreement penalty: -1.5")
4. **Given** a user views an explanation, **When** they hover over technical terms (e.g., "genre affinity"), **Then** they see a tooltip with plain-English definition
5. **Given** a movie's explanation, **When** displayed, **Then** it never shows raw algorithm weights or mathematical formulas (human-friendly only)

---

### User Story 4 - Adjust Recommendation Mode (Priority: P3)

Users want to adjust the recommendation strategy to emphasize different goals: balanced (default), rating-focused (prefer higher TMDB ratings), or preference-focused (emphasize personal taste over ratings).

**Why this priority**: Nice-to-have for power users but not essential for MVP. The default balanced mode will satisfy most users. Can be added post-MVP as a settings option.

**Independent Test**: Can be fully tested by generating recommendations in each mode and verifying that rating-focused mode boosts high-TMDB-rated movies and preference-focused mode boosts genre/actor/director matches. Delivers value for users who want more control.

**Acceptance Scenarios**:

1. **Given** users select "Rating-focused" mode, **When** recommendations are generated, **Then** movies with TMDB ratings above 8.0 are ranked higher than default mode
2. **Given** users select "Preference-focused" mode, **When** recommendations are generated, **Then** genre/actor/director affinity weights are increased relative to TMDB rating
3. **Given** users switch from "Balanced" to "Rating-focused", **When** they regenerate recommendations, **Then** the Top 10 list changes to reflect the new weighting
4. **Given** users haven't rated many movies yet (sparse data), **When** they try "Preference-focused" mode, **Then** the system shows a notice "This mode works best with at least 20 ratings. Try balanced mode for now."

---

### Edge Cases

- **Opposite tastes**: When users have completely opposite tastes (genre correlation < 0.3), system automatically increases TMDB rating weight to 0.6 and reduces preference weights proportionally, then displays notice: "Your tastes differ significantly. Consider rating more movies or exploring new genres together."
- How does the system handle users with very few ratings (cold start problem)?
- What happens if no movies meet the applied filters?
- How does the system handle TMDB API downtime during recommendation generation?
- What happens when one user has rated 500 movies and the other has rated 5?
- How does the system exclude movies both users have already rated?
- What happens if preference profiles aren't computed yet (async calculation delay)?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow User A to generate a shareable invitation link for joint recommendations, and User B to click the link to start a joint recommendation session with User A
- **FR-002**: System MUST generate a ranked Top 10 list of movies based on joint scoring algorithm
- **FR-003**: System MUST calculate individual scores for each user based on genre affinity, actor affinity, director affinity, and TMDB rating with configurable weights. Default balanced mode uses: Wg=0.25, Wa=0.25, Wd=0.25, Wr=0.25
- **FR-004**: System MUST calculate joint score as (score_A + score_B) - λ × |score_A - score_B| where λ is a disagreement penalty weight. Default balanced mode uses λ=0.5
- **FR-005**: System MUST exclude movies that either user has already rated (considered "watched")
- **FR-006**: System MUST complete recommendation generation and return Top 10 results in under 2 seconds
- **FR-007**: System MUST provide human-readable explanations for why each movie was recommended
- **FR-008**: System MUST allow users to filter recommendations by genre (single or multiple genres)
- **FR-009**: System MUST allow users to filter recommendations by release year range (e.g., 2015-2023)
- **FR-010**: System MUST allow users to filter recommendations by maximum movie duration in minutes
- **FR-011**: System MUST apply all active filters simultaneously (AND logic, not OR)
- **FR-012**: System MUST handle cases where filters are too restrictive and return zero results with helpful message
- **FR-013**: System MUST use cached TMDB data for movie metadata (title, poster, year, genres, actors, directors, rating)
- **FR-014**: System MUST use pre-computed user preference profiles (genre/actor/director affinities) to avoid recalculating on every request
- **FR-015**: System MUST support three recommendation modes: balanced (default), rating-focused, and preference-focused with different weight configurations
- **FR-016**: System MUST fetch 100 candidate movies from TMDB discover API filtered by minimum rating threshold (TMDB rating ≥ 6.0) to avoid recommending universally disliked movies
- **FR-017**: System MUST rank final recommendations by descending joint score (highest first)
- **FR-018**: System MUST display each movie's predicted individual scores for both users in the explanation
- **FR-019**: System MUST highlight which preference factors (genre, actor, director, rating) contributed most to each recommendation
- **FR-020**: System MUST handle cold start scenarios gracefully (users with fewer than 10 ratings get notice to rate more movies for better recommendations)
- **FR-021**: System MUST detect when users have opposite tastes (genre correlation < 0.3) and automatically adjust to use higher TMDB rating weight (0.6) with reduced preference weights, displaying helpful notice to users
- **FR-022**: System MUST generate unique, time-limited invitation links (24-hour expiration) that User A can share with User B to initiate joint recommendation sessions
- **FR-023**: System MUST validate invitation links and ensure both User A (link creator) and User B (link clicker) are authenticated before generating recommendations

### Security Requirements

**Security Principles Coverage**:

| Principle | Applicable? | Requirements Defined? | Notes |
|-----------|-------------|----------------------|-------|
| IV.A: Authentication & Authorization | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Must verify both users authenticated |
| IV.B: Input Validation & Sanitization | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Validate user IDs, filter values |
| IV.C: PII Handling | ☐ Yes ☑ No | ☐ Yes ☑ N/A | Recommendations not PII |
| IV.D: Secret Management | ☑ Yes ☐ No | ☑ Yes ☐ N/A | TMDB API key protection |
| IV.E: API Security | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Rate limiting on recommendations |
| IV.F: Secure Communication | ☑ Yes ☐ No | ☑ Yes ☐ N/A | HTTPS for requests |
| IV.G: Data Protection at Rest | ☐ Yes ☑ No | ☐ Yes ☑ N/A | Recommendations not stored |
| IV.H: Error Handling & Fail-Safe | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Generic errors for failures |
| IV.I: Separation of Responsibilities | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Algorithm in backend only |

**Specific Security Requirements**:

- **SR-001**: [IV.A] System MUST verify both users are authenticated before generating joint recommendations
- **SR-002**: [IV.A] System MUST ensure User A can only request recommendations with User B if both are valid, active users
- **SR-003**: [IV.B] System MUST validate user IDs are positive integers and exist in the database
- **SR-004**: [IV.B] System MUST validate filter values (year range 1900-2100, duration 1-500 minutes, genre matches TMDB genre list)
- **SR-005**: [IV.B] System MUST use parameterized queries when fetching user ratings and preference profiles
- **SR-006**: [IV.D] System MUST load TMDB API key from environment variables (never hardcoded)
- **SR-007**: [IV.E] System MUST enforce rate limiting of 20 recommendation requests per user per hour to prevent abuse and excessive TMDB API usage
- **SR-008**: [IV.F] System MUST transmit recommendation requests and results over HTTPS in production
- **SR-009**: [IV.H] System MUST return generic error messages when TMDB API fails ("Unable to generate recommendations. Please try again later.")
- **SR-010**: [IV.H] System MUST fail gracefully if preference profiles aren't computed yet (show notice to rate more movies)
- **SR-011**: [IV.I] System MUST implement recommendation algorithm logic in backend service layer (never in frontend)
- **SR-012**: [IV.I] System MUST NOT expose algorithm weights, λ penalty values, or scoring formulas to frontend (backend-only configuration)

**Security Testing Scenarios**:

- **ST-001**: Verify that unauthenticated requests to generate recommendations return 401 Unauthorized
- **ST-002**: Verify that requesting recommendations with invalid user IDs returns 400 Bad Request
- **ST-003**: Verify that submitting 21 recommendation requests in 1 hour triggers rate limiting (429 Too Many Requests)
- **ST-004**: Verify that SQL injection attempts in user ID parameters are blocked by parameterized queries
- **ST-005**: Verify that algorithm configuration (weights, λ) is not exposed in API responses

### Key Entities

- **Joint Recommendation Request**: Represents a request for joint recommendations initiated via invitation link. Key attributes: user A reference, user B reference (populated when User B clicks invitation link), invitation token (unique shareable link identifier), filter criteria (genre, year range, duration), recommendation mode (balanced/rating/preference), request timestamp, link expiration (24 hours).
- **Recommendation Result**: Represents a single recommended movie in the Top 10. Key attributes: movie reference (TMDB ID), joint score, individual score A, individual score B, rank position (1-10), explanation components (genre match score, actor match score, director match score, TMDB rating contribution, disagreement penalty).
- **User Preference Profile**: Pre-computed statistics from user ratings (dependency on 002-movie-rating). Key attributes: user reference, genre affinities (map of genre_id to affinity score 0-1), actor affinities, director affinities, average user rating, total movies rated, last updated timestamp.
- **Recommendation Mode Configuration**: Defines weight configurations for different modes stored in configuration file (e.g., config.json or environment variables). Key attributes: mode name (balanced/rating/preference), genre_weight (Wg), actor_weight (Wa), director_weight (Wd), rating_weight (Wr), disagreement_penalty (λ). Default balanced mode: Wg=0.25, Wa=0.25, Wd=0.25, Wr=0.25, λ=0.5. Loaded at application startup.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Two users can generate joint recommendations in under 2 seconds from the request moment (real-time performance requirement)
- **SC-002**: 95% of recommendation requests complete successfully without errors
- **SC-003**: System generates valid Top 10 recommendations even when users have only 10 ratings each (handles sparse data)
- **SC-004**: Recommendation explanations are understandable to non-technical users (validated through user testing - 90% comprehension rate)
- **SC-005**: When users apply filters, 100% of recommended movies satisfy all filter constraints (no filter violations)
- **SC-006**: System excludes 100% of movies both users have already rated (no duplicate recommendations for watched movies)
- **SC-007**: Joint recommendations show measurable diversity - Top 10 includes movies from at least 3 different genres
- **SC-008**: When users have opposing tastes (correlation < 0.3), system still generates 10 valid recommendations with acceptable compromise (joint score > 5.0)
- **SC-009**: Switching between recommendation modes (balanced/rating/preference) produces observably different Top 10 lists (at least 50% different movies)
- **SC-010**: Cold start users (fewer than 10 ratings) receive helpful guidance message within 1 second

## Assumptions *(mandatory)*

- Users have already rated movies using Feature 002-movie-rating before requesting recommendations
- User preference profiles (genre/actor/director affinities) are pre-computed asynchronously and available when recommendations are requested
- TMDB API is available and returns movie metadata reliably (fallback to cached data per 002-movie-rating clarifications)
- Users understand that recommendations improve as they rate more movies (cold start limitation)
- The system will initially support only 2-user joint recommendations (not 3+ users, per Constitution MVP scope)
- Movies in TMDB database have sufficient metadata (genres, cast, crew) for scoring algorithm
- Users requesting recommendations together have some minimal taste overlap (system cannot create recommendations from nothing if users have zero common interests)
- Recommendation algorithm weights (Wg, Wa, Wd, Wr, λ) are configurable via configuration file (config.json or environment variables), loaded at application startup, and require app restart to change
- Users will primarily request recommendations from web browsers (desktop or mobile)
- Recommendations are generated on-demand (not pre-computed or cached between requests)

## Dependencies *(mandatory)*

- **Feature 001-user-auth**: User authentication system provides user sessions and validates both users are authenticated
- **Feature 002-movie-rating**: User ratings are the primary input data for preference profiles and for excluding watched movies
- **User preference profile calculation**: Asynchronous process that computes genre/actor/director affinities from user ratings (separate background job, not part of this feature)
- **TMDB API**: Discover API for candidate movies, movie details for metadata (genres, cast, crew, ratings)
- **Database schema**: Tables for user_genre_stats, user_actor_stats, user_director_stats (preference profiles), movies (cached metadata), user_movie (ratings to exclude)
- **Caching layer**: Movie metadata cached per Feature 002-movie-rating (30-day cache) to avoid repeated TMDB calls

## Out of Scope *(mandatory)*

- Recommendations for more than 2 users (groups of 3+)
- Machine learning or neural network-based recommendation algorithms (using explicit weighted scoring only)
- Collaborative filtering based on similar users' ratings (only using each user's own preference profile)
- Real-time updates when a user adds new ratings (recommendations use last computed preference profile)
- Saving/bookmarking recommendation results for later viewing
- Sharing recommendation results with other users or on social media
- Recommendation history (tracking past recommendation requests)
- A/B testing different algorithm configurations
- Personalized weight tuning per user (all users use same balanced/rating/preference mode weights)
- Integration with streaming services to check movie availability (Netflix, Disney+, etc.)
- Recommendation explanations in languages other than English
- Accessibility features for explanations (screen reader optimization deferred to post-MVP)
- Detailed analytics on recommendation quality (click-through rates, user feedback)
- Content-based filtering using movie plot summaries or keywords
