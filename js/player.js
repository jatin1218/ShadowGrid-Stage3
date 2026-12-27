import {drive,openGate} from './sitePhysics.js'
import { step } from './grid.js'
import { COOLDOWN } from './config.js'
export function trajectory(grid,p,d) {
  const path=[]
  for (let j=0;j<5 && grid[step(p,d)]===0;j++) {
    p=step(p,d)
    path.push(p)
  }
  return path
}
export function applyInput(round, { direction, run, throwStone, crouch, aim, peek, unlock }) {
  const { tick } = round,
    events = []
  function sound(type, cell, radius) {
    events.push({ id: type + tick, type, cell, radius, tick })
  }
  if(unlock && round.tactical) {
    const gate=openGate(round)
    if(gate!=null) sound('shutter',gate,5)
  }
  const grid=round.grid
  round.crouch=round.realistic && !!crouch
  round.aim=round.realistic && !!aim
  round.peeking=round.realistic && !!peek
  round.peek=null
  if (round.crouch) run=false
  if (round.aim || (round.realistic && peek)) {
    if (direction!=null) round.facing=direction
    direction=null
    const side=step(round.player,round.facing)
    if (peek && !grid[side]) round.peek=side
  }
  if(round.tactical) direction=drive(round,direction,run)
  if (direction != null && tick >= round.moveAt) {
    round.facing = direction
    const p = step(round.player, direction)
    if (grid[p] === 0) {
      round.player = p
      round.moveAt = round.tactical ? tick+1 : tick + (run ? 1 : round.crouch ? 3 : 2)
      const radius=round.realistic ? (run ? 6 : round.crouch ? Number(round.tiles[p].radius===5) : round.tiles[p].radius) : run ? 4 : 1
      if(radius) sound(run ? 'footsteps' : 'soft step', p, radius)
      round.distance++
      round.running = !!run
      if (run) round.runTicks++
    }
  }
  if (throwStone && tick >= round.throwAt) {
    const p=trajectory(grid,round.player,round.facing).at(-1)
    if (p!=null) {
      round.throwAt = tick + COOLDOWN
      round.stones++
      round.impact = p
      sound('stone impact', p, 7)
    }
  }
  return events
}
