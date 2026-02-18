import { useState, useEffect } from 'react'
import LoginScreen from './components/LoginScreen'
import MainApp from './components/MainApp'

const API_URL = 'http://localhost:5001/api'

function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is logged in (from localStorage)
    const savedUser = localStorage.getItem('apppelis_user')
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser))
    }
    setLoading(false)
  }, [])

  const handleLogin = (user) => {
    setCurrentUser(user)
    localStorage.setItem('apppelis_user', JSON.stringify(user))
  }

  const handleLogout = () => {
    setCurrentUser(null)
    localStorage.removeItem('apppelis_user')
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <div className="spinner"></div>
          Loading AppPelis...
        </div>
      </div>
    )
  }

  return (
    <>
      {!currentUser ? (
        <LoginScreen onLogin={handleLogin} apiUrl={API_URL} />
      ) : (
        <MainApp user={currentUser} onLogout={handleLogout} apiUrl={API_URL} />
      )}
    </>
  )
}

export default App
