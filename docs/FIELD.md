**[Current Tactical rules and verification](TACTICAL.md)** · Earlier Stage 3 notes follow.

# ShadowGrid · Stage 3 Field update

Imagine that a friend ran around a corner. You saw which way they were going. Give a few extra guesses to that direction. Split the guesses between nearby open squares as time passes. Cross out places you have checked. A faint noise helps, but it can come from a thrown stone. Ask each friend to take a different route. That is the Smart search.

## Decision rules

- Main missions, tutorials, quiet demonstrations and Field scenarios use the new rules. Seven Classic scenarios keep the baseline for reproducibility. Four guards have separate random streams, clocks, sectors, turns and scan lengths. Smart and Simple share movement and sensing.
- A tick lasts 150 ms of simulation time. One move takes one tick running, two walking or three crouching. Interpolation eases in and out visually. The grid determines collisions. Opaque obstacles stop vision and movement, including frosted dividers. The emergency door is the exit.
- In sensors.js, a guard accumulates 1 divided by the delay each tick in view. Delay starts at two ticks. Peripheral vision, shade and a crouched or leaning target each add one, capped at five. Losing sight resets exposure. The same blocked field controls the flashlight. The bright band is central vision. Industrial lamps periodically dim. Reduced graphics change presentation while the rules stay fixed.
- E shows the view from one open cell ahead and risks exposing that cell. Q previews the path used by F. A stone travels up to five squares, stops before cover, makes a radius-seven sound and has a 12-tick cooldown. A walk has hearing radius 1 on carpet, 3 on concrete and 5 on metal. Running has radius 6. A crouched move is silent except on metal, where it has radius 1.
- Sound uses shortest open walking distance. When the strongest signal is at most 0.65 the sensor reports a neighbouring open cell. Strength is rounded up to thirds. A stone reports its impact area. The worker receives no throw origin. See [the evidence boundary](ANTI_CHEAT.md).
- In ai/stateMachine.js the observer can respond immediately. The shared inbox is two ticks behind. Only successive observed neighbouring positions establish a heading. Its bias expires after eight ticks without a new direction. In ai/heatmap.js the forward neighbour gets 2.6 shares versus one for each other legal move or waiting. Checked cells lose weight. Two extra diffusion steps account for radio travel without overwriting history. The confidence readout reflects evidence age and reliability. It is separate from each cell's share.
- Smart assignments favour reachable candidates by probability, travel cost and recent inspection. The Sentry favours junctions, the Rover narrow approaches and the Tracker gets first choice during lost-sight search. Each destination is reserved. Nearby options are discounted to spread the sweep. Simple follows a report then returns to patrol. Neither controller reads the real hidden position.

## Reproduction

Run `npm test` or open tests/ in the served app. [103 checks and two Node checks](test-results.txt) passed. Run `node tests/evidence.js` for [actual and predicted cells](predictions.txt). The first four examples are Classic. The last four are Field. Use AI simulation lab to inspect each. Each report compares the chosen peak with the position after the AI decides. The four selected examples illustrate behaviour and cannot estimate accuracy.

Quiet traces in tests/quiet.json escape all twelve maps in both modes. Regenerate with `node tests/plan.js --realistic`. The offline planner is for validation. Only movement inputs are replayed through gameplay. The lab and generated replays do not count as human trials.

Replay & analysis re-simulates the last completed recording with both controllers. The simulated comparison stops at the end of the available input or its own outcome. Only the played result enters history. Use [the study protocol](PLAYTEST.md) for human tests. Local browser storage does not sync across devices.

## Performance and limitations

Terrain is flattened once. Vision and BFS tables are cached. Route overlays are calculated on demand. A per-tick surface holds lighting, heat and alerts. During movement only patches around actors are restored. Settled frames return early. Low and Medium reduce rendering resolution and paint frequency. Guard decisions remain on a separate worker during play.

The 40 × 28 synthetic alert fixture in `node tests/bench.js` took 2.17 ms median and 11.10 ms at the 95th percentile for 270 steps in a Node 24 run. These exclude display and worker transfer. The High-quality guard-turn test in cloud Chrome reached 4.0 frames/s in one run at 1363 × 936. Results varied with the renderer and host load. The old static benchmark had a different workload. Check tests/performance.html on the target laptop. 60 FPS remains unverified.

The browser completed an escape and capture and opened the paired replay. The four viewport checks passed at 375 × 812, 390 × 844, 1366 × 768 and 1920 × 1080. Physical device checks, further balancing and the 100 supervised rounds remain open.
