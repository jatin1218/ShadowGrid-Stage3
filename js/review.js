import {createRound,startStep,finishStep} from './game.js'
import {controller} from './ai/stateMachine.js'
import {terrainMessage} from './sensors.js'
import {prepare,frame,draw,colors} from './renderer.js'
import {modes,STEP} from './config.js'
import {prefs} from './settings.js'
import {header,btn,$} from './ui.js'

const key='shadowgrid.last.v3'
const archive='shadowgrid.tape.1.'
let recent
// One printable character per tick keeps classroom recordings small.
function pack(input) {
  let code=input.direction??4
  for(const k of ['run','throwStone','peek','aim','crouch','unlock']) code=code*2+Number(!!input[k])
  return String.fromCharCode(code+64)
}
function unpack(ch) {
  let code=ch.charCodeAt(0)-64
  const input={}
  for(const k of ['unlock','crouch','aim','peek','throwStone','run']){
    input[k]=!!(code&1)
    code>>=1
  }
  if(code<4) input.direction=code
  return input
}
export function remember(tape) {
  recent=tape
  try {
    const record={...tape,inputs:tape.inputs.map(pack).join('')}
    localStorage.setItem(archive+tape.id,JSON.stringify(record))
    localStorage.setItem(key,JSON.stringify({id:tape.id}))
    return true
  } catch { return false }
}
export function hasTape(id) {
  try {return !!id && (recent?.id===id || !!localStorage.getItem(archive+id))} catch{return false}
}
export function lastTape(id) {
  if(recent && (!id || recent.id===id)) return recent
  try {
    if(!id) {
      const last=JSON.parse(localStorage.getItem(key))
      if(last?.inputs) return last
      id=last?.id
    }
    const data=JSON.parse(localStorage.getItem(archive+id))
    return data && {...data,inputs:Array.from(data.inputs,unpack)}
  } catch {return null}
}
export function forget() {
  recent=null
  localStorage.removeItem(key)
  for(let i=localStorage.length-1;i>=0;i--){
    const k=localStorage.key(i)
    if(k?.startsWith(archive)) localStorage.removeItem(k)
  }
}

