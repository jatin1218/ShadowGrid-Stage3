import { createRound, startStep, finishStep } from '../js/game.js'
import { terrainMessage } from '../js/sensors.js'
import { controller } from '../js/ai/stateMachine.js'
import { readFileSync } from 'node:fs'
import os from 'node:os'
console.log(process.version, os.type(), os.arch(), os.cpus()[0].model)
const m = JSON.parse(readFileSync('levels/facility.json'))
const samples = []
for (let i = 0; i < 6; i++) {
  const r = createRound(m, 0, true,true),
    d = controller(terrainMessage(m, 0, i + 15, true,true))
  for (let t = 1; t <= 50; t++) {
    const a = performance.now()
    const obs = startStep(r)
    if (!obs) break
    if (t === 2)
      obs.heard = [
        {
          id: 2,
          type: 'stone impact',
          cell: r.guards[0].p + 1,
          listeners: [0],
        },
      ]
    finishStep(r, d(obs))
    if (t >= 5 && t < 50) samples.push(performance.now() - a)
    if (r.outcome) break
  }
}
samples.sort((a, b) => a - b)
console.log(samples.length, 'engine steps on 40 × 28, synthetic alert fixture')
console.log(
  'median',
  samples[Math.floor(samples.length * 0.5)].toFixed(2),
  'ms, p95',
  samples[Math.floor(samples.length * 0.95)].toFixed(2),
  'ms',
)
