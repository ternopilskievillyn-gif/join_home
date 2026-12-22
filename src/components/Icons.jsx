import { normalize } from '../lib/search.js'

const P = {
  home: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></>,
  kitchen: <><path d="M5 10h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" /><path d="M3 10h18" /><path d="M10 7h4" /><path d="M9 4.5c0 1 1.2 1 1.2 2" /></>,
  bed: <><path d="M3 18V7" /><path d="M3 14h18v4" /><path d="M21 18v-4a3 3 0 0 0-3-3h-7v3" /><circle cx="7" cy="10.5" r="1.5" /></>,
  bath: <><path d="M3 12h18v2a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" /><path d="M6 12V6a2 2 0 0 1 4 0" /><path d="M7 18l-1 2M17 18l1 2" /></>,
  car: <><path d="M4 17v-4l2-5h12l2 5v4z" /><path d="M4 13h16" /><circle cx="7.5" cy="17.5" r="1.5" /><circle cx="16.5" cy="17.5" r="1.5" /></>,
  sofa: <><path d="M5 12V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4" /><path d="M4 12a2 2 0 0 1 2 2v1h12v-1a2 2 0 0 1 4 0v5H2v-5a2 2 0 0 1 2-2z" /></>,
  desk: <><path d="M4 6h16v10H4z" /><path d="M2 19h20" /></>,
  wardrobe: <><path d="M5 3h14v18H5z" /><path d="M12 3v18" /><path d="M10 12v1.5M14 12v1.5" /></>,
  drawer: <><path d="M4 5h16v14H4z" /><path d="M4 12h16" /><path d="M10 8.5h4M10 15.5h4" /></>,
  washer: <><path d="M5 3h14v18H5z" /><circle cx="12" cy="13" r="4" /><path d="M8 6.5h.01M11 6.5h.01" /></>,
  box: <><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" /><path d="M3 7.5 12 12l9-4.5" /><path d="M12 12v9" /></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="m20 20-4-4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  pencil: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13 7 4 4" /></>,
  trash: <><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></>,
  chevron: <path d="m9 6 6 6-6 6" />,
  back: <path d="m15 6-6 6 6 6" />,
  broom: <><path d="M14 3l-4 8" /><path d="M7 11h8l3 9H5z" /><path d="M9 15l-.5 5M13 15l.5 5" /></>,
  cart: <><path d="M3 4h2.5l2 11h10l2-8H7" /><circle cx="9.5" cy="19" r="1.4" /><circle cx="16.5" cy="19" r="1.4" /></>,
  pill: <><rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)" /><path d="m9.2 7.9 6.9 6.2" /></>,
  tag: <><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.2" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
}

export function Icon({ name, size = 22, className = '' }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  )
}

const KEYWORDS = {
  home: ['casa', 'apartamento', 'lar', 'apto'],
  kitchen: ['cozinha', 'copa'],
  bed: ['quarto', 'dormitorio', 'suite'],
  bath: ['banheiro', 'lavabo'],
  car: ['garagem', 'carro'],
  sofa: ['sala'],
  desk: ['escritorio', 'office'],
  wardrobe: ['armario', 'closet', 'roupeiro', 'guarda-roupa'],
  drawer: ['gaveta', 'gavetas'],
  washer: ['lavanderia', 'servico'],
}

export function iconNameFor(node) {
  const tokens = normalize(node.name).split(/[\s/]+/)
  for (const [icon, words] of Object.entries(KEYWORDS)) {
    if (tokens.some(t => words.includes(t) || words.includes(t.replace(/s$/, '')))) return icon
  }
  return node.type === 'folder' ? 'folder' : 'box'
}

export function NodeIcon({ node, size }) {
  return <Icon name={iconNameFor(node)} size={size} />
}
