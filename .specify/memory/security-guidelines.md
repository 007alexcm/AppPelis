# AppPelis Security Implementation Guidelines

**Version**: 1.0.0
**Applies to Constitution**: v1.1.0 (Section IV)
**Last Updated**: 2026-02-18

## Purpose & How to Use

This document provides **actionable implementation guidance** for the 9 security principles defined in Constitution Section IV. While the constitution defines **what** security requirements exist (normative MUST/SHOULD statements), this guide explains **how** to implement them in practice.

**Target Audience**:
- Developers during `/specify` (writing security requirements)
- Developers during `/plan` (designing secure architectures)
- Developers during `/implement` (writing secure code)
- Reviewers during code review (verifying security compliance)

**Structure**:
1. **Layer-Specific Guidance**: Quick reference by architectural layer
2. **Principle-by-Principle Guide**: Deep dive into each IV.A-IV.I principle
3. **Common Patterns**: Reusable secure code patterns
4. **Anti-Patterns**: What NOT to do (common mistakes)
5. **Decision Trees**: Guidance for ambiguous security decisions

---

## Layer-Specific Quick Reference

### React Frontend

**Responsibilities**:
- UX validation (immediate user feedback)
- Secure cookie handling (httpOnly, secure flags)
- State management (clear sensitive data on logout)
- HTTPS enforcement (production only)

**Anti-Responsibilities** (NEVER in frontend):
- Password hashing or JWT signing
- Authorization logic (which user can do what)
- API key storage (TMDB keys backend-only)
- Business logic duplication

**Key Patterns**:
```javascript
// GOOD: Frontend validation for UX
const validateEmail = (email) => {
  return email.includes('@') && email.length > 3;
  // But backend MUST re-validate!
};

// GOOD: Clear sensitive state on logout
const logout = () => {
  clearAuthToken();
  clearUserPreferences();
  navigate('/login');
};

// BAD: Never store secrets
const TMDB_API_KEY = "abc123"; // WRONG! Backend only!
```

### Express/Django Backend

**Responsibilities**:
- **Authoritative validation** (all inputs re-validated)
- **Authentication enforcement** (JWT/session verification)
- **Authorization logic** (permission checks)
- **Rate limiting** (per user/IP)
- **Secret management** (load from env)
- **Error sanitization** (no stack traces to users)

**Key Patterns**:

```javascript
// GOOD: Express authentication middleware
const authenticateJWT = (req, res, next) => {
  const token = req.cookies.authToken;
  if (!token) return res.status(401).json({ error: "Authentication required" });

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" }); // Generic error
  }
};

// GOOD: Input validation with whitelist
const validateRating = (rating) => {
  const validRatings = [1, 2, 3, 4, 5];
  if (!validRatings.includes(rating)) {
    throw new ValidationError("Rating must be 1-5");
  }
};

// GOOD: Parameterized query (SQL injection prevention)
const getUserRatings = async (userId) => {
  return await db.query(
    'SELECT * FROM user_movie WHERE user_id = $1',
    [userId] // Parameterized - safe!
  );
};

// BAD: String interpolation (SQL injection vulnerable)
const unsafeQuery = `SELECT * FROM users WHERE email = '${userInput}'`; // WRONG!
```

**Django Patterns**:
```python
# GOOD: Django ORM (automatic parameterization)
user_ratings = UserMovie.objects.filter(user_id=user.id)

# GOOD: Password hashing (Django does this by default)
from django.contrib.auth.hashers import make_password
hashed = make_password(password, salt=None, hasher='bcrypt')

# GOOD: Rate limiting with decorator
from django_ratelimit.decorators import ratelimit

@ratelimit(key='user', rate='100/15m', method='POST')
def create_rating(request):
    # Protected endpoint
    pass
```

### PostgreSQL Database

**Responsibilities**:
- **Schema constraints** (NOT NULL, CHECK, UNIQUE)
- **Foreign key enforcement** (referential integrity)
- **Indexing** (performance & security)
- **Encryption at rest** (for sensitive columns)
- **Connection security** (TLS in production)

**Key Patterns**:

```sql
-- GOOD: Strong constraints
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash CHAR(60) NOT NULL, -- bcrypt produces 60-char hashes
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$')
);

-- GOOD: Indexed foreign keys (performance + security)
CREATE INDEX idx_user_movie_user ON user_movie(user_id);
CREATE INDEX idx_user_movie_movie ON user_movie(movie_id);

-- GOOD: Cascade deletes (GDPR compliance)
CREATE TABLE user_movie (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  movie_id INTEGER REFERENCES movies(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  PRIMARY KEY (user_id, movie_id)
);

-- BAD: No constraints (allows invalid data)
CREATE TABLE bad_ratings (
  user_id INTEGER,
  rating INTEGER -- No checks! Could be -999 or 1000000
);
```

### TMDB API Integration

