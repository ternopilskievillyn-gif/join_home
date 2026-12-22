import { useMemo, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { Icon } from './components/Icons.jsx'
import { useNodes } from './hooks/useNodes.js'
import { searchNodes } from './lib/search.js'
import SearchBar from './components/SearchBar.jsx'
import SearchResults from './components/SearchResults.jsx'
import FolderView from './components/FolderView.jsx'
import LimpezaPage from './components/LimpezaPage.jsx'
import ComprasHome from './components/ComprasHome.jsx'
import ListaCompras from './components/ListaCompras.jsx'

export default function App() {
  const { nodes, loading, error } = useNodes(true)
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchNodes(nodes, query), [nodes, query])

  const inventario = loading ? <p className="muted">Carregando…</p> : <FolderView nodes={nodes} />

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Início" onClick={() => setQuery('')}><Icon name="box" size={24} /></Link>
        <SearchBar value={query} onChange={setQuery} />
        <Link to="/compras" className="icon-btn" aria-label="Compras" onClick={() => setQuery('')}><Icon name="cart" size={24} /></Link>
        <Link to="/limpeza" className="icon-btn" aria-label="Limpeza" onClick={() => setQuery('')}><Icon name="broom" size={24} /></Link>
      </header>
      <main className="page">
        {query.trim() ? (
          loading ? <p className="muted">Carregando…</p>
            : <SearchResults results={results} onPick={() => setQuery('')} />
        ) : (
          <Routes>
            <Route path="/limpeza" element={<LimpezaPage />} />
            <Route path="/compras" element={<ComprasHome />} />
            <Route path="/compras/:id" element={<ListaCompras nodes={nodes} />} />
            <Route path="/" element={inventario} />
            <Route path="/pasta/:id" element={inventario} />
          </Routes>
        )}
        {error && <p className="error">Erro ao carregar dados: {error.message}</p>}
      </main>
    </>
  )
}
