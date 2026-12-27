import {neighbors,W,xy} from '../grid.js'
import {distances} from './pathfinding.js'
import {STEP} from '../config.js'

// Group adjoining open 2×2 patches as rooms. Narrow connections form passages.
// Partition large halls into sectors so a single hall can host multiple sweeps.
const areas=new WeakMap()
export function rooms(grid) {
  if(areas.has(grid)) return areas.get(grid)
  const wide=grid.map((wall,p)=>!wall && [p,p-1,p-W,p-W-1].some(q=>
    [q,q+1,q+W,q+W+1].every(n=>grid[n]===0)))
  const zone=grid.map(()=>-1)
  let count=0
  for(let i=0;i<grid.length;i++){
    if(grid[i] || zone[i]>=0) continue
    const frontier=[i]
    zone[i]=count
    for(const p of frontier) for(const n of neighbors(grid,p)){
      if(zone[n]===-1 && wide[n]===wide[i]){
        zone[n]=count
        frontier.push(n)
      }
    }
    count++
  }
  const sector=zone.map((id,p)=>id*100+Math.floor(p%W/7)+10*Math.floor(p/W/7))
  const threshold=grid.map((wall,p)=>!wall && neighbors(grid,p).some(n=>zone[n]!==zone[p]))
  const result={wide,zone,sector,threshold}
  areas.set(grid,result)
  return result
}
const compass=['east','south','west','north']
function bearing(a,b) {
  const [x,y]=xy(a),[u,v]=xy(b)
  if(a===b) return 'here'
  return Math.abs(u-x)>Math.abs(v-y)?u>x?'east':'west':v>y?'south':'north'
}

// Extend guesses from the mode through walkable paths. Never consult a destination objective.
export function branches(grid,weights,heading,checked,tick) {
  const peak=weights.indexOf(Math.max(...weights))
  if(!weights[peak]) return []
  const {threshold}=rooms(grid)
  const paths=[]
  for(const first of neighbors(grid,peak)){
    const cells=[peak,first]
    let value=0
    for(let j=0;j<5;j++){
      const p=cells.at(-1)
      const rate=n=>(weights[n]+weights[peak]*0.05)*
        (tick-checked[n]<6?0.25:1)*(threshold[n]?1.4:1)*(n-p===heading?1.9:1)
      value+=(weights[p]+weights[peak]*0.03)*(tick-checked[p]<6?0.25:1)*
        (p-cells.at(-2)===heading?1.9:1)/(j+1)
      const next=neighbors(grid,p).filter(n=>!cells.includes(n)).sort((a,b)=>rate(b)-rate(a))[0]
      if(next==null || j===4) break
      cells.push(next)
    }
    paths.push({cells,value})
  }
  return paths.sort((a,b)=>b.value-a.value).slice(0,2).map(x=>x.cells)
}
export function dispatch(grid,seekers,weights,available,team,checked,tick,paths) {
  const {sector,wide,threshold}=rooms(grid)
  const targets=new Map(), taken=new Set(), reserved=new Set()
  const roles=['Sweep','Block','Flank','Track']
  for(const m of team) if(m.target!=null && !['Search','Coordinate'].includes(m.state)){
    taken.add(m.target)
    reserved.add(sector[m.target])
  }
  const priority=[3,1,2,0]
  for(const g of seekers.slice().sort((a,b)=>priority.indexOf(a.id)-priority.indexOf(b.id))){
    const m=team[g.id], d=distances(grid,g.p)
    const route=paths[g.id===2?1:0] || paths[0] || []
    let best=0,pick=null
    for(let p=0;p<available.length;p++){
      if(taken.has(p) || !Number.isFinite(d[p])) continue
      const depth=route.indexOf(p)
      const intercept=(g.id===1 || g.id===2) && depth>=2
      if(!available[p] && !intercept) continue
      let value=available[p]
      if(intercept) value+=weights[route[0]]*(threshold[p]?1.3:0.48)
      if(g.id===0 && wide[p]) value*=1.45
      if(g.id===1 && threshold[p]) value*=2
      if(reserved.has(sector[p])) value*=0.35
      if(m.target===p && p!==g.p) value*=1.35
      value*=(0.15+0.85*Math.min(1,(tick-checked[p])/24))/(1+0.05*d[p])
      for(const n of taken) if(distances(grid,n)[p]<=2) value*=0.42
      if(value>best) { pick=p; best=value }
    }
    if(pick==null) continue
    const onRoute=route.indexOf(pick)>=2
    const job=onRoute && [1,2].includes(g.id)?roles[g.id]:g.id===3?'Track':'Sweep'
    m.task={job,area:threshold[pick]?'doorway':wide[pick]?'room':'passage',distance:d[pick],dir:bearing(g.p,pick)}
    targets.set(g.id,pick)
    taken.add(pick)
    reserved.add(sector[pick])
  }
  return targets
}
export function explain(g,m,weights,checked,tick,visualAt,heading,lastSeen) {
  const p=m.target
  if(p==null) return 'Holding position. No unassigned lead.'
  const {job,area,distance,dir}=m.task
  const origin=lastSeen??g.p
  const recent=checked.reduce((best,t,i)=>t>tick-10 && (best==null || weights[i]>weights[best])?i:best,null)
  const info=[]
  if(lastSeen!=null) info.push('Visual '+((tick-visualAt+2)*STEP/1000).toFixed(1)+' s ago'+
    (heading?', moving '+compass[[1,W,-1,-W].indexOf(heading)]:'')+'.')
  if(recent!=null && recent!==p) info.push('Checked '+xy(recent).join(',')+' ('+bearing(origin,recent)+').')
  info.push(job+' '+area+' · '+dir+' · '+distance+' steps · '+(weights[p]*100).toFixed(1)+'% share.')
  if(job==='Block'||job==='Flank') info.push('Covering a projected route.')
  return info.join(' ')
}
