# Signal Relay starters

From the Web Games root choose one command. Each creates a new folder and game ID. Restart Vite if the development server is already running.

```sh
npm run new -- canvas-2d my-canvas
npm run new -- phaser my-phaser
npm run new -- three my-3d
```

Run `npm run dev` and visit `http://127.0.0.1:8000/games/my-canvas/` or the corresponding ID. The same templates are playable under `/templates/canvas-2d/`, `/templates/phaser/` and `/templates/three/`. These starters share this workspace's SDK adapter, dependencies and Vite configuration.

- [Canvas 2D](canvas-2d/main.ts) draws a glowing target and rounded paddle with the browser drawing API.
- [Phaser](phaser/main.ts) uses a scene, rotating stars and a paddle.
- [Three.js](three/main.ts) builds a lit 3D scene with an orthographic camera, crystals and a moving platform.

Open Study Tools after consent, enter a Sub ID and select Done. Choose Play. Move right once, pause, resume, move left three times, right four times and left three times. The fifth hit ends the run. With Mock enabled the expected codes are `241, 10, 17, 11, 12, 17, 17, 17, 17, 242`. Use Replay last run and Simulate inputs, then export from Study Tools → Sessions before closing. The same controls work for practice without capture.

For a new game, edit the local `index.html`, `initial`, `step` and renderer. Replace the five-hit example in [starter.ts](../shared/starter.ts) with game-specific controls and boundaries in your game folder. The [recording adapter](../shared/recording.ts) owns the connection to PsyWeb. Keep the renderer free of simulation decisions and use a new build ID when the rules change. See the [integration guide](../docs/README.md).
