# ⚽ Football Arrival Dashboard — Who Gets to the Ball First?

An interactive React + TypeScript dashboard that estimates **how quickly each player can reach any point on the pitch**, using a kinematic model built on players' sprint profiles (acceleration, top speed and reaction time). Coaches can drag players and the ball, compare up to six players at once, and instantly see who arrives first.

> Built as a data project for the youth academy of **Hapoel Be'er Sheva FC**, as part of Ben-Gurion University's Game Changers community.
> **This public version uses synthetic demo data only** — no real player names or measurements are included.

🔗 **Live demo:** [yuvaltoledano10.github.io/football-arrival-dashboard](https://yuvaltoledano10.github.io/football-arrival-dashboard/) — open it in a desktop browser, select a player and right-click the ball.

---

## ✨ Features

- **Arrival-time model:** accelerate from rest to top speed, then run at top speed, plus reaction time — calculated per player from their performance profile.
- **"Who gets there first?" comparison:** select up to six players from both teams and rank them by estimated arrival time to a point or to the draggable ball.
- **Tactical tools:** formation templates, adjustable pitch dimensions and presets, drag-and-drop player positioning, pass geometry and tactical move sequences.
- **Robust to missing data:** players without a profile are flagged clearly without hiding valid results for others.
- **API-ready:** a service interface lets the mock data be replaced by a real player-performance API without changing the UI.

## 🛠 Tech Stack

React 18 · TypeScript · Vite · Vitest + Testing Library (54 tests) · ESLint · SVG

The interface is in Hebrew; code and domain models are in English.

## ▶️ Run Locally

```bash
npm install
npm run dev      # then open http://localhost:5173
npm test         # run the test suite
npm run build    # type-check and build for production
```

## Coordinate and calculation model

The pitch starts at **105 × 68 metres** and can be changed manually or from a preset. Tactical player slots and targets are stored as normalized coordinates (`0–1`), never pixels. They are converted to pitch metres using the current dimensions. `src/utils/coordinateConversion.ts` maps browser coordinates to the current metric pitch, so the SVG can resize without changing tactical locations.

Distance is straight-line Euclidean distance in metres. Arrival time is estimated by assuming the player starts from rest, accelerates at their measured acceleration to maximum speed, then continues at maximum speed. Measured reaction time is added. If acceleration is missing, the model falls back to distance divided by maximum speed. Invalid speed, acceleration, reaction, or distance values return a safe invalid result.

## Performance data integration

`src/services/playerPerformanceService.ts` defines the UI-facing `PlayerPerformanceService` contract and currently provides a delayed mock implementation backed by `src/data/mockPerformanceProfiles.ts`. Replace the exported mock instance with an HTTP-backed implementation to connect the external player-performance API; pitch components require no changes.

## Formations and pitch presets

Formation templates live in `src/data/formations.ts`. Each template has exactly 11 normalized positions, including one goalkeeper. Home positions are used as defined; away positions are mirrored horizontally by `src/utils/formationPositioning.ts`. Add new tactical systems to the exported `formations` list.

Generic pitch presets live in `src/data/pitchPresets.ts`. Add verified stadium names and dimensions there later; the selector and current-preset matching update automatically.

## Visibility, comparison, and manual positioning

Team visibility is presentation state only; hidden players keep their formation, profile, and last manual position. Multi-player comparison stores one primary player ID plus an ordered array of compared player IDs, never duplicate player objects. Up to six players from either team can share one normalized point or connect directly to the draggable match ball with a right click. The player arriving first is highlighted directly on the pitch; ranking is calculated from valid estimated arrival times. Missing performance data places only that player at the bottom of the ranking and does not hide valid results for the others.

Comparison lines use a bounded set of colours and dash patterns. The display control can show every route, emphasize only the fastest route, or focus a route linked from a player, legend entry, or ranking row. Increase `MAX_COMPARISON_PLAYERS` in `src/hooks/usePlayerComparison.ts` and extend the route styles in `src/components/DistanceLine/DistanceLine.module.css` if a future workflow needs more than six players.

Player dragging is handled by `src/hooks/usePlayerDrag.ts`. Pointer movement must cross a small threshold before it becomes a drag; shorter interactions remain player selection clicks. Manual positions are stored as normalized coordinates and therefore survive pitch-dimension changes. Choosing a new formation resets manual positions for that team, and the reset controls can restore either team or both teams to their current formations.

## Current limitations and future work

This version compares up to six stationary players reaching a selected point or the ball's current position. Moving the ball recalculates the result immediately, but the model does not yet predict a ball trajectory or a true moving interception. It assumes a straight path, a start from rest, constant measured acceleration, and no fatigue, turning, obstacles, tactical constraints, or surface effects. The pure arrival-time utility, comparison-ranking utility, and service boundary are intentionally reusable for future live tracking, current velocity and direction, moving targets, interception points, and reachable-area visualizations.


## 👥 Contributors

- **Yuval Toledano** — [GitHub](https://github.com/YuvalToledano10)
- **Ori Brenner** — [GitHub](https://github.com/AllergyX)
