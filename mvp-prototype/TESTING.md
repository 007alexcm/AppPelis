# AppPelis - Testing & Verification Guide

## Test Environment Setup

Before running tests, ensure:
1. Backend running on http://localhost:5001
2. Frontend running on http://localhost:3000
3. PostgreSQL/SQLite with seed data
4. Redis running (if using caching)

```bash
# Terminal 1: Backend
cd mvp-prototype/backend
npm start

# Terminal 2: Frontend
cd mvp-prototype/frontend
npm run dev
```

---

## Phase 3: User Story 1 - Core Recommendations (T047)

### Manual Acceptance Test: Full Workflow

**Setup**:
- Test Users: alice (ID: 1), bob (ID: 2)
- Pre-condition: Both users have rated movies (alice: 15+, bob: 12+)

**Test Steps**:

1. ✓ **Login as Alice**
   - Navigate to http://localhost:3000
   - Username: `alice`
   - Password: `alice123`
   - Verify: Logged in successfully, header shows "🚪 Logout"

2. ✓ **Create Invitation**
   - Click "Generate Invitation Link" button
   - Verify: Link appears in format `http://localhost:3000/?token=<UUID>`
   - Click "Copy Link" button
   - Verify: Toast notification "Link copied!"

3. ✓ **Accept Invitation as Bob**
   - Logout from alice account
   - Click "Copy Link" and navigate to URL OR paste in new browser
   - Login as bob (ID: 2) when prompted
   - Verify: "Bob invited you!" message with alice's username shown

4. ✓ **Generate Recommendations**
   - Click "Let's Find Movies Together"
   - Input User B ID: `2`
   - Select optional filter: Genre = "Action"
   - Click "Get Recommendations"
   - Wait for API response (should complete in < 2 seconds)
   - Verify: Top 10 movies displayed

