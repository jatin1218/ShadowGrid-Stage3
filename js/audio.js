const $ = (id) => document.getElementById(id)
const icons = {
  full: 'M9 3H3v6M15 3h6v6M3 15v6h6M15 21h6v-6',
  lab: 'M9 3h6M10 3v7L3 20q0 1 2 1h14q2 0 2-1l-7-10V3M7 15h10',
  settings:
    'M3 6h10m4 0h4M3 12h4m4 0h10M3 18h10m4 0h4M13 4h4v4h-4zM7 10h4v4H7zM13 16h4v4h-4z',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.2',
  redo: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  radio:
    'M5 5q-7 7 0 14M8 8q-4 4 0 8M19 5q7 7 0 14M16 8q4 4 0 8M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  layers: 'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  panel: 'M2 4h20v16H2zM15 4v16',
  book: 'M12 6Q6 3 2 5v14q6-2 10 1 4-3 10-1V5q-4-2-10 1v14',
  step: 'M4 4v16l12-8zM19 4v16',
  screens: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  keyboard:
    'M2 5h20v14H2z M5 9h.2m3.2 0h.2m3.2 0h.2m3.2 0h.2m3.2 0h.2 M5 12h.2m3.2 0h.2m3.2 0h.2m3.2 0h.2m3.2 0h.2M8 15h8',
  mute: 'M11 4 6 9H2v6h4l5 5z M16 10l5 5m0-5-5 5',
  sound: 'M11 4 6 9H2v6h4l5 5z M15 8q4 4 0 8m3-11q7 7 0 14',
  map: 'M2 5 9 2l6 3 7-3v17l-7 3-6-3-7 3z M9 2v17M15 5v17',
  eye: 'M2 12Q12-3 22 12 12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  check: 'M5 12l5 5L20 7',
  smart:
    'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  simple: 'M12 2 3 6v6q0 6 9 10 9-4 9-10V6z',
  play: 'M6 3v18l15-9z',
  pause: 'M7 5v14M17 5v14',
  close: 'M5 5l14 14M19 5 5 19',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 6v6l4 2',
}
export const icon = (k, s = 19) =>
  '<svg aria-hidden="true" width="' +
  s +
  '" height="' +
  s +
  '" viewBox="0 0 24 24" fill="' +
  (k === 'play' ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  icons[k] +
  '"/></svg>'
import { prefs } from './settings.js'
let ac, master, bed
export function mix() {
  if (!ac && prefs.sound) {
    ac = new AudioContext()
    master = ac.createGain()
    master.connect(ac.destination)
    bed = ac.createGain()
    bed.gain.value = 0
    bed.connect(master)
    for (const hz of [55, 82.4, 110.2]) {
      const o = ac.createOscillator()
      o.frequency.value = hz
      o.connect(bed)
      o.start()
    }
  }
  if (!ac) return
  if (ac.state === 'suspended' && prefs.sound) ac.resume().catch(() => {})
  master.gain.setTargetAtTime(
    prefs.sound && !document.hidden ? prefs.volume / 100 : 0,
    ac.currentTime,
    0.02,
  )
  bed.gain.setTargetAtTime(prefs.ambience ? 0.024 : 0, ac.currentTime, 0.12)
}
export function beep(f = 520) {
  if (!prefs.sound || !prefs.fx || !ac) return
  const o = ac.createOscillator(),
    a = ac.createGain()
  o.frequency.value = f
  o.connect(a)
  a.connect(master)
  a.gain.value = 0.095
  a.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.16)
  o.start()
  o.stop(ac.currentTime + 0.18)
}

