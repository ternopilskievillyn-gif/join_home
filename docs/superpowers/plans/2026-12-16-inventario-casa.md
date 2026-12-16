# Inventário da Casa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web (React + Vite) no Firebase para cadastrar uma árvore livre de pastas e itens da casa e buscar onde cada coisa está guardada.

**Architecture:** SPA com login Google (só o dono), Firestore com uma coleção `nodes` (pasta ou item, ligados por `parentId`). Toda a árvore é assinada em tempo real e mantida em memória; caminho, exclusão em cascata e busca são funções puras testadas com Vitest.

**Tech Stack:** React 18, Vite, react-router-dom 6, firebase 10 (Auth, Firestore, Hosting), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-inventario-casa-design.md`

## Global Constraints

- Login com Google; apenas um UID autorizado lê/escreve.
- Coleção única `nodes`; campos: `type` ("folder"|"item"), `name`, `parentId` (string|null), `quantity` (texto livre, só item), `notes`, `createdAt`, `updatedAt`.
- Caminho NÃO é gravado; calculado a partir de `parentId`.
- Busca no navegador, sem diferenciar acentos nem maiúsculas.
- Excluir pasta apaga todos os descendentes, com confirmação mostrando quantos itens serão removidos; batches de até 500.
- Mobile-first, tema claro/escuro automático, alvos de toque grandes.
- Fora de escopo: fotos, múltiplos usuários, histórico, estoque numérico, exportação.
- Projeto em `/home/andre/join_home`. Textos da interface em Português-BR.

## Review Focus

- Dados com ciclo (A pai de B, B pai de A): `getPath` não pode travar em loop infinito.
- Nó órfão (`parentId` aponta para id inexistente): não quebra a tela; aparece como raiz do que for possível calcular.
- Busca vazia ou só com espaços: retorna lista vazia, não tudo.
- Busca "cafe" deve achar "Café" e "CAFÉ"; item sem `quantity`/`notes` (undefined) não quebra.
- Excluir pasta com mais de 500 descendentes: deve dividir em vários batches.
- Mover pasta para dentro de si mesma ou de um descendente: deve ser bloqueado.

---

## File Structure

```
package.json, vite.config.js, index.html, .gitignore, .env.example
firebase.json, firestore.rules, firestore.indexes.json, .firebaserc (gerado pelo init)
src/main.jsx            entrada, BrowserRouter
src/App.jsx             gate de auth + rotas + estado da busca
src/styles.css          estilos mobile-first, claro/escuro
src/lib/tree.js         funções puras da árvore
src/lib/tree.test.js
src/lib/search.js       normalize + searchNodes
src/lib/search.test.js
src/lib/firebase.js     init app/auth/db
src/lib/nodesApi.js     createNode, updateNode, deleteTree
src/hooks/useAuth.js
src/hooks/useNodes.js
src/components/LoginScreen.jsx
src/components/SearchBar.jsx
src/components/SearchResults.jsx
src/components/Breadcrumb.jsx
src/components/FolderView.jsx
src/components/NodeForm.jsx
src/components/ConfirmDialog.jsx
```

---

### Task 1: Scaffold do projeto

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `.gitignore`, `.env.example`, `src/main.jsx`, `src/App.jsx` (placeholder), `src/styles.css` (vazio)

**Interfaces:**
- Produces: `npm run dev`, `npm run build`, `npm test` funcionando.

- [ ] **Step 1: Criar projeto e instalar dependências**

```bash
cd /home/andre/join_home
git init
npm init -y
npm install react@18 react-dom@18 react-router-dom@6 firebase@10
npm install -D vite @vitejs/plugin-react vitest
```

- [ ] **Step 2: Escrever `package.json` scripts** (editar o gerado)

```json
{
  "name": "inventario-casa",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run"
  }
}
```
(manter `dependencies`/`devDependencies` que o npm gerou.)

- [ ] **Step 3: `vite.config.js`**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: { environment: 'node' },
})
```

- [ ] **Step 4: `index.html`**

```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Inventário da Casa</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 5: `.gitignore` e `.env.example`**

`.gitignore`:
```
node_modules
dist
.env
.firebase
*.log
```
`.env.example`:
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_OWNER_UID=
```

- [ ] **Step 6: `src/main.jsx` e `src/App.jsx` placeholder**

