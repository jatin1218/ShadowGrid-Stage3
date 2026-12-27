import { W, xy, neighbors } from './grid.js'

// Stable tile attributes drive both the art and simulation. No graphics preferences here.
const surfaces = new WeakMap()
export function environment(map) {
  if (surfaces.has(map)) return surfaces.get(map)
  const {grid,id}=map
  const industrial = ['factory','data','yard','facility','metro'].includes(id)
  const office = ['office','lab','base'].includes(id)
  const tiles=grid.map((wall,p)=>{
    const [x,y]=xy(p)
    const zone=(Math.floor(x/4)+2*Math.floor(y/3)+id.length)%5
    const radius=zone < (industrial?2:1) ? 5 : zone >= (office?3:4) ? 1 : 3
    const lamp=!wall && (x+2*y)%7===1 && y%3===1
    const shade=!wall && !lamp && p!==map.goal && (neighbors(grid,p).length<=2 || grid[p-W] || grid[p-1] && zone===2)
    return {radius, floor:({1:'Carpet',3:'Concrete',5:'Metal'})[radius],shade:!!shade,lamp,industrial}
  })
  surfaces.set(map,tiles)
  return tiles
}
export const flicker=(p,tick)=> (tick+p*7)%87 < 3
export const dark=(tile,p,tick)=>tile.litBy ? (tile.litBy.length ? tile.industrial && tile.litBy.every(n=>flicker(n,tick)) : tile.shade || tile.shadow>0) : tile.shade || (tile.lamp && tile.industrial && flicker(p,tick))
export function beam(g,p) {
  const dx=p%W-g.p%W,dy=Math.floor(p/W)-Math.floor(g.p/W)
  return (g.d%2 ? Math.abs(dx) : Math.abs(dy)) <= 0.35*Math.hypot(dx,dy)
}
