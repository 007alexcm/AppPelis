// rateLimit.js - Express rate limiting middleware

const rateLimit = require('express-rate-limit')

// General rate limiter: 100 requests per 15 minutes
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
})

// Recommendations rate limiter: 20 requests per hour
const recommendationsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // limit each user to 20 recommendations per hour
  message: 'Too many recommendation requests. Please try again in 1 hour.',
  keyGenerator: (req, res) => {
    // Use user ID if authenticated, otherwise use IP
    return req.user?.id || req.ip
  },
  skip: (req, res) => {
    // Only apply to authenticated users
    return !req.user
  },
})

module.exports = {
  generalLimiter,
  recommendationsLimiter,
}