`src/main.jsx`:
```jsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
```
`src/App.jsx`:
```jsx
export default function App() {
  return <h1>Inventário da Casa</h1>
}
```
Criar `src/styles.css` vazio.

- [ ] **Step 7: Verificar build**

Run: `npm run build`
Expected: build conclui sem erros, gera `dist/`.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "chore: scaffold vite react"
```

---

### Task 2: `tree.js` (TDD)

**Files:**
- Create: `src/lib/tree.js`
- Test: `src/lib/tree.test.js`

**Interfaces:**
- Produces (todas puras; `nodes` é array de `{id, type, name, parentId, ...}`):
  - `getChildren(nodes, parentId): Node[]` — pastas primeiro, depois itens, cada grupo ordenado por nome (`localeCompare('pt-BR')`).
  - `getPath(nodes, id): Node[]` — do ancestral mais alto até o próprio nó (inclusive). Id inexistente → `[]`. Órfão: pára no último ancestral existente. Ciclo: pára ao repetir um id.
  - `getDescendantIds(nodes, id): string[]` — todos os descendentes (sem incluir `id`); tolera ciclo.
  - `canMove(nodes, id, newParentId): boolean` — falso se `newParentId === id` ou se `newParentId` é descendente de `id`; `newParentId` null (raiz) é permitido.

- [ ] **Step 1: Escrever os testes**

```js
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
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/tree.test.js`
Expected: FAIL (módulo `./tree.js` não existe).

- [ ] **Step 3: Implementar `src/lib/tree.js`**

```js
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
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/tree.test.js`
Expected: PASS (todos).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: funções puras da árvore"
```

---

### Task 3: `search.js` (TDD)

**Files:**
- Create: `src/lib/search.js`
- Test: `src/lib/search.test.js`

**Interfaces:**
- Consumes: `getPath(nodes, id)` de `./tree.js`.
- Produces:
  - `normalize(s: string|undefined): string` — minúsculas, sem acentos, espaços aparados e colapsados.
  - `searchNodes(nodes, query): Array<{ node, path: Node[] }>` — `path` é o caminho completo incluindo o próprio nó. Casa em `name`, `quantity` e `notes`. Query vazia/só espaços → `[]`. Todos os termos (separados por espaço) devem aparecer. Ordem: nome começa com a query primeiro, depois alfabética.

- [ ] **Step 1: Escrever os testes**

```js
import { describe, it, expect } from 'vitest'
import { normalize, searchNodes } from './search.js'

const nodes = [
  { id: 'casa', type: 'folder', name: 'Casa', parentId: null },
  { id: 'qrt', type: 'folder', name: 'Quarto', parentId: 'casa' },
  { id: 'gav', type: 'folder', name: 'Gaveta', parentId: 'qrt' },
  { id: 'cart', type: 'item', name: 'Carteira', parentId: 'gav', quantity: '1', notes: 'couro marrom' },
  { id: 'cafe', type: 'item', name: 'Café', parentId: 'casa' },
  { id: 'ferro', type: 'item', name: 'Ferro de passar', parentId: 'qrt', quantity: 'último compartimento' },
]

describe('normalize', () => {
  it('remove acentos, caixa e espaços extras', () => {
    expect(normalize('  CAFÉ   Preto ')).toBe('cafe preto')
  })
  it('undefined vira string vazia', () => {
    expect(normalize(undefined)).toBe('')
  })
})

describe('searchNodes', () => {
  it('acha item e devolve o caminho completo', () => {
    const r = searchNodes(nodes, 'carteira')
    expect(r).toHaveLength(1)
    expect(r[0].path.map(n => n.name)).toEqual(['Casa', 'Quarto', 'Gaveta', 'Carteira'])
  })
  it('ignora acentos e maiúsculas', () => {
    expect(searchNodes(nodes, 'CAFE').map(r => r.node.id)).toEqual(['cafe'])
    expect(searchNodes(nodes, 'cafÉ').map(r => r.node.id)).toEqual(['cafe'])
  })
  it('busca também em quantity e notes', () => {
    expect(searchNodes(nodes, 'compartimento').map(r => r.node.id)).toEqual(['ferro'])
    expect(searchNodes(nodes, 'couro').map(r => r.node.id)).toEqual(['cart'])
  })
  it('query vazia ou só espaços retorna []', () => {
    expect(searchNodes(nodes, '')).toEqual([])
    expect(searchNodes(nodes, '   ')).toEqual([])
  })
  it('exige todos os termos', () => {
    expect(searchNodes(nodes, 'ferro passar').map(r => r.node.id)).toEqual(['ferro'])
    expect(searchNodes(nodes, 'ferro carteira')).toEqual([])
  })
  it('nó sem quantity/notes não quebra', () => {
    expect(() => searchNodes(nodes, 'xyz')).not.toThrow()
  })
  it('nome que começa com a query vem primeiro', () => {
    const ns = [
      { id: '1', type: 'item', name: 'Fita casa', parentId: null },
      { id: '2', type: 'folder', name: 'Casa', parentId: null },
    ]
    expect(searchNodes(ns, 'casa').map(r => r.node.id)).toEqual(['2', '1'])
  })
})
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/search.test.js`
Expected: FAIL (módulo não existe).

