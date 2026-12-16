import { describe, it, expect } from 'vitest'
import { getChildren, getPath, getDescendantIds, canMove, validateParent, deletionOrder, countContents } from './tree.js'

const nodes = [
  { id: 'casa', type: 'folder', name: 'Casa', parentId: null },
  { id: 'coz', type: 'folder', name: 'Cozinha', parentId: 'casa' },
  { id: 'qrt', type: 'folder', name: 'Quarto', parentId: 'casa' },
  { id: 'arm', type: 'folder', name: 'Armário', parentId: 'coz' },
  { id: 'arroz', type: 'item', name: 'Arroz', parentId: 'arm', quantity: 'meio pacote' },
  { id: 'feijao', type: 'item', name: 'Feijão', parentId: 'arm', quantity: '3 pacotes' },
]

describe('getChildren', () => {
  it('lista pastas antes de itens, ordenados por nome', () => {
    const mix = [
      { id: 'a', type: 'item', name: 'Zebra', parentId: 'p' },
      { id: 'b', type: 'folder', name: 'Beta', parentId: 'p' },
      { id: 'c', type: 'folder', name: 'Alfa', parentId: 'p' },
      { id: 'd', type: 'item', name: 'Abacate', parentId: 'p' },
    ]
    expect(getChildren(mix, 'p').map(n => n.id)).toEqual(['c', 'b', 'd', 'a'])
  })
  it('null retorna as raízes', () => {
    expect(getChildren(nodes, null).map(n => n.id)).toEqual(['casa'])
  })
})

describe('getPath', () => {
  it('retorna do topo até o nó', () => {
    expect(getPath(nodes, 'arroz').map(n => n.name)).toEqual(['Casa', 'Cozinha', 'Armário', 'Arroz'])
  })
  it('id inexistente retorna []', () => {
    expect(getPath(nodes, 'nope')).toEqual([])
  })
  it('órfão para no último ancestral existente', () => {
    const orf = [{ id: 'x', type: 'item', name: 'X', parentId: 'sumiu' }]
    expect(getPath(orf, 'x').map(n => n.id)).toEqual(['x'])
  })
  it('não trava com ciclo', () => {
    const cyc = [
      { id: 'a', type: 'folder', name: 'A', parentId: 'b' },
      { id: 'b', type: 'folder', name: 'B', parentId: 'a' },
    ]
    expect(getPath(cyc, 'a').length).toBeLessThanOrEqual(2)
  })
})

describe('getDescendantIds', () => {
  it('retorna todos os descendentes', () => {
    expect(getDescendantIds(nodes, 'casa').sort()).toEqual(['arm', 'arroz', 'coz', 'feijao', 'qrt'])
  })
  it('item não tem descendentes', () => {
    expect(getDescendantIds(nodes, 'arroz')).toEqual([])
  })
  it('tolera ciclo', () => {
    const cyc = [
      { id: 'a', type: 'folder', name: 'A', parentId: 'b' },
      { id: 'b', type: 'folder', name: 'B', parentId: 'a' },
    ]
    expect(getDescendantIds(cyc, 'a')).toEqual(['b'])
  })
})

describe('canMove', () => {
  it('bloqueia mover para si mesma', () => {
    expect(canMove(nodes, 'coz', 'coz')).toBe(false)
  })
  it('bloqueia mover para um descendente', () => {
    expect(canMove(nodes, 'coz', 'arm')).toBe(false)
  })
  it('permite mover para outra pasta e para a raiz', () => {
    expect(canMove(nodes, 'arm', 'qrt')).toBe(true)
    expect(canMove(nodes, 'arm', null)).toBe(true)
  })
})

describe('órfãos (I2)', () => {
  it('getChildren(null) inclui nós cujo parentId não existe', () => {
    const orf = [
      { id: 'casa', type: 'folder', name: 'Casa', parentId: null },
      { id: 'x', type: 'item', name: 'X', parentId: 'sumiu' },
    ]
    expect(getChildren(orf, null).map(n => n.id).sort()).toEqual(['casa', 'x'])
  })
  it('getChildren(id) de pasta existente não é afetado', () => {
    expect(getChildren(nodes, 'coz').map(n => n.id)).toEqual(['arm'])
  })
})

describe('validateParent (C1/I1)', () => {
  it('raiz é válida', () => {
    expect(validateParent(nodes, 'coz', null)).toBeNull()
  })
  it('rejeita pai inexistente', () => {
    expect(validateParent(nodes, 'coz', 'nope')).toMatch(/destino/i)
  })
  it('rejeita pai que é item', () => {
    expect(validateParent(nodes, undefined, 'arroz')).toMatch(/destino/i)
  })
  it('rejeita ser filha de si mesma ou de descendente', () => {
    expect(validateParent(nodes, 'casa', 'casa')).toMatch(/destino/i)
    expect(validateParent(nodes, 'casa', 'arm')).toMatch(/destino/i)
  })
  it('aceita pasta existente ao criar', () => {
    expect(validateParent(nodes, undefined, 'arm')).toBeNull()
  })
})

describe('deletionOrder (I3)', () => {
  it('apaga folhas primeiro e o próprio nó por último', () => {
    const order = deletionOrder(nodes, 'casa')
    expect(order[order.length - 1]).toBe('casa')
    expect(order.indexOf('arroz')).toBeLessThan(order.indexOf('arm'))
    expect(order.indexOf('arm')).toBeLessThan(order.indexOf('coz'))
    expect(order.sort()).toEqual(['arm', 'arroz', 'casa', 'coz', 'feijao', 'qrt'])
  })
})

describe('countContents', () => {
  it('conta pastas e itens de todos os descendentes', () => {
    expect(countContents(nodes, 'casa')).toEqual({ folders: 3, items: 2 })
    expect(countContents(nodes, 'arm')).toEqual({ folders: 0, items: 2 })
  })
  it('item ou pasta vazia retorna zeros', () => {
    expect(countContents(nodes, 'arroz')).toEqual({ folders: 0, items: 0 })
    expect(countContents(nodes, 'qrt')).toEqual({ folders: 0, items: 0 })
  })
})