**Responsibilities**:
- **Backend-only calls** (never expose API key to frontend)
- **Response caching** (minimize external requests)
- **Rate limit handling** (graceful backoff)
- **Response validation** (don't trust external data)
- **Error handling** (fail gracefully)

**Key Patterns**:

```javascript
// GOOD: Backend TMDB service with caching
class TMDBService {
  constructor() {
    this.apiKey = process.env.TMDB_API_KEY; // From env!
    this.cache = new Map(); // Simple in-memory cache
  }

  async getMovieDetails(movieId) {
    // Check cache first
    if (this.cache.has(movieId)) {
      return this.cache.get(movieId);
    }

    try {
      const response = await fetch(
        `https://api.themoviedb.org/3/movie/${movieId}?api_key=${this.apiKey}`
      );

      if (response.status === 429) { // Rate limited
        await this.backoff(1000);
        return this.getMovieDetails(movieId); // Retry
      }

      if (!response.ok) {
        throw new Error(`TMDB API error: ${response.status}`);
      }

      const data = await response.json();
      this.validateMovieData(data); // Validate before using!

      this.cache.set(movieId, data);
      return data;
    } catch (err) {
      console.error(`TMDB fetch failed for movie ${movieId}:`, err.message);
      throw new ServiceError("Unable to fetch movie details"); // Generic to user
    }
  }

  validateMovieData(data) {
    if (!data.id || !data.title) {
      throw new Error("Invalid TMDB response structure");
    }
  }
}
```

---

## Principle-by-Principle Implementation Guide

### IV.A: Authentication & Authorization

**Constitution Reference**: Section IV.A - Least Privilege

**Applicable Scenarios**:
- User login/logout flows
- Protected API endpoints
- Session management
- Password reset flows
- Role-based access (if added post-MVP)

**Implementation Checklist**:

**Backend (Express)**:
- [ ] JWT secret loaded from `process.env.JWT_SECRET` (never hardcoded)
- [ ] Tokens expire after 1 hour (configurable)
- [ ] Refresh tokens rotate on use (if implementing refresh flow)
- [ ] All protected routes use `authenticateJWT` middleware
- [ ] Password reset tokens are single-use and expire in 15 minutes
- [ ] Passwords hashed with bcrypt cost factor 12

**Backend (Django)**:
- [ ] Use Django's built-in `@login_required` decorator
- [ ] Session timeout configured (e.g., 1 hour inactivity)
- [ ] Password validators enabled in settings (min length 8, complexity)
- [ ] Password reset uses Django's `PasswordResetTokenGenerator`

**Frontend (React)**:
- [ ] Auth token stored in httpOnly cookie (NOT localStorage)
- [ ] 401 responses redirect to login page
- [ ] Logout clears all user state and cookies
- [ ] No authorization checks in frontend (UI hints only)

**Database**:
- [ ] `password_hash` column uses CHAR(60) for bcrypt
- [ ] No plaintext passwords anywhere
- [ ] `users` table has `created_at` and `last_login` timestamps

**Verification**:
```bash
# Test: Expired token rejection
curl -X GET http://localhost:3000/api/recommendations \
  -H "Authorization: Bearer EXPIRED_TOKEN" \
  # Should return 401 Unauthorized

# Test: Password reset token single-use
# Use token once -> success
# Use same token again -> should fail with 400
```

**Common Mistakes**:
- ❌ Storing JWT in localStorage (vulnerable to XSS)
- ❌ Long-lived tokens (>24 hours without refresh)
- ❌ Weak bcrypt cost factor (<10)
- ❌ Frontend authorization logic (can be bypassed)

---

### IV.B: Input Validation & Sanitization

**Constitution Reference**: Section IV.B - Server-Side Validation

**Applicable Scenarios**:
- All API endpoints accepting user input
- Movie rating submissions
- User registration/profile updates
- Search queries
- Filter parameters

**Implementation Checklist**:

**Backend Validation (Express)**:
```javascript
// GOOD: Validation middleware
const validateRatingInput = (req, res, next) => {
  const { movie_id, rating } = req.body;

  // Validate types
  if (!Number.isInteger(movie_id) || !Number.isInteger(rating)) {
    return res.status(400).json({ error: "Invalid input types" });
  }

  // Validate ranges
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: "Rating must be 1-5" });
  }

  // Validate movie exists (business logic)
  // ... check database

  next();
};

app.post('/api/ratings', authenticateJWT, validateRatingInput, createRating);
```

**Backend Validation (Django)**:
```python
# GOOD: Django serializers for validation
from rest_framework import serializers

class RatingSerializer(serializers.Serializer):
    movie_id = serializers.IntegerField(min_value=1)
    rating = serializers.IntegerField(min_value=1, max_value=5)

    def validate_movie_id(self, value):
        if not Movie.objects.filter(id=value).exists():
            raise serializers.ValidationError("Movie not found")
        return value
```

**Database Constraints**:
```sql
-- GOOD: Database-level validation (defense in depth)
CREATE TABLE user_movie (
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);
```

**Frontend (UX Only)**:
```javascript
// GOOD: Immediate feedback, but NOT security boundary
const RatingInput = ({ onSubmit }) => {
  const [rating, setRating] = useState(0);

  const handleSubmit = () => {
    if (rating < 1 || rating > 5) {
      alert("Please select a rating between 1 and 5"); // UX hint
      return;
    }
    onSubmit(rating); // Backend will re-validate!
  };
};
```

**Verification**:
```bash
# Test: SQL injection attempt (should be blocked)
curl -X POST http://localhost:3000/api/ratings \
  -H "Content-Type: application/json" \
  -d '{"movie_id": "1 OR 1=1", "rating": 5}' \
  # Should return 400 Bad Request

# Test: Out-of-range rating
curl -X POST http://localhost:3000/api/ratings \
  -d '{"movie_id": 123, "rating": 10}' \
  # Should return 400 Bad Request
