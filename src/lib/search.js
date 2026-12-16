import { getPath } from './tree.js'

export function normalize(s) {
  return (s ?? '')
    .toString()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function searchNodes(nodes, query) {
  const q = normalize(query)
  if (!q) return []
  const terms = q.split(' ')
  const hits = []
  for (const node of nodes) {
    const hay = normalize([node.name, node.quantity, node.notes].filter(Boolean).join(' '))
    if (terms.every(t => hay.includes(t))) hits.push(node)
  }
  hits.sort((a, b) => {
    const as = normalize(a.name).startsWith(q) ? 0 : 1
    const bs = normalize(b.name).startsWith(q) ? 0 : 1
    return as - bs || a.name.localeCompare(b.name, 'pt-BR')
  })
  return hits.map(node => ({ node, path: getPath(nodes, node.id) }))
}
