import { useMemo, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { Icon } from './components/Icons.jsx'
import { useNodes } from './hooks/useNodes.js'
import { searchNodes } from './lib/search.js'
import SearchBar from './components/SearchBar.jsx'
import SearchResults from './components/SearchResults.jsx'
import FolderView from './components/FolderView.jsx'

export default function App() {
  const { nodes, loading, error } = useNodes(true)
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchNodes(nodes, query), [nodes, query])

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Início" onClick={() => setQuery('')}><Icon name="box" size={24} /></Link>
        <SearchBar value={query} onChange={setQuery} />
      </header>
      <main className="page">
        {error && <p className="error">Erro ao carregar dados: {error.message}</p>}
        {loading ? <p className="muted">Carregando…</p>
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
