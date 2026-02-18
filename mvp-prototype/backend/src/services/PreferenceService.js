// PreferenceService.js
// Computes user preference profiles with Redis caching

class PreferenceService {
  constructor(database, redis, logger) {
    this.db = database
    this.redis = redis
    this.logger = logger
    this.CACHE_TTL = 3600 // 1 hour
  }

  /**
   * Get user preference profile (with Redis caching)
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Profile object with genres, actors, directors, ratings
   */
  async getProfile(userId) {
    try {
      // Try Redis cache first
      const cachedProfile = await this.getFromCache(userId)
      if (cachedProfile) {
        this.logger.debug(`Cache hit for user ${userId}`)
        return cachedProfile
      }

      // Cache miss - compute from database
      this.logger.debug(`Cache miss for user ${userId}, computing profile`)
      const profile = await this.computeProfile(userId)

      // Save to cache
      await this.saveToCache(userId, profile)

      return profile
    } catch (error) {
      this.logger.error(`Error getting profile for user ${userId}`, error)
      // Fallback: return empty profile on error
      return this.getDefaultProfile()
    }
  }

  /**
   * Compute preference profile from database
   * @private
   */
  async computeProfile(userId) {
    const profile = {
      userId,
      genres: {},
      actors: {},
      directors: {},
      avgRating: 0,
      totalRatings: 0,
      computedAt: new Date().toISOString()
    }

    try {
      // Query all user ratings
      const ratings = await this.db.getUserRatings(userId)
      profile.totalRatings = ratings.length

      if (ratings.length === 0) {
        return profile
      }

      // Calculate average rating
      profile.avgRating = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length

      // Aggregate by genres, actors, directors
      for (const rating of ratings) {
        const movieId = rating.movieId
        const score = rating.rating / 5 // Normalize to 0-1

        // Get movie details
        const movie = await this.db.getMovieById(movieId)
        if (!movie) continue

        // Accumulate genre affinity
        if (movie.genres && Array.isArray(movie.genres)) {
          movie.genres.forEach(genre => {
            profile.genres[genre] = (profile.genres[genre] || 0) + score
          })
        }

        // Accumulate actor affinity
        if (movie.cast && Array.isArray(movie.cast)) {
          movie.cast.slice(0, 5).forEach(actor => {
            profile.actors[actor] = (profile.actors[actor] || 0) + score
          })
        }

        // Accumulate director affinity
        if (movie.director) {
          profile.directors[movie.director] = (profile.directors[movie.director] || 0) + score
        }
      }

      // Normalize affinities (divide by number of occurrences)
      Object.keys(profile.genres).forEach(genre => {
        profile.genres[genre] = Math.min(1, profile.genres[genre] / Math.max(1, ratings.length / 9))
      })

      return profile
    } catch (error) {
      this.logger.error(`Error computing profile for user ${userId}`, error)
      return profile
    }
  }

  /**
   * Invalidate user profile cache (call after rating changes)
   */
  async invalidateCache(userId) {
    try {
      const cacheKey = `profile:user:${userId}`
      await this.redis.del(cacheKey)
      this.logger.debug(`Cache invalidated for user ${userId}`)
    } catch (error) {
      this.logger.error(`Error invalidating cache for user ${userId}`, error)
    }
  }

  /**
   * Get profile from Redis cache
   * @private
   */
  async getFromCache(userId) {
    try {
      const cacheKey = `profile:user:${userId}`
      const cached = await this.redis.get(cacheKey)
      return cached ? JSON.parse(cached) : null
    } catch (error) {
      this.logger.debug(`Error reading cache for user ${userId}`, error)
      return null
    }
  }

  /**
   * Save profile to Redis cache
   * @private
   */
  async saveToCache(userId, profile) {
    try {
      const cacheKey = `profile:user:${userId}`
      await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(profile))
      this.logger.debug(`Profile cached for user ${userId}`)
    } catch (error) {
      this.logger.debug(`Error saving cache for user ${userId}`, error)
      // Non-fatal: continue without caching
    }
  }

  /**
   * Get default empty profile
   * @private
   */
  getDefaultProfile() {
    return {
      userId: null,
      genres: {},
      actors: {},
      directors: {},
      avgRating: 0,
      totalRatings: 0,
      computedAt: new Date().toISOString()
    }
  }

  /**
   * Warm cache on startup (optional)
   */
  async warmCache(userIds) {
    try {
      this.logger.info(`Warming cache for ${userIds.length} users`)
      const promises = userIds.map(userId => this.getProfile(userId))
      await Promise.all(promises)
      this.logger.info(`Cache warming complete`)
    } catch (error) {
      this.logger.error(`Error warming cache`, error)
    }
  }
}

module.exports = PreferenceService
