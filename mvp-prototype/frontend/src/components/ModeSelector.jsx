import { useState, useEffect } from 'react'

const MODES = [
  {
    id: 'balanced',
    name: 'Balanced',
    description: 'Equal weight to both preferences and movie quality',
    icon: '⚖️'
  },
  {
    id: 'rating-focused',
    name: 'Rating-Focused',
    description: 'Prioritizes highly-rated movies from IMDb/TMDB',
    icon: '⭐'
  },
  {
    id: 'preference-focused',
    name: 'Preference-Focused',
    description: 'Emphasizes your personal taste (needs 20+ ratings)',
    icon: '👤'
  }
]

export default function ModeSelector({ selectedMode = 'balanced', onModeChange }) {
  const [mode, setMode] = useState(selectedMode)

  const handleModeChange = (newMode) => {
    setMode(newMode)
    onModeChange(newMode)
  }

  return (
    <div style={{ marginBottom: '20px' }}>
      <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '10px' }}>
        🎯 Recommendation Mode
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
        {MODES.map(m => (
          <button
            key={m.id}
            onClick={() => handleModeChange(m.id)}
            style={{
              padding: '12px',
              background: mode === m.id ? '#5c7cff' : '#f5f5f5',
              color: mode === m.id ? 'white' : '#333',
              border: mode === m.id ? '2px solid #5c7cff' : '1px solid #ddd',
              borderRadius: '8px',
              cursor: 'pointer',
              textAlign: 'left'
            }}
          >
            <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
              {m.icon} {m.name}
            </div>
            <div style={{ fontSize: '13px', opacity: 0.8 }}>
              {m.description}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
