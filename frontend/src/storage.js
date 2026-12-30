export function read(key, fallback, area = 'localStorage') {
  try { return JSON.parse(window[area].getItem(key)) ?? fallback } catch { return fallback }
}
export function write(key, value, area = 'localStorage') {
  try { window[area].setItem(key, JSON.stringify(value)) } catch { /* storage blocked: keep in memory */ }
}
