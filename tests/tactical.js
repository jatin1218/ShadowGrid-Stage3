import {createRound,startStep,finishStep} from '../js/game.js'
import {terrainMessage,observe} from '../js/sensors.js'
import {controller} from '../js/ai/stateMachine.js'
import {traces,inputAt} from '../js/replays.js'
import {applyInput} from '../js/player.js'
import {neighbors,step} from '../js/grid.js'
import {field} from '../js/ai/vision.js'
import {play} from './routes.js'

export function tacticalTests(test,maps,routes) {
  for(const m of maps) test(m.name+' · tactical escape in both modes',()=>{
    const {seed,trace}=routes[m.id]
    return [0,1].every(mode=>{
      const r=play(m,mode,seed,trace,true,true)
      return !r.alerts && !r.detections && r.outcome==='Escaped'
    })
  })
  const map=maps[0]
  function run(name,ticks,mode=0) {
    const r=createRound(map,mode,true,true)
    const decide=controller(terrainMessage(map,mode,15,true,true))
    for(let i=0;i<ticks;i++){
      const o=startStep(r,inputAt(traces[name],i))
      if(!o) break
      finishStep(r,decide(o))
    }
    return r
  }
  test('Split formation uses distinct reachable targets and two escape paths',()=>{
    const r=run('opsSweep',18)
    const reasons=r.guards.map(g=>g.reason).join()
    return reasons.includes('Block ') && reasons.includes('Flank ') &&
      new Set(r.guards.map(g=>g.target)).size===4 &&
      r.escapeRoutes.length===2 && r.escapeRoutes.every(path=>
        path.every((p,i)=>!r.grid[p] && (!i || neighbors(r.grid,path[i-1]).includes(p))))
  })
  test('Simple uses no tactical forecast',()=>{
    const r=run('opsSweep',18,1)
    return !r.weights.some(Boolean) && !r.escapeRoutes.length
  })
  for(const [name,tick,position,peak] of [
    ['opsNorth',35,231,231],['opsWest',37,254,254],
    ['opsEast',32,200,200],['opsMiss',35,231,232]
  ]) test(name+' · hidden position and predicted peak',()=>{
    const r=run(name,tick)
    return !r.spotted && !r.outcome && r.player===position && position!==r.lastSeen &&
      r.weights.indexOf(Math.max(...r.weights))===peak
  })
  test('Velocity increases under sustained running and decreases on release',()=>{
    const r=createRound(map,0,true,true)
    const p=r.grid.findIndex((v,i)=>!v && !r.grid[i+1] && !r.grid[i+2] && !r.grid[i+3] && !r.grid[i+4])
    r.player=p
    const samples=[]
    for(let k=0;k<9;k++){
      r.tick++
      applyInput(r,k<5?{run:true,direction:0}:{})
      samples.push(r.speed)
    }
    return samples[0]<samples[2] && samples[2]<samples[4] && samples[4]===1 && samples[5]<1 && samples[8]===0
  })
  for(const id of ['lab','office']) test(id+' · glass transmits vision and stops movement',()=>{
    const m=maps.find(x=>x.id===id),r=createRound(m,0,true,true)
    const p=r.glass[0],dir=!r.grid[p-1] && !r.grid[p+1] ? 0:1
    const g={p:step(p,dir+2),d:dir},end=step(p,dir)
    r.player=g.p
    applyInput(r,{direction:dir,throwStone:true})
    return r.player===g.p && r.stones===0 && field(r.optical,g).includes(end) && !field(r.grid,g).includes(end)
  })
  test('Facility shutter updates topology only in this round and is reported only when visible',()=>{
    const map=maps.find(x=>x.id==='facility'),r=createRound(map,0,true,true)
    const p=r.gates[0],dir=!r.grid[p-1] && !r.grid[p+1]?0:1
    r.player=step(p,dir+2)
    const original=r.grid
    const event=applyInput(r,{unlock:true})[0]
    const quiet=observe(r.grid,[],r.player,1,[],r)
    const seen=observe(r.grid,[{id:0,p:r.player,d:dir}],r.player,2,[],r)
    return original[p] && !r.grid[p] && !r.optical[p] && event.type==='shutter' &&
      !quiet.opened && seen.opened.includes(p) && createRound(map,0,true,true).grid[p]
  })
  test('Same evidence after visual loss gives identical tactical decisions for 40 ticks',()=>{
    const worlds=[0,1].map(()=>createRound(map,0,true,true))
    const minds=worlds.map(()=>controller(terrainMessage(map,0,15,true,true)))
    for(let t=0;t<58;t++){
      const r=worlds[0]
      const visible=new Set(r.guards.flatMap(g=>field(r.optical,g)))
      const hidden=r.grid.flatMap((v,p)=>v || visible.has(p) || r.goal===p?[]:[p])
      const logs=worlds.map((world,i)=>{
        if(t>=18) world.player=hidden[i]
        const packet=startStep(world,t<18?inputAt(traces.opsSweep,t):{})
        const result=minds[i](packet)
        finishStep(world,result)
        return JSON.stringify([packet,result])
      })
      if(logs[0]!==logs[1]) return false
    }
    return worlds[0].detections>0
  })
}
