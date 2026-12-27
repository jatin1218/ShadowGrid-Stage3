import { createRound, startStep, finishStep } from '../js/game.js'
import { controller } from '../js/ai/stateMachine.js'
import { terrainMessage } from '../js/sensors.js'
import { inputAt, traces } from '../js/replays.js'
import { xy } from '../js/grid.js'
import fs from 'node:fs'
const map = JSON.parse(fs.readFileSync('levels/warehouse.json'))
export function snapshot(trace, tick) {
  const field=trace.startsWith('field')
  const r = createRound(map, 0,field),
    decide = controller(terrainMessage(map, 0,15,field))
  for (let i = 0; i < tick; i++) {
    const o = startStep(r, inputAt(traces[trace], i))
    if (!o) throw Error('Ended before snapshot')
    finishStep(r, decide(o))
  }
  return r
}
export const cases = [
  ['hide', 14],
  ['stone', 12],
  ['stay', 22],
  ['sprint', 28],
  ['fieldDoor',30],
  ['fieldTurn',34],
  ['fieldAisle',17],
  ['fieldMiss',24],
]
for (const [trace, tick] of cases) {
  const r = snapshot(trace, tick),
    max = Math.max(...r.weights)
  const peaks = r.weights.flatMap((w, i) =>
    w === max ? [xy(i).join(',')] : [],
  )
  if (
    !max ||
    r.spotted ||
    !r.detections ||
    (r.weights[r.player] === max) !== (!['sprint','fieldMiss'].includes(trace))
  )
    throw Error('Evidence changed')
  console.log(
    trace,
    tick,
    'actual',
    xy(r.player).join(','),
    'peak',
    peaks.join(' / '),
    'peak weight',
    max.toFixed(4),
    'actual weight',
    r.weights[r.player].toFixed(4),
    'confidence',
    r.confidence.toFixed(3),
  )
}
