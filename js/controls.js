const keys = {
  arrowright: 0,
  d: 0,
  arrowdown: 1,
  s: 1,
  arrowleft: 2,
  a: 2,
  arrowup: 3,
  w: 3,
}
const stance={c:false,q:false,e:false}
let held = [],
  queued = null,
  shift = false,
  sticky = false,
  unlock = false,
  stone = false
export function resetInput() {
  for (const k of Object.keys(stance)) stance[k]=false
  held = []
  queued = null
  unlock = stone = sticky = shift = false
}
export function takeInput(canStep) {
  const input = {
    direction: queued ?? keys[held.at(-1)],
    crouch:stance.c, aim:stance.q, peek:stance.e,
    run: shift || sticky,
    unlock, throwStone: stone,
  }
  unlock = stone = false
  if (canStep || stance.q || stance.e) queued = null
  return input
}
export function controls(active, command, position) {
  function press(k) {
    if(k==='x') unlock=true
    else if (Object.hasOwn(stance,k)) {
      if (!document.getElementById('stance-'+k)) return
      if (k==='e') stance.q=false
      if (k==='q') stance.e=false
      stance[k]=!stance[k]
      queued=null
    } else if (k === 'f') stone = true
    else if (k === 'shift') {
      sticky = !sticky
      document.querySelector('#run').setAttribute('aria-pressed', sticky)
    } else if (k in keys) queued = keys[k]
  }
  window.addEventListener('keydown', (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      document.querySelector('dialog[open]')
    )
      return
    const k = e.key.toLowerCase()
    if (e.target.matches('select,input') && !['escape', 'm'].includes(k)) return
    if (['escape', 'm', 'r', 'h', 'p', 'v', ' '].includes(k)) {
      if (!e.repeat && command(k)) e.preventDefault()
      return
    }
    if (!active()) return
    if (k in keys) e.preventDefault()
    if (e.repeat) return
    if (k === 'shift') shift = true
    else {
      if (k in keys) held.push(k)
      press(k)
    }
  })
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase()
    held = held.filter((v) => v !== k)
    if (k === 'shift') shift = false
  })
  window.addEventListener('blur', resetInput)
  document.addEventListener('click', (e) => {
    if (!active()) return
    const btn = e.target.closest('[data-key]')
    if (btn) press(btn.dataset.key.toLowerCase())
    if (e.target.id !== 'map') return
    const b = e.target.getBoundingClientRect(),
      [x, y, w, h] = position()
    const dx = ((e.clientX - b.left) * w) / b.width - x - 0.5,
      dy = ((e.clientY - b.top) * h) / b.height - y - 0.5
    queued = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3
  })
}
