import { useState, useEffect } from 'react'

export default function GenreSelector({ selected = [], onChange }) {
  const [genres, setGenres] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadGenres()
  }, [])

  const loadGenres = async () => {
    setLoading(true)
    try {
      const response = await fetch('http://localhost:5001/api/genres')
      const data = await response.json()
      setGenres(data.genres || [])
    } catch (error) {
      console.error('Error loading genres:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleGenre = (genre) => {
    if (selected.includes(genre)) {
      onChange(selected.filter(g => g !== genre))
    } else {
      onChange([...selected, genre])
    }
  }

  if (loading) {
    return <div>Loading genres...</div>
  }

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: '8px'
    }}>
      {genres.map(genre => (
        <button
          key={genre}
          onClick={() => toggleGenre(genre)}
          style={{
            padding: '8px 12px',
            background: selected.includes(genre) ? '#5c7cff' : '#f0f0f0',
            color: selected.includes(genre) ? 'white' : '#333',
            border: selected.includes(genre) ? '2px solid #5c7cff' : '1px solid #ccc',
            borderRadius: '20px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: selected.includes(genre) ? 'bold' : 'normal',
            transition: 'all 0.2s'
          }}
        >
          {selected.includes(genre) ? '✓ ' : ''}{genre}
        </button>
      ))}
    </div>
  )
}