```

**Common Mistakes**:
- ❌ Trusting frontend validation (backend must re-validate)
- ❌ String interpolation in SQL queries (use parameterized!)
- ❌ Accepting unbounded input lengths
- ❌ Not validating types (accepting strings when expecting integers)

---

### IV.C: Personal Identifiable Information (PII) Handling

**Constitution Reference**: Section IV.C - Minimize PII Exposure

**Applicable Scenarios**:
- Authentication error messages
- Application logging
- Password reset flows
- Account enumeration prevention
- GDPR compliance (user deletion)

**Implementation Checklist**:

**Backend Error Messages**:
```javascript
// GOOD: Generic authentication errors
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  const user = await getUserByEmail(email);
  if (!user) {
    // Don't say "Email not found" - enables enumeration!
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const passwordValid = await bcrypt.compare(password, user.password_hash);
  if (!passwordValid) {
    // Same generic message
    return res.status(401).json({ error: "Invalid credentials" });
  }

  // Success...
});

// GOOD: Generic password reset confirmation
app.post('/api/auth/forgot-password', async (req, res) => {
  const { email } = req.body;

  const user = await getUserByEmail(email);
  if (user) {
    await sendPasswordResetEmail(user);
  }

  // Same response whether user exists or not
  return res.status(200).json({
    message: "If the email exists, a reset link has been sent"
  });
});
```

**Logging Sanitization**:
```javascript
// GOOD: Sanitize PII from logs
const sanitizeForLog = (data) => {
  const sanitized = { ...data };
  if (sanitized.email) sanitized.email = '[REDACTED]';
  if (sanitized.password) sanitized.password = '[REDACTED]';
  if (sanitized.ip_address) sanitized.ip_address = '[REDACTED]';
  return sanitized;
};

app.post('/api/auth/login', async (req, res) => {
  console.log('Login attempt:', sanitizeForLog(req.body));
  // Logs: "Login attempt: { email: '[REDACTED]', password: '[REDACTED]' }"
});

// BAD: Logging raw PII
console.log('User logged in:', req.body); // WRONG! Exposes email/password
```

**Frontend State Management**:
```javascript
// GOOD: Clear sensitive data on logout
const useAuth = () => {
  const logout = () => {
    // Clear all user-specific state
    clearAuthToken();
    clearUserEmail(); // Don't keep in memory
    clearUserPreferences();
    navigate('/login');
  };
};

// BAD: Keeping PII in localStorage
localStorage.setItem('userEmail', email); // WRONG! Persists across sessions
```

**GDPR Compliance**:
```sql
-- GOOD: Cascade deletes for user data removal
CREATE TABLE user_movie (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE user_genre_stats (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE
);

-- Implementation: User deletion removes all traces
DELETE FROM users WHERE id = 123; -- Cascades to all related tables
```

**Verification**:
```bash
# Test: Account enumeration prevention
curl -X POST http://localhost:3000/api/auth/login \
  -d '{"email": "nonexistent@example.com", "password": "wrong"}' \
  # Should return "Invalid credentials" (NOT "Email not found")

curl -X POST http://localhost:3000/api/auth/login \
  -d '{"email": "real@example.com", "password": "wrong"}' \
  # Should return same "Invalid credentials" message

# Test: PII not in logs
# Trigger login -> Check logs -> Should see [REDACTED] for emails
```

**Common Mistakes**:
- ❌ Specific error messages ("Email not found" vs "Password incorrect")
- ❌ Logging raw user input with PII
- ❌ Different response times for existing vs non-existing users
- ❌ Not cascading deletes (orphaned user data)

---

### IV.D: Secret Management

**Constitution Reference**: Section IV.D - No Hardcoded Secrets

**Applicable Scenarios**:
- Database connection strings
- JWT signing keys
- TMDB API keys
- Session secrets
- Third-party API credentials

**Implementation Checklist**:

**Backend Environment Variables (Express)**:
```javascript
// GOOD: Load from environment
require('dotenv').config(); // Load .env file

const config = {
  jwtSecret: process.env.JWT_SECRET,
  tmdbApiKey: process.env.TMDB_API_KEY,
  databaseUrl: process.env.DATABASE_URL,
  sessionSecret: process.env.SESSION_SECRET
};

// Validate required secrets at startup
if (!config.jwtSecret || !config.tmdbApiKey) {
  throw new Error("Missing required environment variables");
}

// BAD: Hardcoded secrets
const JWT_SECRET = "my-secret-key"; // WRONG! Never commit secrets!
```

**.env File (Git-Ignored)**:
```bash
# .env (NEVER commit this file!)
JWT_SECRET=abc123randomstring456
TMDB_API_KEY=your-tmdb-api-key-here
DATABASE_URL=postgresql://user:pass@localhost:5432/apppelis
SESSION_SECRET=another-random-string
NODE_ENV=development
```

**.env.example (Committed)**:
```bash
# .env.example (Safe to commit - no real values)
JWT_SECRET=your-jwt-secret-here
TMDB_API_KEY=your-tmdb-api-key
DATABASE_URL=postgresql://user:pass@localhost:5432/apppelis
SESSION_SECRET=your-session-secret
NODE_ENV=development
```

**.gitignore**:
```
.env
.env.local
.env.production
*.pem
*.key
```

**Frontend (React)**:
```javascript
// GOOD: No secrets in frontend!
const MovieDetails = ({ movieId }) => {
  // Backend proxy handles TMDB API calls
  const movieData = await fetch(`/api/movies/${movieId}`);
  // Backend uses TMDB_API_KEY internally
};

// BAD: Exposing API keys
const TMDB_API_KEY = process.env.REACT_APP_TMDB_KEY; // WRONG! Visible in browser
```

**Secret Generation**:
```bash
# Generate secure random secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Output: 4f3a8b2c9e1d7f6a5c4b8e2d9f3a7c1e...

# Use for JWT_SECRET, SESSION_SECRET, etc.
```

**Production Deployment**:
- Store secrets in environment variables (not .env files)
- Use secret management services (AWS Secrets Manager, Azure Key Vault)
- Rotate secrets periodically
- Different secrets per environment (dev, staging, prod)

**Verification**:
```bash
# Test: Missing secret fails gracefully
unset JWT_SECRET
node server.js
# Should output: "Error: Missing required environment variables"

# Test: Secrets not in code
grep -r "JWT_SECRET.*=" src/ --exclude-dir=node_modules
# Should find NO hardcoded values (only process.env.JWT_SECRET references)
```

**Common Mistakes**:
- ❌ Committing .env files to git
- ❌ Hardcoding secrets in code
- ❌ Exposing backend secrets to frontend
- ❌ Using same secrets in dev and production
- ❌ Not validating secrets at startup

---

### IV.E: API Security

**Constitution Reference**: Section IV.E - Controlled Exposure

**Applicable Scenarios**:
- All API endpoints
- Rate limiting configuration
- CORS policies
- API versioning
- Security headers

**Implementation Checklist**:

**Rate Limiting (Express)**:
```javascript
const rateLimit = require('express-rate-limit');

// Public endpoints (stricter limits)
const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: { error: "Too many requests, please try again later" }
});

