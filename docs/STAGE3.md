**[Current Tactical rules and verification](TACTICAL.md)** · Earlier Stage 3 notes follow.

# ShadowGrid · Stage 3 progress

**Field update** · [Current rules, checks and limitations](FIELD.md). The original notes below describe the Classic baseline and its measurements.

Jitendra Vishwakarma · Mentor Hanish Patil · EdQuest · 26 December 2026

## What works

Select a map and Smart or Simple AI, reach the green door or get caught, review the result, export history and compare the same patrol seed. The Warehouse, Courtyard and Maze retain their original geometry. Nine new layouts bring the total to twelve. Each has four mobile guards, obstacle-blocked vision, audible footsteps, stone impacts and radio alerts.

Smart guards share sightings, remove visibly empty cells and spread probability only along possible steps. Press H to inspect the search. Simple guards investigate a report directly and return. Both modes share the same sensor and movement rules. Select an individual guard to see its reason, last observation and target.

## Reproduce a search

Open AI simulation lab and choose Divide the search. The replay pauses at tick 28. The peak is (11,1) while the player has run to (18,1). The guesses lag behind a continuous sprint. Press Space once and inspect the four target rings. Press it again to see the outcome. Try Simple AI with the same input.

![Guard assignments](screenshots/ShadowGrid-lab.jpg)

## Selected heatmap evidence

All four examples use Warehouse, Smart mode and patrol seed 15. Coordinates start at zero. The checks compare the true cell with the largest probability only after the decision. These scripted runs are separate from classroom data.

| Replay | Tick | Actual | Highest suspicion | Interpretation |
| --- | --- | --- | --- | --- |
| hide | 14 | (8,5) | (8,5), 100% | Sight just broke. Sound and visible empty cells leave one possibility. |
| stone | 12 | (7,14) | (7,14), 28.85% | The player stays near the last clue as search expands along the lower wall. |
| stay | 22 | (10,1) | (10,1) and (11,1), 40% each | The player stops. The correct cell shares first place with its neighbour. |
| sprint | 28 | (18,1) | (11,1), 40.70% | The model gives staying and changing direction weight. A continuous eastward run outruns its peak. |

The impact prior spans five walking steps because a stone can land five cells away. Recent inspections discount search priority for 24 ticks. A future experiment could compare this model with one that gives extra weight to the last observed heading. It must continue to use only observed information.

## Verification and remaining work

All 80 shared automated checks passed, plus two Node checks. The guard worker received identical observations and returned identical decisions for two unseen locations after a sighting. All 4,922 floor cells connect to their map’s start and exit. Each map has a verified input trace that escapes both modes without an alert.

[Testing and performance](TESTING.md) · [Architecture](ARCHITECTURE.md) · [AI isolation](ANTI_CHEAT.md) · [Map checks](MAPS.md)

The cloud renderer missed the 60 FPS target. Test on real Windows and mobile devices, finish hands-on level balancing and conduct 100 trials with ten classmates. The [study plan](PLAYTEST.md) and blank CSV are ready. No participant outcomes have been recorded.
