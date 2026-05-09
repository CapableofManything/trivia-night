import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function Nav() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <nav>
      <NavLink to="/" className="brand">🎯 Trivia Night</NavLink>
      <NavLink to="/" end>Play</NavLink>
      {user && <>
        <NavLink to="/admin/rooms">Rooms</NavLink>
        <NavLink to="/admin/questions">Questions</NavLink>
        <NavLink to="/admin/import">Import</NavLink>
        <NavLink to="/admin/sessions">History</NavLink>
      </>}
      <div className="spacer" />
      {user
        ? <button className="btn btn-sm" onClick={handleSignOut}>Sign out</button>
        : <NavLink to="/login" className="btn btn-sm">Admin</NavLink>
      }
    </nav>
  )
}
