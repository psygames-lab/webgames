# Nova Dash · Three.js

Run `npm run dev` from Web Games and [open this version](http://127.0.0.1:8000/games/nova-three/). Use a current desktop Chrome browser with WebGL 2 enabled. The WebGL 2 scene uses instanced walls and pickups, beveled geometry, dynamic shadows and a tilted orthographic camera. Select View under the board to cycle through three angles. See [renderer.ts](renderer.ts).

| Decision | Implementation |
|---|---|
| Entry and controls | Play works immediately. Study Tools is on the main menu. Applied modes appear on the menu and during play. Use arrows, WASD or swipes. Space pauses. F2 or End run stops play and can cancel preparation. |
| Boundaries | Play opens one enabled session. The first direction starts a round. A life or level change stays in that session. Optional pause splitting creates a break between blocks. |
| Data | PsyWeb 0.1.0 records the renderer as `metadata.engine = three`. The [shared catalog](../../shared/nova/telemetry/markers.json) extends round, pause and resume. The 60 Hz simulation records ordered actions and post-step state. |
| Devices | Try Mock and the [reference route](../../README.md#record-and-review). Disconnecting an active Bridge marks the run incomplete. Use Behavior only to retry. Hardware timing is unverified. |
| Review | Use Study Tools → Sessions for downloads, Replay last run for state and input review, and Simulate inputs to compare all ticks. Open recording accepts a matching manifest and raw JSONL file. |
| Assets | The maze, art and synthesized cues are original to this workspace. See the [dependency notices](../../public/THIRD_PARTY_NOTICES.txt). |