// Short, spatialized cues are synthesized locally and stop with their envelopes.
export function sceneAudio(r,prior) {
  if(!ac || !prefs.sound || !prefs.fx || !r.realistic) return
  const width=r.width, px=r.player%width, py=Math.floor(r.player/width)
  if(r.tactical) soundDetail(r,px,py)
  function cue(cell,freq,volume,length,wave='sine'){
    const x=cell%width-px, y=Math.floor(cell/width)-py
    const gain=volume/(1+0.38*Math.hypot(x,y))
    if (gain<0.008) return
    const src=ac.createOscillator(), env=ac.createGain(), pan=ac.createStereoPanner()
    const at=ac.currentTime
    pan.pan.value=Math.max(-1,Math.min(1,x/6))
    src.type=wave
    src.frequency.setValueAtTime(freq,at)
    src.frequency.exponentialRampToValueAtTime(freq*0.45,at+length)
    env.gain.setValueAtTime(0,at)
    env.gain.linearRampToValueAtTime(gain,at+0.006)
    env.gain.exponentialRampToValueAtTime(0.0001,at+length)
    src.connect(env).connect(pan).connect(master)
    src.start(at)
    src.stop(at+length+0.01)
  }
  for(const g of r.guards)
    if(prior[g.id].p!==g.p) cue(g.p,115+14*g.id,0.066,0.12,'triangle')
  for(const event of r.waves) if(event.tick===r.tick) {
    if(event.type==='stone impact') cue(event.cell,1640,0.16,0.23,'triangle')
    else cue(event.cell,r.tiles[event.cell].radius===5?440:148,event.radius*0.014,0.11,'triangle')
  }
  if(r.radioAt===r.tick && r.sender!=null) cue(r.guards[r.sender].p,1080,0.11,0.14,'square')
  if(prefs.ambience && r.tick%37===0)
    cue(r.player,r.tiles[r.player].industrial?83:196,0.018,1.1)
}

// Short filtered-noise bursts for footsteps, motors, air vents and radio squelch.
let noiseBuffer
function texture(freq,duration,level,pan,delay=0,resonance=1) {
  if(!noiseBuffer){
    noiseBuffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
    const out=noiseBuffer.getChannelData(0)
    for(let i=0;i<out.length;i++) out[i]=Math.random()*2-1
  }
  const source=ac.createBufferSource(),filter=ac.createBiquadFilter()
  const volume=ac.createGain(),stereo=ac.createStereoPanner()
  const t=ac.currentTime+delay
  source.buffer=noiseBuffer
  filter.type='bandpass'
  filter.frequency.setValueAtTime(freq,t)
  filter.frequency.exponentialRampToValueAtTime(freq*0.65,t+duration)
  filter.Q.value=resonance
  stereo.pan.value=Math.max(-1,Math.min(1,pan))
  volume.gain.setValueAtTime(0,t)
  volume.gain.linearRampToValueAtTime(level,t+Math.min(0.09,duration/6))
  volume.gain.exponentialRampToValueAtTime(0.0001,t+duration)
  source.connect(filter).connect(volume).connect(stereo).connect(master)
  source.start(t,Math.random()*0.15,duration)
}
const soundscapes={
  warehouse:[360,1.4],office:[820,3],parking:[115,1],lab:[1720,7],
  courtyard:[1100,0.6],maze:[470,4],yard:[220,1.5],metro:[125,0.6],
  data:[620,2],base:[310,8],factory:[270,0.7],facility:[560,5]
}
function soundDetail(r,px,py) {
  function at(p,hz,duration,volume,delay=0) {
    const dx=p%r.width-px,dy=Math.floor(p/r.width)-py
    texture(hz,duration,volume/(1+0.38*Math.hypot(dx,dy)),dx/6,delay)
  }
  for(const e of r.waves) if(e.tick===r.tick) {
    if(e.type==='stone impact') {
      at(e.cell,2950,0.12,0.42)
      at(e.cell,1850,0.1,0.24,0.13)
    } else if(e.type==='shutter') at(e.cell,380,0.78,0.42)
    else at(e.cell,[0,240,0,610,0,1650][r.tiles[e.cell].radius],0.14,e.radius*0.045)
  }
  if(r.radioAt===r.tick && r.sender!=null){
    const p=r.guards[r.sender].p
    at(p,2450,0.28,0.35)
    at(p,1200,0.14,0.26,0.17)
  }
  if(prefs.ambience && r.tick%12===1){
    const [hz,q]=soundscapes[r.site]
    texture(hz,1.8,0.055,Math.sin(r.tick*0.07),0,q)
    if(r.site==='factory') texture(2700,1.05,0.04,-0.65,0.34)
    if(r.site==='metro') texture(150,1.65,0.11,0.65,0.15)
  }
}
