import { useState } from 'react'

export default function InvitationFlow({ user, apiUrl, onTokenCreated }) {
  const [invitation, setInvitation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCreateInvitation = async () => {
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${apiUrl}/invitations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      })

      const data = await response.json()

      if (!data.success) {
        setError('Failed to create invitation')
        return
      }

      setInvitation(data)
      onTokenCreated(data.token)
    } catch (err) {
      setError('Error creating invitation: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('✅ Link copied to clipboard!')
    })
  }

  return (
    <div className="section">
      <div className="section-title">📨 Create Invitation</div>
      <p style={{ marginBottom: '15px', color: '#666' }}>
        Create a link to invite another user for recommendations
      </p>

      {!invitation ? (
        <button
          className="btn-primary"
          onClick={handleCreateInvitation}
          disabled={loading}
          style={{
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            marginBottom: '20px'
          }}
        >
          {loading ? 'Generating...' : 'Generate Invitation Link'}
        </button>
      ) : (
        <div className="success" style={{ marginTop: '20px' }}>
          <strong>✅ Invitation Created!</strong>
          <p style={{ marginTop: '10px' }}>
            Created by: <strong>{invitation.creatorUsername}</strong>
          </p>
          <div style={{
            background: '#fff3e0',
            padding: '20px',
            borderRadius: '8px',
            marginTop: '15px',
            marginBottom: '15px',
            borderLeft: '4px solid #f5a623'
          }}>
            <h3 style={{ color: '#e65100', marginBottom: '10px' }}>
              Share this link with your friend:
            </h3>
            <div style={{
              background: 'white',
              padding: '12px',
              borderRadius: '6px',
              fontFamily: 'monospace',
              fontSize: '0.9em',
              color: '#666',
              border: '1px solid #ddd',
              marginBottom: '10px',
              wordBreak: 'break-all'
            }}>
              {invitation.url}
            </div>
            <button
              style={{
                background: '#f5a623',
                color: 'white',
                padding: '8px 16px',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.9em',
                transition: 'all 0.2s'
              }}
              onClick={() => copyToClipboard(invitation.url)}
              onMouseEnter={(e) => e.target.style.background = '#e67e22'}
              onMouseLeave={(e) => e.target.style.background = '#f5a623'}
            >
              📋 Copy Link
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="error">
          <strong>❌ Error</strong>
          <p>{error}</p>
        </div>
      )}
    </div>
  )
}
