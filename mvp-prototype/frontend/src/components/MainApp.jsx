import { useState, useEffect } from 'react'
import InvitationFlow from './InvitationFlow'
import RecommendationsFlow from './RecommendationsFlow'

export default function MainApp({ user, onLogout, apiUrl }) {
  const [step, setStep] = useState('invitation')
  const [currentToken, setCurrentToken] = useState(null)
  const [genres, setGenres] = useState([])

  useEffect(() => {
    // Load genres
    loadGenres()

    // Check if token in URL
    const params = new URLSearchParams(window.location.search)
    const tokenFromUrl = params.get('token')
    if (tokenFromUrl) {
      setCurrentToken(tokenFromUrl)
      setStep('recommendations')
    }
  }, [])

  const loadGenres = async () => {
    try {
      const response = await fetch(`${apiUrl}/genres`)
      const data = await response.json()
      setGenres(data.genres || [])
    } catch (err) {
      console.error('Error loading genres:', err)
    }
  }

  const handleInvitationCreated = (token) => {
    setCurrentToken(token)
    setTimeout(() => setStep('recommendations'), 1500)
  }

  const handleBack = () => {
    setStep('invitation')
    setCurrentToken(null)
  }

  return (
    <div className="container">
      <div className="header">
        <h1>🎬 AppPelis</h1>
        <button className="logout-btn" onClick={onLogout}>
          🚪 Logout
        </button>
      </div>
      <p className="subtitle">Find the perfect movie to watch together</p>

      {step === 'invitation' && (
        <InvitationFlow
          user={user}
          apiUrl={apiUrl}
          onTokenCreated={handleInvitationCreated}
        />
      )}

      {step === 'recommendations' && currentToken && (
        <RecommendationsFlow
          user={user}
          token={currentToken}
          genres={genres}
          apiUrl={apiUrl}
          onBack={handleBack}
        />
      )}
    </div>
  )
}