// Authenticated endpoints (more permissive)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: "Rate limit exceeded" }
});

app.post('/api/auth/login', publicLimiter, loginHandler);
app.post('/api/ratings', authenticateJWT, authLimiter, createRating);
```

**CORS Configuration (Express)**:
```javascript
const cors = require('cors');

// GOOD: Specific origin (production)
app.use(cors({
  origin: 'https://apppelis.com', // Exact domain
  credentials: true, // Allow cookies
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// GOOD: Multiple origins (development)
const allowedOrigins = [
  'http://localhost:3000', // React dev server
  'https://apppelis.com'   // Production
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// BAD: Wildcard CORS (allows any origin)
app.use(cors({ origin: '*' })); // WRONG! Security vulnerability
```

**Security Headers (Express)**:
```javascript
const helmet = require('helmet');

app.use(helmet()); // Sets multiple security headers:
// - X-Content-Type-Options: nosniff
// - X-Frame-Options: DENY
// - X-XSS-Protection: 1; mode=block
// - Strict-Transport-Security (HSTS)
```

**API Versioning**:
```javascript
// GOOD: Version in URL
app.use('/api/v1/movies', moviesRouterV1);
app.use('/api/v2/movies', moviesRouterV2); // Future compatibility
```

**Pagination Limits**:
```javascript
// GOOD: Enforce max page size
const getMovies = async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 100); // Max 100
  const offset = parseInt(req.query.offset) || 0;

  const movies = await db.query(
    'SELECT * FROM movies LIMIT $1 OFFSET $2',
    [limit, offset]
  );

  res.json({ movies, limit, offset });
};
```

**Verification**:
```bash
# Test: Rate limiting
for i in {1..15}; do
  curl -X POST http://localhost:3000/api/auth/login \
    -d '{"email":"test@example.com","password":"test"}'
done
# After 10 requests, should return 429 Too Many Requests

# Test: CORS policy
curl -X GET http://localhost:3000/api/movies \
  -H "Origin: https://malicious-site.com" \
  # Should be blocked by CORS
```

**Common Mistakes**:
- ❌ No rate limiting (DoS vulnerability)
- ❌ Wildcard CORS in production
- ❌ No pagination limits (resource exhaustion)
- ❌ Missing security headers
- ❌ No API versioning (breaking changes affect all clients)

---

### IV.F: Secure Communication

**Constitution Reference**: Section IV.F - Encryption in Transit

**Applicable Scenarios**:
- Production HTTPS enforcement
- Cookie security flags
- Database TLS connections
- External API calls (TMDB)
- WebSocket connections (if added)

**Implementation Checklist**:

**HTTPS Enforcement (Express)**:
```javascript
// GOOD: Redirect HTTP to HTTPS in production
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.header('x-forwarded-proto') !== 'https') {
      res.redirect(`https://${req.header('host')}${req.url}`);
    } else {
      next();
    }
  });
}
```

**Secure Cookies**:
```javascript
// GOOD: Secure + HttpOnly flags
res.cookie('authToken', token, {
  httpOnly: true,  // Prevents JavaScript access (XSS protection)
  secure: process.env.NODE_ENV === 'production', // HTTPS only in prod
  sameSite: 'strict', // CSRF protection
  maxAge: 3600000 // 1 hour
});

// BAD: Insecure cookie
res.cookie('authToken', token); // WRONG! No security flags
```

**Database TLS (PostgreSQL)**:
```javascript
// GOOD: TLS connection in production
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: true }
    : false
});
```

**TMDB API (HTTPS)**:
```javascript
// GOOD: HTTPS endpoints
const TMDB_BASE_URL = 'https://api.themoviedb.org/3'; // HTTPS!

const fetchMovie = async (movieId) => {
  const response = await fetch(`${TMDB_BASE_URL}/movie/${movieId}?api_key=${apiKey}`);
  // ...
};

