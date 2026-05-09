import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCategories, getGameQuestions, createSession, getResumableSession, getRoomByCode, trackRoomMember } from '../lib/queries'
import { toast } from '../components/Toast'

const DIFF_SEQ = [1, 1, 2, 2, 3]

export default function SetupPage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [selected, setSelected] = useState([])
  const [p1, setP1] = useState('Player 1')
  const [p2, setP2] = useState('Player 2')
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [resumable, setResumable] = useState(null)
  const [room, setRoom] = useState(null)          // active room if joined via link/code
  const [codeInput, setCodeInput] = useState('')   // manual code entry
  const [codeLoading, setCodeLoading] = useState(false)

  // Pick up room from JoinPage if player came via /join/:code
  useEffect(() => {
    const stored = sessionStorage.getItem('trivia_room')
    if (stored) {
      try { setRoom(JSON.parse(stored)) } catch {}
    }
  }, [])

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => toast.error('Failed to load categories'))
      .finally(() => setLoading(false))
  }, [])

  // Check for resumable session when names settle
  const checkResumable = useCallback(async (name1, name2) => {
    if (!name1.trim() || !name2.trim() || name1.trim() === name2.trim()) {
      setResumable(null); return
    }
    try {
      const session = await getResumableSession(name1.trim(), name2.trim())
      setResumable(session)
    } catch { setResumable(null) }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => checkResumable(p1, p2), 600)
    return () => clearTimeout(t)
  }, [p1, p2, checkResumable])

  const toggle = (id) => {
    setSelected(prev =>
      prev.includes(id)
        ? prev.filter(x => x !== id)
        : prev.length >= 5 ? (toast.info('Pick exactly 5 topics'), prev) : [...prev, id]
    )
  }

  const joinByCode = async () => {
    const code = codeInput.trim().toUpperCase()
    if (!code) return
    setCodeLoading(true)
    try {
      const r = await getRoomByCode(code)
      if (!r) { toast.error(`No active room with code "${code}"`); return }
      setRoom(r)
      sessionStorage.setItem('trivia_room', JSON.stringify(r))
      setCodeInput('')
      toast.success(`Joined room: ${r.name}`)
    } catch { toast.error('Could not look up that code') }
    finally { setCodeLoading(false) }
  }

  const leaveRoom = () => {
    setRoom(null)
    sessionStorage.removeItem('trivia_room')
  }

  const resumeGame = () => {
    if (!resumable?.game_state) return
    sessionStorage.setItem('trivia_session', JSON.stringify(resumable.game_state))
    toast.success('Game resumed!')
    navigate('/game')
  }

  const startGame = async () => {
    if (selected.length !== 5) return
    setStarting(true)
    try {
      const [session, questions] = await Promise.all([
        createSession(p1.trim(), p2.trim(), selected, room?.id ?? null),
        getGameQuestions(selected, 5),
      ])
      // Track players as room members (fire-and-forget)
      if (room?.id) {
        trackRoomMember(room.id, p1.trim())
        trackRoomMember(room.id, p2.trim())
      }
      const gameState = {
        sessionId: session.id,
        p1: p1.trim(), p2: p2.trim(),
        selected, questions,
        scores: [0, 0],
        currentPlayer: 0,
        used: {},
        breakdown: Object.fromEntries(selected.map(id => [id, { p1: 0, p2: 0 }])),
        room: room ? { id: room.id, name: room.name, code: room.code } : null,
      }
      sessionStorage.setItem('trivia_session', JSON.stringify(gameState))
      navigate('/game')
    } catch (err) {
      toast.error('Failed to start game: ' + err.message)
    } finally {
      setStarting(false)
    }
  }

  const fmtDate = (ts) => new Date(ts).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  if (loading) return <div className="page"><div className="spinner" /></div>

  return (
    <div className="page" style={{ paddingBottom: '5rem' }}>
      <h1 style={{ marginBottom: '0.2rem' }}>Trivia Night 🎯</h1>
      <p className="muted" style={{ marginBottom: '1.5rem' }}>Pick 5 topics · 5 questions each · most points wins</p>

      {/* ── Room banner ── */}
      {room ? (
        <div style={{ background: 'var(--accentbg)', border: '0.5px solid var(--accentbdr)', borderRadius: 'var(--rl)', padding: '0.875rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent)', marginBottom: 3 }}>Playing in room</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent)' }}>{room.name}</span>
              <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: 'var(--accent)', background: 'rgba(92,107,192,0.15)', padding: '2px 8px', borderRadius: 4 }}>{room.code}</span>
            </div>
            {room.description && <div style={{ fontSize: 12, color: 'var(--accent)', opacity: 0.75, marginTop: 2 }}>{room.description}</div>}
          </div>
          <button className="btn btn-sm" onClick={leaveRoom} style={{ color: 'var(--accent)', borderColor: 'var(--accentbdr)', flexShrink: 0 }}>Leave room</button>
        </div>
      ) : (
        /* ── Manual code entry ── */
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              className="input"
              value={codeInput}
              onChange={e => setCodeInput(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && joinByCode()}
              placeholder="Have a room code? Type it here (e.g. JAZZ42)"
              style={{ flex: 1, fontFamily: codeInput ? 'monospace' : 'inherit', fontWeight: codeInput ? 700 : 400, letterSpacing: codeInput ? '0.1em' : 'normal' }}
            />
            <button className="btn" onClick={joinByCode} disabled={!codeInput.trim() || codeLoading}>
              {codeLoading ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 1.5 }} /> : 'Join'}
            </button>
          </div>
        </div>
      )}

      {/* ── Players ── */}
      <span className="label">Players</span>
      <div className="form-2col" style={{ marginBottom: '1rem' }}>
        {[
          { val: p1, set: setP1, color: 'var(--p1)', label: 'Player 1' },
          { val: p2, set: setP2, color: 'var(--p2)', label: 'Player 2' },
        ].map((pl, i) => (
          <div key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: pl.color, display: 'inline-block' }} />
              {pl.label}
            </label>
            <input
              className="input"
              value={pl.val}
              onChange={e => pl.set(e.target.value)}
              style={{ border: 'none', background: 'transparent', padding: 0, fontSize: 16, fontWeight: 600 }}
            />
          </div>
        ))}
      </div>

      {/* ── Resume banner ── */}
      {resumable && (
        <div style={{ background: 'var(--medbg)', border: '0.5px solid var(--medbdr)', borderRadius: 'var(--rl)', padding: '0.875rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--med)' }}>Unfinished game found</div>
            <div style={{ fontSize: 12, color: 'var(--med)', opacity: 0.85, marginTop: 2 }}>
              {resumable.player1_name} vs {resumable.player2_name} · started {fmtDate(resumable.created_at)} · {resumable.questions_answered} questions answered
            </div>
          </div>
          <button className="btn" onClick={resumeGame} style={{ color: 'var(--med)', borderColor: 'var(--medbdr)', flexShrink: 0 }}>
            Resume →
          </button>
        </div>
      )}

      {/* ── Category grid ── */}
      <span className="label">Choose 5 topics ({selected.length} / 5)</span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 8, marginBottom: '1rem' }}>
        {categories.map(cat => {
          const isSel = selected.includes(cat.id)
          return (
            <div
              key={cat.id}
              onClick={() => toggle(cat.id)}
              style={{
                background: isSel ? 'var(--accentbg)' : 'var(--surface)',
                border: `0.5px solid ${isSel ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius: 'var(--rl)', padding: '0.875rem 1rem',
                cursor: 'pointer', position: 'relative', userSelect: 'none',
                transition: 'border-color 0.12s, background 0.12s',
              }}
            >
              {isSel && <span style={{ position: 'absolute', top: 8, right: 10, color: 'var(--accent)', fontSize: 14 }}>✓</span>}
              <div style={{ fontSize: 20, marginBottom: 4 }}>{cat.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: isSel ? 'var(--accent)' : 'var(--text)', marginBottom: 2 }}>{cat.name}</div>
              <div style={{ fontSize: 11, color: isSel ? 'var(--accent)' : 'var(--text3)', opacity: isSel ? 0.8 : 1 }}>{cat.description}</div>
            </div>
          )
        })}
      </div>

      {/* ── Sticky footer ── */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: 'var(--bg)', borderTop: '0.5px solid var(--border)',
        padding: '0.875rem 1.5rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 10,
      }}>
        <span style={{ fontSize: 13, color: 'var(--text2)' }}>
          {room && <span style={{ color: 'var(--accent)', fontWeight: 600, marginRight: 10 }}>{room.code} ·</span>}
          {selected.length === 5
            ? <span style={{ color: 'var(--easy)', fontWeight: 600 }}>✓ Ready to play!</span>
            : <span>Select <strong>{5 - selected.length}</strong> more topic{5 - selected.length !== 1 ? 's' : ''}</span>
          }
        </span>
        <button className="btn btn-primary" onClick={startGame} disabled={selected.length !== 5 || starting}>
          {starting
            ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 1.5 }} />
            : 'Start game →'}
        </button>
      </div>
    </div>
  )
}
