import { useState, useEffect } from 'react'
import { getSessions, archiveSession, deleteSession } from '../../lib/queries'
import { toast } from '../../components/Toast'

const TABS = ['active', 'archived']

export default function AdminSessions() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('active')

  const load = (includeArchived) => {
    setLoading(true)
    getSessions({ limit: 100, includeArchived })
      .then(data => setSessions(includeArchived ? data.filter(s => s.archived) : data.filter(s => !s.archived)))
      .catch(e => toast.error(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(tab === 'archived') }, [tab])

  const handleArchive = async (id) => {
    try {
      await archiveSession(id)
      setSessions(prev => prev.filter(s => s.id !== id))
      toast.success('Session archived')
    } catch (e) { toast.error(e.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Permanently delete this session? This cannot be undone.')) return
    try {
      await deleteSession(id)
      setSessions(prev => prev.filter(s => s.id !== id))
      toast.success('Session deleted')
    } catch (e) { toast.error(e.message) }
  }

  const handleBulkArchive = async (olderThanDays) => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - olderThanDays)
    const toArchive = sessions.filter(s => s.completed && new Date(s.created_at) < cutoff)
    if (!toArchive.length) { toast.info('No sessions match that criteria'); return }
    if (!confirm(`Archive ${toArchive.length} completed sessions older than ${olderThanDays} days?`)) return
    try {
      await Promise.all(toArchive.map(s => archiveSession(s.id)))
      setSessions(prev => prev.filter(s => !toArchive.find(a => a.id === s.id)))
      toast.success(`Archived ${toArchive.length} sessions`)
    } catch (e) { toast.error(e.message) }
  }

  const fmt = (ts) => !ts ? '—' : new Date(ts).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  const duration = (s) => {
    if (!s.completed_at) return 'In progress'
    const ms = new Date(s.completed_at) - new Date(s.created_at)
    const mins = Math.round(ms / 60000)
    return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`
  }

  const winner = (s) => {
    if (!s.completed) return <span style={{ color: 'var(--text3)' }}>—</span>
    if (s.player1_score === s.player2_score) return <span style={{ color: 'var(--text2)' }}>Tie</span>
    const w = s.player1_score > s.player2_score ? s.player1_name : s.player2_name
    return <span style={{ color: 'var(--easy)', fontWeight: 600 }}>🏆 {w}</span>
  }

  const incomplete = sessions.filter(s => !s.completed)
  const completed = sessions.filter(s => s.completed)

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: 8 }}>
        <h2>Session history</h2>
        {tab === 'active' && sessions.length > 0 && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-sm" onClick={() => handleBulkArchive(30)}>Archive older than 30 days</button>
            <button className="btn btn-sm" onClick={() => handleBulkArchive(7)}>Archive older than 7 days</button>
          </div>
        )}
      </div>

      <div className="tabs">
        {TABS.map(t => (
          <button key={t} className={`tab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
            {t === 'active' ? 'Active sessions' : 'Archived'}
          </button>
        ))}
      </div>

      {loading
        ? <div style={{ textAlign: 'center', padding: '2rem' }}><div className="spinner" /></div>
        : sessions.length === 0
          ? <div className="empty"><div className="empty-icon">📋</div><p>{tab === 'archived' ? 'No archived sessions.' : 'No sessions yet.'}</p></div>
          : (
            <div>
              {/* In-progress sessions callout */}
              {tab === 'active' && incomplete.length > 0 && (
                <div style={{ background: 'var(--medbg)', border: '0.5px solid var(--medbdr)', borderRadius: 'var(--rl)', padding: '0.875rem 1rem', marginBottom: '1rem' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--med)', marginBottom: 4 }}>
                    {incomplete.length} in-progress session{incomplete.length !== 1 ? 's' : ''}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--med)', opacity: 0.85 }}>
                    These games were interrupted. Players can resume them from the setup screen if they use the same names.
                  </div>
                </div>
              )}

              <div className="card" style={{ padding: 0 }}>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Players</th>
                        <th>Score</th>
                        <th>Winner</th>
                        <th>Duration</th>
                        <th>Questions</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {sessions.map(s => (
                        <tr key={s.id}>
                          <td style={{ whiteSpace: 'nowrap', color: 'var(--text2)', fontSize: 12 }}>{fmt(s.created_at)}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{s.player1_name} <span style={{ color: 'var(--text3)' }}>vs</span> {s.player2_name}</td>
                          <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{s.player1_score} – {s.player2_score}</td>
                          <td>{winner(s)}</td>
                          <td style={{ color: 'var(--text2)', whiteSpace: 'nowrap' }}>{duration(s)}</td>
                          <td style={{ color: 'var(--text2)' }}>{s.questions_answered}</td>
                          <td>
                            <span className={`badge ${s.completed ? 'badge-easy' : s.game_state ? 'badge-med' : 'badge-inactive'}`}>
                              {s.completed ? 'Complete' : s.game_state ? 'Resumable' : 'Abandoned'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, whiteSpace: 'nowrap' }}>
                              {tab === 'active' && (
                                <button className="btn btn-sm" onClick={() => handleArchive(s.id)}>Archive</button>
                              )}
                              <button className="btn btn-sm btn-danger" onClick={() => handleDelete(s.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {tab === 'active' && (
                <div style={{ marginTop: '0.75rem', fontSize: 12, color: 'var(--text3)' }}>
                  {completed.length} completed · {incomplete.length} in progress · {sessions.length} total
                </div>
              )}
            </div>
          )
      }
    </div>
  )
}