- [ ] **Step 3: Implementar `src/lib/search.js`**

```js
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
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS em tree e search.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: busca sem acentos com caminho completo"
```

---

### Task 4: Firebase, login e gate de acesso

**Files:**
- Create: `src/lib/firebase.js`, `src/hooks/useAuth.js`, `src/components/LoginScreen.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Produces:
  - `firebase.js` exporta `auth`, `db`.
  - `useAuth(): { user, loading, signIn(), signOut() }` (`user` = objeto Firebase ou null).
  - `LoginScreen({ user, onSignIn, onSignOut })`: sem `user` mostra botão Google; com `user` de UID diferente de `VITE_OWNER_UID` mostra "Acesso negado" e o UID.

- [ ] **Step 1: `src/lib/firebase.js`**

```js
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache } from 'firebase/firestore'

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
})

export const auth = getAuth(app)
export const db = initializeFirestore(app, { localCache: persistentLocalCache() })
```

- [ ] **Step 2: `src/hooks/useAuth.js`**

```js
import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut as fbSignOut } from 'firebase/auth'
import { auth } from '../lib/firebase.js'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => onAuthStateChanged(auth, u => { setUser(u); setLoading(false) }), [])

  return {
    user,
    loading,
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => fbSignOut(auth),
  }
}
```

- [ ] **Step 3: `src/components/LoginScreen.jsx`**

```jsx
export default function LoginScreen({ user, onSignIn, onSignOut }) {
  return (
    <main className="center">
      <h1>Inventário da Casa</h1>
      {!user ? (
        <button className="btn primary big" onClick={onSignIn}>Entrar com Google</button>
      ) : (
        <>
          <p>Acesso negado para {user.email}.</p>
          <p>Se esta é a sua conta, coloque este UID em <code>VITE_OWNER_UID</code> e nas regras do Firestore:</p>
          <code className="uid">{user.uid}</code>
          <button className="btn" onClick={onSignOut}>Sair</button>
        </>
      )}
    </main>
  )
}
```

- [ ] **Step 4: `src/App.jsx` com gate**

```jsx
import { useAuth } from './hooks/useAuth.js'
import LoginScreen from './components/LoginScreen.jsx'

const OWNER_UID = import.meta.env.VITE_OWNER_UID

export default function App() {
  const { user, loading, signIn, signOut } = useAuth()
  if (loading) return <main className="center">Carregando…</main>
  if (!user || user.uid !== OWNER_UID) {
    return <LoginScreen user={user} onSignIn={signIn} onSignOut={signOut} />
  }
  return (
    <header className="topbar">
      <strong>Inventário da Casa</strong>
      <button className="btn" onClick={signOut}>Sair</button>
    </header>
  )
}
```

- [ ] **Step 5: Verificar build**

Run: `npm run build`
Expected: sucesso. (Teste manual do login fica para depois que o projeto Firebase existir, na Task 7.)

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: firebase init, login google e gate do dono"
```

---

### Task 5: Dados no Firestore (hook, API e regras)

**Files:**
- Create: `src/hooks/useNodes.js`, `src/lib/nodesApi.js`, `firestore.rules`, `firestore.indexes.json`, `firebase.json`

**Interfaces:**
- Consumes: `db` de `firebase.js`; `getDescendantIds` de `tree.js`.
- Produces:
  - `useNodes(enabled): { nodes, loading, error }` — `nodes` é array com `id` incluso, em tempo real.
  - `createNode({ type, name, parentId, quantity, notes }): Promise<void>`
  - `updateNode(id, patch): Promise<void>` (adiciona `updatedAt`)
  - `deleteTree(nodes, id): Promise<number>` — apaga o nó e descendentes em lotes de 500; retorna o total apagado.

