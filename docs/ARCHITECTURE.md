**[Current Tactical rules and verification](TACTICAL.md)** · Earlier Stage 3 notes follow.

# How ShadowGrid works

**Field update** · [Current rules, checks and limitations](FIELD.md). The original notes below describe the Classic baseline and its measurements.

Imagine a friend turning a corner. Put a counter on the last square where you saw them. Every step, split the counters between staying still and moving to open squares next door. Remove counters from places you can see are empty. A footstep makes nearby squares more plausible. Ask your friends to check different places with the most counters. A thrown stone can fool you.

## Flow of information

```mermaid
flowchart TD
  Input[Keyboard or touch] --> World[World and collisions]
  World --> Sensors[Vision and hearing]
  Sensors -->|Filtered evidence| Worker[Guard worker]
  Worker --> Reports[Shared reports]
  Reports --> Belief[Smart probability map]
  Reports --> Direct[Simple investigation]
  Belief --> Team[Guard states and BFS]
  Direct --> Team
  Team -->|New poses and decisions| World
  World --> Canvas[Canvas and guard panel]
  World --> History[Local history and CSV]
```

main.js runs one simulation at a time. A timer schedules a 150 ms simulation tick, independently of requestAnimationFrame. The game permits one outstanding worker message. Slow responses can extend wall time. A new round terminates the old worker and ignores delayed replies. Hidden tabs pause. The menu runs the patrol controller without a player.

grid.js stores the current board width in each JavaScript realm. maps.js validates all JSON before play. player.js handles moves and impacts. game.js checks contact before extraction and again after the guards move. Vision is sampled after the player's move, before the guards move. The display draws the guards' new cones, so the last sensor result may differ until the next tick. No smoothing changes a detection.

## Guard states

```mermaid
stateDiagram-v2
  [*] --> Patrol
  Patrol --> Suspicious: strongest listener
  Suspicious --> Investigate: two ticks
  Patrol --> Coordinate: shared clue
  Coordinate --> Search: assignment confirmed
  Patrol --> Chase: direct sight
  Search --> Chase: sight regained
  Investigate --> Chase: direct sight
  Chase --> Search: sight lost with live belief
  Chase --> Investigate: Simple checks report
  Investigate --> Coordinate: reached clue with belief
  Investigate --> Return: exhausted clue
  Search --> Return: no belief
  Return --> Patrol: home sector reached
```

Direct sight overrides any state. A new sound can interrupt pursuit after sight breaks. A coordinate state reserves a target while the team responds. Search begins after two coordination ticks or directly after losing sight. Any exhausted lead can send the guard back. A guard arriving at the sound early can go directly to coordination or return. Scanning is a turn within patrol.

In patrol.js, BFS assigns floor tiles to the nearest guard home by walking distance. Each guard has a separate seeded random stream, next move time, waypoint, turning schedule and blockage counter. Visit age, preferred range and geometry shape the five best candidates. The Scout steps every 2–4 ticks, the Sentry every 4–6 and the Rover and Tracker every 3–5. Sentries favour intersections and turns. Rovers travel farther. Trackers prefer narrow passages and choose first during a probability search. Occupied tiles are masked during replanning. After two blocked moves a guard can detour.

## Evidence and probability

- vision.js checks a six-cell, 90-degree cone and traces each ray through the grid. Even touching an opaque corner blocks it. The renderer and sensor share field().
- hearing.js uses BFS path length d with radius R of 1 for walking, 4 for running and 7 for impacts. A listener receives strength 1 − d/(R + 1) only inside that range. Smart assigns the strongest listener to the source. F stops before a wall, up to five cells ahead, then cools down for 12 ticks.
- Reports are shared within the tick. Repeated sound IDs are discarded. Continuous sight updates the position once per observation batch. Radio text records acquisitions, losses, new sound events and selected state changes. The log timestamps use simulation time.
- A sighting assigns weight 1 to one square. Otherwise every weight splits equally between staying and each walkable neighbour. This bounds motion to one cell per tick. When an audible clue arrives, nearby weights are multiplied by 1 + 2/(1 + d), within two steps for footsteps or five for a stone. A sound with no prior starts weights of 1/(1 + d) within that range. The impact can be far from the thrower. Empty visible cells then become zero. Divide by the total when positive. Zero mass means no supported location.
- Confidence is separate from the normalized weights. Sight starts at 1. Sound starts at the larger of 95% of the previous evidence strength or a floor of 0.48 for impacts and 0.76 for footsteps. Strength falls linearly with age for 80 ticks. These are design heuristics, not measured capture rates.
- With a sighting, other guards cover separate approaches two or three walking steps away. Without sight, the assign function in heatmap.js ranks cells by weight multiplied by a recency factor from 0.35 to 1 over 24 ticks. Ties favour shorter routes. Remove each chosen destination before the next pick. If candidates run out, the remaining guards scan. Dashed paths are possible shortest routes. Occupied squares can cause actual movement to differ.
- Simple uses the same movement, timing, sight and hearing rules. It visits a report directly and returns when the lead ends. It never builds a probability map. H is disabled there.
- Heat colours represent weight relative to the maximum. Blue is below 10%, green below 35%, yellow below 66%, orange below 99% and red is the top band. White rings mark exact maxima. Coloured rings identify assignments and the diamond marks last sight. The panel reports absolute probability share and clue confidence. Coordinates start at (0,0) in the top left.

## Metrics

statistics.js records simulation time, distance in legal steps, run ticks, thrown stones, radio entries, detections and transitions out of sight. Hidden duration counts completed unseen sensor ticks. A terminal move can end before a sensor sample. Score is 100 minus 35 for capture, 10 per detection and 1 per full running second, floored at zero. Grades S/A/B/C/D start at 90/80/70/60/0. The score is a game rule, separate from the study outcomes.