5. ✓ **Verify Recommendation Display**
   - Check each movie card contains:
     - Rank (#1, #2, etc.)
     - Movie poster (emoji)
     - Title
     - Genre, Year, Duration, TMDB Rating
     - Alice score (X/5)
     - Bob score (Y/5)
     - Joint score (Z/5)
     - Explanation (human-readable)
   - Verify: All movies are Action genre (filtered correctly)

6. ✓ **Verify Watched Movies Excluded**
   - Note: If alice and bob both rated a movie, it should NOT appear in Top 10
   - Verify: No duplicate ratings shown

7. ✓ **Test Edge Case: Opposite Tastes**
   - Use alice (drama/romance lover) and charles (action/horror lover) if available
   - If correlation < 0.3, verify: Warning notice displayed:
     "Your preferences differ here, but movie is still good match overall"

**Expected Results**:
- ✅ Recommendations generated in < 2 seconds
- ✅ Top 10 shown with accurate scores
- ✅ Already-watched movies excluded
- ✅ Explanations are clear (no math formulas)
- ✅ Mobile layout responsive (single column on phone)

---

## Phase 4: User Story 2 - Filters (T056)

### Manual Test: Filter Functionality

**Test Steps**:

1. ✓ **Generate Recommendations First**
   - Complete Phase 3 test to get initial Top 10

2. ✓ **Apply Single Filter: Genre**
   - Click "🎬 Filters" (accordion)
   - Select "Action" genre
   - Click "✓ Apply Filters"
   - Verify: All results are Action movies
   - Verify: Different movies may appear than unfiltered

3. ✓ **Apply Year Range Filter**
   - Click "🎬 Filters"
   - Set Min Year: `2015`
   - Set Max Year: `2023`
   - Click "✓ Apply Filters"
   - Verify: All results released between 2015-2023

4. ✓ **Apply Duration Filter**
   - Click "🎬 Filters"
   - Set Max Duration: `120` (minutes)
   - Click "✓ Apply Filters"
   - Verify: All results ≤ 120 minutes

5. ✓ **Apply Multiple Filters (AND Logic)**
   - Set: Genre = "Action" + Year 2020-2023 + Duration ≤ 130min
   - Click "✓ Apply Filters"
   - Verify: All results match ALL three conditions

6. ✓ **Test Overly Restrictive Filters**
   - Set: Genre = "Documentary" + Year 1900 + Duration ≤ 60min
   - Click "✓ Apply Filters"
   - Verify: Helpful message "No recommendations found with these filters"

7. ✓ **Clear Filters**
   - Click "✓ Clear" button
   - Verify: All filters reset
   - Verify: Recommendations regenerated without filters

**Expected Results**:
- ✅ All filters apply correctly (AND logic)
- ✅ No movies violate filter constraints
- ✅ Clear button resets all filters
- ✅ Helpful message for no results
- ✅ Performance good (< 500ms for filter application)

---

## Phase 5: User Story 3 - Explanations (T061)

### Manual Test: Explanation Clarity

**Test Steps**:

1. ✓ **Generate Recommendations**
   - Complete initial recommendation generation

2. ✓ **Expand First Movie Explanation**
   - Click "Why?" button on first recommendation
   - Verify: Explanation accordion expands below card
   - Verify smooth animation (0.2s transition)

3. ✓ **Verify Explanation Content**
   - Check explanation includes:
     - ✓ Both users' individual scores (readable 1-5 scale)
     - ✓ Example: "Alice: 4.2★, Bob: 3.8★"
     - ✓ Top 3-4 contributing factors (genre, actor, director, rating)
     - ✓ Human-readable language (NO formulas or weights)
     - ✓ Example: "Both of you love Action" not "genreAffinityA=0.8"

4. ✓ **Check for Disagreement Penalty Notice**
   - View explanations for movies with high disagreement
   - If one user rates 4.5 and other 2.0:
     - Verify notice: "Your preferences differ here, but movie is still good match overall"

5. ✓ **Test on Multiple Movies**
   - View explanations for #1, #5, #10 recommendations
   - Verify: Variety in explanations (different factors emphasized)
   - Verify: All explanations clear and understandable to non-technical users

**Expected Results**:
- ✅ Explanations are clear and human-readable
- ✅ Both users' scores visible
- ✅ No math formulas or weights exposed
- ✅ Smooth animation on expand/collapse
- ✅ Disagreement notices shown when applicable

---

## Phase 6: User Story 4 - Modes (T070)

### Manual Test: Recommendation Mode Switching

**Test Steps**:

1. ✓ **Initial Recommendations (Balanced Mode)**
   - Generate recommendations (default balanced mode)
   - Note the Top 10 list order
   - Record movie IDs or titles

2. ✓ **Switch to Rating-Focused Mode**
   - Click "Recommendation Mode" selector
   - Select "⭐ Rating-Focused"
   - Verify: Recommendations regenerated
   - Verify: Different ranking than Balanced (at least 50% different movies)
   - Verify: Movies with higher IMDb ratings prioritized

3. ✓ **Switch to Preference-Focused Mode**
   - Select "👤 Preference-Focused"
   - Verify: Recommendations regenerated again
   - Verify: Different from both previous modes
   - Verify: Emphasizes users' personal taste over ratings

4. ✓ **Test Cold Start Notice (Preference-Focused)**
   - If either user has < 20 ratings:
     - Select Preference-Focused mode
     - Verify: Yellow banner notice appears:
       "This mode works best with at least 20 ratings. Try balanced mode for now."
     - Verify: Can dismiss notice with X button

5. ✓ **Mode Descriptions**
   - Hover over each mode or read description
   - Verify: Clear explanations of each mode's strategy
   - Verify: Helps users choose appropriate mode

**Expected Results**:
- ✅ Switching modes regenerates recommendations
- ✅ Top 10 lists differ significantly between modes (≥50% different)
- ✅ Cold start notice shown when needed
- ✅ Mode descriptions clear and helpful
- ✅ Performance acceptable for mode switching (< 2s each)

---

## Performance Validation (T073-T074)

### Test: Recommendation Generation < 2 Seconds

**Test Steps**:

1. Open DevTools → Network tab
2. Generate recommendations for 100-candidate pool
3. Measure total time from request to response
4. Verify:
   - Total: < 2000ms
   - API call: < 800ms
   - Database query: < 150ms
   - Scoring algorithm: < 100ms

**Expected Results**:
- ✅ All operations complete in budget

### Test: Mobile UI Responsiveness

**Test on Actual Mobile Device** (or DevTools emulation):

1. ✓ Swipe through 10 recommendations
   - Verify: Smooth animation (60 fps)
   - No jank or stuttering

2. ✓ Expand explanation accordion
   - Verify: Smooth transition (< 200ms)

3. ✓ Apply filters
   - Verify: Results update in < 500ms (debounced)

4. ✓ Touch targets
   - Verify: All buttons ≥ 44px (comfortable to tap)
   - Verify: No accidental double-taps needed

**Expected Results**:
- ✅ Mobile experience smooth and responsive
- ✅ Touch targets adequate
- ✅ Performance acceptable on slower networks

---

## Security Validation (T075-T076)

### Security Checklist

- [ ] IV.A Authentication: JWT validation on protected endpoints
  ```bash
  curl -X POST http://localhost:5001/api/v1/recommendations/generate
  # Should return 401 Unauthorized without token
  ```

- [ ] IV.B Input Validation: SQL injection attempt blocked
  ```bash
  curl -X POST http://localhost:5001/api/v1/auth/login \
    -d '{"username": "admin'; DROP TABLE users; --"}'
  # Should return validation error (not SQL error)
  ```

- [ ] IV.C PII Handling: No emails in error messages
  ```bash
  # Login with wrong password
  # Error message should be generic: "Invalid credentials" not "Email not found"
  ```

- [ ] IV.D Secrets: No API keys in frontend
  - Check Network tab - verify TMDB key not exposed
  - Check localStorage - verify no JWT stored in plain text

- [ ] IV.E Rate Limiting: 429 response after 20 recommendations
  ```bash
  # Make 21 recommendation requests in 1 hour
  # 21st should return 429 Too Many Requests
  ```

- [ ] IV.F Secure Communication: HTTPS enforced in production
  - Check cookies have Secure and HttpOnly flags (in production)

**Expected Results**:
- ✅ All security checks pass

---

## End-to-End Integration Test (T083)

### Complete Feature Test: All 4 User Stories Together

**Setup**:
- Alice rates 20 movies (balanced: drama, action, comedy)
- Bob rates 15 movies (different: sci-fi, horror, thriller)
- Clear cache/session if needed

**Test Scenario**:

1. ✓ **US1: Generate Recommendations**
   - Alice creates invitation → Bob accepts
   - Generate recommendations in Balanced mode
   - Verify: Top 10 shown

2. ✓ **US2: Apply Filters**
   - Filter: Action + 2015-2023 + < 120min
   - Verify: All results match criteria

3. ✓ **US3: View Explanations**
   - Expand explanation for #1, #5, #10
   - Verify: Clear, human-readable explanations

4. ✓ **US4: Switch Modes**
   - Switch Rating-Focused → Verify different Top 10
   - Switch Preference-Focused → Verify different again
   - Note: At least 50% of movies should be different

5. ✓ **Performance Check**
   - All operations < 2s
   - Mobile responsiveness verified

6. ✓ **Security Check**
   - No PII exposed
   - Error messages generic
   - Rate limiting working

**Expected Results**:
- ✅ Full feature flow works seamlessly
- ✅ All 4 user stories functional
- ✅ Performance targets met
- ✅ Security policies enforced
- ✅ Mobile-friendly throughout

---

## Regression Testing

After each change, verify:

- [ ] Login still works (auth not broken)
- [ ] Recommendations still generate (algorithm not broken)
- [ ] Filters still apply correctly
- [ ] Mobile UI still responsive
- [ ] Performance still good

---

## Test Data

**Test Users**:
- alice / alice123
- bob / bob123
- charles / charles123 (optional, for opposite tastes test)

**Test Movie Counts**:
- alice: 15-20 rated movies
- bob: 12-15 rated movies
- Variety across genres (action, drama, comedy, sci-fi, horror)

---

## Passing Criteria

**MVP Is Ready When**:
- ✅ T047: US1 acceptance test passes
- ✅ T056: US2 filter test passes
- ✅ T061: US3 explanation test passes
- ✅ T070: US4 mode test passes
- ✅ T073: Performance test passes (< 2s)
- ✅ T076: Security test passes
- ✅ T083: Integration test passes

**All Tests Passing** → **MVP Ready for Deployment**

---

## Known Limitations

- Year/Duration filters may not be 100% accurate in first iteration (deferred to v1.1)
- Accessibility features deferred (no ARIA labels yet)
- Advanced explanation details (weight breakdowns) deferred
- Mobile native share sheet may vary by browser

---

## Next Steps After MVP

- [ ] Automated unit tests (Jest)
- [ ] E2E tests (Playwright, Cypress)
- [ ] Performance profiling (Lighthouse)
- [ ] Accessibility audit (axe DevTools)
- [ ] Load testing (k6, Artillery)
