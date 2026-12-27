import { icon } from './audio.js'
import { prefs } from './settings.js'
import { thumb } from './renderer.js'
import * as stats from './statistics.js'
import { modes } from './config.js'
export const $ = (id) => document.getElementById(id)
export const num = (i) => String(i + 1).padStart(2, '0')
export const btn = (act, label, ic = '', cls = '', attrs = '') =>
  `<button data-act="${act}" class="${cls}" ${attrs}>${ic ? icon(ic) : ''}${label}</button>`
export const tool = (act, label, ic) =>
  btn(act, '', ic, 'icon', `title="${label}" aria-label="${label}" id="${act}"`)
const logo = `<svg width="47" height="37" viewBox="0 0 50 40" fill="currentColor" aria-hidden="true"><path d="M0 19 14 4H37L31 10H17L8 19 16 28H8ZM50 21 36 36H13L19 30H33L42 21 34 12H42Z"/><path fill-rule="evenodd" d="M12 20 20 12H30L38 20 30 28H20ZM25 15a5 5 0 1 0 .01 0"/></svg>`
export const brand = () =>
  btn(
    'home',
    logo + '<div>SHADOW<span>GRID</span></div>',
    '',
    'brand ghost',
    'aria-label="Main menu"',
  )
export const tools = () =>
  tool(
    'sound',
    prefs.sound ? 'Mute sound' : 'Enable sound',
    prefs.sound ? 'sound' : 'mute',
  ) + tool('full', 'Toggle fullscreen', 'full')
export const header = () =>
  `<header class="top">${brand()}<nav>${btn('home', 'Main menu')}${tools()}</nav></header>`
export const row = (a, b) =>
  `<div class="row"><span>${a}</span><strong>${b}</strong></div>`
