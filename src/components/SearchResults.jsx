import { Link } from 'react-router-dom'
import { NodeIcon } from './Icons.jsx'

export default function SearchResults({ results, onPick }) {
  if (!results.length) return <p className="empty">Nada encontrado. Tente outra palavra.</p>
  return (
    <section>
      <h1 className="title">{results.length} {results.length === 1 ? 'resultado' : 'resultados'}</h1>
      <ul className="list">
        {results.map(({ node, path }) => {
          const where = path.slice(0, -1)
          const parent = path.length > 1 ? path[path.length - 2] : null
          const target = node.type === 'folder' ? node.id : parent?.id
          return (
            <li key={node.id}>
              <Link className="row" to={target ? `/pasta/${target}` : '/'} onClick={onPick}>
                <span className={node.type === 'folder' ? 'badge' : 'badge soft'}><NodeIcon node={node} /></span>
                <span className="grow">
                  <strong>{node.name}</strong>
                  {node.quantity ? <span className="chip">{node.quantity}</span> : null}
                  <small className="where">{where.map(n => n.name).join(' › ') || 'Início'}</small>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