// Rebuild from inputs after play. The evaluator sees the outcome, the controller only gets observations.
function simulate(map,tape,mode) {
  const r=createRound(map,mode,tape.realistic,tape.tactical)
  const decide=controller(terrainMessage(map,mode,tape.seed,tape.realistic,tape.tactical))
  const snapshots=[], events=[]
  let checks=0, hits=0
  const zero=new Float32Array(map.grid.length)
  function save(note) {
    const peak=Math.max(...r.weights)
    const eligible=peak>0 && r.lastSeen!=null && !r.spotted && !r.outcome
    const hit=eligible && r.weights[r.player]===peak
    if(eligible) { checks++; if(hit) hits++ }
    const result=eligible ? hit?'Peak match':'Peak missed' : 'No hidden sighting to score'
    if(note) events.push({tick:r.tick,note})
    snapshots.push({...r,log:undefined,dwell:undefined,weights:peak?Float32Array.from(r.weights):zero,
        exposure:r.exposure.slice(),result,note})
  }
  save('Start')
  for(const input of tape.inputs) {
    const before=r.log.length, seen=r.spotted
    const packet=startStep(r,input)
    if(packet) finishStep(r,decide(packet))
    const note=[r.outcome, !seen && r.spotted && 'Detected at '+[r.player%map.width,Math.floor(r.player/map.width)], seen && !r.spotted && 'Lost sight',
      ...r.waves.filter(w=>w.tick===r.tick).map(w=>w.type+' at '+[w.cell%map.width,Math.floor(w.cell/map.width)]+' · '+w.radius+' cells'),
      ...r.log.slice(before).map(line=>line[1])].filter(Boolean).join(' / ')
    save(note)
    if(r.outcome) break
  }
  return {snapshots,events,checks,hits,last:r}
}
const time=t=>(t*STEP/1000).toFixed(2)+'s'
export function review(tape,maps) {
  const map=maps.find(m=>m.id===tape.map)
  const runs=modes.map((_,i)=>simulate(map,tape,i))
  $('app').innerHTML=`<section>${header()}<div class="page replay">
  <div class="mini">${map.name} · Seed ${tape.seed} · ${tape.tactical?'Tactical':tape.realistic?'Field':'Classic'} rules</div>
  <h2>Mission replay</h2>
  <div class="pair">${runs.map(({last:r,checks,hits},i)=>`<button id="track${i}">${modes[i]} · ${tape.mode===i?'Played':'Simulated'}<br>${r.outcome||'Trace ended'} · ${time(r.tick)} · ${r.detections} detections<br>${i?'No heatmap':hits+' / '+checks+' hidden ticks at peak'}</button>`).join('')}</div>
  <div class="brief"><div><canvas id="reviewMap"></canvas>
  <input type="range" id="scrub" min="0" value="0" aria-label="Replay tick">
  <div class="line"><button id="playback">Play</button><button id="backTick">−1</button><button id="ahead">+1</button><strong id="at"></strong></div>
  </div><div class="glass"><div class="mini">Evidence timeline</div>
  <h3 id="prediction"></h3><p id="event"></p>
  <select id="jump" aria-label="Jump to event"></select>
  <label class="row">Full paths<input id="trails" type="checkbox" checked></label>
  <select id="focusGuard" aria-label="Inspect guard"><option value="-1">All guards</option>${[1,2,3,4].map(n=>`<option value="${n-1}">Guard ${n}</option>`).join('')}</select>
  <p id="inspector"></p><p>Cyan shows your route. Red crosses mark detections. Turn off full paths to isolate the last 20 ticks. Guard trails match their labels. White rings mark the hottest cells. A peak match counts ties on hidden ticks after a sighting.</p>
  <small>Both runs use identical inputs until capture, escape or the recording ends. The simulated run is excluded from history. Use the slider to review any recorded tick.</small>
  <nav>${btn('maps','New mission','map')}${btn('history','History','time')}</nav>
  </div></div></div></section>`
  const canvas=$('reviewMap'), slider=$('scrub'), jump=$('jump')
  prepare(canvas,map,prefs)
  let frames=[], timer
  function show(index) {
    index=Math.max(0,Math.min(index,frames.length-1))
    slider.value=index
    const snap=frames[index]
    frame(snap)
    draw(snap.tick*STEP,{heat:true,last:true,vision:true,frozen:true,small:canvas.clientWidth/map.width<20})
    const c=canvas.getContext('2d')
    const focus=Number($('focusGuard').value)
    const trace=frames.slice($('trails').checked?0:Math.max(0,index-20),index+1)
    const last=trace.at(-1)
    $('inspector').textContent=(focus<0?'':last.guards[focus].reason||'Ready to patrol.')+
      (last.mode?'':'  Confidence '+Math.round(100*last.confidence)+'%')
    c.save()
    c.globalAlpha=0.8
    for(let id=-1;id<4;id++){
      if(id>=0 && focus>=0 && focus!==id) continue
      c.strokeStyle=id<0?'#68faff':colors[id]
      c.lineWidth=3
      c.beginPath()
      for(const f of trace){
        const p=id<0?f.player:f.guards[id].p
        c.lineTo(48*(p%map.width)+24,48*Math.floor(p/map.width)+24)
      }
      c.stroke()
    }
    c.strokeStyle='#ff5872'
    for(const f of trace) if(f.note.includes('Detected at')){
      const x=48*(f.player%map.width)+24,y=48*Math.floor(f.player/map.width)+24
      c.beginPath()
      c.moveTo(x-10,y-10);c.lineTo(x+10,y+10)
      c.moveTo(x+10,y-10);c.lineTo(x-10,y+10)
      c.stroke()
    }
    c.restore()
    $('at').textContent=time(snap.tick)+' · tick '+snap.tick
    $('event').textContent=snap.note||'No new evidence'
    $('prediction').textContent=snap.mode?'Simple · no prediction':snap.result
  }
  function stop() {
    clearInterval(timer)
    timer=null
    if(canvas.isConnected) $('playback').textContent='Play'
  }
  function choose(mode) {
    stop()
    const tick=frames[+slider.value]?.tick ?? 0
    frames=runs[mode].snapshots
    slider.max=frames.length-1
    jump.replaceChildren(new Option('Jump to event…',''))
    for(const {tick:t,note} of runs[mode].events)
      if(t>=frames[0].tick) jump.add(new Option(time(t)+' · '+note,t-frames[0].tick))
    for(let i=0;i<2;i++) $('track'+i).setAttribute('aria-pressed',mode===i)
    show(tick-frames[0].tick)
  }
  $('track0').onclick=()=>choose(0)
  $('track1').onclick=()=>choose(1)
  jump.onchange=()=>{if(jump.value!=='') {stop();show(+jump.value)}}
  $('trails').onchange=$('focusGuard').onchange=slider.oninput=()=>show(+slider.value)
  $('ahead').onclick=()=>show(+slider.value+1)
  $('backTick').onclick=()=>show(+slider.value-1)
  $('playback').onclick=()=>{
    if(timer) return stop()
    if(+slider.value===frames.length-1) show(0)
    $('playback').textContent='Pause'
    timer=setInterval(()=>{
      if(!canvas.isConnected || +slider.value===frames.length-1) return stop()
      if(!document.hidden && !$('modal').open) show(+slider.value+1)
    },STEP)
  }
  choose(tape.mode)
  return stop
}
