import { Icon } from './Icons.jsx'

export default function SearchBar({ value, onChange }) {
  return (
    <label className="search">
      <Icon name="search" size={20} />
      <input
        type="search"
        placeholder="Onde está a carteira, o arroz, o ferro…"
        value={value}
        onChange={e => onChange(e.target.value)}
        aria-label="Buscar itens"
      />
    </label>
  )
}
