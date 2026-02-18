# AppPelis Backend API

Joint movie recommendation engine that generates Top 10 movie recommendations for two users based on their preferences.

## Quick Start

### With Docker Compose
```bash
docker-compose up
# API available at http://localhost:5001
```

### Manual Setup

**Prerequisites**: Node.js 18+, PostgreSQL 14, Redis 7

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Configure environment variables in .env
# DATABASE_URL=postgresql://user:password@localhost:5432/apppelis
# REDIS_URL=redis://localhost:6379
# JWT_SECRET=your-secret-key
# TMDB_API_KEY=your-tmdb-key

# Run migrations
npm run migrate:up

# Seed test data
npm run seed

# Start server
npm start
# Server on http://localhost:5001
```

## Environment Variables

```env
NODE_ENV=development                    # development | production
DATABASE_URL=postgresql://...           # PostgreSQL connection string
REDIS_URL=redis://localhost:6379        # Redis URL for caching
JWT_SECRET=secret-key-change-in-prod    # JWT signing key
TMDB_API_KEY=your-api-key              # TMDB API key from https://www.themoviedb.org/settings/api
API_PORT=5001                          # Server port
API_BASE_URL=http://localhost:5001     # Base URL for generated links
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/register` - Register new user

### Invitations
- `POST /api/v1/invitations` - Create invitation link
- `GET /api/v1/invitations/:token` - Validate invitation

### Recommendations
- `POST /api/v1/recommendations/generate` - Generate joint recommendations
- `GET /api/v1/genres` - List available genres

### Utilities
- `GET /api/health` - Health check

## Request Examples

### Login
```bash
curl -X POST http://localhost:5001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "password": "alice123"
  }'
```

### Create Invitation
```bash
curl -X POST http://localhost:5001/api/v1/invitations \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"userId": 1}'
```

### Generate Recommendations
```bash
curl -X POST http://localhost:5001/api/v1/recommendations/generate \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "token": "abc123-def456",
    "mode": "balanced",
    "filters": {
      "genres": ["Action", "Drama"],
      "minYear": 2015,
      "maxYear": 2024,
      "maxDuration": 150
    }
  }'
```

## Architecture

```
backend/
├── src/
│   ├── index.js                 # Express server setup
│   ├── config/                  # Configuration files
│   │   ├── database.js         # Database pool
│   │   ├── redis.js            # Redis client
│   │   └── recommendation-modes.json
│   ├── middleware/              # Express middleware
│   │   ├── authenticate.js     # JWT validation
│   │   ├── authorize.js        # Permission checks
│   │   └── rateLimit.js        # Rate limiting
│   ├── routes/                  # API route handlers
│   │   ├── auth.js
│   │   ├── invitations.js
│   │   ├── recommendations.js
│   │   └── genres.js
│   ├── services/                # Business logic
│   │   ├── TMDBService.js      # TMDB API integration
│   │   ├── PreferenceService.js # User preference profiling
│   │   ├── InvitationService.js # Invitation generation
│   │   └── RecommendationService.js # Core algorithm
│   ├── models/                  # Database queries
│   │   ├── User.js
│   │   ├── Movie.js
│   │   ├── Rating.js
│   │   └── InvitationLink.js
│   ├── utils/                   # Utilities
│   │   ├── algorithm.js        # Scoring algorithm
│   │   ├── validation.js       # Input validation
│   │   ├── logger.js           # Logging utility
│   │   └── cache.js            # Cache management
│   └── migrations/              # Database migrations
├── Dockerfile
├── package.json
└── .env.example
```

## Database Schema

### Key Tables
- `users` - User accounts
- `movies` - Movie catalog (from TMDB)
- `ratings` - User movie ratings
- `invitation_links` - Invitation tokens
- `user_genre_stats` - Genre affinity
- `user_actor_stats` - Actor affinity
- `user_director_stats` - Director affinity

## Performance Targets

- Recommendation generation: < 2 seconds
- Database queries: < 150ms
- TMDB API calls: < 800ms
- Caching hit rate: > 80%

## Security

- ✅ JWT authentication on all protected endpoints
- ✅ Parameterized queries (SQL injection prevention)
- ✅ Rate limiting (20 recommendations/hour per user)
- ✅ Password hashing (bcrypt, cost 12)
- ✅ HTTPS enforcement in production
- ✅ No PII in logs or error messages

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Manual testing
npm run seed  # Populate test data
curl http://localhost:5001/api/health
```

## Deployment

See `DEPLOYMENT.md` for production deployment guide.

## Support

For issues or questions, check the main AppPelis documentation.
