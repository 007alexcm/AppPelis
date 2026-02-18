import { useState } from 'react'

export default function LoginScreen({ onLogin, apiUrl }) {
  const [tab, setTab] = useState('login')
  const [loginData, setLoginData] = useState({ username: '', password: '' })
  const [registerData, setRegisterData] = useState({ username: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!loginData.username || !loginData.password) {
      setError('Username and password required')
      setLoading(false)
      return
    }

    try {
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginData.username, password: loginData.password })
      })

      const data = await response.json()

      if (!data.success) {
        setError('Invalid username or password')
        return
      }

      onLogin(data.user)
    } catch (err) {
      setError('Login error: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!registerData.username || !registerData.password || !registerData.confirm) {
      setError('All fields required')
      setLoading(false)
      return
    }

    if (registerData.password !== registerData.confirm) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (registerData.password.length < 3) {
      setError('Password must be at least 3 characters')
      setLoading(false)
      return
    }

    try {
      const response = await fetch(`${apiUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: registerData.username, password: registerData.password })
      })

      const data = await response.json()

      if (!data.success) {
        setError('User already exists or registration failed')
        return
      }

      setError('✅ Account created! Now login with your credentials')
      setTimeout(() => {
        setTab('login')
        setRegisterData({ username: '', password: '', confirm: '' })
        setError('')
      }, 2000)
    } catch (err) {
      setError('Registration error: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <h1>🎬 AppPelis</h1>
      <p className="subtitle">Find the perfect movie to watch together</p>

      <div className="section">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
          <button
            className={`btn-secondary ${tab === 'login' ? 'active' : ''}`}
            onClick={() => { setTab('login'); setError('') }}
            style={tab === 'login' ? { background: '#667eea', color: 'white' } : {}}
          >
            Login
          </button>
          <button
            className={`btn-secondary ${tab === 'register' ? 'active' : ''}`}
            onClick={() => { setTab('register'); setError('') }}
            style={tab === 'register' ? { background: '#667eea', color: 'white' } : {}}
          >
            Register
          </button>
        </div>

        {tab === 'login' && (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                placeholder="Enter your username"
                value={loginData.username}
                onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={loginData.password}
                onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
            <p style={{ marginTop: '15px', textAlign: 'center', color: '#666', fontSize: '0.9em' }}>
              Demo: Try username <strong>alice</strong> or <strong>bob</strong> with password <strong>alice123</strong> / <strong>bob123</strong>
            </p>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                placeholder="Choose a username"
                value={registerData.username}
                onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Choose a password"
                value={registerData.password}
                onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input
                type="password"
                placeholder="Confirm your password"
                value={registerData.confirm}
                onChange={(e) => setRegisterData({ ...registerData, confirm: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        )}

        {error && (
          <div className={error.includes('✅') ? 'success' : 'error'} style={{ marginTop: '20px' }}>
            {error.includes('✅') ? error : <>
              <strong>❌ Error</strong>
              <p>{error}</p>
            </>}
          </div>
        )}
      </div>
    </div>
  )
}
