import { Link } from 'react-router-dom'
import { Icon } from './Icons.jsx'

export default function Breadcrumb({ path }) {
  const parent = path.length > 1 ? `/pasta/${path[path.length - 2].id}` : '/'
  return (
    <nav className="crumbs" aria-label="Caminho">
      <Link to={parent} className="back" aria-label="Voltar"><Icon name="back" size={20} /></Link>
      <Link to="/">Início</Link>
      {path.slice(0, -1).map(n => (
        <span key={n.id}> › <Link to={`/pasta/${n.id}`}>{n.name}</Link></span>
      ))}
    </nav>
  )
}
