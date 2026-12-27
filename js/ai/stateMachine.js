import {branches,dispatch,explain} from './sweep.js'
import { setWidth, neighbors } from '../grid.js'
import { distances } from './pathfinding.js'
import { sectors } from './patrol.js'
import { MEMORY } from '../config.js'
import { updateBelief, assign } from './heatmap.js'
import { memory, change, patrol, walk } from './guard.js'
import { reports } from './radio.js'

const reasons = {
  Patrol: 'Visiting a less recently covered part of my sector.',
  Return: 'No active lead. Moving back to my sector.',
  Suspicious: 'Turning to check a new sound before moving.',
  Investigate: 'Checking the reported cell along an open route.',
  Chase: 'I had direct visual contact on the last sensor tick.',
  Coordinate: 'A teammate reported a clue. Reserving a separate approach.',
  Search: 'Checking a likely cell after discounting recently cleared ground.',
}
export function controller({ grid, homes, mode, seed, width, realistic=false, tactical=false, gates=[] }) {
  setWidth(width)
  let zones = sectors(grid, homes),
    visited = grid.map(() => -1),
    checked = grid.map(() => -Infinity)
  const team = homes.map((_, id) => memory(id, seed)),
    smart = mode === 0
  let weights = grid.map(() => 0),
    previous = [],
    last = -Infinity,
    lastSeen = null,
    certainty = 0
  const processed = new Set()
  const inbox=[]
  let heading=0, directionAt=-Infinity, visualAt=-Infinity
  return function decide(packet) {
    const {tick,poses}=packet
    // A visible aperture updates navigation. Never receive the world's live grid.
    for(const p of packet.opened||[]) if(gates.includes(p) && grid[p]) {
      grid=grid.slice()
      grid[p]=0
      zones=sectors(grid,homes)
    }
    // Local perception is immediate. Shared evidence travels together in time order.
    if(realistic) inbox.push({seen:packet.seen,heard:packet.heard,empty:packet.empty})
    let {seen,empty,heard}=!realistic ? packet : inbox.length>2 ? inbox.shift() : {seen:[],heard:[],empty:[]}
    heard = heard.filter((e) => {
      if (processed.has(e.id)) return false
      processed.add(e.id)
      return true
    })
    // A motor heard at a known shutter can identify it, even before visual confirmation.
    for(const e of heard) if(e.type==='shutter' && gates.includes(e.cell) && grid[e.cell]){
      grid=grid.slice()
      grid[e.cell]=0
      zones=sectors(grid,homes)
    }
    const messages = reports(previous, seen, heard)
    const noise = heard.at(-1),
      sight = seen[0]
    if (sight) {
      if(realistic && tick===visualAt+1 && neighbors(grid,lastSeen).includes(sight.cell)){
        heading=sight.cell-lastSeen
        directionAt=tick
      }
      visualAt=tick
      lastSeen=sight.cell
    }
    if (tick-directionAt>8) heading=0
    if (sight || noise) {
      last = tick
      certainty = sight
        ? 1
        : Math.max(
            certainty * 0.95,
            noise.type === 'stone impact' ? 0.48 : 0.76,
          )
    }
    const active = tick - last < MEMORY
    if (!active) {
      certainty = 0
      lastSeen = null
    }
    weights =
      smart && active
        ? updateBelief(grid, weights, { seen, empty, heard, heading })
        : grid.map(() => 0)
    // Advance the two-tick-old team estimate to now without altering its history.
    let estimate=weights
    if(realistic && smart && active)
      for(let i=0;i<2;i++) estimate=updateBelief(grid,estimate,{seen:[],heard:[],empty:[],heading})
    const searching = estimate.some(Boolean)
    const confidence = searching ? certainty * (1 - (tick - last) / MEMORY) : 0
    const reserved = new Set(poses.map((g) => g.p))
    for (const g of poses) visited[g.p] = tick
    for (const p of empty) checked[p] = tick
    const closest = noise?.listeners.reduce(
      (best, id, i) =>
        noise.strength?.[i] > noise.strength?.[noise.listeners.indexOf(best)]
          ? id
          : best,
      noise.listeners[0],
    )
    for (const g of poses) {
      const m = team[g.id],
        before = m.state,
        local = packet.seen.find((s)=>s.id===g.id),
        localSound=packet.heard.find((e)=>e.listeners.includes(g.id))
      if (local || localSound)
        m.observed = tick
      if (sight && (!realistic || !(tick-m.directAt<=2))) m.lastSeen = sight.cell
      if (noise) m.lastSound = noise.cell
      if (local) {
        change(m, 'Chase', tick)
        m.target = m.lastSeen = local.cell
        m.directAt=tick
      } else if(realistic && tick-m.directAt<=2 && m.lastSeen!==g.p) {
        change(m,'Investigate',tick)
        m.target=m.lastSeen
      } else if(realistic && localSound && !sight && !noise && !searching) {
        change(m,'Suspicious',tick)
        m.target=m.lastSound=localSound.cell
      } else if(realistic && before==='Suspicious' && !active && tick-m.since<2) {
        // Listen until the delayed report arrives.
      } else if (!smart) {
        if (sight || noise || before === 'Chase') {
          change(m, 'Investigate', tick)
          m.target = sight?.cell ?? noise?.cell ?? m.lastSeen
        }
        if (m.state === 'Investigate' && (!active || m.target === g.p))
          change(m, 'Return', tick)
      } else if (!sight && noise && g.id === closest) {
        if (!['Investigate', 'Suspicious'].includes(before))
          change(m, 'Suspicious', tick)
        m.target = noise.cell
      } else if (
        !sight &&
        !noise &&
        ['Suspicious', 'Investigate'].includes(before) &&
        active &&
        m.target !== g.p
      ) {
        if (tick - m.since >= 2) {
          const target = m.target
          change(m, 'Investigate', tick)
          m.target = target
        }
      } else if (searching) {
        if (
          before === 'Chase' ||
          (before === 'Coordinate' && tick - m.since >= 2)
        )
          change(m, 'Search', tick)
        else if (!['Search', 'Coordinate'].includes(before))
          change(m, 'Coordinate', tick)
      } else if (!['Patrol', 'Return'].includes(before))
        change(m, 'Return', tick)
      if (['Patrol', 'Return'].includes(m.state))
        patrol(grid, zones, visited, g, m, tick, reserved, homes[g.id])
      if (
        m.state !== before &&
        ['Return', 'Search', 'Investigate'].includes(m.state)
      )
        messages.push(
          'G0' +
            (g.id + 1) +
            {
              Return: ' returning to sector.',
              Search: ' searching nearby cells.',
              Investigate: ' checking the report.',
            }[m.state],
        )
    }
    const available = estimate.slice()
    for (const m of team)
      if (['Chase', 'Investigate', 'Suspicious'].includes(m.state))
        available[m.target] = 0
    if (smart && sight && !realistic) {
      const d = distances(grid, sight.cell)
      for (let i = 0; i < d.length; i++)
        if (d[i] === 2 || d[i] === 3) available[i] = 1
    }
    const seekers = poses.filter((g) =>
      ['Search', 'Coordinate'].includes(team[g.id].state),
    )
    if (!sight) seekers.sort((a, b) => Number(b.id === 3) - Number(a.id === 3))
    const escapeRoutes=tactical && smart && searching ? branches(grid,estimate,heading,checked,tick) : []
    const targets = !seekers.length ? new Map() : tactical ?
      dispatch(grid,seekers,estimate,available,team,checked,tick,escapeRoutes) : assign(
      grid,
      seekers,
      available,
      sight ? null : checked,
      tick, realistic,
    )
    const occupied = new Set(poses.map((g) => g.p))
    const guards = poses.map((g) => {
      const m = team[g.id]
      const arrived=m.target===g.p
      if (['Search', 'Coordinate'].includes(m.state))
        m.target = targets.get(g.id) ?? null
      occupied.delete(g.p)
      // Arriving at a search post triggers two five-tick looks. Fresh contact interrupts.
      if(tactical && m.state==='Search' && (arrived || m.target===g.p) && tick>=(m.inspectUntil||0)){
        m.inspectUntil=tick+10
        m.look=g.d
      }
      const inspecting=tactical && m.state==='Search' && tick<m.inspectUntil
      let move
      if(inspecting){
        const directions=[1,3,0,2].map(offset=>(m.look+offset)%4)
          .filter(dir=>!grid[g.p+[1,width,-1,-width][dir]])
        move={p:g.p,d:directions[m.inspectUntil-tick>5?0:1]??directions[0]??g.d}
        m.scanning=true
      }else {
        if(m.state!=='Search') m.inspectUntil=0
        move=walk(grid,g,m,occupied,tick)
      }
      const {p,d}=move
      occupied.add(p)
      const suspicion =
        m.state === 'Chase'
          ? 100
          : ['Suspicious', 'Investigate'].includes(m.state)
            ? 70
            : Math.round(confidence * 100)
      let reason = m.scanning
        ? 'Scanning a new direction at a waypoint.'
        : reasons[m.state]
      if (m.state === 'Search')
        reason = sight
          ? 'Covering a separate approach to the sighting.'
          : m.target == null
            ? 'All likely cells are assigned. Scanning here.'
            : reason
      if (realistic && ['Search','Coordinate'].includes(m.state) && m.target!=null) {
        const tactic=['Sweeping nearby routes','Covering likely junctions','Checking side passages','Following the strongest lead'][g.id]
        reason=tactic+(heading?' using the last observed direction.':' using the shared search map.')
      }
      if(tactical && ['Coordinate','Search'].includes(m.state))
        reason=(inspecting?'Checking both approaches. Next · ':'')+
          explain(g,m,estimate,checked,tick,visualAt,heading,lastSeen)
      if(tactical && m.state==='Chase') reason='Direct sight at '+m.target%width+','+Math.floor(m.target/width)+'. Closing in.'
      if(tactical && m.state==='Investigate' && m.target!=null)
        reason='Checking '+m.target%width+','+Math.floor(m.target/width)+' · '+distances(grid,g.p)[m.target]+' steps from my last position.'
      if(realistic && m.state==='Suspicious') reason='Facing a sound. Waiting for the radio update.'
      return {
        id: g.id,
        p,
        d,
        state: m.state,
        target: m.target,
        suspicion,
        observed: m.observed,
        reason,
        scanning: m.scanning,
        role: m.profile.name,
      }
    })
    previous = seen.map((s) => s.id)
    return { guards, ...(tactical?{escapeRoutes}:{}), weights:estimate, messages, confidence, lastSeen,
      ...(realistic ? {sender:sight?.id ?? noise?.listeners[0]} : {}) }
  }
}