// BAD: HTTP endpoint
const TMDB_BASE_URL = 'http://api.themoviedb.org/3'; // WRONG! Insecure
```

**HSTS Headers**:
```javascript
// GOOD: Helmet enables HSTS
app.use(helmet({
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true
  }
}));
```

**Verification**:
```bash
# Test: HTTP redirects to HTTPS
curl -I http://apppelis.com
# Should return 301/302 redirect to https://apppelis.com

# Test: Secure cookie flags
curl -I http://localhost:3000/api/auth/login \
  -c cookies.txt
cat cookies.txt
# Should see: HttpOnly, Secure flags

# Test: HSTS header present
curl -I https://apppelis.com
# Should include: Strict-Transport-Security: max-age=31536000
```

**Common Mistakes**:
- ❌ No HTTPS in production
- ❌ Cookies without HttpOnly flag (XSS vulnerability)
- ❌ Cookies without Secure flag (sent over HTTP)
- ❌ Database connections without TLS
- ❌ HTTP endpoints for external APIs

---

### IV.G: Data Protection at Rest

**Constitution Reference**: Section IV.G - Encryption at Rest

**Applicable Scenarios**:
- Password storage (hashing)
- Database backups
- Sensitive field encryption (if needed)
- Cache security
- Deployment guides

**Implementation Checklist**:

**Password Hashing (bcrypt)**:
```javascript
const bcrypt = require('bcrypt');

// GOOD: Hash passwords with high cost factor
const hashPassword = async (plainPassword) => {
  const saltRounds = 12; // Cost factor (2^12 iterations)
  return await bcrypt.hash(plainPassword, saltRounds);
};

// GOOD: Verify password against hash
const verifyPassword = async (plainPassword, hash) => {
  return await bcrypt.compare(plainPassword, hash);
};

// User registration
app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;

  const passwordHash = await hashPassword(password); // Hash before storing!

  await db.query(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2)',
    [email, passwordHash]
  );

  res.status(201).json({ message: "User created" });
});

// BAD: Storing plaintext passwords
await db.query('INSERT INTO users (email, password) VALUES ($1, $2)', [email, password]); // WRONG!
```

**Database Encryption at Rest**:
```sql
-- PostgreSQL: Enable encryption at rest (ops/deployment task)
-- This is configured at the database cluster level, not in application code

-- For sensitive fields (if needed beyond passwords):
-- Use pgcrypto extension for application-level encryption

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Encrypt email (if regulatory requirement exists)
INSERT INTO users (email_encrypted)
VALUES (pgp_sym_encrypt('user@example.com', 'encryption-key-from-env'));

-- Decrypt when querying
SELECT pgp_sym_decrypt(email_encrypted, 'encryption-key-from-env') AS email
FROM users;
```

**Cache Security**:
```javascript
// GOOD: Never cache sensitive data
const cacheMovieData = (movieId, data) => {
  const safeToCacheData = {
    id: data.id,
    title: data.title,
    genres: data.genres,
    // NO user-specific data, NO auth tokens!
  };
  cache.set(movieId, safeToCacheData);
};

// BAD: Caching auth tokens
cache.set(`user_${userId}_token`, authToken); // WRONG! Tokens in cache
```

**Backup Encryption (Deployment)**:
```bash
# GOOD: Encrypted PostgreSQL backup
pg_dump apppelis | gpg --encrypt --recipient admin@apppelis.com > backup.sql.gpg

# Restore
gpg --decrypt backup.sql.gpg | psql apppelis
```

**Verification**:
```bash
# Test: Passwords are hashed
psql apppelis -c "SELECT password_hash FROM users LIMIT 1;"
# Should see: $2b$12$... (bcrypt hash format)
# Should NOT see plaintext passwords

# Test: Cache doesn't contain tokens
redis-cli KEYS '*token*'
# Should return empty or only non-sensitive data
```

**Common Mistakes**:
- ❌ Storing plaintext passwords
- ❌ Weak bcrypt cost factor (<10)
- ❌ Caching authentication tokens
- ❌ Unencrypted database backups
- ❌ Using encryption instead of hashing for passwords (wrong!)

---

### IV.H: Error Handling & Fail-Safe Defaults

**Constitution Reference**: Section IV.H - Fail Securely

**Applicable Scenarios**:
- Authentication failures
- Database errors
- External API failures
- Unhandled exceptions
- Frontend error boundaries

**Implementation Checklist**:

**Backend Error Handling (Express)**:
```javascript
// GOOD: Fail-safe authentication
const authenticateJWT = (req, res, next) => {
  try {
    const token = req.cookies.authToken;
    if (!token) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const user = jwt.verify(token, process.env.JWT_SECRET);
    req.user = user;
    next();
  } catch (err) {
    // On ANY error, deny access (fail-safe)
    console.error('Auth error:', err.message); // Log for debugging
    return res.status(401).json({ error: "Authentication failed" }); // Generic to user
  }
};

// GOOD: Generic error responses
app.use((err, req, res, next) => {
  // Log detailed error server-side
  console.error('Unhandled error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method
  });

  // Send generic error to client
  res.status(500).json({
    error: "An unexpected error occurred. Please try again later."
  });

  // NEVER send stack traces to users!
});

