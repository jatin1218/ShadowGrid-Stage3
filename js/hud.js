import {nearbyGate} from './sitePhysics.js'
import { dark } from './environment.js'
import { profiles } from './ai/patrol.js'
import { modes, STEP } from './config.js'
import { colors } from './renderer.js'
import { stamp } from './game.js'
import { xy } from './grid.js'
import { icon } from './audio.js'
import { prefs } from './settings.js'
import {
  $,
  btn,
  tool,
  brand,
  tools,
  legend,
  row as metric,
  header,
} from './ui.js'
export const presets = [
  [
    'Behind a wall',
    'sprint',
    21,
    'Watch the player pass above the storage wall. Inspect the last sighting diamond.',
  ],
  [
    'Sound distraction',
    'lure',
    7,
    'Watch the stone land. Check which guard heard the impact.',
  ],
  ['Lost contact', 'sprint', 14, 'Find the guard whose sighting just ended.'],
  [
    'Radio alert',
    'sprint',
    10,
    'Check the radio log and compare the Scout with its teammates.',
  ],
  [
    'Divide the search',
    'sprint',
    28,
    'Compare the coloured destination rings and the white peak.',
  ],
  [
    'Clear a corridor',
    'sprint',
    23,
    'Watch visible empty cells lose their weight as guards move.',
  ],
  [
    'Smart vs Simple',
    'sprint',
    22,
    'Switch modes to replay the same input with seed 15. Compare the targets.',
  ],
  ['Field · Doorway','fieldDoor',30,'Peak match. After the northward run, the short corridor narrows the search.'],
  ['Field · Right turn','fieldTurn',34,'Peak match. The team checks the last crossing and the search shifts along the upper corridor.'],
  ['Field · Hold still','fieldAisle',17,'Peak match. Staying near a confirmed sighting keeps the peak close.'],
  ['Field · False lead','fieldMiss',24,'Miss. The team follows the last visible direction while you escape along another corridor.'],
  ['Tactical · Split formation','opsSweep',18,'Select each guard to compare pursuit, tracking, blocking and flanking.'],
  ['Tactical · North','opsNorth',35,'Match. The peak moved two cells north of the last reported sighting.'],
  ['Tactical · Backtrack','opsWest',37,'Match. The western neighbour of the last sighting has the highest share.'],
  ['Tactical · East','opsEast',32,'Match. The best remaining lead is east of the sighting.'],
  ['Tactical · Miss','opsMiss',35,'Miss. You stopped one tile west of the strongest prediction.'],
]
function html(id,value) {
  const node=$(id)
  if(node.lastMarkup!==value) {
    node.innerHTML=value
    node.lastMarkup=value
  }
}
const cell = (n) => (n == null ? '—' : xy(n).join(','))
export function board(m, r, v) {
  const lab = v.lab >= 0
  $('app').innerHTML = `<section class="game">
 <header class="top">${brand()}<div class="name">${m.name}<span class="tag">${modes[r.mode]} AI</span></div>
 <span id="phase"></span><span id="clock"></span>
 <nav>${tool('pause', 'Pause or resume', 'pause')}${tools()}${tool('panel', 'Toggle intelligence', 'panel')}</nav></header>
 ${
   lab
     ? `<div class="line labbar"><select id="cases" aria-label="Lab scenario">${presets.map(([name], i) => `<option value="${i}" ${i === v.lab ? 'selected' : ''}>${name}</option>`).join('')}</select>
 ${btn('pause', 'Play', '', '', 'id="labPlay"')}${btn('step', 'Step', 'step', '', 'id="step"')}
 <select id="speed" aria-label="Playback speed">${[0.5, 1, 2].map((n) => `<option value="${n}" ${v.speed === n ? 'selected' : ''}>${n}×</option>`).join('')}</select>
 ${btn('vision', 'Vision · V', '', '', 'id="vision"')}${btn('paths', 'Paths · P', '', '', 'id="paths"')}${btn('last', 'Last seen', '', '', 'id="last"')}${btn('compare', 'Try ' + modes[1 - r.mode])}${btn('lab', 'Lab menu')}</div>`
     : ''
 }
 <div class="play"><div class="field">
 <div class="board" id="board"><canvas id="map" aria-label="Mission grid"></canvas><div id="prompt" hidden></div></div>
 ${r.realistic ? '<div id="statusStrip"><span id="surface"></span><span id="risk"></span><span id="actionHint"></span></div>' : ''}
 ${legend()}</div>
 <aside id="intel" ${matchMedia('(max-width:930px),(pointer:coarse)').matches ? 'hidden' : ''}>
 <div class="between"><h2>Guard intel</h2>${btn('panel', 'Hide', 'panel', 'ghost')}</div>
 <div id="states"></div><div id="reason"></div>
 <div id="belief" hidden><h3>Suspicion heatmap</h3>
 <div class="scale"></div><div class="between"><small>Low</small><small>Peak</small></div>
 <div class="tip" id="peak"></div><label class="between tip">Opacity<input min="10" max="100" value="${prefs.opacity}" type="range" data-opt="opacity"></label>
 <small>Diamond = last sighting · Rings = targets · Mint dashes = predicted escape routes</small></div>
 <h3>${icon('radio')} Radio log</h3><div id="log" aria-live="polite"></div>
 </aside></div>
 <div id="bottom" class="line">
 ${
   lab
     ? '<span id="ticks" class="mini"></span>'
     : `<span id="move" class="meta"><kbd>WASD</kbd> Move</span>
 <div id="pad">${['Left', 'Up', 'Down', 'Right'].map((d, i) => `<button data-key="Arrow${d}" aria-label="${d}">${['◀', '▲', '▼', '▶'][i]}</button>`).join('')}</div>
 <button id="run" data-key="Shift" aria-pressed="false">Run <kbd>Shift</kbd></button>
 ${r.realistic ? [['c','Crouch'],['q','Aim'],['e','Peek']].map(([k,label])=>`<button id="stance-${k}" data-key="${k}" aria-pressed="false">${label} <kbd>${k.toUpperCase()}</kbd></button>`).join('') : ''}
 ${r.gates?.length ? '<button data-key="x" id="gate">Unlock <kbd>X</kbd></button>' : ''}
 <label class="meta">Noise <meter id="noise" max="7" value="0"></meter></label><button data-key="f" id="throw">Throw <kbd>F</kbd></button>`
 }
 ${btn('heat', 'Heatmap <kbd>H</kbd>', 'layers', '', `id="heat" ${r.mode ? 'disabled title="Only Smart AI calculates a heatmap"' : ''}`)}${btn('restart', 'Restart <kbd>R</kbd>', 'redo')}${btn('menu', 'Menu')}</div></section>`
}
export function update(r, v) {
  const lab = v.lab >= 0
  $('phase').className = r.spotted ? 'danger' : r.confidence ? 'warn' : 'good'
  $('phase').textContent = r.spotted
    ? 'Spotted'
    : r.guards.some((g) => !['Patrol', 'Return'].includes(g.state))
      ? 'Hidden · Alert'
      : 'Hidden'
  $('clock').textContent = stamp(r.tick)
  if(r.realistic) {
    const tile=r.tiles[r.player], pct=Math.round(100*Math.max(...r.exposure))
    $('surface').textContent=tile.floor+' · '+(dark(tile,r.player,r.tick)?'Shade':'Lit')
    $('risk').textContent='Exposure '+pct+'%'
    $('risk').className=pct===100?'danger':pct?'warn':'good'
    $('actionHint').textContent=r.aim?'Turn · F to throw':r.peek!=null?'Leaning · E to stop':r.crouch?'Crouched':r.running?'Running':'Standing'
    for (const [key,on] of [['c',r.crouch],['q',r.aim],['e',r.peeking]])
      $('stance-'+key)?.setAttribute('aria-pressed',!!on)
    if (r.tactical && r.moving && !r.aim && !r.peeking) $('actionHint').textContent=(r.crouch?'Crouch':r.running?'Run':'Walk')+' · '+(r.speed/0.15).toFixed(1)+' cells/s'
    if ($('gate')) {
      $('gate').disabled=nearbyGate(r)==null
      if(!$('gate').disabled) $('actionHint').textContent='X · Open shutter'
    }
    if (r.peeking && r.peek==null) $('actionHint').textContent='Peek blocked · Turn'
  }
  html('states',r.guards
    .map((g, i) =>
      btn(
        'guard/' + i,
        `<div class="between"><b style="color:${colors[i]}">G${i + 1} · ${profiles[i].name}</b><span class="${g.state === 'Chase' ? 'danger' : g.state === 'Patrol' ? '' : 'warn'}">${g.scanning ? 'Scanning' : g.state}</span></div><small>Target ${cell(g.target)} · Sensed ${g.observed ? stamp(g.observed) : '—'}</small>`,
        '',
        '',
        `aria-pressed="${i === v.guard}"`,
      ),
    )
    .join(''))
  const g = r.guards[v.guard]
  $('reason').textContent =
    'G' +
    (v.guard + 1) +
    ' · ' +
    (g.reason || 'Ready to patrol.') +
    (lab ? ' ' + presets[v.lab][3] : '')
  $('belief').hidden = !v.heat
  if (v.heat) {
    const high = Math.max(...r.weights)
    $('peak').textContent = high
      ? `Peak ${cell(r.weights.indexOf(high))} · ${(high * 100).toFixed(1)}% share · ${Math.round(r.confidence * 100)}% confidence`
      : 'No active search evidence.'
  }
  html('log',
    r.log
      .slice(-5)
      .reverse()
      .map(([t, msg]) => `<div><b>${t}</b> ${msg}</div>`)
      .join('') || 'Four patrols active. No alerts.')
  html('pause', icon(v.frozen ? 'play' : 'pause'))
  if (lab) {
    $('ticks').textContent = 'Tick ' + r.tick
    $('labPlay').textContent = v.frozen ? 'Play' : 'Pause'
    $('step').disabled = !v.frozen
    for (const key of ['vision', 'paths', 'last'])
      $(key).setAttribute('aria-pressed', v[key])
  } else {
    $('noise').value = Math.max(
      0,
      ...r.waves.filter((e) => r.tick - e.tick < 2).map((e) => e.radius),
    )
    $('throw').disabled = r.tick < r.throwAt
    html('throw',
      r.tick < r.throwAt
        ? (((r.throwAt - r.tick) * STEP) / 1000).toFixed(1) + 's'
        : 'Throw <kbd>F</kbd>')
    if (v.tutorial) {
      $('prompt').hidden = false
      $('prompt').textContent = !r.distance
        ? 'Walk one cell with WASD, arrows or a tap.'
        : !r.stones
          ? 'Face an open aisle and throw with F or Throw.'
          : !v.heat
            ? 'Press H or tap Heatmap to see the guards’ guesses.'
            : 'Reach the green door. Break sight behind cover.'
    }
  }
  $('heat').setAttribute('aria-pressed', v.heat)
}
export function result(row, saved, lab,archived) {
  const win = row.outcome === 'Escaped'
  $('app').innerHTML = `<section class="cinema ${win?'won':'lost'}"><div class="backdrop"></div>${header()}<div class="page result stack">
 <div class="caption"><span>MISSION REPORT</span><span>${win?'EXTRACTION CONFIRMED':'CONTACT / G0'+row.catcher}</span></div>
 <div class="mini">${row.participant ? row.participant+' · Trial '+row.trial+' · ' : ''}${row.kind} · ${row.level} · ${row.mode} AI · Seed ${row.patrolSeed}</div>
 <div class="between"><h1 class="${win ? 'good' : 'danger'}">${row.outcome}</h1><h2>${row.score}/100 · ${row.grade}</h2></div>
 <div class="metrics">${[['Mission time', row.durationSeconds + 's'], ['Detections', row.detections], ['Distance', row.cells + ' cells'], ['Running', row.runningSeconds + 's'], ['Distractions', row.stones], ['Radio alerts', row.alerts], ['Hidden', row.hiddenSeconds + 's'], ['Sight breaks', row.breaks], ...(win ? [] : [['Caught by', 'G' + row.catcher]])].map((x) => metric(...x)).join('')}</div>
 <p>Start at 100. Lose 35 for capture, 10 per detection and 1 per full second running. Minimum 0. Grades S, A, B and C start at 90, 80, 70 and 60. Lower scores earn D.</p>
 <small>${saved ? 'Saved to local history.' : 'Storage unavailable. Round unsaved.'} ${archived?'Full replay archived.':'Replay available this session only. Check browser storage.'}</small>
 <nav>${btn('review','Replay & analysis','time')}${btn('retry', 'Retry mission', 'redo', 'cta')}${btn('compare', 'Compare · ' + (row.mode === 'Smart' ? 'Simple' : 'Smart') + ' AI', 'smart')}${btn('next', 'Next map', 'map')}${btn('history', 'Mission history', 'time')}${lab ? btn('lab', 'Lab menu') : ''}</nav></div></section>`
}
