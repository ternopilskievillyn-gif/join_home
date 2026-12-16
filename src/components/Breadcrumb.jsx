import { Link } from 'react-router-dom'

export default function Breadcrumb({ path }) {
  return (
    <nav className="crumbs" aria-label="Caminho">
      <Link to="/">Início</Link>
      {path.map(n => (
        <span key={n.id}> › <Link to={`/pasta/${n.id}`}>{n.name}</Link></span>
      ))}
    </nav>
  )
}
