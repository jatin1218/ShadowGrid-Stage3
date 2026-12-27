import {play} from './routes.js'
import {createRound,startStep,finishStep} from '../js/game.js'
import {controller} from '../js/ai/stateMachine.js'
import {terrainMessage,observe} from '../js/sensors.js'
import {applyInput,trajectory} from '../js/player.js'
import {traces,inputAt} from '../js/replays.js'
import {study} from '../js/statistics.js'
import {updateBelief} from '../js/ai/heatmap.js'
import {field} from '../js/ai/vision.js'
import {neighbors,step} from '../js/grid.js'

export function fieldTests(test,maps,quiet) {
  for(const map of maps) test(map.name+' · quiet escape under both Field modes',()=>{
    const {seed,trace}=quiet[map.id]
    return [0,1].every(mode=>{
      const r=play(map,mode,seed,trace,true)
      return r.outcome==='Escaped' && r.detections===0 && r.alerts===0
    })
  })
  const m=maps[0],grid=m.grid
  test('Field · no world, stance or exposure in worker input',()=>{
    const r=createRound(m,0,true)
    const init=terrainMessage(m,0,15,true)
    const packet=startStep(r,{crouch:true})
    return Object.keys(init).sort().join()==='grid,homes,mode,realistic,seed,width'
      && Object.keys(packet).sort().join()==='empty,heard,poses,seen,tick'
      && packet.poses.every(g=>Object.keys(g).sort().join()==='d,id,p')
  })
  test('Field · two silent hidden positions give identical observations and decisions for 40 ticks',()=>{
    const rounds=[0,1].map(()=>createRound(m,0,true))
    const bots=rounds.map(()=>controller(terrainMessage(m,0,15,true)))
    for(let t=0;t<40;t++){
      const blind=new Set(rounds[0].guards.flatMap(g=>field(grid,g)))
      const cells=grid.flatMap((wall,p)=>wall || blind.has(p) || p===m.goal ? []:[p])
      const logs=rounds.map((r,i)=>{
        r.player=cells[i]
        const packet=startStep(r)
        const response=bots[i](packet)
        finishStep(r,response)
        return JSON.stringify([packet,response])
      })
      if(logs[0]!==logs[1]) return false
    }
    return true
  })
  test('Field · delayed recognition, immediate loss and independent radio delay',()=>{
    const r=createRound(m,0,true),g=r.guards[0]
    const p=step(g.p,g.d), d=controller(terrainMessage(m,0,15,true))
    const check=(t,cell)=>observe(grid,[g],cell,t,[],r)
    if(check(1,p).seen.length) return false
    if(!check(2,p).seen.length && !check(3,p).seen.length) return false
    if(check(4,m.start).seen.length || r.exposure[0]) return false
    const responses=[1,2,3].map(tick=>d({tick,poses:r.guards,seen:tick===1?[{id:0,cell:p}]:[],heard:[],empty:[]}))
    return responses[0].guards[0].state==='Chase' && responses[0].lastSeen===null &&
      responses[1].lastSeen===null && responses[2].lastSeen===p &&
      responses[2].guards.slice(1).every(g=>g.state==='Coordinate')
  })
  test('Field · directed diffusion stays on reachable cells',()=>{
    createRound(m,0,true)
    const p=grid.findIndex((v,i)=>!v && !grid[i+1] && !grid[i-1])
    const w=updateBelief(grid,grid.map((_,i)=>+(i===p)),{seen:[],empty:[],heard:[],heading:1})
    return w[p+1]>w[p-1] && w.every((v,i)=>!v || p===i || neighbors(grid,p).includes(i))
  })
  test('Field · all floor ranges, running and crouching',()=>{
    for (const radius of [1,3,5]) for (const [run,crouch] of [[false,false],[true,false],[false,true]]) {
      const r=createRound(m,0,true)
      const p=r.tiles.findIndex((tile,i)=>tile.radius===radius && !grid[i] && !grid[i-1])
      r.player=p-1
      const [event]=applyInput(r,{direction:0,run,crouch})
      if((event?.radius??0)!==(run?6:crouch?Number(radius===5):radius))return false
    }
    return true
  })
  test('Field · peek and aim preserve position, preview agrees with impact and cooldown',()=>{
    const r=createRound(m,0,true), dir=[0,1,2,3].find(i=>!grid[step(m.start,i)])
    const path=trajectory(grid,m.start,dir)
    applyInput(r,{peek:true,direction:dir})
    if(r.peek!==path[0] || r.player!==m.start)return false
    applyInput(r,{aim:true,direction:dir,throwStone:true})
    applyInput(r,{throwStone:true})
    return r.impact===path.at(-1) && path.length<=5 && r.stones===1 && r.throwAt===12 && r.player===m.start
  })
  for(const [name,end,correct] of [['fieldDoor',30,true],['fieldTurn',34,true],['fieldAisle',17,true],['fieldMiss',24,false]]) {
    test(name+' · hidden peak '+(correct?'match':'miss'),()=>{
      const r=createRound(m,0,true), d=controller(terrainMessage(m,0,15,true))
      for(let i=0;i<end;i++) {
        const packet=startStep(r,inputAt(traces[name],i))
        if(!packet) return false
        finishStep(r,d(packet))
      }
      const high=Math.max(...r.weights)
      return !r.spotted && !r.outcome && r.lastSeen!=null && high>0 && (r.weights[r.player]===high)===correct
    })
  }
  test('Study · excludes practice and demo, median includes only captures',()=>{
    const rows=['Classroom','Classroom','Practice','Demo','Classroom'].map((kind,i)=>({
      kind,participant:'P01',mode:'Smart',outcome:i===4?'Escaped':'Caught',durationSeconds:4+i
    }))
    const [smart,simple]=study(rows)
    return smart.total===3 && smart.rate==='67%' && smart.median==='4.50s' && simple.total===0
  })
}