export function popup(title, html) {
  $('modal').innerHTML =
    `<div class="between"><h2>${title}</h2>${tool('dismiss', 'Close', 'close')}</div>` +
    html
  if (!$('modal').open) $('modal').showModal()
}
export function home() {
  $('app').innerHTML =
    `<section class="home"><canvas class="rain" id="rain"></canvas>
 <header><div class="mark">${logo}<span class="meta">Stealth simulation</span></div><nav>${tools()}</nav></header>
 <div class="menu"><h1 class="headline">SHADOW<span>GRID</span></h1><div class="subtitle">Stealth Guard Search AI</div>
 <nav>${btn('brief', 'New mission', 'play', 'cta')}${btn('maps', 'Map selection', 'map')}${btn('lab', 'AI simulation lab', 'lab')}${btn('help', 'How to play', 'book')}${btn('history', 'Mission history', 'time')}${btn('settings', 'Settings', 'settings')}</nav></div>
 <div class="feed"><div class="between meta"><span class="live"></span> Patrol feed ${icon('radio', 16)}</div><canvas width="460" id="feed" aria-label="Live Warehouse patrol"></canvas></div>
 <footer><nav>${btn('about', 'About project', 'info', 'ghost')}<a href="docs/">Stage 3 report</a></nav><span class="meta">Stage 03 &nbsp; / &nbsp; EdQuest</span></footer></section>`
}
export function history(hasTape=()=>false) {
  const rows = stats.historyRows()
  popup(
    'Mission history',
    btn('study','Classroom dashboard','screens','wide') + (rows.some(r=>r.rules)?btn('review','Replay last mission','time','wide'):'') + '<p>Stored on this device. Demo and Tutorial runs are separate from Practice.</p><div id="entries"></div>' +
      (rows.length
        ? btn('csv', 'Export CSV', '', 'wide cta') +
          btn('clear', 'Clear history', '', 'wide danger')
        : '<p>Finish a mission to record your first result.</p>'),
  )
  for (const r of rows) {
    const el = document.createElement('div')
    el.className = 'row'
    el.textContent = [
      r.level,
      r.mode,
      r.outcome,
      r.durationSeconds + 's',
      r.participant || r.kind,
    ].join(' · ')
    const sub = document.createElement('small')
    sub.textContent = [
      r.start?.slice(0, 10),
      'Seed ' + (r.patrolSeed ?? '—'),
      r.detections + ' detections',
      r.grade && 'Grade ' + r.grade,
    ]
      .filter(Boolean)
      .join(' · ')
    el.append(sub)
    if(hasTape(r.id)){
      const play=document.createElement('button')
      play.textContent='Replay'
      play.dataset.act='review/'+r.id
      el.append(play)
    }
    $('entries').append(el)
  }
}
export function settings() {
  const opts = {
    sound: 'Sound',
    volume: 'Master volume',
    fx: 'Sound effects',
    ambience: 'Background ambience',
    quality: 'Graphics quality',
    opacity: 'Heatmap opacity',
    reduced: 'Reduced motion',
    contrast: 'High contrast',
    safe: 'Colour-blind indicators',
    grid: 'Grid lines',
    labels: 'Guard labels',
  }
  popup(
    'Settings',
    Object.entries(opts)
      .map(
        ([k, name]) =>
          `<label class="row">${name} ${k === 'quality' ? `<select data-opt="quality"><option>High</option><option ${prefs.quality === 'Medium' ? 'selected' : ''}>Medium</option><option ${prefs.quality === 'Low' ? 'selected' : ''}>Low</option></select>` : typeof prefs[k] === 'number' ? `<input type="range" data-opt="${k}" value="${prefs[k]}" min="${k === 'opacity' ? 10 : 0}" max="100">` : `<input type="checkbox" data-opt="${k}" ${prefs[k] ? 'checked' : ''}>`}</label>`,
      )
      .join('') +
      btn('full', 'Toggle fullscreen', 'full', 'wide') +
      btn('clear', 'Reset mission progress', '', 'wide danger') +
      btn('dismiss', 'Done', '', 'wide cta'),
  )
}
export function help() {
  popup(
    'How to play',
    `<p>Reach the green extraction door. A guard must touch you to catch you. Walls and crates block a guard’s view.</p>
 ${[
   ['Walk', 'WASD or arrows'],
   ['Run', 'Shift + move'],
   ['Open nearby shutter', 'X · Facility'],
   ['Toggle crouch', 'C'],
   ['Aim, then turn and throw', 'Q · arrows · F'],
   ['Lean into open cell', 'E · arrows'],
   ['Throw ahead', 'F'],
   ['Smart heatmap', 'H'],
   ['Pause or resume', 'Esc'],
   ['Restart', 'R'],
   ['Sound', 'M'],
   ['Lab paths / vision', 'P / V'],
   ['Lab single step', 'Space'],
 ]
   .map(([a, b]) => row(a, '<kbd>' + b + '</kbd>'))
   .join('')}
 <p>Walk noise carries 1 cell on carpet, 3 on concrete and 5 on metal. Running reaches 6, impacts reach 7. Crouching is silent except on metal (1 cell). Throw up to five cells in the direction you face. Wait 1.8 seconds between throws.</p>
 <p>Tap Q or E again to move. The gold dots show a throw. Cyan shows your peek view. Guards can see your exposed head. Shade and crouching buy time. The ring fills as a guard recognises you. Their radio takes 0.3 seconds.</p>
 <p>Keep moving to build speed. Release to brake within the current cell. Use X next to amber shutters in Maximum Security. Glass dividers in Office and Laboratory stop movement and stones while guards can see through them. Mint lines on H show the two most likely escape branches. Watch each guard’s exposure bar.</p>
 <p>Classic lab replays keep instant sight, walk range 1 and run range 4.</p>
 <p>On touch screens, tap the map to take a step, or use the direction pad and Run toggle.</p>${btn('tutorial', 'Try guided mission', 'play', 'cta wide')}`,
  )
}
export function maps(list, filter, mode) {
  const rows = stats.historyRows().filter((r) => r.kind === 'Practice')
  $('app').innerHTML =
    `<section>${header()}<div class="page"><div class="mini">12 missions · All maps unlocked</div><h1>Map selection</h1>
 <div class="between line"><nav>${['All maps', 'Easy', 'Medium', 'Hard', 'Expert'].map((f) => btn('filter/' + f, f, '', '', `aria-pressed="${filter === f}"`)).join('')}</nav>${switcher(mode)}</div>
 <div class="cards">${list
   .map((m, i) => {
     if (filter !== 'All maps' && m.diff !== filter) return ''
     const attempts = rows.filter(
       (r) => r.level === m.name && r.mode === modes[mode],
     )
     const best = Math.min(
       ...attempts
         .filter((r) => r.outcome === 'Escaped')
         .map((r) => r.durationSeconds),
     )
     return `<div class="card">${btn('brief/' + i, `<canvas data-i="${i}" width="460"></canvas>`, '', '', `aria-label="${m.name} briefing"`)}<div class="between"><h3>${num(i)} · ${m.name}</h3><span class="tag ${m.diff}">${m.diff}</span></div>
  <p>${m.desc}</p><small>${m.width} × ${m.height} &nbsp; · &nbsp; ${attempts.length} attempts &nbsp; · &nbsp; ${isFinite(best) ? 'Cleared · Best ' + best + 's' : 'Uncleared · Best —'}</small>
  <div class="two">${btn('brief/' + i, 'Briefing')}${btn('start/' + i, 'Start mission', 'play', 'cta')}</div></div>`
   })
   .join('')}</div></div></section>`
  document
    .querySelectorAll('[data-i]')
    .forEach((el) => thumb(el, list[el.dataset.i]))
}
function switcher(mode) {
  return `<div class="two">${modes.map((name, i) => btn('mode/' + i, name + ' AI', i ? 'simple' : 'smart', '', `aria-pressed="${mode === i}"`)).join('')}</div>`
}
export function briefing(m, i, mode) {
  $('app').innerHTML =
    `<section class="cinema"><div class="backdrop"></div>${header()}<div class="page"><div class="mini">Mission ${num(i)} &nbsp; / &nbsp; ${m.diff} &nbsp; / &nbsp; ${m.width} × ${m.height}</div><h1>${m.name}</h1><div class="brief">
 <div class="stack"><div class="intelPhoto"><canvas width="920" id="preview"></canvas><div class="scanner"></div></div>
 <div class="caption"><span>RECON / ${num(i)}</span><span>04 PATROLS</span><span>${m.id==='facility'?'SECURITY SHUTTERS':m.id==='lab'||m.id==='office'?'GLASS PARTITIONS':'TACTICAL GRID'}</span></div>${legend(false)}</div>
 <div class="glass"><h2>Mission briefing</h2><p>Reach the green door without touching any of the four guards. ${m.desc}</p><strong>Route tip</strong><p>${m.tip} ${m.id==='facility'?'Press X beside an amber shutter to open it permanently. The motor carries five cells.':['office','lab'].includes(m.id)?'Cyan glass blocks movement and passes light. Stay out of sight.':''}</p>
 <div class="tactics">C · Crouch &nbsp; Q · Aim &nbsp; E · Peek &nbsp; F · Throw<br>Toggle aim or peek, then turn with arrows. Toggle again to move.</div>
 ${switcher(mode)}<p>${mode ? 'Guards check a reported location once and return to patrol.' : 'Guards share clues and divide likely hiding spots. Press H to reveal their guesses.'}</p>
 <label class="row">Session<select id="subject" aria-label="Session"><option value="">Practice</option>${stats.participants.map(p=>`<option value="${p}">Classroom · ${p}</option>`).join('')}</select></label>
 ${btn('start', 'Start mission', 'play', 'cta')}<div class="two">${btn('maps', 'Change map', 'map')}${btn('tutorial', 'Guided mission', 'book')}</div></div></div></div></section>`
  thumb($('preview'), m)
}
export function legend(vision = true) {
  return `<div class="line legend"><span style="--c:#38e4ff">You</span><span style="--c:#ff6975">Guard</span>${vision ? '<span style="--c:#a6374e">Vision</span>' : ''}<span style="--c:#46efb2">Extraction</span></div>`
}

export function study() {
  const results=stats.study(stats.historyRows())
  popup('Classroom dashboard',`<p>Select P01–P10 in a mission briefing. Play five rounds per mode per classmate on this device. Only completed Classroom rounds count. Extra attempts become Practice.</p>
  ${results.map(r=>row(r.mode+' · '+r.total+'/50',r.rate+' caught · '+r.median+' median')).join('')}
  <p>Median time includes captures only. Choose Practice for unsupervised runs.</p>
  ${stats.participants.map((p,i)=>row(p,results.map(r=>r.mode+' '+r.counts[i]+'/5').join(' · '))).join('')}
  ${btn('csv','Export all rounds · CSV','','wide cta')}${btn('history','Back to history','','wide')}`)
}
