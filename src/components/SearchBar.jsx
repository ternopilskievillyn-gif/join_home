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
