import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getRoomByCode } from '../lib/queries'
import { toast } from '../components/Toast'

export default function JoinPage() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!code) { navigate('/'); return }
    getRoomByCode(code)
      .then(r => {
        if (!r) { setNotFound(true); return }
        setRoom(r)
        // Store the room in sessionStorage so SetupPage picks it up
        sessionStorage.setItem('trivia_room', JSON.stringify(r))
      })
      .catch(() => toast.error('Could not look up that room code'))
      .finally(() => setLoading(false))
  }, [code, navigate])

  if (loading) return (
    <div className="page" style={{ maxWidth: 440, paddingTop: '3rem', textAlign: 'center' }}>
      <div className="spinner" style={{ margin: '0 auto' }} />
    </div>
  )

  if (notFound) return (
    <div className="page" style={{ maxWidth: 440, paddingTop: '3rem' }}>
      <div className="empty">
        <div className="empty-icon">🤔</div>
        <h2 style={{ marginBottom: '0.5rem' }}>Room not found</h2>
        <p className="muted" style={{ marginBottom: '1.5rem' }}>
          The code <strong>{code?.toUpperCase()}</strong> doesn't match any active room.
          Double-check the link or ask the host for the code.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Go home</button>
      </div>
    </div>
  )

  return (
    <div className="page" style={{ maxWidth: 440, paddingTop: '3rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ fontSize: 40, marginBottom: '0.5rem' }}>🎯</div>
        <h1 style={{ marginBottom: '0.25rem' }}>You're in!</h1>
        <p className="muted">You've joined a room. Set up your game below.</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
        <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text3)', marginBottom: 6 }}>Room</div>
        <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{room.name}</div>
        <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'monospace', color: 'var(--accent)', background: 'var(--accentbg)', display: 'inline-block', padding: '3px 10px', borderRadius: 6 }}>{room.code}</div>
        {room.description && (
          <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>{room.description}</p>
        )}
      </div>

      <div className="btn-row" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={() => { sessionStorage.removeItem('trivia_room'); navigate('/') }}>
          Play without a room
        </button>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Set up my game →
        </button>
      </div>
    </div>
  )
}
