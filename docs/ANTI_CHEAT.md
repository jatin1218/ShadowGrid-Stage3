**[Current Tactical rules and verification](TACTICAL.md)** · Earlier Stage 3 notes follow.

# What the AI can know

The main thread runs the simulation. It needs the player cell to draw the board, test collisions and answer a sensor question. A module worker has a separate global scope and receives structured copies of selected data.

The live mission uses the worker. Post-mission replay reconstructs rounds separately with the same filtered inputs. The scorer in review.js compares a peak with the hidden cell only after the controller returns. It has no path back into the controller. In tests/field.js, the hidden-position test compares both packets and decisions at each of 40 ticks. A second test verifies packet keys and the Node audit rejects direct world imports in js/ai.

## Audit the boundary

1. In [main.js](../js/main.js), begin creates a new worker for each round. Its first postMessage uses terrainMessage. In [sensors.js](../js/sensors.js), that constructor copies only width, blocked cells, the guards’ starting cells, a round seed the selected mode and the Field rules flag. It omits start, exit and player.
2. In [game.js](../js/game.js), startStep applies legal moves, checks for immediate contact or escape, then calls observe. It never hands the worker the round. The clock advances even when the player stands still.
3. In observe, the poses projection copies each guard's own ID, facing and cell. The loop visits only cells returned by field. In Field mode an exposed body or peek cell must pass the visible-cell check and fill the recognition meter. Sight breaks reset that meter. Five consecutive cone samples allow a cell to be cleared. Dwell depends only on the cone. Unconfirmed glimpses cannot leak a position through a missing entry in the empty list. A newly arrived figure can briefly be missed. Classic mode recognises and clears immediately. A hidden player changes neither of those lists.
4. The hearing function computes a breadth-first distance from each sound source. No listener in range means no record. The output includes a sound ID, tick, type, radius, estimated source cell and listener IDs with strengths. Field mode shifts weak clues to an open neighbour and rounds strength up to thirds. For a stone, the source is the landing cell. The thrower's position and input never travel with it.
5. The next postMessage sends only the observation. In [ai.worker.js](../js/ai/ai.worker.js), the terrain message creates a fresh controller. Each later message runs that controller. Its imports contain no game, UI, level loader or storage access.
6. [stateMachine.js](../js/ai/stateMachine.js) derives actions from delivered messages and prior memory. It sends back guard poses, states, targets, suspicion, radio updates and heatmap data. H affects rendering only.

## Why this is testable

Suppose two runs have the same terrain, mode, seed and prior worker memory. If their observations are equal, all calculations and tie breaks are deterministic. The guards therefore choose identical actions and update their memory identically. By repeating this reasoning for each tick, a hidden change cannot influence decisions until it causes an observation. Contact and escape end the simulation outside that rule.

The hidden-path check in [suite.js](../tests/suite.js) holds two players on adjacent unseen cells for 12 ticks and compares serialized inputs and full controller responses. Other tests use actual sightings to check that guards can still chase. This is a regression check for the tested cases, not a formal guarantee against future code edits or a modified browser.

## Review the two worker calls in this release

- js/main.js line 165 sends `owner.postMessage(terrainMessage(m, mode, seed))`. js/sensors.js lines 7–16 copy width, binary terrain, guard homes, seed and mode.
- js/main.js line 210 sends `worker.postMessage(observation)`. js/sensors.js lines 17–27 first project only guard poses. The loop over `field(grid, g)` gates the only positive sighting statement, `if (cell === player) seen.push({ id: g.id, cell })`. The remaining visible cells become empty evidence. A filtered sound event carries the emission cell only when heard.
- js/ai/stateMachine.js line 31 accepts only tick, poses, seen, empty and heard. The direct-sight branch at line 79 checks the observer's ID. A teammate receiving only the report does not enter Chase.
- tests/extended.js runs two identical controllers through 19 real input ticks, then substitutes two different invisible stationary positions for 16 sensor ticks. Both worker inputs and full outputs must match during Search. This is an isolation experiment, so the invisible positions are deliberately substituted. The separate escape tests use only legal inputs.
- tests/routes.js plans offline test inputs. It runs outside the guard worker. The renderer and evidence test compare predictions with truth only after the worker returns. Neither sends the comparison back.
