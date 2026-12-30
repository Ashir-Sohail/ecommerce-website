// Preset store colours. Their values are in index.css; the ids must match the backend list.
export const COLORS = [
  { id: 'pine', label: 'Pine', swatch: '#1d3a30' },
  { id: 'ocean', label: 'Ocean', swatch: '#173a5e' },
  { id: 'plum', label: 'Plum', swatch: '#4a2147' },
  { id: 'clay', label: 'Clay', swatch: '#7a3420' },
  { id: 'graphite', label: 'Graphite', swatch: '#2b2d31' },
]

export function applyColor(id = 'pine') {
  document.documentElement.dataset.color = id
  try { localStorage.setItem('color', id) } catch { /* storage blocked */ }
}
