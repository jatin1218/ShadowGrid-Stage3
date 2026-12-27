# Classroom comparison · pending

The CSV is a blank plan. No student results have been collected. Use participant codes P01 through P10 and keep names out of the exported file. For each classmate, allow a warm-up, then record five pairs of rounds. Each pair uses one map and the same seed in both modes. Alternate which mode goes first. Use Compare on the result screen for the second run. Start a fresh mission for the next pair. Keep the heatmap off during scored trials.

Import classroom.csv into Google Sheets. Export the device history after each session. Select the participant in the briefing for each pair. Use only Classroom rows. Mission history → Classroom dashboard shows progress, capture rates and median times on this device. The replay comparison runs automatically and never enters the results. Copy the seed, outcome, duration and optional notes into the matching rows. Do not include tutorial, demo or warm-up data. Record abandoned attempts separately and explain any replacement round.

After all 100 rounds, place Smart or Simple in K2. In Google Sheets use these formulas for the selected mode.

- Completed trials — `=COUNTIFS(E2:E101,K2,G2:G101,"Caught")+COUNTIFS(E2:E101,K2,G2:G101,"Escaped")`
- Catch fraction, with the completed count in L2 — `=IFERROR(COUNTIFS(E2:E101,K2,G2:G101,"Caught")/L2,"")`
- Median seconds among catches — `=IFERROR(MEDIAN(FILTER(H2:H101,E2:E101=K2,G2:G101="Caught")),"")`

Report the number of catches and completed rounds alongside the median. Compare paired outcomes by classmate. Learning the map and replaying the seed can help the second player attempt, so record order. Save three good human predictions and one miss in separate observation runs. Record the paused tick, top cell, actual cell, evidence, and why the guess succeeded or failed.
