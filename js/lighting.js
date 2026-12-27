import {W,xy} from './grid.js'
import {field} from './ai/vision.js'
import {flicker} from './environment.js'

// Precompute lamp occlusion per topology, including open shutters and glass.
const lights=new WeakMap()
export function illumination(optical,tiles) {
  if(lights.has(optical)) return lights.get(optical)
  const surfaces=tiles.map(tile=>({...tile,litBy:[],shadow:0}))
  tiles.forEach((tile,p)=>{
    if(!tile.lamp) return
    const [x,y]=xy(p)
    const cells=new Set([0,1,2,3].flatMap(d=>field(optical,{p,d})))
    for(let j=-3;j<=3;j++) for(let i=-3;i<=3;i++){
      if(x+i<0 || x+i>=W || i*i+j*j>10) continue
      const q=p+i+j*W
      if(optical[q]!==0) continue
      const s=surfaces[q]
      if(cells.has(q)) s.litBy.push(p)
      else s.shadow=Math.max(s.shadow,1-Math.hypot(i,j)/5)
    }
  })
  lights.set(optical,surfaces)
  return surfaces
}
export function shade(tile,tick) {
  if(!tile.litBy.length) return tile.shade || tile.shadow>0
  return tile.industrial && tile.litBy.every(p=>flicker(p,tick))
}

// Cast a fan of rays to the first solid boundary. Cache distance by angle and origin.
const rays=new WeakMap()
const N=256
const vectors=Array.from({length:N},(_,k)=>[Math.cos(k*2*Math.PI/N),Math.sin(k*2*Math.PI/N)])
function fan(grid,p) {
  let db=rays.get(grid)
  if(!db) rays.set(grid,db=new Map())
  if(db.has(p)) return db.get(p)
  const [x,y]=xy(p)
  const data=vectors.map(([dx,dy])=>{
    let a=x,b=y
    const sx=Math.sign(dx),sy=Math.sign(dy),ix=1/Math.abs(dx),iy=1/Math.abs(dy)
    let u=ix/2,v=iy/2,t=0
    while(t<6) {
      t=Math.min(u,v)
      if(t>=6) break
      const crossX=u<=t+1e-7,crossY=v<=t+1e-7
      if(crossX && grid[b*W+a+sx] || crossY && grid[(b+sy)*W+a]) break
      if(crossX){ a+=sx;u+=ix }
      if(crossY){ b+=sy;v+=iy }
      if(grid[b*W+a]) break
    }
    return [dx*Math.min(6,t)*48,dy*Math.min(6,t)*48,t<6]
  })
  if(db.size>=96) db.delete(db.keys().next().value)
  db.set(p,data)
  return data
}
export function flashlight(c,grid,g,old,t,quality) {
  const [x,y]=xy(g.p)
  const bearing=g.d+(((old.d-g.d+6)%4)-2)*(1-t)
  const start=Math.round(bearing*N/4)+N
  const rays=fan(grid,g.p)
  c.save()
  c.translate(x*48+24,y*48+24)
  const beam=c.createRadialGradient(0,0,5,0,0,290)
  beam.addColorStop(0,'#fff4c978')
  beam.addColorStop(0.65,'#ffde9839')
  beam.addColorStop(1,'#ffefc200')
  c.fillStyle=beam
  c.beginPath()
  c.moveTo(0,0)
  for(let j=-15;j<=15;j++) {
    const [x,y]=rays[(start+j)%N]
    c.lineTo(x,y)
  }
  c.closePath()
  c.fill()
  if(quality==='High'){
    // Project soft umbrae beyond the first occluder for each blocked ray.
    c.lineWidth=6
    c.strokeStyle='#020a1819'
    c.lineCap='round'
    c.beginPath()
    for(let j=-15;j<=15;j++){
      const [a,b,blocked]=rays[(start+j)%N]
      if(blocked) { c.moveTo(a,b);c.lineTo(a*1.45,b*1.45) }
    }
    c.stroke()
  }
  c.restore()
}
