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
