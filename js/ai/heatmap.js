import { neighbors } from '../grid.js'
import { distances } from './pathfinding.js'
export function updateBelief(grid, old, { seen, empty, heard, heading=0 }) {
  if (seen.length) return grid.map((_, i) => +(i === seen[0].cell))
  let next = grid.map(() => 0)
  old.forEach((v, i) => {
    if (!v) return
    const possible = [i, ...neighbors(grid, i)]
    const forward=heading && possible.includes(i+heading)
    const share=v/(possible.length+(forward ? 1.6 : 0))
    for (const n of possible) next[n]+=share
    if(forward) next[i+heading]+=1.6*share
  })
  for (const sound of heard) {
    const dist = distances(grid, sound.cell),
      seed = !next.some(Boolean)
    next = next.map((v, i) =>
      dist[i] <= (sound.type === 'stone impact' ? 5 : 2)
        ? seed
          ? 1 / (1 + dist[i])
          : (1 + 2 / (1 + dist[i])) * v
        : v,
    )
  }
  for (const i of empty) next[i] = 0
  const total = next.reduce((a, b) => a + b, 0)
  return total ? next.map((v) => v / total) : next
}
// Recently cleared cells can become possible again. Briefly discount repeat checks.
export function assign(grid, guards, weights, checked = null, tick = 0, formation=false) {
  const score = checked
    ? weights.map(
        (w, i) => w * (0.35 + 0.65 * Math.min(1, (tick - checked[i]) / 24)),
      )
    : weights
  const targets = new Map()
  const priority = score.slice()
  for (const g of guards) {
    const dist=distances(grid,g.p)
    let pick=-1,best=0
    for(let p=0;p<priority.length;p++){
      if (!priority[p] || !Number.isFinite(dist[p])) continue
      let value=priority[p]
      if (formation) {
        if (g.id===1 && neighbors(grid,p).length>=3) value*=1.6
        if (g.id===2 && neighbors(grid,p).length<=2) value*=1.5
        value/=1+0.035*dist[p]
      }
      if (value>best || (value===best && dist[p]<dist[pick])) {
        pick=p
        best=value
      }
    }
    if(pick<0) break
    targets.set(g.id,pick)
    priority[pick]=0
    if(formation) {
      const separation=distances(grid,pick)
      for(let i=0;i<priority.length;i++) {
        if(separation[i]<4) priority[i]*=[0,0.1,0.35,0.72][separation[i]]
      }
    }
  }
  return targets
}