- [ ] **Step 1: `src/hooks/useNodes.js`**

```js
import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase.js'

export function useNodes(enabled) {
  const [nodes, setNodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!enabled) return
    return onSnapshot(
      collection(db, 'nodes'),
      snap => {
        setNodes(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      err => { setError(err); setLoading(false) }
    )
  }, [enabled])

  return { nodes, loading, error }
}
```

- [ ] **Step 2: `src/lib/nodesApi.js`**

```js
import { addDoc, collection, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase.js'
import { getDescendantIds } from './tree.js'

export async function createNode({ type, name, parentId = null, quantity = '', notes = '' }) {
  const data = { type, name: name.trim(), parentId, notes, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
  if (type === 'item') data.quantity = quantity
  await addDoc(collection(db, 'nodes'), data)
}

export async function updateNode(id, patch) {
  const clean = { ...patch, updatedAt: serverTimestamp() }
  if (typeof clean.name === 'string') clean.name = clean.name.trim()
  await updateDoc(doc(db, 'nodes', id), clean)
}

export async function deleteTree(nodes, id) {
  const ids = [id, ...getDescendantIds(nodes, id)]
  for (let i = 0; i < ids.length; i += 500) {
    const batch = writeBatch(db)
    ids.slice(i, i + 500).forEach(x => batch.delete(doc(db, 'nodes', x)))
    await batch.commit()
  }
  return ids.length
}
```

- [ ] **Step 3: `firestore.rules`** (substituir `SEU_UID` depois do primeiro login)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isOwner() {
      return request.auth != null && request.auth.uid == "SEU_UID";
    }
    match /nodes/{id} {
      allow read, delete: if isOwner();
      allow create, update: if isOwner()
        && request.resource.data.type in ["folder", "item"]
        && request.resource.data.name is string
        && request.resource.data.name.size() > 0;
    }
  }
}
```

- [ ] **Step 4: `firestore.indexes.json` e `firebase.json`**

`firestore.indexes.json`:
```json
{ "indexes": [], "fieldOverrides": [] }
```
`firebase.json`:
```json
{
  "firestore": { "rules": "firestore.rules", "indexes": "firestore.indexes.json" },
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  }
}
```

- [ ] **Step 5: Verificar build**

Run: `npm run build && npm test`
Expected: sucesso e testes passando.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: camada de dados do Firestore e regras"
```

---

### Task 6: Interface (telas, CRUD e busca)

**Files:**
- Create: `src/components/SearchBar.jsx`, `SearchResults.jsx`, `Breadcrumb.jsx`, `FolderView.jsx`, `NodeForm.jsx`, `ConfirmDialog.jsx`
- Modify: `src/App.jsx`, `src/styles.css`

**Interfaces:**
- Consumes: `useNodes`, `createNode`, `updateNode`, `deleteTree`, `getChildren`, `getPath`, `getDescendantIds`, `canMove`, `searchNodes`.
- Produces: rotas `/` (raízes) e `/pasta/:id`.

- [ ] **Step 1: `SearchBar.jsx`**

```jsx
export default function SearchBar({ value, onChange }) {
  return (
    <input
      className="search"
      type="search"
      placeholder="Buscar: carteira, arroz, ferro…"
      value={value}
      onChange={e => onChange(e.target.value)}
      aria-label="Buscar itens"
    />
  )
}
```

- [ ] **Step 2: `Breadcrumb.jsx`**

```jsx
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
```

- [ ] **Step 3: `SearchResults.jsx`**

```jsx
import { Link } from 'react-router-dom'

export default function SearchResults({ results, onPick }) {
  if (!results.length) return <p className="muted">Nada encontrado.</p>
  return (
    <ul className="list">
      {results.map(({ node, path }) => {
        const where = path.slice(0, -1)
        const target = node.type === 'folder' ? node.id : node.parentId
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
```

- [ ] **Step 4: `ConfirmDialog.jsx`**

