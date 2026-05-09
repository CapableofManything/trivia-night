import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { updateSession, saveGameState } from '../lib/queries'

const DIFF_PTS  = [0, 100, 200, 300]
const DIFF_LABELS = ['', 'Easy', 'Medium', 'Hard']
const DIFF_SEQ  = [1, 1, 2, 2, 3]

export default function GamePage() {
  const navigate = useNavigate()
  const [G, setG] = useState(null)
  const [modal, setModal] = useState(null) // { cat, qi, diff, q }
  const [revealed, setRevealed] = useState(false)
  const [hinted, setHinted] = useState(false)

  useEffect(() => {
    const raw = sessionStorage.getItem('trivia_session')
    if (!raw) { navigate('/'); return }
    setG(JSON.parse(raw))
  }, [navigate])

  const persist = useCallback((newG) => {
    setG(newG)
    sessionStorage.setItem('trivia_session', JSON.stringify(newG))
    // Save to Supabase after every answer — enables resume after browser close
    if (newG.sessionId) {
      saveGameState(newG.sessionId, newG).catch(() => {})
    }
  }, [])

  const openQuestion = (cat, qi, diff, q) => {
    setModal({ cat, qi, diff, q })
    setRevealed(false)
    setHinted(false)
  }

  const closeModal = () => setModal(null)

  const markAnswer = (correct) => {
    const pts = correct ? DIFF_PTS[modal.diff] : 0
    const cur = G.currentPlayer
    const newScores = [...G.scores]
    newScores[cur] += pts

    const newBreakdown = { ...G.breakdown }
    if (correct) {
      newBreakdown[modal.cat] = { ...newBreakdown[modal.cat] }
      if (cur === 0) newBreakdown[modal.cat].p1 += pts
      else newBreakdown[modal.cat].p2 += pts
    }

    const newUsed = { ...G.used, [`${modal.cat}_${modal.qi}`]: true }
    const totalAnswered = Object.keys(newUsed).length
    const totalQuestions = G.selected.length * DIFF_SEQ.length
    const newG = { ...G, scores: newScores, used: newUsed, breakdown: newBreakdown, currentPlayer: 1 - cur }

    persist(newG)
    setModal(null)

    if (totalAnswered >= totalQuestions) {
      // Save final scores to Supabase session
      updateSession(G.sessionId, {
        player1_score: newScores[0],
        player2_score: newScores[1],
        questions_answered: totalAnswered,
        completed: true,
        completed_at: new Date().toISOString(),
      }).catch(() => {})
      sessionStorage.setItem('trivia_session', JSON.stringify({ ...newG }))
      navigate('/results')
    }
  }

  if (!G) return <div className="page"><div className="spinner" /></div>

  const categories = G.selected.map(id => {
    const qs = G.questions[id] || []
    return { id, questions: qs }
  })
  const totalAnswered = Object.keys(G.used).length
  const totalQuestions = G.selected.length * DIFF_SEQ.length
  const curName = G.currentPlayer === 0 ? G.p1 : G.p2
  const curColor = G.currentPlayer === 0 ? 'var(--p1)' : 'var(--p2)'
  const curBg = G.currentPlayer === 0 ? 'var(--p1bg)' : 'var(--p2bg)'
  const curDk = G.currentPlayer === 0 ? 'var(--p1dk)' : 'var(--p2dk)'

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '0.5px solid var(--border)', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ minWidth: 140 }}>
          <div style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 600, marginBottom: 4 }}>PROGRESS</div>
          <div className="prog-wrap" style={{ width: 140 }}><div className="prog-bar" style={{ width: `${(totalAnswered / totalQuestions) * 100}%` }} /></div>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>{totalAnswered} / {totalQuestions} answered</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {[0, 1].map(i => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 7, padding: '5px 12px',
              borderRadius: 999, border: `0.5px solid ${G.currentPlayer === i ? (i === 0 ? 'var(--p1)' : 'var(--p2)') : 'var(--border)'}`,
              background: G.currentPlayer === i ? (i === 0 ? 'var(--p1bg)' : 'var(--p2bg)') : 'var(--surface)',
            }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: i === 0 ? 'var(--p1)' : 'var(--p2)', display: 'inline-block' }} />
              <span style={{ fontSize: 12, color: G.currentPlayer === i ? (i === 0 ? 'var(--p1dk)' : 'var(--p2dk)') : 'var(--text2)' }}>{i === 0 ? G.p1 : G.p2}</span>
              <span style={{ fontSize: 17, fontWeight: 700, color: G.currentPlayer === i ? (i === 0 ? 'var(--p1dk)' : 'var(--p2dk)') : 'var(--text)' }}>{G.scores[i]}</span>
            </div>
          ))}
        </div>
        <button className="btn btn-sm" onClick={() => { if (confirm('End game early?')) navigate('/results') }}>End game</button>
      </div>

      {/* Turn banner */}
      <div style={{ borderRadius: 'var(--r)', padding: '8px 12px', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8, border: `0.5px solid ${curColor}`, background: curBg, color: curDk, fontSize: 13, fontWeight: 500 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: curColor, display: 'inline-block', flexShrink: 0 }} />
        {curName}'s turn to answer
      </div>

      {/* Board */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${G.selected.length}, 1fr)`, gap: 7 }}>
        {categories.map(({ id, questions }) => {
          // Find category metadata from session storage (we stored the raw question objects)
          const firstQ = questions[0]
          return (
            <div key={id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--r)', padding: '7px 5px', textAlign: 'center', fontSize: 11, fontWeight: 600, minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1.3, color: 'var(--text2)' }}>
                {id}
              </div>
              {DIFF_SEQ.map((diff, qi) => {
                const usedKey = `${id}_${qi}`
                const isUsed = !!G.used[usedKey]
                const q = questions[qi]
                const diffColors = {
                  1: { color: 'var(--easy)', bg: 'var(--easybg)', border: 'var(--easybdr)' },
                  2: { color: 'var(--med)',  bg: 'var(--medbg)',  border: 'var(--medbdr)' },
                  3: { color: 'var(--hard)', bg: 'var(--hardbg)', border: 'var(--hardbdr)' },
                }
                const dc = diffColors[diff]
                return (
                  <div
                    key={qi}
                    onClick={() => !isUsed && q && openQuestion(id, qi, diff, q)}
                    style={{
                      borderRadius: 'var(--r)', textAlign: 'center', padding: '12px 4px',
                      fontSize: isUsed ? 16 : 13, fontWeight: isUsed ? 400 : 700,
                      cursor: isUsed || !q ? 'default' : 'pointer',
                      border: `0.5px solid ${isUsed ? 'var(--border)' : dc.border}`,
                      background: isUsed ? 'var(--surface2)' : dc.bg,
                      color: isUsed ? 'var(--text3)' : dc.color,
                      transition: 'filter 0.1s, transform 0.1s',
                    }}
                    onMouseEnter={e => { if (!isUsed && q) { e.currentTarget.style.filter = 'brightness(0.95)'; e.currentTarget.style.transform = 'translateY(-1px)' }}}
                    onMouseLeave={e => { e.currentTarget.style.filter = ''; e.currentTarget.style.transform = '' }}
                  >
                    {isUsed ? '✓' : `${DIFF_PTS[diff]}`}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      {/* Question modal */}
      {modal && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget && revealed) closeModal() }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(40,30,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <div style={{ background: 'var(--surface)', borderRadius: 'var(--rl)', padding: '1.75rem', maxWidth: 540, width: '100%', border: '0.5px solid var(--border)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
              {modal.cat} · {DIFF_LABELS[modal.diff]} · {DIFF_PTS[modal.diff]} pts
            </div>
            <div style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.45, marginBottom: '1.25rem' }}>
              {modal.q.question}
            </div>

            {hinted && (
              <div style={{ background: 'var(--medbg)', border: '0.5px solid var(--medbdr)', borderRadius: 'var(--r)', padding: '0.65rem 0.9rem', fontSize: 13, color: 'var(--med)', marginBottom: '1rem' }}>
                💡 {modal.q.hint || 'No hint available'}
              </div>
            )}

            {revealed && (
              <div style={{ background: 'var(--easybg)', border: '0.5px solid var(--easybdr)', borderRadius: 'var(--r)', padding: '0.9rem 1rem', marginBottom: '1rem' }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--easy)' }}>✓ {modal.q.answer}</div>
                {modal.q.fun_fact && <div style={{ fontSize: 12, color: 'var(--easy)', marginTop: 5, opacity: 0.85 }}>🧠 {modal.q.fun_fact}</div>}
              </div>
            )}

            {!revealed ? (
              <div className="btn-row">
                {!hinted && <button className="btn" onClick={() => setHinted(true)}>💡 Hint</button>}
                <button className="btn btn-primary" onClick={() => setRevealed(true)}>Reveal answer</button>
              </div>
            ) : (
              <div className="btn-row" style={{ marginTop: 8 }}>
                <span style={{ fontSize: 12, color: 'var(--text2)', marginRight: 'auto' }}>Did <strong>{curName}</strong> get it?</span>
                <button className="btn btn-danger" onClick={() => markAnswer(false)}>✗ Nope</button>
                <button className="btn btn-success" onClick={() => markAnswer(true)}>✓ Got it!</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
