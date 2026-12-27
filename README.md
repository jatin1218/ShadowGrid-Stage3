# ShadowGrid · Stealth Guard Search AI

**Jitendra Vishwakarma** · Mentor **Hanish Patil** · EdQuest · Stage 3 working prototype

Walk past four independent patrols and reach the green extraction door. If a guard sees you, turn a corner. Press **H** to watch the guesses spread through connected corridors. A guard must touch your cell to catch you.

[Play](https://shadowgrid-stage-three.karan-sawant-8491.chatgpt.site/) · [Progress report](https://shadowgrid-stage-three.karan-sawant-8491.chatgpt.site/docs/) · [Search replay](https://shadowgrid-stage-three.karan-sawant-8491.chatgpt.site/?case=11)

![A paused Warehouse search with four assignments](docs/screenshots/ShadowGrid-lab.jpg)

## Tactical update

[Current rules and test details](docs/TACTICAL.md) · [Coordinated search](https://shadowgrid-stage-three.karan-sawant-8491.chatgpt.site/?case=11) · [Quiet escape](https://shadowgrid-stage-three.karan-sawant-8491.chatgpt.site/?walkthrough)

- Use C to crouch. Q toggles aim, E toggles a peek and F throws. Turn with arrows and toggle Q or E again to move. X opens an adjacent amber security shutter. Glass dividers transmit sight and block movement.
- H shows the heatmap, estimated escape branches and targets. Select each guard to inspect the calculation.
- Mission history lets you replay new completed rounds while local storage remains available. Inspect individual paths or replay the same input in the other mode. Choose P01–P10 in the briefing for supervised sessions only.
- Five Tactical presets use the current rules. Classic and Field lab replays preserve earlier experiments. Use node tests/plan.js --tactical to regenerate Tactical routes. Physical laptop performance and the human study remain unverified.

## Run

1. Extract the whole ZIP. On Windows with Python 3.8 or newer, double-click **Start-ShadowGrid.cmd**. Leave its window open. The launcher opens the game in your browser.
2. Alternatively, run `python3 launch.py` or `py -3 launch.py` in the project folder. The default address is http://127.0.0.1:8731/ and the launcher prints a fallback address if necessary. Press Ctrl+C to stop.
3. Start **New mission** or select **Map selection** and a briefing. **How to play** offers a guided Warehouse mission. Try **AI simulation lab** for sixteen reproducible decisions. Start **Divide the search**, let it pause and press Space once. Select a guard for its reason. Compare with Simple using the same seed.

Use HTTP for JSON and module workers. No npm install, credentials, backend or paid service is needed. The game runs locally with HTML, CSS, JavaScript modules, Canvas, Web Audio, JSON and browser storage. To deploy to GitHub Pages, publish the extracted contents with index.html at the root, including .nojekyll and all subfolders. Paths are relative.

| Action | Control |
| --- | --- |
| Walk | WASD, arrows, tap toward a tile or use the direction pad |
| Run | Hold Shift while moving or toggle Run |
| Throw in facing direction | F or Throw, up to 5 cells, 1.8 second cooldown |
| Toggle Smart heatmap | H |
| Pause or resume | Escape |
| Restart with confirmation | R |
| Sound | M |
| Lab paths and vision | P and V |
| Advance paused lab | Space or Step |

Fresh practice rounds vary. On the results screen, **Compare** reuses the patrol seed. Retry starts a new practice seed. Lab and demonstration replays retain their original input. History on each browser origin includes separate Practice, Tutorial and Demo records alongside Classroom trials. Keep the same port when comparing local history. Export CSV before clearing progress. Sound and graphics settings are local.

## Evidence and implementation

- [Stage 3 progress](docs/STAGE3.md) and [AI decision rules and state diagram](docs/ARCHITECTURE.md)
- [Evidence boundary and code references](docs/ANTI_CHEAT.md)
- [Map layouts, route verification and tactics](docs/MAPS.md)
- [Testing and limitations](docs/TESTING.md) and [raw log](docs/test-results.txt)
- [Classroom study plan](docs/PLAYTEST.md) and [blank 100-round CSV](docs/classroom.csv)

Run `npm test` with Node 20+ or open tests/ via the HTTP server. The optional commands `node tests/evidence.js` and `node tests/bench.js` print heatmap examples and CPU timing. To regenerate the deterministic escape inputs after editing a map, use `node tests/plan.js` and rerun the suite.

The visual art in assets/overlook.png is original generated menu artwork. The simulation draws its own live terrain and characters. Font licences are included with the fonts.
