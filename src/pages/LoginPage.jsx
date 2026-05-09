import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { toast } from '../components/Toast'

export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await signIn(email, password)
    setLoading(false)
    if (error) {
      toast.error(error.message)
    } else {
      toast.success('Signed in!')
      navigate('/admin/questions')
    }
  }

  return (
    <div className="page" style={{ maxWidth: 400, paddingTop: '3rem' }}>
      <h1 style={{ marginBottom: '0.25rem' }}>Admin login</h1>
      <p className="muted" style={{ marginBottom: '1.5rem' }}>Sign in to manage questions and categories</p>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Email</label>
            <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
          </div>
          <div className="field">
            <label>Password</label>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <div style={{ marginTop: '1rem' }}>
            <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? <span className="spinner" /> : 'Sign in'}
            </button>
          </div>
        </form>
      </div>
      <p className="muted" style={{ marginTop: '1rem', fontSize: 12, textAlign: 'center' }}>
        Create your admin account in the Supabase dashboard under Authentication → Users
      </p>
    </div>
  )
}
