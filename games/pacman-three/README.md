# Pacman · Three.js

Use a current desktop Chrome browser with WebGL 2 enabled. The WebGL 2 scene uses instanced walls and pickups, beveled geometry, dynamic shadows and a tilted orthographic camera. Select View to cycle through three angles. See [renderer.ts](renderer.ts).

## Run locally

With Node.js 24 installed, run the following commands from the [Web Games root](../../README.md).

```sh
npm ci
npm run dev
```

Open [Pacman · Three.js](http://127.0.0.1:8000/games/pacman-three/). Run `npm run build` to build the collection in `dist/`. Serve that directory over HTTP or use `npm run preview` after stopping the development server.

The [shared game code](../../shared/pacman/) handles the simulation, menu, controls and PsyWeb integration. For recordings saved on the original port, run `npm run dev -- --port 8003` and open [this game](http://127.0.0.1:8003/games/pacman-three/) in the same browser profile.

## Play and record

| Decision | Implementation |
|---|---|
| Entry and controls | Play works immediately. Study Tools is on the main menu. Applied modes appear on the menu and during play. Hold arrows or WASD to move, then release to stop. On touchscreens, drag and hold or use the direction pad. Space pauses. F2 or End run stops play and can cancel preparation. |
| Boundaries | Play opens one enabled session. The first direction starts a round. A life or level change stays in that session. Optional pause splitting creates a break between blocks. |
| Data | PsyWeb 0.1.0 records the `pacman-three/2` ruleset and renderer as `metadata.engine = three`. The [shared catalog](../../shared/pacman/telemetry/markers.json) extends round, pause and resume. The 60 Hz simulation records ordered actions and post-step state. |
| Devices | Try Mock and the [reference route](../../README.md#record-and-review). Disconnecting an active Bridge marks the run incomplete. Use Behavior only to retry. Hardware timing is unverified. |
| Review | After consent, enter a pseudonymous Sub ID. It appears in session filenames. Open Study Tools → Sessions to replay saved runs, export SDK files as a ZIP or remove a local copy. Use the same browser profile and origin for recovery. Simulate inputs verifies each tick. Open recording accepts a matching manifest and raw JSONL file. |
| Assets | The maze, art and synthesized cues are original to this workspace. See the [dependency notices](../../public/THIRD_PARTY_NOTICES.txt). |
