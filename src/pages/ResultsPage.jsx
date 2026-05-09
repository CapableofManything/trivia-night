import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCategories } from '../lib/queries'

export default function ResultsPage() {
  const navigate = useNavigate()
  const [G, setG] = useState(null)
  const [cats, setCats] = useState([])

  useEffect(() => {
    const raw = sessionStorage.getItem('trivia_session')
    if (!raw) { navigate('/'); return }
    setG(JSON.parse(raw))
    getCategories().then(setCats).catch(() => {})
  }, [navigate])

  if (!G) return <div className="page"><div className="spinner" /></div>

  const winner = G.scores[0] > G.scores[1] ? 0 : G.scores[1] > G.scores[0] ? 1 : -1
  const players = [
    { name: G.p1, score: G.scores[0], color: 'var(--p1)', bg: 'var(--p1bg)', dk: 'var(--p1dk)', isWinner: winner === 0 },
    { name: G.p2, score: G.scores[1], color: 'var(--p2)', bg: 'var(--p2bg)', dk: 'var(--p2dk)', isWinner: winner === 1 },
  ]

  const catMap = Object.fromEntries(cats.map(c => [c.id, c]))

  return (
    <div className="page">
      <h1 style={{ marginBottom: '0.2rem' }}>Game over! 🏆</h1>
      <p className="muted" style={{ marginBottom: '1.25rem' }}>Here's the final score</p>

      <div className="form-2col" style={{ marginBottom: '1.25rem' }}>
        {players.map((p, i) => (
          <div key={i} style={{ background: p.isWinner ? 'var(--winbg)' : 'var(--surface)', border: `0.5px solid ${p.isWinner ? 'var(--winbdr)' : 'var(--border)'}`, borderRadius: 'var(--rl)', padding: '1.25rem', textAlign: 'center' }}>
            {p.isWinner && <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--win)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>🏆 Winner</div>}
            {winner === -1 && <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>Tied!</div>}
            <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 4 }}>{p.name}</div>
            <div style={{ fontSize: 48, fontWeight: 700, color: p.isWinner ? 'var(--win)' : 'var(--text)' }}>{p.score}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>points</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Category breakdown</h3>
        {G.selected.map(id => {
          const cat = catMap[id]
          const bd = G.breakdown?.[id] || { p1: 0, p2: 0 }
          return (
            <div key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '0.5px solid var(--border)', fontSize: 12 }}>
              <span>{cat ? `${cat.icon} ${cat.name}` : id}</span>
              <span style={{ color: 'var(--text2)' }}>
                {G.p1}: <strong>{bd.p1}</strong>
                <span style={{ margin: '0 8px', color: 'var(--text3)' }}>·</span>
                {G.p2}: <strong>{bd.p2}</strong>
              </span>
            </div>
          )
        })}
      </div>

      <div className="btn-row">
        <button className="btn" onClick={() => { sessionStorage.removeItem('trivia_session'); navigate('/') }}>← New game</button>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Play again →</button>
      </div>
    </div>
  )
}
