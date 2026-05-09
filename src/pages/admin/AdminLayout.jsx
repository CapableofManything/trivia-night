import { NavLink, Outlet } from 'react-router-dom'

export default function AdminLayout() {
  return (
    <div className="page">
      <div className="tabs" style={{ marginBottom: '1.5rem' }}>
        <NavLink to="/admin/rooms"      className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>Rooms</NavLink>
        <NavLink to="/admin/questions"  className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>Questions</NavLink>
        <NavLink to="/admin/import"     className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>Import CSV</NavLink>
        <NavLink to="/admin/categories" className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>Categories</NavLink>
        <NavLink to="/admin/sessions"   className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>All sessions</NavLink>
      </div>
      <Outlet />
    </div>
  )
}
