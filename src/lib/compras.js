import { normalize } from './search.js'
import { getPath } from './tree.js'

export const CATEGORIAS = {
  mercado: { nome: 'Mercado', icone: 'cart' },
  casa: { nome: 'Casa', icone: 'home' },
  farmacia: { nome: 'Farmácia', icone: 'pill' },
  outros: { nome: 'Outros', icone: 'tag' },
}

export function inventoryMatches(nodes, itemName) {
  const q = normalize(itemName)
  if (!q) return []
  const terms = q.split(' ')
  return nodes
    .filter(n => n.type === 'item' && terms.every(t => normalize(n.name).includes(t)))
    .sort((a, b) => {
      const as = normalize(a.name).startsWith(q) ? 0 : 1
      const bs = normalize(b.name).startsWith(q) ? 0 : 1
      return as - bs || a.name.localeCompare(b.name, 'pt-BR')
    })
    .slice(0, 2)
    .map(node => ({ node, path: getPath(nodes, node.id) }))
}

export function isDuplicate(items, listId, name) {
  const n = normalize(name)
  return items.some(i => i.listId === listId && !i.done && normalize(i.name) === n)
}

export function suggestItems(items, listId, limit = 8) {
  const pendentes = new Set(items.filter(i => i.listId === listId && !i.done).map(i => normalize(i.name)))
  const grupos = new Map()
  for (const i of items) {
    const k = normalize(i.name)
    if (!k || pendentes.has(k)) continue
    const g = grupos.get(k)
    if (g) g.n++
    else grupos.set(k, { nome: i.name, n: 1 })
  }
  return [...grupos.values()]
    .sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, 'pt-BR'))
    .slice(0, limit)
    .map(g => g.nome)
}

const ms = v => (typeof v === 'number' ? v : v?.toMillis?.() ?? Infinity)

export function sortItems(items) {
  return [...items].sort((a, b) => (a.done - b.done) || (ms(a.createdAt) === ms(b.createdAt) ? 0 : ms(a.createdAt) < ms(b.createdAt) ? -1 : 1))
}
