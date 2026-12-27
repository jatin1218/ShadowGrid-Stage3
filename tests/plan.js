import { plan, play } from './routes.js'
import { levels } from '../js/config.js'
import fs from 'node:fs'
const tactical=process.argv.includes('--tactical')
const realism=tactical || process.argv.includes('--realistic')
let traces = {}
for (const id of levels) {
  const m = JSON.parse(fs.readFileSync('levels/' + id + '.json'))
  for (let seed = 15; seed < 60; seed++) {
    const trace = plan(m, seed, realism,tactical)
    if (!trace) continue
    const r = play(m, 0, seed, trace, realism,tactical)
    if (r.outcome === 'Escaped' && !r.alerts && !r.detections) {
      traces[id] = { seed, trace }
      console.log(id, seed, r.tick)
      break
    }
  }
}
fs.writeFileSync(tactical?'tests/tactical.json':realism?'tests/quiet.json':'tests/routes.json', JSON.stringify(traces, null, 2))
