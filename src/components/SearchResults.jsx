import { Link } from 'react-router-dom'

export default function SearchResults({ results, onPick }) {
  if (!results.length) return <p className="muted">Nada encontrado.</p>
  return (
    <ul className="list">
      {results.map(({ node, path }) => {
        const where = path.slice(0, -1)
        const parent = path.length > 1 ? path[path.length - 2] : null
        const target = node.type === 'folder' ? node.id : parent?.id
        return (
          <li key={node.id}>
            <Link className="row" to={target ? `/pasta/${target}` : '/'} onClick={onPick}>
              <span className="icon">{node.type === 'folder' ? '📁' : '📦'}</span>
              <span>
                <strong>{node.name}</strong>
                {node.quantity ? <em> — {node.quantity}</em> : null}
                <small className="muted block">{where.map(n => n.name).join(' › ') || 'Início'}</small>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
