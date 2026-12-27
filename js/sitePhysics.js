import {illumination} from './lighting.js'
import {neighbors,step,W} from './grid.js'
import {field} from './ai/vision.js'
import {environment} from './environment.js'

// Install partitions and one-way security shutters only on internal dividers.
// Never carve through a perimeter or replace a walkable tile.
const layouts=new WeakMap()
export function layout(map) {
  if(layouts.has(map)) return layouts.get(map)
  const glass=[], gates=[], {grid,id}=map
  const spawnSafe=optical=>map.guards.every(([x,y,d])=>
    !field(optical,{p:y*W+x,d}).includes(map.start))
  let optical=grid
  for(let p=W+1;p<grid.length-W-1;p++) {
    if(grid[p]!==1 || p%W===0 || p%W===W-1) continue
    if((grid[p-1] || grid[p+1]) && (grid[p-W] || grid[p+W])) continue
    if(id==='facility' && gates.every(q=>Math.abs(p%W-q%W)+Math.abs(Math.floor(p/W)-Math.floor(q/W))>=7)) gates.push(p)
    if((id==='office' || id==='lab') && p%5<2) {
      const next=optical.slice()
      next[p]=0
      if(spawnSafe(next)){ optical=next;glass.push(p) }
    }
  }
  const tiles=environment(map).map((tile,p)=>gates.includes(p)?
    {...tile,radius:5,floor:'Metal'}:tile)
  const result={tiles:illumination(optical,tiles),glass,gates,optical,site:map.id}
  layouts.set(map,result)
  return result
}
export function nearbyGate(r) {
  return r.gates?.find(p=>r.grid[p] && neighbors(r.grid,p).includes(r.player))
}
export function openGate(r) {
  const p=nearbyGate(r)
  if(p==null) return
  r.grid=r.grid.slice()
  r.grid[p]=0
  r.optical=r.optical.slice()
  r.optical[p]=0
  r.tiles=illumination(r.optical,r.tiles)
  return p
}

// A released key brakes within the occupied square. A fresh tap always moves once.
export function drive(r,direction,run) {
  const top=r.crouch?1/3:run?1:0.5
  const moving=direction!=null
  const desired=moving?top:0
  const turning=moving && r.facing!==direction
  const speed=turning?Math.min(0.35,r.speed):r.speed
  r.speed=speed+Math.max(-0.25,Math.min(desired-speed,0.20))
  if(!moving) {
    r.travel=0
    r.moving=false
    return
  }
  r.facing=direction
  if (r.grid[step(r.player,direction)]) {
    r.speed=r.travel=0
    r.moving=false
    return
  }
  r.travel=r.moving ? r.travel+r.speed : 1
  r.moving=true
  if(r.travel<0.999999) return
  r.travel=Math.max(0,r.travel-1)
  return direction
}
