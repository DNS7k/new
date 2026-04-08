import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/mapa', label: 'Mapa do Escritório', icon: '🗺️' },
  { to: '/portas', label: 'Portas de Rede', icon: '🔌' },
  { to: '/salas', label: 'Salas', icon: '🏢' },
  { to: '/switches', label: 'Switches', icon: '🖧' },
  { to: '/racks', label: 'Racks', icon: '🗄️' },
  { to: '/conexoes', label: 'Conexões', icon: '🔗' },
]

export function Sidebar() {
  const { username, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col h-screen fixed left-0 top-0">
      <div className="p-4 border-b border-gray-700">
        <h1 className="text-lg font-bold text-white leading-tight">Gerenciamento de Redes</h1>
        <p className="text-xs text-gray-400 mt-1">Mapeamento de portas</p>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <span>{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-700">
        <div className="text-xs text-gray-400 mb-2">Logado como</div>
        <div className="text-sm font-medium text-white mb-3">{username}</div>
        <button
          onClick={handleLogout}
          className="w-full text-sm text-gray-400 hover:text-white text-left py-1 transition-colors"
        >
          Sair
        </button>
      </div>
    </aside>
  )
}