// BAD: Exposing error details
app.use((err, req, res, next) => {
  res.status(500).json({ error: err.stack }); // WRONG! Leaks internals
});
```

**Database Error Handling**:
```javascript
// GOOD: Sanitized database errors
const createRating = async (req, res) => {
  try {
    const { movie_id, rating } = req.body;
    await db.query(
      'INSERT INTO user_movie (user_id, movie_id, rating) VALUES ($1, $2, $3)',
      [req.user.id, movie_id, rating]
    );
    res.status(201).json({ message: "Rating saved" });
  } catch (err) {
    console.error('DB error:', err); // Full error to logs

    // Check for specific known errors
    if (err.code === '23505') { // PostgreSQL unique violation
      return res.status(400).json({ error: "You've already rated this movie" });
    }

    // Generic error for unknown issues
    res.status(500).json({ error: "Unable to save rating" });
    // Don't expose: "Table user_movie doesn't exist" or SQL syntax errors!
  }
};
```

**Frontend Error Boundaries (React)**:
```javascript
// GOOD: Error boundary with user-friendly message
class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log to monitoring service (not to user)
    console.error('React error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div>
          <h2>Something went wrong</h2>
          <p>Please refresh the page and try again.</p>
          {/* Don't show error.stack! */}
        </div>
      );
    }
    return this.props.children;
  }
}
```

**Verification**:
```bash
# Test: Unhandled exception doesn't leak stack trace
curl -X POST http://localhost:3000/api/trigger-error
# Response should be: {"error": "An unexpected error occurred..."}
# NOT: Full stack trace with file paths

# Test: Database error sanitization
curl -X POST http://localhost:3000/api/ratings \
  -d '{"movie_id": 999999, "rating": 5}' \
  # Should return: "Unable to save rating"
  # NOT: "Foreign key constraint violation on table user_movie..."
```

**Common Mistakes**:
- ❌ Exposing stack traces to users
- ❌ Leaking database schema in error messages
- ❌ Fail-open authentication (granting access on error)
- ❌ Different error responses that leak information
- ❌ Not logging errors server-side (need debugging info!)

---

### IV.I: Separation of Responsibilities

**Constitution Reference**: Section IV.I - Layer Isolation

**Applicable Scenarios**:
- Frontend/backend boundaries
- Business logic placement
- Database access patterns
- Service layer design
- Code duplication prevention

**Implementation Checklist**:

**Frontend (React) - Presentation Only**:
```javascript
// GOOD: Frontend delegates to backend
const RateMovie = ({ movieId }) => {
  const handleRating = async (rating) => {
    // Frontend sends request, backend validates and processes
    const response = await fetch('/api/ratings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ movie_id: movieId, rating })
    });

    if (!response.ok) {
      // Show user-friendly error
      setError("Failed to save rating");
    }
  };

  return <StarRating onRate={handleRating} />;
};

// BAD: Business logic in frontend
const handleRating = (rating) => {
  // WRONG! Authorization check in frontend
  if (user.role !== 'premium') {
    alert("Only premium users can rate movies");
    return;
  }
  // Backend MUST re-check authorization!
};
```

**Backend - Service Layer Pattern**:
```javascript
// GOOD: Controller → Service → Repository separation

// Controller (API layer - thin)
const createRatingController = async (req, res) => {
  try {
    const { movie_id, rating } = req.body;
    const result = await ratingService.createRating(req.user.id, movie_id, rating);
    res.status(201).json(result);
  } catch (err) {
    handleError(err, res);
  }
};

// Service (Business logic)
class RatingService {
  async createRating(userId, movieId, rating) {
    // Business logic: Validate rating range
    if (rating < 1 || rating > 5) {
      throw new ValidationError("Rating must be 1-5");
    }

    // Business logic: Check if movie exists
    const movie = await movieRepository.findById(movieId);
    if (!movie) {
      throw new NotFoundError("Movie not found");
    }

    // Business logic: Update or insert rating
    const existingRating = await ratingRepository.findByUserAndMovie(userId, movieId);
    if (existingRating) {
      return await ratingRepository.update(userId, movieId, rating);
    } else {
      return await ratingRepository.create(userId, movieId, rating);
    }

    // Business logic: Trigger preference recalculation (async)
    preferenceService.updateUserPreferences(userId);
  }
}

// Repository (Database access)
class RatingRepository {
  async create(userId, movieId, rating) {
    // Pure database operation - no business logic!
    return await db.query(
      'INSERT INTO user_movie (user_id, movie_id, rating, created_at) VALUES ($1, $2, $3, NOW())',
      [userId, movieId, rating]
    );
  }

  async findByUserAndMovie(userId, movieId) {
    const result = await db.query(
      'SELECT * FROM user_movie WHERE user_id = $1 AND movie_id = $2',
      [userId, movieId]
    );
    return result.rows[0];
  }
}

// BAD: Business logic in controller
const badController = async (req, res) => {
  // WRONG! Validation, business logic, AND database access mixed
  if (req.body.rating < 1 || req.body.rating > 5) {
    return res.status(400).json({ error: "Invalid rating" });
  }
  const result = await db.query('INSERT INTO user_movie...'); // Direct DB access!
  // Hard to test, hard to maintain, hard to reuse
};
```

**TMDB Service Encapsulation**:
```javascript
// GOOD: TMDB service isolates external API
class TMDBService {
  async getMovieDetails(movieId) {
    // Check cache first
    // Make API call
    // Validate response
    // Transform to internal format
    // Return standardized data
  }

  async searchMovies(query) {
    // Similar pattern
  }
}

// Controllers use TMDBService, never call TMDB directly
const movieController = async (req, res) => {
  const movie = await tmdbService.getMovieDetails(req.params.id);
  res.json(movie);
};

