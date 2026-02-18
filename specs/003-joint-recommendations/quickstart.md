# Quick Start: Joint Movie Recommendations (Feature 003)

**Feature**: 003-joint-recommendations
**Time to Setup**: ~15 minutes (with Docker) | ~30 minutes (manual)
**Prerequisites**: Node.js 18+, PostgreSQL 14+, Redis 7+, Git

---

## Overview

This guide sets up local development environment for Feature 003 (Joint Movie Recommendations). Includes backend API (Express), frontend UI (React), PostgreSQL database, and Redis cache.

---

## Option 1: Docker Compose (Recommended - 15 minutes)

### Prerequisites
- Docker Desktop (Windows/Mac) or Docker Engine + Docker Compose (Linux)
- Git

### Setup

1. **Clone repository**
   ```bash
   cd /c/Users/Admin/AppPelis
   git checkout 003-joint-recommendations
   ```

2. **Create environment file**
   ```bash
   cp .env.example .env.local
   ```

   **Edit `.env.local`**:
   ```env
   # Backend
   NODE_ENV=development
   PORT=5000
   DATABASE_URL=postgresql://apppelis:password@db:5432/apppelis_dev
   REDIS_URL=redis://redis:6379/0
   JWT_SECRET=your-secret-key-min-32-chars-long-abcdef123456
   TMDB_API_KEY=your_tmdb_api_key_here

   # Frontend
   REACT_APP_API_URL=http://localhost:5000/api/v1
   REACT_APP_FRONTEND_URL=http://localhost:3000
   ```

   **Get TMDB API Key**:
   - Sign up at https://www.themoviedb.org/settings/api
   - Copy API key into `.env.local`

3. **Start services**
   ```bash
   docker-compose up -d
   ```

   **Wait for services** (~30 seconds):
   - PostgreSQL: localhost:5432
   - Redis: localhost:6379
   - Backend: http://localhost:5000
   - Frontend: http://localhost:3000

4. **Initialize database**
   ```bash
   docker-compose exec backend npm run migrate:up
   ```

5. **Seed test data** (optional)
   ```bash
   docker-compose exec backend npm run seed:test-users
   ```

6. **Open browser**
   - Frontend: http://localhost:3000
   - API docs: http://localhost:5000/api/v1/docs (Swagger)

### Common Commands

```bash
# View logs
docker-compose logs -f backend    # Backend logs
docker-compose logs -f frontend   # Frontend logs

# Run migrations
docker-compose exec backend npm run migrate:down  # Rollback
docker-compose exec backend npm run migrate:up    # Apply pending

# Access database
docker-compose exec db psql -U apppelis -d apppelis_dev

# Access Redis
docker-compose exec redis redis-cli

# Stop all services
docker-compose down

# Full clean restart
docker-compose down -v && docker-compose up -d
```

---

## Option 2: Manual Setup (30 minutes)

