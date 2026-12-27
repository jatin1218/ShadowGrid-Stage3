import { readFileSync } from 'node:fs'
import { suite } from './suite.js'
import { levels } from '../js/config.js'
const results = suite(
  levels.map((n) =>
    JSON.parse(
      readFileSync(new URL('../levels/' + n + '.json', import.meta.url)),
    ),
  ),
  JSON.parse(readFileSync(new URL('./routes.json', import.meta.url))),
  JSON.parse(readFileSync(new URL('./quiet.json', import.meta.url))),
  JSON.parse(readFileSync(new URL('./tactical.json', import.meta.url))),
)
for (const { pass, name, error } of results)
  console.log(pass ? 'PASS' : 'FAIL', name, error || '')
console.log(
  results.filter((r) => r.pass).length + '/' + results.length + ' passed',
)
if (results.some((r) => !r.pass)) process.exitCode = 1
import { save, historyRows, csv } from '../js/statistics.js'
import { readdirSync } from 'node:fs'
const store = new Map([
  ['shadowgrid.stage3.v1', '[{"kind":"Practice","stones":1}]'],
])
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
  configurable: true,
})
if (
  !save({ kind: 'Demo', score: 72 }) ||
  historyRows()[1].stones !== 1 ||
  !csv(historyRows()).includes('"Practice","","1"')
)
  throw Error('History regression')
console.log(
  'PASS storage double · existing history preserved and CSV combines both schemas',
)
for (const file of readdirSync('js/ai')) {
  const src = readFileSync('js/ai/' + file, 'utf8')
  if (
    /\b(player|document|localStorage|window|fetch)\b|from ['"]\.\.\/(game|controls|sensors|maps|main)/.test(
      src,
    )
  )
    throw Error('Check AI isolation in ' + file)
}
console.log(
  'PASS source audit · no world imports or player references in AI modules',
)