// BAD: Direct TMDB calls in controllers
const badController = async (req, res) => {
  // WRONG! External API logic mixed with controller
  const response = await fetch(`https://api.themoviedb.org/3/movie/${req.params.id}?api_key=${TMDB_KEY}`);
  // Hard to mock, hard to cache, hard to change
};
```

**Verification**:
```bash
# Code structure check
tree src/
# Should see clear separation:
# src/
#   controllers/  (thin, API handling)
#   services/     (business logic)
#   repositories/ (database access)
#   models/       (data structures)

# Test: Business logic is reusable
# Service methods should be callable from:
# - Controllers (API endpoints)
# - CLI scripts
# - Background jobs
# - Tests
```

**Common Mistakes**:
- ❌ Business logic in frontend (can be bypassed)
- ❌ Business logic in controllers (hard to test/reuse)
- ❌ Direct database access from controllers
- ❌ Duplicating validation in frontend and backend (maintain in ONE place)
- ❌ External API calls scattered across codebase

---

## Common Secure Code Patterns

### Pattern 1: Secure Password Flow

```javascript
// Registration
app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;

  // Validate email format (server-side)
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "Invalid email format" });
  }

  // Validate password strength
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  // Hash password (NEVER store plaintext)
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    await db.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2)',
      [email, passwordHash]
    );
    res.status(201).json({ message: "User created" });
  } catch (err) {
    if (err.code === '23505') { // Unique violation
      return res.status(400).json({ error: "Email already registered" });
    }
    res.status(500).json({ error: "Registration failed" });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  const user = await getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" }); // Generic!
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid credentials" }); // Same message!
  }

  const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: '1h'
  });

  res.cookie('authToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 3600000
  });

  res.json({ message: "Login successful" });
});
```

### Pattern 2: Secure API Endpoint Template

```javascript
// Complete secure endpoint example
app.post(
  '/api/ratings',
  publicLimiter,           // Rate limiting
  authenticateJWT,         // Authentication
  validateRatingInput,     // Input validation
  async (req, res) => {    // Handler
    try {
      const result = await ratingService.createRating(
        req.user.id,
        req.body.movie_id,
        req.body.rating
      );
      res.status(201).json(result);
    } catch (err) {
      console.error('Rating creation error:', err);

      if (err instanceof ValidationError) {
        return res.status(400).json({ error: err.message });
      }

      res.status(500).json({ error: "Failed to create rating" });
    }
  }
);
```

### Pattern 3: Secure External API Call

```javascript
class TMDBService {
  async fetchWithRetry(url, retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url);

        if (response.status === 429) { // Rate limited
          await this.backoff(1000 * (i + 1));
          continue;
        }

        if (!response.ok) {
          throw new Error(`TMDB API error: ${response.status}`);
        }

