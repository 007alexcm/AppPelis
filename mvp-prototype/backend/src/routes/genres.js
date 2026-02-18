// genres.js - Genre endpoints

const express = require('express')
const router = express.Router()
const { authenticate } = require('../middleware/authenticate')

// Cache for genres (loaded once at startup)
let genresCache = null
const CACHE_TTL = 24 * 60 * 60 * 1000 // 24 hours

const TMDB_GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Drama',
  'Horror',
  'Romance',
  'Sci-Fi',
  'Thriller',
  'Western',
  'Documentary',
  'Family',
  'Fantasy',
  'History',
  'Music',
  'Mystery',
  'War'
]

/**
 * GET /api/v1/genres
 * Get list of available genres
 */
router.get('/genres', authenticate, (req, res) => {
  try {
    // Return cached genres
    res.json({
      success: true,
      genres: TMDB_GENRES,
      cached: true,
      cachedAt: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error fetching genres:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to fetch genres'
    })
  }
})

module.exports = router