```jsx
export default function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="dialog">
        <p>{message}</p>
        <div className="actions">
          <button className="btn" onClick={onCancel}>Cancelar</button>
          <button className="btn danger" onClick={onConfirm}>Excluir</button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: `NodeForm.jsx`** (criar/editar pasta ou item; mover via select de pasta destino)

```jsx
import { useState } from 'react'
import { canMove, getPath } from '../lib/tree.js'

export default function NodeForm({ nodes, initial, parentId, onSave, onCancel }) {
  const editing = !!initial?.id
  const [type, setType] = useState(initial?.type ?? 'item')
  const [name, setName] = useState(initial?.name ?? '')
  const [quantity, setQuantity] = useState(initial?.quantity ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [target, setTarget] = useState(initial?.parentId ?? parentId ?? null)
  const [error, setError] = useState('')

  const folders = nodes
    .filter(n => n.type === 'folder' && (!editing || canMove(nodes, initial.id, n.id)))
    .map(n => ({ id: n.id, label: getPath(nodes, n.id).map(p => p.name).join(' › ') }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))

  async function submit(e) {
    e.preventDefault()
    if (!name.trim()) return setError('Informe um nome.')
    try {
      await onSave({ type, name, parentId: target, quantity, notes })
    } catch (err) {
      setError('Não foi possível salvar: ' + err.message)
    }
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <form className="dialog" onSubmit={submit}>
        <h2>{editing ? 'Editar' : 'Novo'}</h2>
        {!editing && (
          <div className="seg">
            <button type="button" className={type === 'folder' ? 'btn primary' : 'btn'} onClick={() => setType('folder')}>Pasta</button>
            <button type="button" className={type === 'item' ? 'btn primary' : 'btn'} onClick={() => setType('item')}>Item</button>
          </div>
        )}
        <label>Nome<input autoFocus value={name} onChange={e => setName(e.target.value)} /></label>
        {type === 'item' && (
          <label>Quantidade / onde exatamente
            <input value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="ex.: 3 pacotes fechados" />
          </label>
        )}
        <label>Observações<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></label>
        <label>Dentro de
          <select value={target ?? ''} onChange={e => setTarget(e.target.value || null)}>
            <option value="">Início (raiz)</option>
            {folders.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </label>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
          <button type="submit" className="btn primary">Salvar</button>
        </div>
      </form>
    </div>
  )
}
```

- [ ] **Step 6: `FolderView.jsx`**

```jsx
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Breadcrumb from './Breadcrumb.jsx'
import NodeForm from './NodeForm.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { getChildren, getPath, getDescendantIds } from '../lib/tree.js'
import { createNode, updateNode, deleteTree } from '../lib/nodesApi.js'

export default function FolderView({ nodes }) {
  const { id = null } = useParams()
  const [form, setForm] = useState(null)       // { initial? }
  const [toDelete, setToDelete] = useState(null)

  const current = id ? nodes.find(n => n.id === id) : null
  if (id && !current) return <p className="muted">Pasta não encontrada. <Link to="/">Voltar ao início</Link></p>

  const path = id ? getPath(nodes, id) : []
  const kids = getChildren(nodes, id)

  async function save(data) {
    if (form.initial) await updateNode(form.initial.id, {
      name: data.name, notes: data.notes, parentId: data.parentId,
      ...(form.initial.type === 'item' ? { quantity: data.quantity } : {}),
    })
    else await createNode(data)
    setForm(null)
  }

  return (
    <section>
      <Breadcrumb path={path} />
      <div className="head">
        <h1>{current ? current.name : 'Início'}</h1>
        <div className="actions">
          {current && <button className="btn" onClick={() => setForm({ initial: current })}>Editar</button>}
          {current && <button className="btn danger" onClick={() => setToDelete(current)}>Excluir</button>}
        </div>
      </div>
      {current?.notes && <p className="muted">{current.notes}</p>}

      {kids.length === 0 && <p className="muted">Vazio. Use “+ Novo” para cadastrar.</p>}
      <ul className="list">
        {kids.map(n => (
          <li key={n.id} className="row">
            {n.type === 'folder' ? (
              <Link className="grow" to={`/pasta/${n.id}`}>📁 <strong>{n.name}</strong></Link>
            ) : (
              <div className="grow">
                📦 <strong>{n.name}</strong>{n.quantity ? <em> — {n.quantity}</em> : null}
                {n.notes ? <small className="muted block">{n.notes}</small> : null}
              </div>
            )}
            <button className="btn" onClick={() => setForm({ initial: n })} aria-label={`Editar ${n.name}`}>✏️</button>
            <button className="btn" onClick={() => setToDelete(n)} aria-label={`Excluir ${n.name}`}>🗑️</button>
          </li>
        ))}
      </ul>

      <button className="fab" onClick={() => setForm({})}>+ Novo</button>

      {form && (
        <NodeForm nodes={nodes} initial={form.initial} parentId={id}
          onSave={save} onCancel={() => setForm(null)} />
      )}
      {toDelete && (
        <ConfirmDialog
          message={
            toDelete.type === 'folder'
              ? `Excluir “${toDelete.name}” e ${getDescendantIds(nodes, toDelete.id).length} item(ns)/pasta(s) dentro dela?`
              : `Excluir “${toDelete.name}”?`
          }
          onCancel={() => setToDelete(null)}
          onConfirm={async () => {
            const wasCurrent = toDelete.id === id
            await deleteTree(nodes, toDelete.id)
            setToDelete(null)
            if (wasCurrent) window.history.back()
          }}
        />
      )}
    </section>
  )
}
```

- [ ] **Step 7: `App.jsx` final**

```jsx
import { useMemo, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import { useAuth } from './hooks/useAuth.js'
import { useNodes } from './hooks/useNodes.js'
import { searchNodes } from './lib/search.js'
import LoginScreen from './components/LoginScreen.jsx'
import SearchBar from './components/SearchBar.jsx'
import SearchResults from './components/SearchResults.jsx'
import FolderView from './components/FolderView.jsx'

const OWNER_UID = import.meta.env.VITE_OWNER_UID

export default function App() {
  const { user, loading, signIn, signOut } = useAuth()
  const allowed = !!user && user.uid === OWNER_UID
  const { nodes, loading: loadingNodes, error } = useNodes(allowed)
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchNodes(nodes, query), [nodes, query])

  if (loading) return <main className="center">Carregando…</main>
  if (!allowed) return <LoginScreen user={user} onSignIn={signIn} onSignOut={signOut} />

  return (
    <>
      <header className="topbar">
        <SearchBar value={query} onChange={setQuery} />
        <button className="btn" onClick={signOut}>Sair</button>
      </header>
      <main className="page">
        {error && <p className="error">Erro ao carregar dados: {error.message}</p>}
        {loadingNodes ? <p className="muted">Carregando…</p>
          : query.trim() ? <SearchResults results={results} onPick={() => setQuery('')} />
          : (
            <Routes>
              <Route path="/" element={<FolderView nodes={nodes} />} />
              <Route path="/pasta/:id" element={<FolderView nodes={nodes} />} />
            </Routes>
          )}
      </main>
    </>
  )
}
```

- [ ] **Step 8: `src/styles.css`**

```css
:root {
  --bg: #fafaf7; --fg: #1d1d1b; --muted: #6b6b66; --card: #fff; --line: #e3e2dc;
  --accent: #2f6f4f; --accent-fg: #fff; --danger: #b3261e;
}
@media (prefers-color-scheme: dark) {
  :root { --bg: #151614; --fg: #ecece8; --muted: #9a9a93; --card: #1f201d; --line: #33342f; --accent: #5fb88a; --accent-fg: #0b130e; --danger: #f2796f; }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--fg); font: 16px/1.4 system-ui, sans-serif; }
a { color: inherit; text-decoration: none; }
.page { max-width: 720px; margin: 0 auto; padding: 16px 16px 96px; }
.center { max-width: 480px; margin: 20vh auto; padding: 16px; text-align: center; display: grid; gap: 16px; }
.topbar { position: sticky; top: 0; z-index: 5; display: flex; gap: 8px; padding: 12px 16px; background: var(--bg); border-bottom: 1px solid var(--line); }
.search { flex: 1; min-height: 48px; padding: 0 14px; font-size: 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); color: var(--fg); }
.btn { min-height: 44px; padding: 0 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); color: var(--fg); font-size: 15px; cursor: pointer; }
.btn.primary { background: var(--accent); color: var(--accent-fg); border-color: var(--accent); }
.btn.danger { color: var(--danger); }
.btn.big { min-height: 56px; font-size: 18px; }
.crumbs { color: var(--muted); font-size: 14px; margin-bottom: 8px; overflow-wrap: anywhere; }
.crumbs a { text-decoration: underline; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
h1 { font-size: 24px; margin: 8px 0; }
.actions { display: flex; gap: 8px; }
.list { list-style: none; padding: 0; margin: 12px 0; display: grid; gap: 8px; }
.row { display: flex; align-items: center; gap: 8px; padding: 12px; min-height: 56px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; }
.grow { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.icon { font-size: 22px; }
.muted { color: var(--muted); }
.block { display: block; }
.error { color: var(--danger); }
.fab { position: fixed; right: 16px; bottom: 16px; min-height: 56px; padding: 0 22px; border-radius: 28px; border: 0; background: var(--accent); color: var(--accent-fg); font-size: 17px; box-shadow: 0 4px 14px rgba(0,0,0,.25); cursor: pointer; }
.overlay { position: fixed; inset: 0; background: rgba(0,0,0,.5); display: grid; place-items: center; padding: 16px; z-index: 10; }
.dialog { width: 100%; max-width: 440px; background: var(--card); border-radius: 16px; padding: 20px; display: grid; gap: 12px; max-height: 90vh; overflow: auto; }
.dialog label { display: grid; gap: 4px; font-size: 14px; color: var(--muted); }
.dialog input, .dialog select, .dialog textarea { min-height: 44px; padding: 8px 10px; font-size: 16px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); color: var(--fg); }
.seg { display: flex; gap: 8px; }
.uid { word-break: break-all; padding: 8px; background: var(--card); border: 1px solid var(--line); border-radius: 8px; }
```

- [ ] **Step 9: Verificar build e testes**

Run: `npm run build && npm test`
Expected: sucesso; testes passando.

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "feat: interface com CRUD de pastas/itens e busca"
```

---

### Task 7: Projeto Firebase, deploy e verificação ponta a ponta

**Files:**
- Create: `.env` (não versionado), `.firebaserc` (gerado)
- Modify: `firestore.rules` (UID real)

**Interfaces:** nenhuma nova.

Passos que exigem o usuário estão marcados com **[USUÁRIO]**.

- [ ] **Step 1: [USUÁRIO] Criar o projeto no console do Firebase**

No console: criar projeto; Authentication → Sign-in method → ativar Google; Firestore Database → criar em modo produção; Configurações do projeto → Seus apps → registrar app Web e copiar o `firebaseConfig`.

- [ ] **Step 2: Criar `.env`** com os valores copiados (copiar de `.env.example`; deixar `VITE_OWNER_UID` vazio por enquanto).

- [ ] **Step 3: [USUÁRIO] Login no Firebase CLI**

Rodar no prompt: `! npx firebase-tools login`

- [ ] **Step 4: Vincular o projeto**

```bash
npx firebase-tools use --add
```
Escolher o projeto criado e dar o alias `default`.

- [ ] **Step 5: Primeiro deploy (regras ainda com placeholder = ninguém acessa)**

```bash
npm run build && npx firebase-tools deploy
```
Expected: "Deploy complete!" com a URL do Hosting.

- [ ] **Step 6: [USUÁRIO] Descobrir o UID**

Abrir a URL do Hosting, entrar com Google; a tela "Acesso negado" mostra o UID. Copiar.

- [ ] **Step 7: Aplicar o UID** em `.env` (`VITE_OWNER_UID`) e em `firestore.rules` (trocar `SEU_UID`).

- [ ] **Step 8: Redeploy**

```bash
npm run build && npx firebase-tools deploy
```

- [ ] **Step 9: Verificação ponta a ponta (manual, no celular ou navegador)**

1. Entrar com Google → abre o Início.
2. Criar pasta "Casa" → dentro dela "Cozinha" → dentro "Armário".
3. Em "Armário", criar item "Arroz" com quantidade "meio pacote" e "Feijão" com "3 pacotes fechados".
4. Criar "Casa › Quarto › Sapateira" com item "Ferro de passar", quantidade "último compartimento".
5. Buscar "ferro" → resultado mostra "Casa › Quarto › Sapateira". Buscar "FEIJAO" → acha "Feijão".
6. Editar um item, mover para outra pasta, excluir uma pasta (a confirmação mostra a contagem).
7. Em janela anônima, com outra conta Google → "Acesso negado" e nada carrega.

Expected: tudo funciona; sem erros de permissão no console para a conta dona.

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "chore: uid do dono nas regras e config de deploy"
```
