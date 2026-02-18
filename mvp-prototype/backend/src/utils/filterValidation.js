// filterValidation.js - Validate filter parameters

function validateFilters(filters) {
  const errors = []

  if (!filters) return { valid: true }

  // Validate genres
  if (filters.genres) {
    if (!Array.isArray(filters.genres)) {
      errors.push('genres must be an array')
    } else if (filters.genres.length > 5) {
      errors.push('maximum 5 genres allowed')
    } else if (!filters.genres.every(g => typeof g === 'string')) {
      errors.push('all genres must be strings')
    }
  }

  // Validate year range
  if (filters.minYear) {
    const year = parseInt(filters.minYear)
    if (isNaN(year) || year < 1900 || year > 2100) {
      errors.push('minYear must be between 1900 and 2100')
    }
  }

  if (filters.maxYear) {
    const year = parseInt(filters.maxYear)
    if (isNaN(year) || year < 1900 || year > 2100) {
      errors.push('maxYear must be between 1900 and 2100')
    }
  }

  // Validate min <= max
  if (filters.minYear && filters.maxYear) {
    if (parseInt(filters.minYear) > parseInt(filters.maxYear)) {
      errors.push('minYear must be less than or equal to maxYear')
    }
  }

  // Validate duration
  if (filters.maxDuration) {
    const duration = parseInt(filters.maxDuration)
    if (isNaN(duration) || duration < 1 || duration > 500) {
      errors.push('maxDuration must be between 1 and 500 minutes')
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

module.exports = { validateFilters }
