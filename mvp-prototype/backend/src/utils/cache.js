// cache.js - Cache warming and management utilities

class CacheManager {
  constructor(redis, preferenceService, logger) {
    this.redis = redis
    this.preferenceService = preferenceService
    this.logger = logger
  }

  /**
   * Warm cache for multiple users on startup
   */
  async warmCache(userIds) {
    if (!userIds || userIds.length === 0) {
      this.logger.info('No users to warm cache for')
      return
    }

    try {
      this.logger.info(`Starting cache warming for ${userIds.length} users`)
      const startTime = Date.now()

      // Batch process in groups of 10
      const batchSize = 10
      for (let i = 0; i < userIds.length; i += batchSize) {
        const batch = userIds.slice(i, i + batchSize)
        const promises = batch.map(userId =>
          this.preferenceService.getProfile(userId).catch(err => {
            this.logger.error(`Error warming cache for user ${userId}`, err)
          })
        )
        await Promise.all(promises)
      }

      const elapsed = Date.now() - startTime
      this.logger.info(`Cache warming complete in ${elapsed}ms`)
    } catch (error) {
      this.logger.error('Error during cache warming', error)
    }
  }

  /**
   * Clear all user caches
   */
  async clearAllUserCaches() {
    try {
      const keys = await this.redis.keys('profile:user:*')
      if (keys.length === 0) {
        this.logger.debug('No user caches to clear')
        return
      }

      const pipeline = this.redis.pipeline()
      keys.forEach(key => pipeline.del(key))
      await pipeline.exec()

      this.logger.info(`Cleared ${keys.length} user cache entries`)
    } catch (error) {
      this.logger.error('Error clearing caches', error)
    }
  }

  /**
   * Get cache stats
   */
  async getStats() {
    try {
      const keys = await this.redis.keys('profile:user:*')
      const info = await this.redis.info('memory')

      return {
        cachedProfiles: keys.length,
        redisInfo: info,
      }
    } catch (error) {
      this.logger.error('Error getting cache stats', error)
      return null
    }
  }
}

module.exports = CacheManager
