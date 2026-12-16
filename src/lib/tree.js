const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR')

export function getChildren(nodes, parentId) {
  const kids = nodes.filter(n => (n.parentId ?? null) === (parentId ?? null))
  const folders = kids.filter(n => n.type === 'folder').sort(byName)
  const items = kids.filter(n => n.type !== 'folder').sort(byName)
  return [...folders, ...items]
}

export function getPath(nodes, id) {
  const map = new Map(nodes.map(n => [n.id, n]))
  const path = []
  const seen = new Set()
  let cur = map.get(id)
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id)
    path.unshift(cur)
    cur = cur.parentId ? map.get(cur.parentId) : undefined
  }
  return path
}

export function getDescendantIds(nodes, id) {
  const out = []
  const seen = new Set([id])
  const queue = [id]
  while (queue.length) {
    const cur = queue.shift()
    for (const n of nodes) {
      if (n.parentId === cur && !seen.has(n.id)) {
        seen.add(n.id)
        out.push(n.id)
        queue.push(n.id)
      }
    }
  }
  return out
}

export function canMove(nodes, id, newParentId) {
  if (newParentId == null) return true
  if (newParentId === id) return false
  return !getDescendantIds(nodes, id).includes(newParentId)
}
