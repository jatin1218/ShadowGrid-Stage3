const key = 'shadowgrid.options.v2'
export const prefs = {
  sound: false,
  volume: 50,
  fx: true,
  ambience: false,
  quality: 'High',
  opacity: 80,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  contrast: false,
  safe: false,
  grid: true,
  labels: true,
}
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem(key)))
} catch {}
export function persist() {
  for (const k of ['contrast', 'reduced', 'safe'])
    document.body.classList.toggle(k, prefs[k])
  try {
    localStorage.setItem(key, JSON.stringify(prefs))
  } catch {}
}
persist()
