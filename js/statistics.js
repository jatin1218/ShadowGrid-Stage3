import { modes, STEP } from './config.js'
const key = 'shadowgrid.stage3.v1'
export function record(r, map, started, kind = 'Practice') {
  return {
    id: crypto.randomUUID(),
    kind,
    patrolSeed: r.seed,
    level: map.name,
    mode: modes[r.mode],
    start: started,
    end: new Date().toISOString(),
    durationSeconds: +((r.tick * STEP) / 1000).toFixed(2),
    outcome: r.outcome,
    catcher: r.catcher || '',
    detections: r.detections,
    stones: r.stones,
    alerts: r.alerts,
    cells: r.distance,
    runningSeconds: +((r.runTicks * STEP) / 1000).toFixed(2),
    hiddenSeconds: +((r.hiddenTicks * STEP) / 1000).toFixed(2),
    breaks: r.escapes,
    ...score(r),
  }
}
export function historyRows() {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]')
  } catch {
    return []
  }
}
export function save(row) {
  try {
    localStorage.setItem(key, JSON.stringify([row, ...historyRows()]))
    return true
  } catch {
    return false
  }
}
export function clear() {
  localStorage.removeItem(key)
}
export function csv(rows) {
  if (!rows.length) return ''
  const cols = [...new Set(rows.flatMap((row) => Object.keys(row)))]
  const encode = (v) => '"' + String(v).replaceAll('"', '""') + '"'
  return [cols, ...rows.map((r) => cols.map((k) => r[k] ?? ''))]
    .map((line) => line.map(encode).join(','))
    .join('\r\n')
}
export function download() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([csv(historyRows())], { type: 'text/csv' }),
  )
  a.download = 'ShadowGrid-rounds.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export function score(r) {
  const score = Math.max(
    0,
    100 -
      35 * Number(r.outcome === 'Caught') -
      10 * r.detections -
      Math.floor((r.runTicks * STEP) / 1000),
  )
  return {
    score,
    grade:
      score >= 90
        ? 'S'
        : score >= 80
          ? 'A'
          : score >= 70
            ? 'B'
            : score >= 60
              ? 'C'
              : 'D',
  }
}

export const participants=Array.from({length:10},(_,i)=>'P'+String(i+1).padStart(2,'0'))
export function study(rows) {
  const trials=rows.filter(r=>r.kind==='Classroom' && participants.includes(r.participant))
  return modes.map(mode=>{
    const group=trials.filter(r=>r.mode===mode)
    const times=group.filter(r=>r.outcome==='Caught').map(r=>r.durationSeconds).sort((a,b)=>a-b)
    const n=times.length
    const median=n?(times[Math.floor(n/2)]+times[Math.floor((n-1)/2)])/2:null
    return {mode,counts:participants.map(id=>group.filter(r=>r.participant===id).length),
      total:group.length,rate:group.length?Math.round(n*100/group.length)+'%':'—',
      median:median==null?'—':median.toFixed(2)+'s'}
  })
}
