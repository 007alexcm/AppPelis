import { useState } from 'react'

export default function RecommendationsFlow({ user, token, genres, apiUrl, onBack }) {
  const [userBId, setUserBId] = useState('')
  const [filters, setFilters] = useState({
    genre: '',
    minYear: '',
    maxYear: '',
    maxDuration: ''
  })
  const [recommendations, setRecommendations] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGetRecommendations = async (e) => {
    e.preventDefault()
    setError('')

    const userBIdNum = parseInt(userBId)
    if (!userBIdNum) {
      setError('Please enter User B ID')
      return
    }

    if (userBIdNum === user.id) {
      setError('Cannot generate recommendations with yourself')
      return
    }

    setLoading(true)

    try {
      const payload = {
        token,
        userBId: userBIdNum,
        genre: filters.genre || null,
        minYear: filters.minYear ? parseInt(filters.minYear) : null,
        maxYear: filters.maxYear ? parseInt(filters.maxYear) : null,
        maxDuration: filters.maxDuration ? parseInt(filters.maxDuration) : null
      }

      const response = await fetch(`${apiUrl}/recommendations/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to generate recommendations')
        return
      }

      setRecommendations(data)
    } catch (err) {
      setError('Error fetching recommendations: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const clearFilters = () => {
    setFilters({ genre: '', minYear: '', maxYear: '', maxDuration: '' })
  }

  if (recommendations) {
    return (
      <div>
        <div style={{ textAlign: 'center', fontSize: '1.3em', color: '#333', marginBottom: '20px', fontWeight: '600' }}>
          🍿 Top {recommendations.recommendations.length} for {recommendations.userA} & {recommendations.userB}
        </div>

        <div style={{ marginTop: '30px' }}>
          {recommendations.recommendations.map((movie) => (
            <div key={movie.id} className="movie-card">
              <div className="movie-rank">#{movie.rank}</div>
              <div className="movie-poster">{movie.poster}</div>
              <div className="movie-info">
                <div className="movie-title">{movie.title}</div>
                <div className="movie-meta">
                  <span className="movie-genre">{movie.genre}</span>
                  <span>{movie.releaseYear}</span>
                  <span>{movie.runtime} min</span>
                  <span>⭐ {movie.tmdbRating}/10</span>
                </div>
                <div className="movie-scores">
                  <div className="score">{recommendations.userA}: <span className="score-value">{movie.scoreA.toFixed(1)}/5</span></div>
                  <div className="score">{recommendations.userB}: <span className="score-value">{movie.scoreB.toFixed(1)}/5</span></div>
                  <div className="score"><strong>Joint: <span className="score-value">{movie.jointScore.toFixed(1)}/5</span></strong></div>
                </div>
                <div className="movie-explanation">
                  💡 {movie.explanation}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '20px' }}>
          <button className="btn-secondary" onClick={() => { setRecommendations(null); setError('') }}>
            🔄 Try Again
          </button>
          <button className="btn-secondary" onClick={onBack}>
            ↩️ Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="section">
      <div className="section-title">👥 Select Users</div>
      <div className="form-group">
        <label>Select User B (your friend)</label>
        <input
          type="number"
          id="user-b-id"
          placeholder="Enter their user ID"
          value={userBId}
          onChange={(e) => setUserBId(e.target.value)}
        />
      </div>

      <div className="section-title">🎬 Optional Filters</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
        <div className="form-group">
          <label>Genre</label>
          <select
            value={filters.genre}
            onChange={(e) => setFilters({ ...filters, genre: e.target.value })}
          >
            <option value="">All Genres</option>
            {genres.map(genre => (
              <option key={genre} value={genre}>{genre}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Min Release Year</label>
          <input
            type="number"
            placeholder="e.g. 2015"
            value={filters.minYear}
            onChange={(e) => setFilters({ ...filters, minYear: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label>Max Release Year</label>
          <input
            type="number"
            placeholder="e.g. 2023"
            value={filters.maxYear}
            onChange={(e) => setFilters({ ...filters, maxYear: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label>Max Duration (minutes)</label>
          <input
            type="number"
            placeholder="e.g. 150"
            value={filters.maxDuration}
            onChange={(e) => setFilters({ ...filters, maxDuration: e.target.value })}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
        <button className="btn-primary" onClick={handleGetRecommendations} disabled={loading}>
          {loading ? '⏳ Loading...' : '🎯 Get Recommendations'}
        </button>
        <button
          className="btn-secondary"
          onClick={clearFilters}
          style={{ background: '#ffd6d6', color: '#d32f2f', border: 'none' }}
        >
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="error">
          <strong>❌ Error</strong>
          <p>{error}</p>
        </div>
      )}

      <button className="btn-secondary" onClick={onBack} style={{ width: '100%', marginTop: '10px' }}>
        ↩️ Back
      </button>
    </div>
  )
}
