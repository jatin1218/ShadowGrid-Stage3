import {hasTape,remember,review,lastTape,forget} from './review.js'
import { levels, modes, STEP, DEMO_SEED } from './config.js'
import { createRound, startStep, finishStep } from './game.js'
import { terrainMessage } from './sensors.js'
import { controller } from './ai/stateMachine.js'
import { xy } from './grid.js'
import { controls, takeInput, resetInput } from './controls.js'
import { prepare, frame, draw, thumb } from './renderer.js'
import { traces, inputAt } from './replays.js'
import { scenarios } from './scenarios.js'
import { loadMaps } from './maps.js'
import { mix, beep, icon, sceneAudio } from './audio.js'
import { prefs, persist } from './settings.js'
import * as stats from './statistics.js'
import * as ui from './ui.js'
import { board, update, result, presets } from './hud.js'
const { $, btn, popup } = ui
const maps = await loadMaps()
let stopReplay, scene,
  mode = 0,
  level = 0,
  filter = 'All maps',
  r,
  v,
  worker,
  started,
  due,
  pending = false,
  feed,
  paintAt = 0,
  route
const random = () => crypto.getRandomValues(new Uint32Array(1))[0]
const modal = $('modal')
function leave(next) {
  stopReplay?.()
  stopReplay=null
  scene = next
  modal.close()
  resetInput()
  worker?.terminate()
  worker = null
  pending = false
  feed = null
  window.scrollTo(0, 0)
}
function home() {
  leave('home')
  ui.home()
  const m = maps[0],
    d = controller(terrainMessage(m, 0, 15))
  let poses = createRound(m, 0).guards,
    tick = 0
  const canvas = $('rain'),
    c = canvas.getContext('2d')
  feed = (now) => {
    if (now >= due) {
      poses = d({ tick: ++tick, poses, seen: [], heard: [], empty: [] }).guards
      thumb($('feed'), m, poses)
      due = now + STEP
    }
    if (prefs.reduced || prefs.quality === 'Low') {
      c.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
      canvas.width = innerWidth
      canvas.height = innerHeight
    }
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.strokeStyle = '#a1e7ff42'
    c.beginPath()
    for (let i = 0; i < 115; i++) {
      const y = (now * (0.18 + (i % 4) * 0.06) + i * 197) % canvas.height,
        x = (i * 383 - y * 0.24 + canvas.width) % canvas.width
      c.moveTo(x, y)
      c.lineTo(x - 2, y + 8)
    }
    c.stroke()
  }
  due = 0
  feed(0)
}
function select() {
  leave('maps')
  ui.maps(maps, filter, mode)
}
function brief() {
  leave('brief')
  ui.briefing(maps[level], level, mode)
}
function lab() {
  leave('lab')
  $('app').innerHTML = `<section>${ui.header()}<div class="page">
 <div class="mini">Warehouse · Tactical · Field · Classic · Seed 15 · 150 ms per tick</div><h1>AI simulation lab</h1>
 <p>Tactical scenarios use the current mission rules. Field and Classic preserve earlier experiments. Each pauses at the decision point. Press Space to advance one tick, or Play to continue.</p>
 <nav><a href="?walkthrough">Watch a quiet escape</a><a href="?case=15">Inspect a wrong prediction</a></nav>
 <div class="cards">${presets.map(([name, , , note], i) => `<div class="card"><h3>${name}</h3><p>${note}</p>${btn('case/' + i, 'Play scenario', 'play')}</div>`).reverse().join('')}
 <div class="card"><h3>Sensor checks</h3><p>Run the original seven isolated checks and compare expected and observed behaviour.</p>${btn('fixtures', 'Open checks', 'check')}</div></div></div></section>`
}
function fit() {
  if (scene !== 'game') return
  const b = $('board'),
    m = maps[level]
  v.small = b.clientWidth / m.width < 20
  const h = matchMedia('(max-width:930px),(pointer:coarse)').matches
    ? innerHeight * 0.55
    : b.clientHeight
  $('map').style.width =
    Math.floor(Math.min(b.clientWidth, (h * m.width) / m.height)) + 'px'
}
addEventListener('resize', fit)
document.fonts.ready.then(fit)
function begin({
  seed = random(),
  lab = -1,
  replay = '',
  limit = Infinity,
  heat = false,
  tutorial = false,
  participant='',
  speed = 1,
} = {}) {
  leave('game')
  const m = maps[level]
  v = {
    seed,
    lab,
    replay,
    limit,
    heat: !mode && heat,
    tutorial,
    vision: true,
    paths: lab >= 0,
    last: lab >= 0 || heat,
    frozen: false,
    speed,
    guard: 0,
  }
  r = createRound(m, mode, !replay || replay.startsWith('ops') || replay.startsWith('field') || replay==='quiet', !replay || replay.startsWith('ops'))
  v.inputs=[]
  v.participant=participant
  r.seed = seed
  started = new Date().toISOString()
  board(m, r, v)
  prepare($('map'), m, prefs)
  frame(r)
  update(r, v)
  fit()
  draw(performance.now(),v)
  const owner = new Worker(new URL('./ai/ai.worker.js', import.meta.url), {
    type: 'module',
  })
  worker = owner
  owner.onmessage = (e) => {
    if (owner !== worker) return
    pending = false
    const prior=r.guards
    finishStep(r, e.data)
    sceneAudio(r,prior)
    if (r.outcome) return finish()
    if (r.tick === v.limit) v.frozen = true
    frame(r)
    update(r, v)
    paintAt = 0
  }
  owner.onerror = () => {
    if (worker !== owner) return
    v.frozen = true
    popup(
      'AI unavailable',
      '<p>Serve the folder over HTTP with module workers enabled.</p>' +
        btn('home', 'Main menu'),
    )
  }
  owner.postMessage(terrainMessage(m, mode, seed, r.realistic,r.tactical))
  due = performance.now() + STEP / speed
  beep(720)
}
function scenario(i, other = 0) {
  level = 0
  mode = other
  const [, replay, limit] = presets[i]
  begin({ seed: DEMO_SEED, lab: i, replay, limit, heat: true })
}
function restart(compare = false) {
  if (compare) mode = 1 - mode
  begin({
    seed: compare || v.replay || v.tutorial ? r.seed : random(),
    lab: v.lab,
    replay: v.replay,
    limit: v.limit,
    heat: v.lab >= 0 || v.heat,
    tutorial: v.tutorial,
    speed: v.speed,
    participant:v.participant,
  })
}
function advance() {
  if (pending || scene !== 'game') return
  const before = r.detections,
    stones = r.stones,
    trace = traces[v.replay]
  const input =
    ['route','quiet','opsQuiet'].includes(v.replay)
      ? {
          crouch:v.replay==='quiet'||v.replay==='opsQuiet',
          direction:
            route[r.tick] && route[r.tick] !== '-'
              ? 'RDLU'.indexOf(route[r.tick])
              : undefined,
        }
      : trace && r.tick < trace.length
        ? inputAt(trace, r.tick)
        : v.lab >= 0
          ? {}
          : takeInput(r.tick + 1 >= r.moveAt)
  v.inputs.push(input)
  const observation = startStep(r, input)
  if (r.outcome) return finish()
  if (r.detections !== before) beep(165)
  else if (stones !== r.stones) beep(820)
  pending = true
  worker.postMessage(observation)
}
// Schedule simulation independently of Canvas paint frequency.
function tickClock() {
  if (scene !== 'game' || document.hidden || modal.open || v.frozen || pending)
    return
  const now = performance.now()
  if (now >= due) {
    due = Math.max(now, due + STEP / v.speed)
    advance()
  }
}
setInterval(tickClock, 12)
function loop(now) {
  if (!document.hidden) {
    if (scene === 'game') {
      if (now >= paintAt) {
        draw(now, v)
        paintAt =
          now +
          (v.frozen || modal.open || prefs.reduced
            ? 90
            : prefs.quality === 'Low'
              ? 32
              : prefs.quality === 'Medium' ? 15 : 0)
      }
    } else if (feed && !modal.open && now >= paintAt) {
      feed(now)
      paintAt = now + 32
    }
  }
  requestAnimationFrame(loop)
}
function finish() {
  leave('result')
  const row = stats.record(
    r,
    maps[level],
    started,
    v.tutorial ? 'Tutorial' : v.replay ? 'Demo' : 'Practice',
  )
  row.rules=r.tactical?'Tactical':r.realistic?'Field':'Classic'
  if (v.participant && row.kind==='Practice') {
    const study=stats.study(stats.historyRows())[r.mode]
    const completed=study.counts[stats.participants.indexOf(v.participant)]
    if(completed<5) {
      row.kind='Classroom'
      row.participant=v.participant
      row.trial=completed+1
    }
  }
  const archived=remember({id:row.id,tactical:r.tactical,seed:r.seed,mode:r.mode,map:maps[level].id,inputs:v.inputs,realistic:r.realistic})
  result(row, stats.save(row), v.lab >= 0,archived)
  beep(r.outcome === 'Escaped' ? 940 : 120)
}
function pause(menu = false) {
  if (scene !== 'game') return
  resetInput()
  if ($('run')) $('run').setAttribute('aria-pressed', false)
  if (menu || (v.lab < 0 && !v.frozen)) {
    popup(
      'Paused',
      `<div class="stack">${btn('dismiss', 'Resume', 'play', 'cta')}${btn('restart', 'Restart', 'redo')}${btn('settings', 'Settings', 'settings')}${btn('maps', 'Map selection', 'map')}${btn('home', 'Main menu')}</div>`,
    )
  } else {
    v.frozen = !v.frozen
    due = performance.now() + STEP / v.speed
    update(r, v)
  }
}
modal.onclose = () => {
  resetInput()
  due = performance.now() + STEP / (v?.speed || 1)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && scene === 'game' && !modal.open && !v.frozen) pause()
  mix()
})
function action(cmd, arg) {
  const i = Number(arg)
  switch (cmd) {
    case 'home':
      home()
      break
    case 'brief':
      if (arg != null) level = i
      brief()
      break
    case 'maps':
      select()
      break
    case 'mode':
      mode = i
      scene === 'maps' ? select() : brief()
      break
    case 'filter':
      filter = arg
      select()
      break
    case 'start': {
      if (arg != null) level = i
      const participant=$('subject')?.value||''
      if(participant && stats.study(stats.historyRows())[mode].counts[stats.participants.indexOf(participant)]>=5){
        popup('Set complete','<p>Five rounds saved in this mode. Select another mode or choose Practice.</p>')
        break
      }
      begin({participant})
      break
    }
    case 'review': {
      const tape=lastTape(arg)
      if(!tape){popup('Recording unavailable','<p>This entry has no saved inputs on this device.</p>');break}
      leave('review')
      stopReplay=review(tape,maps)
      break
    }
    case 'study':
      ui.study()
      break
    case 'lab':
      lab()
      break
    case 'case':
      scenario(i)
      break
    case 'fixtures':
      popup(
        'Sensor checks',
        `<div class="stack">${scenarios.map(([name], j) => btn('fixture/' + j, name)).join('')}<a href="tests/">Run automated suite</a></div>`,
      )
      break
    case 'fixture': {
      const [name, setup, expected] = scenarios[i]
      popup(
        name,
        `<p>${setup}</p><strong>Expected</strong><p>${expected}</p><p id="actual">Ready to run.</p><nav>${btn('check/' + i, 'Run')}${btn('fixture/' + i, 'Reset')}${btn('fixtures', 'All checks')}</nav>`,
      )
      break
    }
    case 'check': {
      const [ok, actual] = scenarios[i][3](maps[0])
      $('actual').textContent = (ok ? 'PASS · ' : 'FAIL · ') + actual
      break
    }
    case 'tutorial':
      level = 0
      mode = 0
      begin({ tutorial: true, seed: 15 })
      break
    case 'history':
      ui.history(hasTape)
      break
    case 'settings':
      ui.settings()
      break
    case 'help':
      ui.help()
      break
    case 'about':
      popup(
        'About ShadowGrid',
        `<p>Reach extraction while four independent guards try to find you. Each guard can see, hear and share clues. Only the sensors can confirm your position.</p><p>Imagine losing a friend around a corner. Each step gives them a few more places to hide. Cross out the squares you can see are empty, then ask your friends to check different likely spots.</p><p>Jitendra Vishwakarma · EdQuest Stage 3<br>Mentor Hanish Patil</p><nav><a href="docs/">Progress report</a><a href="tests/">Run tests</a></nav>`,
      )
      break
    case 'clear':
      if (confirm('Delete all saved ShadowGrid rounds on this device?')) {
        stats.clear()
        forget()
        modal.close()
      }
      break
    case 'csv':
      stats.download()
      break
    case 'dismiss':
      modal.close()
      break
    case 'sound':
      prefs.sound = !prefs.sound
      persist()
      mix()
      $('sound').innerHTML = icon(prefs.sound ? 'sound' : 'mute')
      $('sound').title = $('sound').ariaLabel = prefs.sound
        ? 'Mute sound'
        : 'Enable sound'
      break
    case 'full':
      if (!document.fullscreenEnabled) {
        alert('Fullscreen is unavailable in this window.')
        break
      }
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      )?.catch(() => alert('Fullscreen is unavailable in this window.'))
      break
    case 'retry':
      restart()
      break
    case 'compare':
      restart(true)
      break
    case 'next':
      level = (level + 1) % maps.length
      brief()
      break
    case 'pause':
      pause()
      break
    case 'menu':
      pause(true)
      break
    case 'panel':
      $('intel').hidden = !$('intel').hidden
      fit()
      break
    case 'guard':
      v.guard = i
      update(r, v)
      break
    case 'step':
      if (v.frozen && v.lab >= 0) advance()
      break
    case 'restart':
      if (confirm('Restart and discard the current mission?')) restart()
      break
    case 'heat':
      if (!mode) {
        v.heat = !v.heat
        if (v.lab < 0) v.last = v.heat
        update(r, v)
      }
      break
    case 'paths':
    case 'vision':
    case 'last':
      if (v.lab >= 0) {
        v[cmd] = !v[cmd]
        update(r, v)
      }
      break
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (!b) return
  mix()
  action(...b.dataset.act.split('/'))
  beep()
})
document.addEventListener('input', (e) => {
  const el = e.target,
    k = el.dataset.opt
  if (!k) return
  prefs[k] =
    el.type === 'checkbox'
      ? el.checked
      : el.type === 'range'
        ? Number(el.value)
        : el.value
  persist()
  mix()
  if (k === 'sound') {
    $('sound').innerHTML = icon(prefs.sound ? 'sound' : 'mute')
    $('sound').title = $('sound').ariaLabel = prefs.sound
      ? 'Mute sound'
      : 'Enable sound'
  }
  if (scene === 'game' && ['grid', 'quality'].includes(k)) {
    prepare($('map'), maps[level], prefs)
    frame(r)
  }
})
document.addEventListener('change', (e) => {
  if (e.target.id === 'cases') scenario(+e.target.value, mode)
  if (e.target.id === 'speed') {
    v.speed = +e.target.value
    due = performance.now() + STEP / v.speed
  }
})
controls(
  () => scene === 'game' && !modal.open && !v.frozen && v.lab < 0,
  (k) => {
    if (k === 'm') {
      action('sound')
      return true
    }
    if (scene !== 'game') return false
    const cmd = {
      escape: 'pause',
      r: 'restart',
      h: 'heat',
      p: 'paths',
      v: 'vision',
      ' ': 'step',
    }[k]
    if (!cmd || (k === ' ' && (v.lab < 0 || !v.frozen))) return false
    action(cmd)
    return true
  },
  () => [...xy(r.player), maps[level].width, maps[level].height],
)
const q = new URLSearchParams(location.search)
level = Math.max(0, levels.indexOf(q.get('level')))
mode = Number(q.get('mode') === 'simple')
if (q.has('route') || q.has('quiet') || q.has('walkthrough')) {
  const paths = await (
    await fetch(new URL(q.has('walkthrough')?'../tests/tactical.json':q.has('quiet')?'../tests/quiet.json':'../tests/routes.json', import.meta.url))
  ).json()
  const { seed, trace } = paths[maps[level].id]
  route = trace
  begin({ seed, replay:q.has('walkthrough')?'opsQuiet':q.has('quiet')?'quiet':'route', speed: 2 })
} else if (Object.hasOwn(traces, q.get('demo'))) {
  begin({
    seed: DEMO_SEED,
    replay: q.get('demo'),
    limit: Number(q.get('tick')) || Infinity,
    heat: q.has('heat'),
  })
  if (q.has('pause')) pause()
} else if (q.has('case') && presets[+q.get('case')])
  scenario(+q.get('case'), mode)
else if(q.has('play')) {
  begin({seed:DEMO_SEED})
  if (q.has('pause')) pause()
}
else if (q.has('level')) brief()
else home()
requestAnimationFrame(loop)
