**[Current Tactical rules and verification](TACTICAL.md)** · Earlier Stage 3 notes follow.

# Verification · 26 December 2026

**Field update** · [Current rules, checks and limitations](FIELD.md). The original notes below describe the Classic baseline and its measurements.

Run `npm test` in the project root. No dependency installation is needed. Original output includes 80 shared checks plus two Node-only checks. Chrome and Node passed 80/80. The two Node checks passed with a storage test double for old and new CSV fields and a source scan for direct player references or world imports in the AI folder. See [the boundary review](ANTI_CHEAT.md) for the limits of this test.

## What was exercised

- Each of 12 maps passed floor connectivity, four separate homes, safe spawn and extraction checks. Independent patrols were checked for 240 ticks per map. Both modes escaped all 12 using the same quiet input per map. The route generator has access to future patrols only as an offline test planner. The game plays the stored directions through its ordinary sensors and rules.
- The suite checks blocked rays, corner behaviour, radius limits, stone cooldown, walls, deduplication, likelihood mass, negative evidence, reachable bounds, four search targets, chase and recovery, paired hidden positions, seed reproducibility, pause, restart, capture, extraction and score deductions.
- In cloud Chrome, all maps were opened and given movement, heatmap and throw input. Warehouse was paused and resumed. Its search lab advanced one step at a time. The browser displayed a saved Warehouse escape at tick 30 and capture at tick 12. A separate quiet replay reached extraction in 59 ticks with zero detections. This was a control check on each map and scripted completion, not twelve hand-played wins.
- tests/mobile.html passed in Chrome frames at 375 × 812, 390 × 844, 1366 × 768 and 1920 × 1080 after removing vertical motion during screen transitions. The checks compare board bounds, horizontal overflow and bottom controls against the viewport. These frames simulate layout sizes only.
- Python launcher tests mocked the server and browser to check the default port and a busy-port fallback. Windows execution, native fullscreen, physical touch devices, Edge and Firefox still require verification.

## Measured performance

[Node timing](benchmark.txt) used Node 24.24.0 on Linux x64, AMD EPYC 7763. Across 270 samples from the 40 × 28 board with a synthetic sound report, median engine time was 0.82 ms per step and p95 was 5.58 ms. This excludes worker transport, graphics and UI. Run `node tests/bench.js` to repeat.

In cloud Chrome at 1363 × 936 and device pixel ratio 1, tests/performance.html measured 1.2 frames/s before and 1.7 frames/s after caching terrain at the display resolution and limiting redraws. Each sample used 30 animation frame intervals on the largest map with stationary guards and a pulsing exit. Frame scheduling and rendering both contribute. The renderer test is separate from simulation timing. The 60 FPS goal remains unverified on a physical laptop and was missed here. Try Low graphics and reduced motion on slower devices.

## Evidence limits

The heatmap examples are selected diagnostic replays. They demonstrate mechanisms, including a tied peak and a miss. They provide no estimate of success frequency. No human trial or statistically valid Smart versus Simple outcome comparison has taken place. Follow [the protocol](PLAYTEST.md) before drawing conclusions.
