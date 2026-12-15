# Web Games

**Game First, Research Ready.** Play Nova Dash as a free arcade game, or use the same three levels to compare event recording across Canvas 2D, Phaser and Three.js.

## Run locally

Use Node.js 24 and a sibling checkout of [PsyWeb](https://github.com/psygames-lab/psyweb). The dependency `file:../psyweb` uses the local SDK source. From `webgames/` run `npm ci`, then `npm run dev` and open [Nova Dash](http://127.0.0.1:8000/). Use Chrome with WebGL 2 for the 3D version. The fonts and graphics load locally.

| Edition | Game | Reusable starter |
|---|---|---|
| [Ion Circuit](games/nova-canvas/README.md) | [Canvas 2D · vector trails](http://127.0.0.1:8000/games/nova-canvas/) | [Canvas 2D](http://127.0.0.1:8000/templates/canvas-2d/) |
| [Ember Vault](games/nova-phaser/README.md) | [Phaser · pixel sprites](http://127.0.0.1:8000/games/nova-phaser/) | [Phaser](http://127.0.0.1:8000/templates/phaser/) |
| [Prism Heights](games/nova-three/README.md) | [Three.js · 3D maze](http://127.0.0.1:8000/games/nova-three/) | [Three.js](http://127.0.0.1:8000/templates/three/) |

Switch editions from the main menu. Use arrows, WASD or a swipe to launch and turn. Collect all the gold sparks in each sector. Nova stars let you disable drones for 6.5 seconds. Space pauses, F2 ends the run. Best score and sound preferences are local to this browser.

## Record and review

1. Capture starts off. After consent, open **Study Tools**, enter a pseudonymous Sub ID and choose Done. Play starts a behavior log with no Bridge. For optional equipment, open PsyBridge Desktop and approve the exact site on first use. For video use a separate browser window.
2. For the Mock check, select Mock and enable pause splitting. The device check runs automatically. Use Advanced only for a manually started service with a temporary key. The access key authorizes the browser. Marker codes identify events. Device runs include a flash and tone at the boundaries.
3. Choose Play and go left until the score reaches 120. Pause, resume and press F2 promptly. With the default mapping the Mock receipts are `241 → 10 → 20 → 11 → 12 → 242`. These cover start sync, round, star, pause, resume and end sync. Each spark stays in the log. Marker overrides are scoped to the run and exported with the effective catalog.
4. Open **Study Tools → Sessions**. Save each file for a run together before reloading the page. **Replay last run** displays recorded states and input devices. Use the timeline, frame buttons and speed selector. **Simulate inputs** verifies every recorded step in isolation. **Open recording** accepts the session manifest and raw events together. Replays never issue device commands.
5. To check recovery, disconnect the service during play. The game returns to the menu, retains incomplete data for export and allows a fresh behavior-only run. Browser sessions live in memory. Real device latency needs separate measurement.

## Create and build

Use one of the [three starters](templates/README.md). Each game lives at `games/<id>/`. TypeScript and Vite build every entry with `npm run build`. Serve `dist/` over HTTP using `npm run preview` after stopping the dev server. A plain static server works too. `npm test` checks reachability, life loss, pause boundaries and deterministic replay.

[Integration notes](docs/README.md) · [Shared simulation](shared/nova/model.ts) · [PsyWeb adapter](shared/recording.ts) · [Third-party notices](public/THIRD_PARTY_NOTICES.txt)