### Prerequisites
- Node.js 18+ ([download](https://nodejs.org/))
- PostgreSQL 14+ ([download](https://www.postgresql.org/download/))
- Redis 7+ ([download](https://redis.io/download))
- Git

### 1. Clone Repository

```bash
cd /c/Users/Admin/AppPelis
git checkout 003-joint-recommendations
```

### 2. Backend Setup

```bash
# Install dependencies
cd backend
npm install

# Create .env file
cp .env.example .env

# Edit .env with local values
# DATABASE_URL=postgresql://localhost:5432/apppelis_dev
# REDIS_URL=redis://localhost:6379/0
# JWT_SECRET=your-secret-key...
# TMDB_API_KEY=your_api_key...

# Run migrations
npm run migrate:up

# Start backend server (port 5000)
npm run dev
```

**Backend running?** Check: http://localhost:5000/api/v1/health → `{"status": "ok"}`

### 3. Frontend Setup

```bash
# In new terminal
cd frontend
npm install

# Create .env file
cp .env.example .env

# Edit .env with local values
# REACT_APP_API_URL=http://localhost:5000/api/v1

# Start frontend dev server (port 3000)
npm run dev
```

**Frontend running?** Check: http://localhost:3000 → AppPelis homepage

### 4. Database & Redis

**PostgreSQL** (if not running):
```bash
# macOS (Homebrew)
brew services start postgresql@14

# Windows (Services) or Docker
docker run -d \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=apppelis_dev \
  -p 5432:5432 \
  postgres:14
```

**Redis** (if not running):
```bash
# macOS (Homebrew)
brew services start redis

# Windows or Docker
docker run -d -p 6379:6379 redis:7
```

---

## Testing Workflows

### Workflow 1: Create Invitation & Generate Recommendations

1. **Start both services** (backend + frontend)

2. **Frontend: Create account**
   - Navigate to http://localhost:3000/register
   - Sign up as "alice" (email: alice@example.com, password: password123)
   - Confirm registration

3. **Frontend: Rate movies**
   - Navigate to http://localhost:3000/ratings
   - Click "Add movie"
   - Search "Avengers" or "Fight Club"
   - Rate 10+ movies with 1-5 stars (mix of ratings)
   - Return to ratings page → Verify ratings display

4. **Frontend: Create invitation**
   - Navigate to http://localhost:3000/recommendations
   - Click "Generate Recommendations" → "Create Invitation Link"
   - Copy link (e.g., http://localhost:3000/join/abc-123-uuid)

5. **Frontend: New incognito window**
   - Open new incognito/private window
   - Navigate to http://localhost:3000/register
   - Sign up as "bob" (email: bob@example.com, password: password123)
   - Rate 10+ movies (different preferences than alice)

6. **Frontend: Accept invitation**
   - Paste invitation link in incognito window
   - Click "Generate Recommendations" button
   - Wait <2 seconds for results
   - Verify Top 10 movies display with explanations

7. **Frontend: Verify UI**
   - Tap "Why?" on first recommendation → Explanation accordion expands
   - Swipe up/down through recommendations (mobile)
   - Apply filters (genre, year) → Recommendations update
   - Change mode (balanced → rating-focused) → Results change

### Workflow 2: Test API Directly

```bash
# 1. Create invitation (User A)
curl -X POST http://localhost:5000/api/v1/invitations \
  -H "Authorization: Bearer $JWT_TOKEN_ALICE" \
  -H "Content-Type: application/json"

# Expected response:
# {
#   "invitation": {
#     "token": "550e8400-e29b-41d4-a716-446655440000",
#     "url": "http://localhost:3000/join/550e8400-e29b-41d4-a716-446655440000",
#     "expiresAt": "2026-02-19T14:32:00Z"
#   }
# }

# 2. Validate token (User B)
curl -X GET http://localhost:5000/api/v1/invitations/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer $JWT_TOKEN_BOB"

# 3. Generate recommendations
curl -X POST http://localhost:5000/api/v1/recommendations/generate \
  -H "Authorization: Bearer $JWT_TOKEN_BOB" \
  -H "Content-Type: application/json" \
  -d '{
    "invitationToken": "550e8400-e29b-41d4-a716-446655440000",
    "filters": {
      "genres": [28, 12],
      "yearRange": {"min": 2015, "max": 2023},
      "maxDuration": 120
    },
    "mode": "balanced"
  }'

# 4. List recommendation modes
curl -X GET http://localhost:5000/api/v1/recommendations/modes \
  -H "Authorization: Bearer $JWT_TOKEN_ALICE"
```

### Workflow 3: Test Error Cases

**Expired Token**:
```bash
# Try invitation link >24h old
curl -X GET http://localhost:5000/api/v1/invitations/expired-token-uuid \
  -H "Authorization: Bearer $JWT_TOKEN"
# Expected: 404 "Invitation link is invalid or has expired"
```

**Insufficient Ratings** (Cold Start):
```bash
# User with <10 ratings requests recommendations
curl -X POST http://localhost:5000/api/v1/recommendations/generate \
  -H "Authorization: Bearer $JWT_TOKEN_NEW_USER" \
  -d '{"invitationToken": "..."}'
# Expected: 400 "Both users need at least 10 rated movies"
```

**Rate Limiting**:
```bash
# Send 21 recommendation requests within 1 hour
for i in {1..21}; do
  curl -X POST http://localhost:5000/api/v1/recommendations/generate \
    -H "Authorization: Bearer $JWT_TOKEN" \
    -d '{"invitationToken": "..."}'
done
# Expected: 429 Too Many Requests on 21st request
```

---

## Development Tips

### Backend Debugging

**Add logging** in `backend/src/services/RecommendationService.js`:
```javascript
console.time('recommendation-generation');
// ... algorithm code ...
console.timeEnd('recommendation-generation');
// Output: "recommendation-generation: 1234ms"
```

**Check database** (recommendations table):
```sql
-- PostgreSQL REPL
docker-compose exec db psql -U apppelis -d apppelis_dev

-- Check preference profiles
SELECT user_id, genre_id, affinity_score FROM user_genre_stats;

-- Check invitation links
SELECT * FROM invitation_links;
```

**Monitor Redis cache**:
```bash
docker-compose exec redis redis-cli
> KEYS profile:user:*
> GET profile:user:123
```

### Frontend Debugging

**React DevTools** (browser extension):
1. Install [React DevTools extension](https://react-devtools-tutorial.vercel.app/)
2. Open DevTools (F12) → Components tab
3. Inspect RecommendationCard component state

**Network requests**:
1. Open DevTools (F12) → Network tab
2. Click "Generate Recommendations"
3. View POST /recommendations/generate request/response
4. Check response time (should be <2000ms)

### Mobile Testing

**Test responsive design**:
1. Open http://localhost:3000 in browser
2. DevTools (F12) → Toggle device toolbar (Ctrl+Shift+M)
3. Select "iPhone 12" or "iPad"
4. Verify:
   - Touch targets ≥44px (buttons clickable without zoom)
   - Typography readable (no zoom needed)
   - Cards stack vertically
   - Filters collapse on mobile

---

## Troubleshooting

### "Connection refused" (PostgreSQL/Redis)

**Check if services running**:
```bash
# PostgreSQL
docker ps | grep postgres

# Redis
docker ps | grep redis

# If not running, start them:
docker-compose up -d db redis
```

### "TMDB API rate limited"

**Symptom**: GET /api/v1/recommendations/generate returns 500 "Unable to generate recommendations"

**Solution**:
- Check TMDB API key valid
- Wait 1 hour for rate limit to reset
- Use cached movies (movies table pre-populated) if available

### "JWT token invalid"

**Solution**:
- Verify JWT_SECRET in .env matches backend
- Ensure token not expired (15 minute access token lifetime)
- Use refresh token to get new access token

### Database migrations failed

**Solution**:
```bash
# Rollback all migrations
docker-compose exec backend npm run migrate:down

# Re-apply
docker-compose exec backend npm run migrate:up
```

---

## What's Next?

After setup, continue with Feature 003 implementation:

1. **Run specification test** (all acceptance scenarios)
   ```bash
   npm run test:acceptance -- --feature 003
   ```

2. **Run Postman/Insomnia collection** for API contract tests

3. **Performance test** (<2 seconds for recommendations)
   ```bash
   npm run test:performance -- --endpoint /recommendations/generate
   ```

4. **Manual user testing** (mobile-first workflows)

5. **Code review** checklist from `.specify/templates/security-checklist-template.md`

---

## Documentation

- **API Contracts**: See `specs/003-joint-recommendations/contracts/`
- **Data Model**: See `specs/003-joint-recommendations/data-model.md`
- **Feature Spec**: See `specs/003-joint-recommendations/spec.md`
- **Architecture**: See project structure in `plan.md`

---

**Status**: ✅ Quick start complete. Ready for feature implementation.
