import { createRound } from './game.js'
import { controller } from './ai/stateMachine.js'
import { terrainMessage, observe } from './sensors.js'
import { key } from './grid.js'
// Recreate each fixture independently. Same sensor and decision functions as live play.
export function fixture(map, mode = 0) {
  const { guards } = createRound(map, mode)
  guards[0].p = key(6, 4)
  const decide = controller(terrainMessage(map, mode))
  return (p, tick = 1, events = []) =>
    decide(observe(map.grid, guards, p, tick, events))
}
const sight = key(10, 1),
  hidden = key(2, 13)
const lost = (m, mode) => {
  const f = fixture(m, mode)
  f(sight)
  return f(hidden, 2)
}
function sound(m, type, radius, cell) {
  const out = fixture(m)(hidden, 1, [{ id: 1, type, radius, cell, tick: 1 }])
  const g = out.guards.find((x) => x.state === 'Suspicious')
  return [
    g?.target === cell,
    'Investigation target ' + (g?.target ?? 'none') + ' • impact cell ' + cell,
  ]
}
export const scenarios = [
  [
    'Wall blocks sight',
    'Guard 01 faces east. A wall at column 12 separates the guard from a tile at column 13.',
    'No direct sight through the wall.',
    (m) => {
      const g = { ...createRound(m, 0).guards[0], p: key(10, 4) }
      const n = observe(m.grid, [g], key(13, 4), 1, []).seen.length
      return [n === 0, n + ' sightings']
    },
  ],
  [
    'Running footsteps',
    'Inject a running step beside Guard 03.',
    'A nearby guard investigates.',
    (m) => sound(m, 'footsteps', 4, key(7, 12)),
  ],
  [
    'Stone distraction',
    'A stone lands near Guard 01.',
    'Investigate the landing cell.',
    (m) => sound(m, 'stone impact', 7, key(5, 4)),
  ],
  [
    'Lost contact',
    'Show the player northeast of Guard 01, then break sight.',
    'Chase changes to Search.',
    (m) => {
      const f = fixture(m),
        a = f(sight).guards[0],
        b = f(hidden, 2).guards[0]
      return [
        a.state === 'Chase' && b.state === 'Search',
        a.state + ' to ' + b.state,
      ]
    },
  ],
  [
    'Radio coordination',
    'Only Guard 01 sees the player.',
    'Three teammates coordinate their approaches.',
    (m) => {
      const out = fixture(m)(sight)
      return [
        out.guards.filter((g) => g.state === 'Coordinate').length === 3,
        out.guards.map((g) => g.state).join(' · '),
      ]
    },
  ],
  [
    'Heatmap spread',
    'Guard 01 loses sight at the edge of its cone.',
    'Several reachable cells retain suspicion.',
    (m) => {
      const f = fixture(m)
      f(sight)
      const out = f(hidden, 2)
      const cells = out.weights.filter(Boolean).length
      return [cells > 1, cells + ' possible cells']
    },
  ],
  [
    'Compare modes',
    'Repeat one sighting and one loss of sight in each mode.',
    'Smart searches while Simple checks the last report.',
    (m) => {
      const a = lost(m, 0).guards[0].state,
        b = lost(m, 1).guards[0].state
      return [
        a === 'Search' && b === 'Investigate',
        'Smart ' + a + ' · Simple ' + b,
      ]
    },
  ],
]