        const data = await response.json();
        return data;
      } catch (err) {
        if (i === retries - 1) throw err;
        await this.backoff(1000 * (i + 1));
      }
    }
  }

  backoff(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Authentication in Frontend

```javascript
// BAD: Frontend authorization
const Dashboard = () => {
  if (!user || user.role !== 'admin') {
    return <div>Access Denied</div>; // WRONG! Can be bypassed!
  }
  return <AdminPanel />;
};

// GOOD: Backend authorization
app.get('/api/admin/users', authenticateJWT, requireAdmin, (req, res) => {
  // Authorization enforced on server
});
```

### Anti-Pattern 2: SQL String Interpolation

```javascript
// BAD: SQL injection vulnerable
const email = req.body.email;
const query = `SELECT * FROM users WHERE email = '${email}'`;
// Attacker sends: email = "' OR '1'='1"
// Result: SELECT * FROM users WHERE email = '' OR '1'='1'
// Returns all users!

// GOOD: Parameterized query
const query = 'SELECT * FROM users WHERE email = $1';
const result = await db.query(query, [email]); // Safe!
```

### Anti-Pattern 3: Storing Secrets in Code

```javascript
// BAD: Hardcoded secrets
const JWT_SECRET = "my-secret-123"; // WRONG!
const TMDB_KEY = "abc123xyz"; // WRONG!

// GOOD: Environment variables
const JWT_SECRET = process.env.JWT_SECRET;
const TMDB_KEY = process.env.TMDB_API_KEY;
```

### Anti-Pattern 4: Verbose Error Messages

```javascript
// BAD: Leaking information
app.post('/api/auth/login', async (req, res) => {
  const user = await getUserByEmail(req.body.email);
  if (!user) {
    return res.status(404).json({ error: "Email not found" }); // WRONG! Enables enumeration
  }
  // ...
});

// GOOD: Generic errors
if (!user || !validPassword) {
  return res.status(401).json({ error: "Invalid credentials" }); // Safe!
}
```

### Anti-Pattern 5: Insecure Cookies

```javascript
// BAD: Insecure cookie settings
res.cookie('authToken', token); // WRONG! No security flags

// GOOD: Secure cookies
res.cookie('authToken', token, {
  httpOnly: true,  // XSS protection
  secure: true,    // HTTPS only
  sameSite: 'strict' // CSRF protection
});
```

---

## Decision Trees

### Decision Tree: Where to Validate Input?

```
User submits form data
  ↓
Should frontend validate?
  → Yes (for UX feedback only)
    - Show immediate feedback
    - Prevent unnecessary API calls
    - BUT: Don't skip backend validation!
  ↓
Does backend validate?
  → ALWAYS YES (authoritative)
    - Re-validate all inputs
    - Check types, ranges, formats
    - Business rule validation
  ↓
Does database validate?
  → Yes (defense in depth)
    - CHECK constraints for ranges
    - NOT NULL for required fields
    - Foreign keys for relationships
```

### Decision Tree: Should This Be Encrypted or Hashed?

```
Is it a password?
  → Yes: HASH (bcrypt, never encrypt!)
  → No: Continue
    ↓
    Is it used for authentication?
      → Yes: HASH (like password reset tokens after generation)
      → No: Continue
        ↓
        Does it need to be readable later?
          → Yes: ENCRYPT (if truly necessary - rare in MVP)
          → No: HASH or don't store
```

### Decision Tree: Is This PII?

```
Does the data identify a specific person?
  ↓
Email, name, phone, address, IP?
  → Yes: PII - apply IV.C protections
    ↓
    Am I logging this?
      → REDACT before logging
    ↓
    Am I returning it in errors?
      → Use generic messages
    ↓
    Am I storing it?
      → Consider encryption at rest
  → No: Not PII
    ↓
    Movie IDs, genre preferences, ratings?
      → Pseudonymous data (OK to log/process)
```

### Decision Tree: Where Should This Logic Live?

```
Is it presentation logic (UI state, display formatting)?
  → Frontend (React components)

Is it validation for UX feedback?
  → Frontend (non-authoritative)

Is it authentication/authorization?
  → Backend only (authoritative)

Is it business logic (scoring, recommendations, rules)?
  → Backend service layer

Is it database access?
  → Backend repository layer

Is it external API communication?
  → Backend service layer (isolated)
```

---

## Compliance Verification Checklists

### Pre-Implementation Checklist

Before writing code, verify in your plan.md:

- [ ] All 9 security principles (IV.A-IV.I) are addressed in Constitution Check
- [ ] Security Requirements section exists in spec.md
- [ ] Secret management strategy documented (what goes in .env)
- [ ] CORS policy defined (specific origins, not wildcards)
- [ ] Rate limiting requirements specified
- [ ] Error handling approach documented (generic errors)
- [ ] PII identified and handling strategy defined

### Post-Implementation Checklist

After writing code, verify:

**IV.A Authentication & Authorization**
- [ ] Passwords hashed with bcrypt (cost ≥12)
- [ ] JWT secrets loaded from environment
- [ ] Authentication middleware on protected routes
- [ ] No authorization logic in frontend

**IV.B Input Validation**
- [ ] All endpoints validate inputs server-side
- [ ] Parameterized queries used (no string interpolation)
- [ ] Input length limits match database constraints
- [ ] Frontend validation is UX-only (backend re-validates)

**IV.C PII Handling**
- [ ] Generic authentication errors ("Invalid credentials")
- [ ] No PII in application logs
- [ ] Password reset uses generic confirmation
- [ ] User deletion cascades to all related data

**IV.D Secret Management**
- [ ] No hardcoded secrets in code
- [ ] .env file git-ignored
- [ ] .env.example provided
- [ ] TMDB API key backend-only

**IV.E API Security**
- [ ] Rate limiting configured
- [ ] CORS policy set to specific origins
- [ ] Security headers enabled (helmet)
- [ ] Pagination limits enforced

**IV.F Secure Communication**
- [ ] HTTPS enforced in production
- [ ] Cookies have Secure + HttpOnly flags
- [ ] Database uses TLS in production
- [ ] External APIs use HTTPS

**IV.G Data Protection**
- [ ] Passwords hashed (never encrypted/plaintext)
- [ ] No auth tokens in cache
- [ ] Database backups encrypted (ops doc)
- [ ] Sensitive data minimized

**IV.H Error Handling**
- [ ] No stack traces to users
- [ ] Generic error messages for security-sensitive ops
- [ ] Authentication fails securely (deny on error)
- [ ] Errors logged server-side for debugging

**IV.I Separation of Responsibilities**
- [ ] No business logic in frontend
- [ ] Backend uses service layer pattern
- [ ] Database access via repository layer
- [ ] External APIs encapsulated in services

---

## Quick Reference: Security by Layer

| Layer | Primary Security Concerns | Key Tools/Libraries |
|-------|---------------------------|---------------------|
| **React Frontend** | XSS prevention, state management, HTTPS | React (built-in escaping), secure cookies |
| **Express Backend** | Authentication, authorization, input validation, rate limiting | express-rate-limit, helmet, bcrypt, jsonwebtoken |
| **Django Backend** | Authentication, authorization, input validation | Django auth, django-ratelimit, bcrypt |
| **PostgreSQL** | SQL injection prevention, constraints, encryption | Parameterized queries, pgcrypto |
| **TMDB API** | Secret management, rate limiting, response validation | fetch with retry logic, caching |

---

## Conclusion

These guidelines provide the **how** to implement the constitution's security principles. When in doubt:

1. **Consult the constitution** (Section IV) for normative requirements
2. **Refer to this guide** for implementation patterns
3. **Ask questions** during /clarify if security requirements are unclear
4. **Document deviations** in plan.md Complexity Tracking
5. **Verify compliance** using the checklists before code review

Security is not a feature - it's a foundational requirement. These 9 principles work together to create defense-in-depth. No single principle is sufficient; all must be implemented consistently across all features.

**Remember**: Security bugs are often invisible until exploited. Prevention through secure-by-default patterns is far cheaper than incident response.

---

**Document End** | Version 1.0.0 | Constitution v1.1.0 Compliance
