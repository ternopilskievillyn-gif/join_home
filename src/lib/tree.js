const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR')

export function getChildren(nodes, parentId) {
  const ids = new Set(nodes.map(n => n.id))
  const kids = nodes.filter(n => {
    const p = n.parentId ?? null
    // órfãos (pai inexistente) aparecem na raiz para não ficarem invisíveis
    return parentId == null ? p === null || !ids.has(p) : p === parentId
  })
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

export function validateParent(nodes, id, parentId) {
  if (parentId == null) return null
  const parent = nodes.find(n => n.id === parentId)
  if (!parent || parent.type !== 'folder') return 'Destino inválido: a pasta não existe.'
  if (id && !canMove(nodes, id, parentId)) return 'Destino inválido: não pode ficar dentro de si mesma.'
  return null
}

export function deletionOrder(nodes, id) {
  return [...getDescendantIds(nodes, id).reverse(), id]
}

export function countContents(nodes, id) {
  const ids = new Set(getDescendantIds(nodes, id))
  let folders = 0
  let items = 0
  for (const n of nodes) {
    if (!ids.has(n.id)) continue
    if (n.type === 'folder') folders++
    else items++
  }
  return { folders, items }
}
