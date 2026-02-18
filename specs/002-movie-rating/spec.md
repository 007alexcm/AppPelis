# Feature Specification: Movie Rating System

**Feature Branch**: `002-movie-rating`
**Created**: 2026-02-18
**Status**: Draft
**Input**: User description: "Sistema de valoración de películas - Permitir a usuarios calificar películas con 1-5 estrellas"

## Clarifications

### Session 2026-02-18

- Q: How should the system handle rating attempts when the user has no internet connection? → A: Queue and retry - Save rating locally, show pending indicator, auto-sync when online
- Q: How should the system handle TMDB API failures (timeout, 5xx errors, rate limits)? → A: Allow with cached/partial data - Accept rating even if TMDB fetch fails, use cached movie data if available, fetch details async in background
- Q: How long should cached movie information be kept before refreshing from TMDB? → A: 30 days - Monthly refresh, good for relatively static movie metadata
- Q: When a user rates the same movie from two devices simultaneously, which rating should win? → A: Last-write-wins - Most recent rating (by server timestamp) overwrites previous, no conflict error shown
- Q: What rating system events should be logged for operational monitoring and troubleshooting? → A: Operational essentials - Log errors + rating creation/update/delete success events (with timestamps, no rating values), API response times, cache hit/miss rates

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Rate a Movie (Priority: P1)

A logged-in user watches a movie and wants to record their opinion by assigning it a star rating (1-5 stars). They search for or browse to the movie, then select their rating, which is immediately saved to their profile.

**Why this priority**: This is the core functionality of the feature and the foundation for the entire recommendation system. Without user ratings, there's no data to generate preference profiles or joint recommendations. This is the primary data input mechanism for AppPelis.

**Independent Test**: Can be fully tested by logging in, finding a movie, clicking on a star rating (1-5), and verifying the rating is saved and displayed back to the user. Delivers immediate value by allowing users to build their movie history.

**Acceptance Scenarios**:

1. **Given** a logged-in user is viewing a movie they haven't rated, **When** they click on 4 stars, **Then** the movie is marked with 4 stars and the rating is saved to their profile
2. **Given** a logged-in user is viewing a movie they haven't rated, **When** they click on 1 star, **Then** the movie is marked with 1 star (lowest rating)
3. **Given** a logged-in user is viewing a movie they haven't rated, **When** they click on 5 stars, **Then** the movie is marked with 5 stars (highest rating)
4. **Given** a logged-in user rates a movie, **When** they refresh the page or return later, **Then** their rating is still displayed
5. **Given** a user is not logged in, **When** they try to rate a movie, **Then** they are prompted to log in first

---

### User Story 2 - View My Ratings (Priority: P2)

A logged-in user wants to see a list of all movies they have rated, along with their ratings, to review their movie history and preferences.

**Why this priority**: Important for user engagement and profile management, but not critical for MVP. Users can rate movies without needing to view their full rating history first. This enhances the user experience but doesn't block the core recommendation functionality.

**Independent Test**: Can be fully tested by logging in, navigating to "My Ratings" page, and verifying all previously rated movies appear with their star ratings. Delivers value by helping users remember what they've watched and how they felt about it.

**Acceptance Scenarios**:

1. **Given** a logged-in user has rated 10 movies, **When** they visit their "My Ratings" page, **Then** they see all 10 movies listed with their respective star ratings
2. **Given** a logged-in user has no ratings yet, **When** they visit their "My Ratings" page, **Then** they see a message encouraging them to start rating movies
3. **Given** a logged-in user is viewing their ratings list, **When** they click on a movie, **Then** they navigate to that movie's detail page
4. **Given** a logged-in user has rated 50 movies, **When** they view their ratings page, **Then** the list is paginated or scrollable for easy browsing

---

### User Story 3 - Update a Rating (Priority: P3)

A logged-in user wants to change a rating they previously gave to a movie, either because they rewatched it and changed their mind, or they initially rated it incorrectly.

**Why this priority**: Nice-to-have for user flexibility, but less critical than initial rating functionality. Users can work around this by being careful with their initial rating. Can be added after core rating functionality is stable.

**Independent Test**: Can be fully tested by rating a movie, then clicking on a different star rating and verifying the new rating replaces the old one. Delivers value by allowing users to keep their preferences accurate over time.

**Acceptance Scenarios**:

1. **Given** a logged-in user has rated a movie 3 stars, **When** they click on 5 stars for the same movie, **Then** their rating changes from 3 to 5 stars
2. **Given** a logged-in user updates a rating, **When** they refresh the page, **Then** the updated rating is displayed (not the original)
3. **Given** a logged-in user changes a rating from 4 stars to 2 stars, **When** they view their ratings list, **Then** the movie shows 2 stars

---

### User Story 4 - Remove a Rating (Priority: P3)

A logged-in user wants to completely remove a rating from a movie, treating it as if they never rated it at all.

**Why this priority**: Optional feature for user flexibility. Most users won't need to remove ratings, just update them. Can be deferred to post-MVP if time is limited.

**Independent Test**: Can be fully tested by rating a movie, then clicking a "Remove rating" or "Clear rating" option, and verifying the movie no longer shows any user rating. Delivers value for users who want to clean up their profile.

