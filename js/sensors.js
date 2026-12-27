import {layout} from './sitePhysics.js'
import { dark, beam } from './environment.js'
import { setWidth, neighbors } from './grid.js'
import { key } from './grid.js'
import { DEMO_SEED } from './config.js'
import { field } from './ai/vision.js'
import { hear } from './ai/hearing.js'
// Only these two constructors feed the worker. Never spread a world object.
export function terrainMessage(level, mode, seed = DEMO_SEED, realistic=false,tactical=false) {
  setWidth(level.width)
  return {
    ...(tactical ? {tactical:true,gates:layout(level).gates.slice()} : {}),
    ...(realistic ? {realistic:true} : {}),
    width: level.width,
    grid: level.grid.map((x) => +!!x),
    homes: level.guards.map(([x, y]) => key(x, y)),
    seed,
    mode,
  }
}
export function observe(grid, guards, player, tick, events, optics=null) {
  const poses = guards.map(({ p, d, id }) => ({ p, d, id }))
  const opened=new Set()
  const seen = [],
    empty = new Set()
  if (optics) {
    for (const g of poses) {
      const cells=field(optics.optical||grid,g), dwell=new Map()
      // Clearing depends on the cone alone. Omitting a hidden cell would leak a clue.
      for (const p of cells) {
        if(grid[p]) continue
        if(optics.gates?.includes(p)) opened.add(p)
        const age=(optics.dwell[g.id].get(p)||0)+1
        dwell.set(p,age)
        if (age>=5) empty.add(p)
      }
      optics.dwell[g.id]=dwell
      const exposed=cells.includes(player) ? player : cells.includes(optics.peek) ? optics.peek : null
      const old=optics.exposure[g.id]
      if (exposed==null) {
        optics.exposure[g.id]=0
        continue
      }
      const central=beam(g,exposed)
      const delay=Math.min(5,2+Number(!central)+Number(dark(optics.tiles[exposed],exposed,tick))+Number(optics.crouch || exposed!==player))
      optics.exposure[g.id]=Math.min(1,old+1/delay+1e-9)
      if (optics.exposure[g.id]>=1) seen.push({id:g.id,cell:exposed})
    }
  } else for (const g of poses)
    for (const cell of field(grid, g)) {
      if (cell === player) seen.push({ id: g.id, cell })
      else empty.add(cell)
    }
  const heard = events.flatMap((e) => hear(grid, poses, e))
  if (optics) for (const e of heard) {
    // A weak signal only resolves to a small neighbourhood. Discard exact ranges.
    const nearby=neighbors(grid,e.cell)
    if (Math.max(...e.strength)<=0.65 && nearby.length)
      e.cell=nearby[(tick+e.listeners[0])%nearby.length]
    e.strength=e.strength.map(v=>Math.ceil(v*3)/3)
  }
  for (const s of seen) empty.delete(s.cell)
  return { ...(opened.size?{opened:[...opened]}:{}), tick, poses, seen, empty: [...empty], heard }
}
