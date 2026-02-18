import { useState } from 'react'
import GenreSelector from './GenreSelector'

export default function FilterPanel({ onApplyFilters, onClear }) {
  const [isOpen, setIsOpen] = useState(false)
  const [filters, setFilters] = useState({
    genres: [],
    minYear: '',
    maxYear: '',
    maxDuration: ''
  })

  const handleApply = () => {
    onApplyFilters(filters)
    setIsOpen(false)
  }

  const handleClear = () => {
    setFilters({
      genres: [],
      minYear: '',
      maxYear: '',
      maxDuration: ''
    })
    onClear()
  }

  return (
    <div style={{ marginBottom: '20px' }}>
      {/* Mobile: Collapsible accordion */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          padding: '12px',
          background: '#f5f5f5',
          border: '1px solid #ddd',
          borderRadius: '8px',
          cursor: 'pointer',
          fontSize: '16px',
          fontWeight: 'bold',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        🎬 Filters {isOpen ? '▼' : '▶'}
      </button>

      {isOpen && (
        <div style={{
          marginTop: '10px',
          padding: '15px',
          background: '#fafafa',
          borderRadius: '8px',
          border: '1px solid #ddd'
        }}>
          {/* Genre selector */}
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              📽️ Genres
            </label>
            <GenreSelector
              selected={filters.genres}
              onChange={(genres) => setFilters({ ...filters, genres })}
            />
          </div>

          {/* Year range */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px' }}>
                📅 From Year
              </label>
              <input
                type="number"
                placeholder="1900"
                value={filters.minYear}
                onChange={(e) => setFilters({ ...filters, minYear: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: '4px',
                  border: '1px solid #ccc'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px' }}>
                📅 To Year
              </label>
              <input
                type="number"
                placeholder="2024"
                value={filters.maxYear}
                onChange={(e) => setFilters({ ...filters, maxYear: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: '4px',
                  border: '1px solid #ccc'
                }}
              />
            </div>
          </div>

          {/* Duration */}
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              ⏱️ Max Duration (minutes)
            </label>
            <input
              type="number"
              placeholder="150"
              value={filters.maxDuration}
              onChange={(e) => setFilters({ ...filters, maxDuration: e.target.value })}
              style={{
                width: '100%',
                padding: '8px',
                borderRadius: '4px',
                border: '1px solid #ccc'
              }}
            />
          </div>

          {/* Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <button
              onClick={handleApply}
              style={{
                padding: '10px',
                background: '#5c7cff',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              ✓ Apply Filters
            </button>
            <button
              onClick={handleClear}
              style={{
                padding: '10px',
                background: '#ffd6d6',
                color: '#d32f2f',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              ✕ Clear
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
