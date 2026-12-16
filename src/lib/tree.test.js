import { describe, it, expect } from 'vitest'
import { getChildren, getPath, getDescendantIds, canMove } from './tree.js'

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
