import { useState, useCallback } from 'react'

/**
 * Custom hook for managing recommendation filters
 */
export function useFilters() {
  const [filters, setFilters] = useState({
    genres: [],
    minYear: null,
    maxYear: null,
    maxDuration: null
  })

  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({
      genres: [],
      minYear: null,
      maxYear: null,
      maxDuration: null
    })
  }, [])

  const hasActiveFilters = useCallback(() => {
    return (
      filters.genres.length > 0 ||
      filters.minYear !== null ||
      filters.maxYear !== null ||
      filters.maxDuration !== null
    )
  }, [filters])

  const getFilterSummary = useCallback(() => {
    const parts = []
    if (filters.genres.length > 0) {
      parts.push(`${filters.genres.join(', ')}`)
    }
    if (filters.minYear) {
      parts.push(`from ${filters.minYear}`)
    }
    if (filters.maxYear) {
      parts.push(`until ${filters.maxYear}`)
    }
    if (filters.maxDuration) {
      parts.push(`≤${filters.maxDuration}min`)
    }
    return parts.length > 0 ? `Filtering: ${parts.join(', ')}` : ''
  }, [filters])

  return {
    filters,
    updateFilters,
    clearFilters,
    hasActiveFilters: hasActiveFilters(),
    filterSummary: getFilterSummary()
  }
}