**Acceptance Scenarios**:

1. **Given** a logged-in user has rated a movie 4 stars, **When** they click "Remove rating" or an "X" icon next to their rating, **Then** the rating is deleted and the movie shows as unrated
2. **Given** a logged-in user removes a rating, **When** they view their "My Ratings" page, **Then** the movie no longer appears in the list
3. **Given** a logged-in user removes a rating, **When** they view the movie detail page again, **Then** it shows no rating (as if they never rated it)

---

### Edge Cases

- **Offline rating**: When a user tries to rate while offline, the system queues the rating locally, displays a pending indicator, and automatically syncs when connection is restored
- **TMDB API failure**: System accepts rating even if TMDB fetch fails, uses cached movie data if available, and fetches missing details asynchronously in background without blocking the user
- **Concurrent ratings from multiple devices**: System uses last-write-wins strategy based on server timestamp - most recent rating overwrites any previous rating without showing conflict errors to the user
- What happens if a user rapidly clicks multiple star ratings in quick succession (race condition)?
- How does the system handle displaying thousands of ratings in the "My Ratings" page (performance)?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow authenticated users to assign a star rating (1, 2, 3, 4, or 5 stars) to any movie
- **FR-002**: System MUST save user ratings with a timestamp indicating when the rating was created
- **FR-003**: System MUST associate each rating with the specific user who created it and the specific movie being rated
- **FR-004**: System MUST display the user's existing rating (if any) when they view a movie they have previously rated
- **FR-005**: System MUST allow users to view a list of all movies they have rated, sorted by most recently rated first
- **FR-006**: System MUST allow users to update/change a rating they previously assigned to a movie
- **FR-007**: System MUST allow users to remove/delete a rating entirely, treating the movie as unrated
- **FR-008**: System MUST prevent unauthenticated users from submitting ratings (require login first)
- **FR-009**: System MUST validate that ratings are within the 1-5 range (reject 0, 6, negative numbers, non-integers)
- **FR-010**: System MUST fetch movie information (title, poster, year, genres) from TMDB API to display alongside ratings
- **FR-011**: System MUST cache movie information locally to avoid repeated TMDB API calls for the same movie, and MUST allow rating submission even when TMDB API is unavailable by using cached data or accepting ratings with minimal movie information. Cached movie data MUST be refreshed from TMDB after 30 days to ensure metadata remains reasonably current
- **FR-012**: System MUST update the user's preference profile (genre, actor, director affinities) automatically when ratings are added, updated, or removed
- **FR-013**: System MUST display visual feedback (e.g., filled vs empty stars) to indicate the user's current rating
- **FR-014**: System MUST handle rating updates idempotently (submitting the same rating twice has the same effect as submitting once), and MUST use last-write-wins strategy for concurrent ratings from multiple devices based on server timestamp
- **FR-015**: System MUST display the number of movies a user has rated on their profile or ratings page
- **FR-016**: System MUST support pagination or infinite scroll for users with more than 20 rated movies
- **FR-017**: System MUST prevent users from rating a movie they haven't explicitly selected (no accidental ratings)
- **FR-018**: System MUST record both the original rating date and the last modified date for each rating
- **FR-019**: System MUST queue ratings locally when offline, display a pending sync indicator to the user, and automatically sync queued ratings when internet connection is restored
- **FR-020**: System MUST log operational events including rating creation/update/delete success (with timestamps, without rating values), validation errors, TMDB API failures, API response times, and cache hit/miss rates for monitoring and troubleshooting

### Security Requirements

**Security Principles Coverage**:

| Principle | Applicable? | Requirements Defined? | Notes |
|-----------|-------------|----------------------|-------|
| IV.A: Authentication & Authorization | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Must verify user owns their ratings |
| IV.B: Input Validation & Sanitization | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Validate rating values 1-5 |
| IV.C: PII Handling | ☐ Yes ☑ No | ☐ Yes ☑ N/A | Ratings are not PII |
| IV.D: Secret Management | ☑ Yes ☐ No | ☑ Yes ☐ N/A | TMDB API key protection |
| IV.E: API Security | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Rate limiting on rating endpoints |
| IV.F: Secure Communication | ☑ Yes ☐ No | ☑ Yes ☐ N/A | HTTPS for rating submissions |
| IV.G: Data Protection at Rest | ☐ Yes ☑ No | ☐ Yes ☑ N/A | Ratings are not sensitive data |
| IV.H: Error Handling & Fail-Safe | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Generic errors for API failures |
| IV.I: Separation of Responsibilities | ☑ Yes ☐ No | ☑ Yes ☐ N/A | Rating logic in backend only |

**Specific Security Requirements**:

