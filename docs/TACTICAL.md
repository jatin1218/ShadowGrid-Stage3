# Tactical update · Stage 3

Normal missions, the tutorial and five Tactical lab scenarios use the latest rules. Classic and Field scenarios retain earlier rules for reproducibility. Twelve maps have four guards each.

## Play

Reach the green door without physical contact. WASD or arrows move. Shift runs, C crouches and F throws a stone. Toggle Q to aim or E to peek, use arrows to turn and toggle again to resume walking. A sustained input builds speed. Turning slows you down. Releasing brakes inside the current square. X opens an adjacent amber shutter for the rest of the round. Its motor carries five floor cells. Cyan partitions in Office and Laboratory transmit sight and light. Movement, stones and the sound path must go around them. Solid scenery blocks vision and movement.

Switch on sound for spatial footsteps, motors, impact and radio noise. Enable ambience separately for synthesized environmental audio. Low graphics use tile beams. Medium and High animate ray-cast flashlights and High adds projected shadows. Lamp occlusion, shade and recognition are independent of graphics quality.

## Read the evidence

Imagine seeing a friend go around a corner. Give a few extra guesses to the direction they were running. Cross out places you checked. Ask a friend to follow the strongest lead while others watch different paths out. Noise could be a distraction.

In js/main.js, begin posts terrainMessage once. Only the observation returned by startStep is posted during play. js/sensors.js constructs guard poses, confirmed sightings, cleared cells, heard events and visible open shutters. The initial gates list describes the map. The worker never receives controls, objectives, unobserved positions or the live world. It updates shutter navigation only from a visible opening or an audible motor report. Visual confirmation takes two to five ticks. Shared search information arrives two ticks later. Simple checks the last report and returns.

In js/ai/sweep.js connected 2 × 2 floor patches define rooms. Narrow passages and subdivisions of large rooms allow separate sweeps. From the most likely cell the team projects legal paths weighted by the observed heading, recent checks and doorways. H shows two likely escape branches as mint dashes when available. Assignment combines probability, travel cost, role, prior visits and separation. A guard blocking a future escape route can legitimately choose a cell with little current weight. Searchers inspect two directions on arrival. Select a guard to inspect the actual target, walking distance, share, checked location and sighting age when available.

## Verification

Run npm test or open tests/ in the served app. The 126 shared checks passed in Node and Chrome. Node also checked history compatibility and AI imports. tests/tactical.js verifies both escape routes per map, role assignments, glass, a shutter, movement, predictions and two silent hidden positions for 40 ticks after sight loss. These are regression checks. The scripted examples cannot establish accuracy for human players.

The 40 × 28 synthetic alert benchmark took 2.28 ms median and 10.03 ms p95 over 270 simulation steps. The renderer caches grid links, BFS distances, rays and sprite phases. It restores changed regions and skips settled frames. Broad changes can require full redraws. tests/performance.html measured 1.8 FPS in cloud Chrome at 1363 × 936, High quality. JS submission took 0.10 ms median and 34.40 ms p95. Sixteen of thirty refresh gaps exceeded 500 ms. Submission excludes compositing. The physical laptop target of 60 FPS remains unverified.

History archives each new completed input recording locally subject to available browser storage. Older rows without inputs cannot be reconstructed. Replay shows the full recording, individual paths, red detection crosses, sound events, radio reports and peak accuracy. The alternate simulation stops at its own outcome or when inputs end. It never counts as a participant result. The saved demo reproduced its 7.05 second capture and three detections after a browser reload. Clearing history removes the recordings. CSV exports results only.

Use PLAYTEST.md and classroom.csv for the pending ten-person study. Select P01 through P10 in the briefing. Record five matched pairs per classmate. No classroom outcomes have been fabricated.
