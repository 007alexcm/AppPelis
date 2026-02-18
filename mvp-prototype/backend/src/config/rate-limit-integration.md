# Rate Limiting Integration Guide

## Overview
Apply rate limiting middleware to protect API endpoints from abuse and ensure fair usage.

## Implementation

### 1. Import middleware in `backend/src/index.js`:

```javascript
const { generalLimiter, recommendationsLimiter } = require('./middleware/rateLimit')
```

### 2. Apply general limiter to all routes:

```javascript
// Apply to all API routes
app.use('/api/', generalLimiter)
```

### 3. Apply recommendations-specific limiter:

```javascript
// Apply stricter limit to expensive operation
app.post('/api/v1/recommendations/generate',
  recommendationsLimiter,
  authenticate,
  handleRecommendations
)
```

## Limiter Configuration

### General Limiter
- **Window**: 15 minutes
- **Limit**: 100 requests per IP
- **Use case**: Protect all endpoints

### Recommendations Limiter
- **Window**: 1 hour
- **Limit**: 20 requests per authenticated user
- **Key**: User ID (if authenticated) or IP
- **Use case**: Prevent abuse of expensive recommendation generation

## Response Headers

When rate limit is applied, responses include:
```
RateLimit-Limit: 100
RateLimit-Remaining: 95
RateLimit-Reset: 1234567890
```

## Error Response (429 Too Many Requests)

```json
{
  "error": "Too many requests from this IP, please try again later.",
  "retryAfter": 120
}
```

## Testing Rate Limits

```bash
# Test general limiter (should fail after 100 requests)
for i in {1..105}; do
  curl http://localhost:5001/api/v1/genres -H "Authorization: Bearer $TOKEN"
done

# Test recommendations limiter (should fail after 20 requests)
for i in {1..25}; do
  curl -X POST http://localhost:5001/api/v1/recommendations/generate \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"token":"...", "mode":"balanced"}'
done
```

## Configuration (can be adjusted in rateLimit.js)

```javascript
// To change limits, edit middleware/rateLimit.js:
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // Change window
  max: 100,                   // Change max requests
  // ...
})
```

## MongoDB/Redis Store (Optional)

For distributed systems, use Redis store:

```javascript
const RedisStore = require('rate-limit-redis')
const redis = require('redis')

const client = redis.createClient()

const generalLimiter = rateLimit({
  store: new RedisStore({
    client: client,
    prefix: 'rl:', // rate-limit:
  }),
  windowMs: 15 * 60 * 1000,
  max: 100,
})
```

## Best Practices

1. ✅ Always apply rate limiting to expensive operations (recommendations)
2. ✅ Use stricter limits for authenticated users when possible
3. ✅ Log rate limit violations for monitoring
4. ✅ Provide clear error messages to clients
5. ✅ Adjust limits based on actual usage patterns
6. ⚠️ Don't apply too strict limits (200+ requests per hour is reasonable)

## Monitoring

Monitor rate limit hits in your logs:

```javascript
// In rateLimit.js, add event handlers:
generalLimiter.on('limit', (req, res, options) => {
  logger.warn(`Rate limit hit for IP ${req.ip}`)
})
```
