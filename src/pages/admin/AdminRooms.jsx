import { useState, useEffect } from 'react'
import { getRooms, createRoom, closeRoom, reopenRoom, deleteRoom, getRoomWithStats, generateRoomCode } from '../../lib/queries'
import { toast } from '../../components/Toast'

export default function AdminRooms() {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', code: '', description: '' })
  const [showForm, setShowForm] = useState(false)
  const [expanded, setExpanded] = useState(null) // room id with stats open
  const [expandedData, setExpandedData] = useState(null)
  const [expandLoading, setExpandLoading] = useState(false)

  const load = () => {
    setLoading(true)
    getRooms().then(setRooms).catch(e => toast.error(e.message)).finally(() => setLoading(false))
  }

  useEffect(load, [])
  useEffect(() => { setForm(f => ({ ...f, code: generateRoomCode() })) }, [showForm])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.code.trim()) return
    setCreating(true)
    try {
      const r = await createRoom({ name: form.name.trim(), code: form.code.trim(), description: form.description.trim() })
      toast.success(`Room "${r.name}" created!`)
      setShowForm(false)
      setForm({ name: '', code: '', description: '' })
      load()
    } catch (err) {
      toast.error(err.message.includes('unique') ? 'That code is already taken — try another' : err.message)
    } finally {
      setCreating(false)
    }
  }

  const handleToggleActive = async (room) => {
    try {
      room.active ? await closeRoom(room.id) : await reopenRoom(room.id)
      toast.success(room.active ? 'Room closed' : 'Room reopened')
      load()
    } catch (e) { toast.error(e.message) }
  }

  const handleDelete = async (room) => {
    if (!confirm(`Delete "${room.name}"? All sessions in this room will be unlinked.`)) return
    try {
      await deleteRoom(room.id)
      toast.success('Room deleted')
      load()
    } catch (e) { toast.error(e.message) }
  }

  const toggleExpand = async (roomId) => {
    if (expanded === roomId) { setExpanded(null); setExpandedData(null); return }
    setExpanded(roomId)
    setExpandLoading(true)
    try {
      const data = await getRoomWithStats(roomId)
      setExpandedData(data)
    } catch (e) { toast.error(e.message) }
    finally { setExpandLoading(false) }
  }

  const copyLink = (code) => {
    const url = `${window.location.origin}/join/${code}`
    navigator.clipboard.writeText(url).then(() => toast.success('Link copied!'))
  }

  const fmt = (ts) => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const fmtFull = (ts) => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <h2>Rooms</h2>
        <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
          {showForm ? 'Cancel' : '+ New room'}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginBottom: '0.75rem' }}>Create room</h3>
          <form onSubmit={handleCreate}>
            <div className="form-2col">
              <div className="field">
                <label>Room name</label>
                <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Friday Crew" required autoFocus />
              </div>
              <div className="field">
                <label>Join code</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="input"
                    value={form.code}
                    onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))}
                    placeholder="JAZZ42"
                    maxLength={10}
                    style={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: '0.08em', flex: 1 }}
                    required
                  />
                  <button type="button" className="btn btn-sm" onClick={() => setForm(f => ({ ...f, code: generateRoomCode() }))}>
                    Shuffle
                  </button>
                </div>
              </div>
            </div>
            <div className="field">
              <label>Description (optional)</label>
              <input className="input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="e.g. The gang's weekly trivia night" />
            </div>
            <div style={{ background: 'var(--surface2)', borderRadius: 'var(--r)', padding: '0.65rem 0.875rem', marginBottom: '0.875rem', fontSize: 12, color: 'var(--text2)' }}>
              Share link: <span style={{ fontFamily: 'monospace', color: 'var(--accent)' }}>{window.location.origin}/join/{form.code || 'CODE'}</span>
            </div>
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? <span className="spinner" style={{ width: 14, height: 14, borderWidth: 1.5 }} /> : 'Create room'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading
        ? <div style={{ textAlign: 'center', padding: '2rem' }}><div className="spinner" /></div>
        : rooms.length === 0
          ? (
            <div className="empty">
              <div className="empty-icon">🚪</div>
              <p>No rooms yet. Create one to get a shareable link for friends.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {rooms.map(room => (
                <div key={room.id} className="card" style={{ padding: 0, opacity: room.active ? 1 : 0.65 }}>
                  {/* Room header row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0.875rem 1rem', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 15, fontWeight: 700 }}>{room.name}</span>
                        <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: 'var(--accent)', background: 'var(--accentbg)', padding: '2px 8px', borderRadius: 4 }}>{room.code}</span>
                        <span className={`badge ${room.active ? 'badge-easy' : 'badge-inactive'}`}>
                          {room.active ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      {room.description && <div style={{ fontSize: 12, color: 'var(--text2)' }}>{room.description}</div>}
                      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>Created {fmt(room.created_at)}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                      {room.active && (
                        <button className="btn btn-sm" onClick={() => copyLink(room.code)}>
                          Copy link
                        </button>
                      )}
                      <button className="btn btn-sm" onClick={() => toggleExpand(room.id)}>
                        {expanded === room.id ? 'Hide' : 'History'}
                      </button>
                      <button className="btn btn-sm" onClick={() => handleToggleActive(room)}>
                        {room.active ? 'Close' : 'Reopen'}
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(room)}>Delete</button>
                    </div>
                  </div>

                  {/* Share link strip */}
                  {room.active && (
                    <div style={{ background: 'var(--accentbg)', borderTop: '0.5px solid var(--accentbdr)', padding: '6px 1rem', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: 'var(--text3)' }}>Share:</span>
                      <span style={{ fontFamily: 'monospace', color: 'var(--accent)', flex: 1 }}>
                        {window.location.origin}/join/{room.code}
                      </span>
                      <button className="btn btn-sm" style={{ padding: '3px 10px' }} onClick={() => copyLink(room.code)}>Copy</button>
                    </div>
                  )}

                  {/* Expanded history */}
                  {expanded === room.id && (
                    <div style={{ borderTop: '0.5px solid var(--border)', padding: '0.875rem 1rem' }}>
                      {expandLoading
                        ? <div style={{ textAlign: 'center', padding: '1rem' }}><div className="spinner" /></div>
                        : expandedData && (
                          <>
                            {/* Stats row */}
                            <div style={{ display: 'flex', gap: 16, marginBottom: '0.875rem', flexWrap: 'wrap' }}>
                              {[
                                { label: 'Total rounds', val: expandedData.sessions.length },
                                { label: 'Completed', val: expandedData.sessions.filter(s => s.completed).length },
                                { label: 'Players', val: expandedData.members.length },
                              ].map(stat => (
                                <div key={stat.label} style={{ background: 'var(--surface2)', borderRadius: 'var(--r)', padding: '0.5rem 0.875rem', minWidth: 80 }}>
                                  <div style={{ fontSize: 20, fontWeight: 700 }}>{stat.val}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{stat.label}</div>
                                </div>
                              ))}
                              {expandedData.members.length > 0 && (
                                <div style={{ background: 'var(--surface2)', borderRadius: 'var(--r)', padding: '0.5rem 0.875rem' }}>
                                  <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>Members</div>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                    {expandedData.members.map(m => (
                                      <span key={m.id} style={{ background: 'var(--accentbg)', color: 'var(--accent)', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999 }}>{m.player_name}</span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Sessions table */}
                            {expandedData.sessions.length === 0
                              ? <p className="muted" style={{ fontSize: 13 }}>No rounds played yet in this room.</p>
                              : (
                                <div style={{ overflowX: 'auto' }}>
                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                                    <thead>
                                      <tr>
                                        {['Date', 'Players', 'Score', 'Winner', 'Status'].map(h => (
                                          <th key={h} style={{ textAlign: 'left', padding: '6px 8px', borderBottom: '0.5px solid var(--border)', fontWeight: 600, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: 10 }}>{h}</th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {expandedData.sessions.map(s => {
                                        const w = s.player1_score > s.player2_score ? s.player1_name
                                          : s.player2_score > s.player1_score ? s.player2_name : 'Tie'
                                        return (
                                          <tr key={s.id}>
                                            <td style={{ padding: '7px 8px', borderBottom: '0.5px solid var(--border)', color: 'var(--text2)', whiteSpace: 'nowrap' }}>{fmtFull(s.created_at)}</td>
                                            <td style={{ padding: '7px 8px', borderBottom: '0.5px solid var(--border)', whiteSpace: 'nowrap' }}>{s.player1_name} vs {s.player2_name}</td>
                                            <td style={{ padding: '7px 8px', borderBottom: '0.5px solid var(--border)', fontWeight: 600, whiteSpace: 'nowrap' }}>{s.player1_score} – {s.player2_score}</td>
                                            <td style={{ padding: '7px 8px', borderBottom: '0.5px solid var(--border)', color: s.completed ? 'var(--easy)' : 'var(--text3)', fontWeight: s.completed ? 600 : 400 }}>
                                              {s.completed ? (s.player1_score === s.player2_score ? 'Tie' : w) : '—'}
                                            </td>
                                            <td style={{ padding: '7px 8px', borderBottom: '0.5px solid var(--border)' }}>
                                              <span className={`badge ${s.completed ? 'badge-easy' : s.game_state ? 'badge-med' : 'badge-inactive'}`} style={{ fontSize: 10 }}>
                                                {s.completed ? 'Done' : s.game_state ? 'Resumable' : 'Abandoned'}
                                              </span>
                                            </td>
                                          </tr>
                                        )
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              )
                            }
                          </>
                        )
                      }
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
      }
    </div>
  )
}
