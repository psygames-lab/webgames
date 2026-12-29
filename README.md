# Web Games

> [!IMPORTANT]
> Development has moved to independent game repositories. Open the relevant repository for current source, setup instructions and issues.
>
> [Pacman · Canvas](https://github.com/psygames-lab/pacman-canvas) · [Pacman · Phaser](https://github.com/psygames-lab/pacman-phaser) · [Pacman · Three.js](https://github.com/psygames-lab/pacman-three)

## Archived collection

**Game First, Research Ready.** Each game lives in `games/<game_id>/`. The three Pacman editions share a simulation, menus and [PsyWeb](https://github.com/psygames-lab/psyweb) integration. Each has its own renderer and recording ID.

## Play a game

With Node.js 24, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the [game index](http://127.0.0.1:8000/) or select a game below.

| Game | Presentation | Play locally | Previous port |
|---|---|---|---|
| [pacman-canvas](games/pacman-canvas/) | Canvas 2D · vector trails | [Canvas](http://127.0.0.1:8000/games/pacman-canvas/) | 8001 |
| [pacman-phaser](games/pacman-phaser/) | Phaser · pixel sprites | [Phaser](http://127.0.0.1:8000/games/pacman-phaser/) | 8002 |
| [pacman-three](games/pacman-three/) | Three.js · 3D maze, WebGL 2 | [Three.js](http://127.0.0.1:8000/games/pacman-three/) | 8003 |

Browser storage is specific to the profile and origin. To access earlier recordings or scores, run `npm run dev -- --port 8001` for Canvas or substitute the corresponding port above. Open the index on that port using the original hostname and profile.

Hold an arrow key or WASD to move. Release to stop. On a touch screen, drag and hold or use the direction pad. Collect the gold sparks and use nova stars to disable drones. Space pauses and F2 ends the run.

## Shared rules

The [simulation](shared/pacman/model.ts) runs at 60 Hz. The pilot starts at eight tiles per second and can reverse mid-tile. Turns have a 150 ms input buffer and a correction window of 0.42 tiles on either side of a junction. Drones alternate patrol and pursuit. They aim at the pilot, intercept ahead, flank relative to the lead drone or retreat at close range. Nova stars interrupt the patrol clock for six seconds in the first sector.

The [game shell](shared/pacman/arcade.ts) owns input, menus, Study Tools, scoring displays and replay. Renderers only draw state. All three games use their directory names as game and study IDs. The raw log, manifest, ZIP and OBS movie share the same session stem, such as `web_sub-S012_pacman-canvas_20261215-143020_1c71240a93`. You can open a matching manifest and event log from any of these three editions.

## Record and review

1. Capture starts off. After consent, open **Study Tools**, enter a pseudonymous Sub ID and choose Done. Play starts a behavior log with no Bridge. For optional equipment, open PsyBridge Desktop and approve the exact site on first use. For video use a separate browser window.
2. For the Mock check, select Mock and enable pause splitting. The device check runs automatically. Use Advanced only for a manually started service with a temporary key. The access key authorizes the browser. Marker codes identify events. Device runs include a flash and tone at the boundaries.
3. Choose Play and hold Left until the score reaches 120, then release. Pause, resume and press F2 promptly. With the default mapping the Mock receipts are `241 → 10 → 20 → 11 → 12 → 242`. These cover start sync, round, star, pause, resume and end sync. Each spark stays in the log. Marker overrides are scoped to the run and exported with the effective catalog.
4. Open **Study Tools → Sessions**. Use **Export ZIP** for the SDK files. **Replay session** opens a saved run after a reload. **Replay last run** displays recorded states and input devices. Use the timeline, frame buttons and speed selector. **Simulate inputs** verifies every recorded step in isolation. **Open recording** accepts the session manifest and raw events together. Replays never issue device commands.
5. To check recovery, disconnect the service during play. The game returns to the menu, retains incomplete data for export and allows a fresh behavior-only run. Study Tools stores runs locally in this browser for this origin. Export before removing a run or clearing site data. Real device latency needs separate measurement.

## Develop the shared code

Run `npm test` and `npm run build` at the root. Serve the complete `dist/` directory with `npm run preview` to check the index, games and templates together. To add a game, use the [starters](templates/README.md) and register the new folder in [the index](index.html).

[Integration notes](docs/README.md) · [Shared simulation](shared/pacman/model.ts) · [PsyWeb adapter](shared/recording.ts) · [Third-party notices](public/THIRD_PARTY_NOTICES.txt)