- **SR-001**: [IV.A] System MUST verify authenticated user session before accepting any rating submission
- **SR-002**: [IV.A] System MUST ensure users can only create, update, or delete ratings associated with their own user ID (no rating on behalf of other users)
- **SR-003**: [IV.B] System MUST validate rating values are integers between 1 and 5 (inclusive) on the server side
- **SR-004**: [IV.B] System MUST use parameterized queries when storing or retrieving ratings from the database
- **SR-005**: [IV.B] System MUST validate that movie_id exists and is a valid positive integer before accepting a rating
- **SR-006**: [IV.D] System MUST load TMDB API key from environment variables (never hardcoded in frontend or backend code)
- **SR-007**: [IV.E] System MUST enforce rate limiting of 100 rating submissions per user per 15 minutes to prevent abuse
- **SR-008**: [IV.E] System MUST implement API rate limiting of 20 requests per minute per user for the "view ratings" endpoint
- **SR-009**: [IV.F] System MUST transmit rating data over HTTPS in production (secure cookies for session authentication)
- **SR-010**: [IV.H] System MUST return generic error messages to users when TMDB API calls fail ("Unable to fetch movie information"), but MUST NOT block rating submission - system should use cached data or accept ratings with minimal movie info and fetch details asynchronously
- **SR-011**: [IV.H] System MUST fail securely (deny rating submission) if database connection fails during save operation
- **SR-012**: [IV.I] System MUST implement rating validation and storage logic in backend service layer (not in frontend)

**Security Testing Scenarios**:

- **ST-001**: Verify that unauthenticated requests to rate a movie return 401 Unauthorized
- **ST-002**: Verify that attempting to rate with value 0, 6, or "abc" returns 400 Bad Request
- **ST-003**: Verify that user A cannot update or delete ratings created by user B (authorization check)
- **ST-004**: Verify that SQL injection attempts in movie_id parameter are blocked by parameterized queries
- **ST-005**: Verify that submitting 101 ratings in 15 minutes triggers rate limiting (429 Too Many Requests)

### Key Entities

- **Movie Rating**: Represents a user's star rating for a specific movie. Key attributes: user reference, movie reference (TMDB ID), rating value (1-5), created timestamp, updated timestamp.
- **Movie**: Represents a movie from TMDB with cached information. Key attributes: TMDB movie ID, title, release year, poster image URL, genres, actors, directors, cache timestamp. Cached locally to minimize TMDB API calls, with 30-day cache expiration policy.
- **User Preference Profile**: Aggregated statistics derived from user ratings. Key attributes: user reference, genre affinities (calculated from rated movie genres), actor affinities, director affinities, average rating. Updated automatically when ratings change.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can rate a movie in under 5 seconds from the movie detail page (single click on star rating)
- **SC-002**: 95% of rating submissions complete successfully within 2 seconds
- **SC-003**: System supports users with up to 1000 rated movies without performance degradation on the "My Ratings" page
- **SC-004**: Users can update or remove a rating as quickly as creating a new one (same 5-second target)
- **SC-005**: Rating data is persistent and survives browser sessions (users see their ratings when they log back in)
- **SC-006**: 90% of users successfully rate their first movie within their first session (low friction for MVP adoption)
- **SC-007**: Zero data loss of user ratings during normal operation (ratings are never accidentally deleted)
- **SC-008**: Movie information is displayed within 1 second of rating submission (either from cache or TMDB API)

## Assumptions *(mandatory)*

- Users will be authenticated via the user authentication system (Feature 1-user-auth) before accessing rating functionality
- Movie information will be fetched from TMDB API, which is assumed to be available and reliable
- Users understand the 5-star rating scale (1 = disliked, 5 = loved) without additional instruction
- Users rate movies they have watched (system does not verify viewing history)
- Ratings are subjective and there are no "incorrect" ratings (no validation beyond 1-5 range)
- Movie IDs from TMDB are stable and won't change over time
- Users will primarily rate movies from desktop or mobile web browsers (not native mobile apps initially)
- Users won't need to rate hundreds of movies per day (rate limiting of 100/15min is sufficient)
- The preference profile generation algorithm (which uses ratings) is out of scope for this feature and will be handled separately

## Dependencies *(mandatory)*

- **Feature 1-user-auth**: User authentication system must be implemented first to provide user sessions and authentication
- **TMDB API access**: API key configured and TMDB integration working (fetch movie details by movie ID)
- **Database schema**: Tables for user_movie (ratings), movies (cached movie data), and user_genre_stats/user_actor_stats/user_director_stats must exist
- **Movie search/browse feature**: Users need a way to discover and navigate to movie pages before rating (could be simple search or browse by genre)

## Out of Scope *(mandatory)*

- Displaying TMDB's community average rating or vote count (only user's personal rating)
- Social features (seeing friends' ratings, comparing ratings with others)
- Rating movies in bulk (batch rating interface)
- Importing ratings from other services (Letterboxd, IMDb, etc.)
- Rating versioning or history (tracking all past ratings for a movie, not just the current one)
- Half-star ratings (0.5, 1.5, 2.5, etc.) - only whole numbers 1-5
- Textual reviews or comments alongside ratings (just star rating)
- Rating TV shows, episodes, or other content types (movies only)
- Recommendation algorithm itself (that's a separate feature)
- Movie watchlist or "want to watch" functionality (separate from rating)
- Exporting ratings to CSV or external services
- Rating statistics or analytics dashboard (e.g., "You've rated 20% action movies")
- Genre/actor/director affinity calculation details (that's handled by preference profile feature)
