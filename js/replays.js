// Deterministic keyboard traces. No changes to the world, sensor or worker state.
export const traces = {
  opsSweep:'RRRRRRUUUUUUURRRUUUUUUULLLLLLL',
  opsNorth:'RRRRRRRRRRRRRRLLLLLLDDDDDDUUUUUUU',
  opsWest:'RRRLLLLLLLDDDDDUUUUURRRRRRRRRRLLLLL',
  opsEast:'RRRRRRRUUUUUUUUURRRRRRRRRRRRRR',
  opsMiss:'DDDDDDLLLLLLUUUUUUUDDDDUUUUUUUUUU',
  sprint: 'RURUUUURRRURUUURUUURRRRRRRRRRR',
  stay: 'RURUUUURRRURUUURUUUR-----',
  hide: 'RURUUUURRRURUU-----',
  lure: 'RRDRF------',
  wait: 'URRUUUURRRUUU---',
  stone: 'RRDRRRF---',
  fieldDoor: 'RURUUUURRRURUUURUUU',
  fieldTurn: 'RURUUUURRRURUUURUUUR',
  fieldAisle: 'RURUUUURRRURUUU',
  fieldMiss: 'RURUUUURRRURUUURUUURRRRRRRRRRR',
}
export function inputAt(trace, i) {
  const k = trace[i],
    d = 'RDLU'.indexOf(k)
  return { run: true, direction: d < 0 ? undefined : d, throwStone: k === 'F' }
}
