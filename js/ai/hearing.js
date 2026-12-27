import { distances } from './pathfinding.js'
export function hear(grid, poses, event) {
  const dist = distances(grid, event.cell)
  const listeners = poses
    .filter((g) => dist[g.p] <= event.radius)
    .map((g) => g.id)
  const { id, cell, type, tick, radius } = event
  return listeners.length
    ? [
        {
          id,
          cell,
          type,
          tick,
          radius,
          listeners,
          strength: listeners.map(
            (id) => 1 - dist[poses.find((g) => g.id === id).p] / (radius + 1),
          ),
        },
      ]
    : []
}
