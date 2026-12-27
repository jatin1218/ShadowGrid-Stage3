**[Current Tactical rules and verification](TACTICAL.md)** · Earlier Stage 3 notes follow.

# Map design and escape checks

**Field update** · [Current rules, checks and limitations](FIELD.md). The original notes below describe the Classic baseline and its measurements.

The first three maps retain the original geometry. Each JSON file supplies a solid border, binary or decorated obstacles, a start, an extraction cell and four guard homes. All nonzero cells block movement and sight. Every floor cell has a route to both endpoints. Static connectivity cannot guarantee a safe route at every moment.

The final column is the length of one verified zero-alert escape at seed 15 in each mode. It includes waiting ticks.

| Map | Difficulty | Grid | Floor cells | Escape ticks |
| --- | --- | --- | --- | --- |
| Warehouse | Easy | 23 × 16 | 234 | 59 |
| Courtyard | Easy | 23 × 16 | 227 | 87 |
| Maze | Medium | 23 × 16 | 198 | 73 |
| Corporate Office | Medium | 28 × 20 | 360 | 77 |
| Underground Parking | Medium | 30 × 20 | 393 | 91 |
| Research Laboratory | Hard | 30 × 22 | 415 | 89 |
| Shipping Container Yard | Medium | 32 × 22 | 379 | 89 |
| Metro Station | Hard | 32 × 24 | 534 | 93 |
| Data Centre | Hard | 30 × 22 | 368 | 89 |
| Military Training Base | Hard | 34 × 24 | 554 | 101 |
| Industrial Factory | Expert | 36 × 26 | 568 | 153 |
| Maximum Security Facility | Expert | 40 × 28 | 692 | 119 |

## Warehouse

Storage aisles and stacks of freight. Break sight behind the crates. The middle aisle connects both sides. [Replay the route](../?level=warehouse&route)

## Courtyard

An open plaza surrounded by stone pillars. Wait behind a pillar until a guard turns. Cross the centre in one run. [Replay the route](../?level=courtyard&route)

## Maze

Blind turns and tight concrete passages. Throw around the middle bends. Check the next intersection before running. [Replay the route](../?level=maze&route)

## Corporate Office

Cubicles flank two meeting suites. Use the reception desk as cover. Leave each room through a different door. [Replay the route](../?level=office&route)

## Underground Parking

Rows of vehicles beside wide lanes. Cross between cars. Pillars cover the central turn. [Replay the route](../?level=parking&route)

## Research Laboratory

Observation chambers and equipment benches. Move through chambers to cross the exposed central corridor. [Replay the route](../?level=lab&route)

## Shipping Container Yard

Offset stacks and long freight lanes. Cut across the stacks where rows break. Throw down an aisle before crossing. [Replay the route](../?level=yard&route)

## Metro Station

Twin tracks divide the platforms. Use the bridges or the east ends of the platforms. Watch the approach. [Replay the route](../?level=metro&route)

## Data Centre

Parallel server aisles with narrow crossovers. Use the gaps between cooling units to avoid long sightlines. [Replay the route](../?level=data&route)

## Military Training Base

Guard posts overlook a training ground. Follow the barracks wall. Use staggered barricades to cross the training ground. [Replay the route](../?level=base&route)

## Industrial Factory

Machine halls, conveyors and service passages. Cross at conveyor breaks. Lure guards away from the service passage. [Replay the route](../?level=factory&route)

## Maximum Security Facility

A command hub with linked security sectors. Pick a flank before the hub. Change corridors once a report goes out. [Replay the route](../?level=facility&route)
