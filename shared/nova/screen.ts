const icons = {
  canvas:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1"/><path d="m4 17 5-5 3 3 4-6 5 7"/>',
  phaser:'<path d="M5 3h2v3h10V3h2v3h-2v2h3v3h2v7h-3v-4h-2v5H7v-5H5v4H2v-7h2V8h3V6H5z" fill="currentColor" stroke="none"/><path d="M7 11h2m6 0h2" stroke="#121634"/>',
  three:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  sound:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6"/>',
  full:'<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  play:'<path fill="currentColor" d="M6 4v16l14-8z"/>',
  sliders:'<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4 2.6Q12 12.3 12 14m0 3v.1"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  trophy:'<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3q-.2 6 5 6m9-6h4q0 6-5 6m-4 3v5m-4 0h8"/>',
  heart:'<path stroke="none" fill="currentColor" d="M12 21 3 12C-2 5 7-1 12 6 17-1 26 5 21 12z"/>',
  turn:'<path d="M5 6v5h5M5 11a8 8 0 1 1 2 7"/>',
  star:'<path fill="currentColor" stroke="none" d="M12 0q2 10 12 12-10 2-12 12Q10 14 0 12 10 10 12 0"/>'
}
export const icon=(key:keyof typeof icons)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">'+icons[key]+'</svg>'
export const el=(id:string)=>document.getElementById(id)!
export const btn=(id:string)=>el(id) as HTMLButtonElement
export const engines=['canvas','phaser','three'] as const
export const worlds={canvas:'Ion Circuit',phaser:'Ember Vault',three:'Prism Heights'}
export const names={canvas:'Canvas 2D',phaser:'Phaser',three:'Three.js'}
export function screen(){
  document.body.innerHTML=`
  <div class="space" aria-hidden="true"><div class="nebula"></div><div class="planet"><i></i></div><div class="moon"></div>
    <div class="streak"></div><div class="streak small"></div><canvas id="sky"></canvas></div>
  <header>
    <div class="brand"><svg viewBox="0 0 48 44"><circle cx="24" cy="22" r="15" fill="#ab98ff"/>
      <path d="M10 17c8-8 18-9 25-4Q22 11 10 23" fill="#d7ccff"/>
      <path d="M8 22C-21 51 70 11 38 13M8 21C-13 45 66 10 38 13" fill="none" stroke="#080c1e" stroke-width="6"/>
      <path d="M9 19C-22 50 71 8 37 12" stroke="#c8bdff" stroke-width="3.3" stroke-linecap="round" fill="none"/>
      <path d="m39 0 1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5z" fill="#ffdb6f"/></svg>PsyGames <b>Lab</b></div>
    <nav aria-label="Game engine">${engines.map(k=>'<button id="'+k+'">'+icon(k)+names[k]+'</button>').join('')}</nav>
    <div class="utilities"><button class="square" id="audio" aria-label="Toggle sound"></button>
    <button class="square" id="fullscreen" aria-label="Toggle fullscreen">${icon('full')}</button></div>
  </header>
  <main>
    <aside>
      <div id="title"><h1>NOVA<br><em>DASH</em></h1>
        <span class="speed"></span><span class="twinkle">${icon('star')}</span>
        <span class="twinkle two">${icon('star')}</span>
      </div>
      <section id="menu">
        <p id="intro">Collect the stardust. Dodge the drones.<br>Grab a <strong>${icon('star')} nova star</strong> to hunt them down.</p>
        <button id="play" class="primary">${icon('play')} Play</button>
        <button id="study" class="secondary">${icon('sliders')} Study Tools <i id="configured"></i></button>
        <button id="help">${icon('help')} How to play</button>
      </section>
      <section id="live" hidden>
        <div id="progress"></div><progress></progress>
        <span id="indicator"></span>
        <button id="pause" class="primary"></button>
        <button id="stop" class="secondary">${icon('stop')} End run</button>
      </section>
      <section id="review" hidden>
        <h2>Replay</h2><div id="transport"></div>
        <button class="secondary" id="leave">Back to menu</button>
      </section>
      <div role="status" id="message"></div>
    </aside>
    <article>
      <div class="cabinet">
        <div class="hud">
          <div>Score <span id="score"></span></div>
          <div class="best">${icon('trophy')} Best <span id="best"></span></div>
          <div>Lives <span id="lives"></span></div>
        </div>
        <div id="screen"><div id="board"></div><div id="banner" hidden></div></div>
        <div class="status"><span id="world"></span><button id="angle" hidden>${icon('turn')} View</button>
          <span class="remaining"><i></i><b id="left"></b> left</span>
        </div>
      </div>
      <div class="shortcuts"><span><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> Move</span><span><kbd>Space</kbd> Pause</span><span><kbd>F2</kbd> End run</span></div>
      <div class="touch">Swipe on the board to move</div>
    </article>
  </main>
  <dialog id="settings"><h2>Study Tools</h2>
    <div id="panel"></div>
    <div id="archive"><button id="replay">Replay last run</button>
    <button id="browse">Open recording…</button><input type="file" id="files" multiple accept=".json,.jsonl" hidden></div>
    <output id="detail"></output>
  </dialog>
  <dialog id="instructions"><h2>How to play</h2>
    <p>Clear all three sectors before you lose three lives. The mint pilot is yours. Steer with the arrow keys, WASD or swipes. Queue turns before a junction.</p>
    <p><strong>Stardust · 10</strong> Collect every gold spark to open the next sector.</p>
    <p><strong>Nova star · 50</strong> Drones turn gray for 6.5 seconds. Disable them in a chain for 100, 200, 300 and 400 points.</p>
    <p><strong>Space</strong> pauses the game. <strong>F2</strong> ends this run. Capture is optional in Study Tools.</p>
    <button id="gotit" class="primary">Got it</button>
  </dialog>`
  const canvas=el('sky') as HTMLCanvasElement
  function scatter(){
    const c=canvas.getContext('2d')!
    canvas.width=innerWidth
    canvas.height=innerHeight
    let seed=41
    const random=()=>((seed=seed*16807%2147483647)/2147483647)
    for(let i=0;i<innerHeight*innerWidth/4100;i++){
      const x=random()*innerWidth,y=random()*innerHeight
      const r=random()
      c.fillStyle=i%3?'#b5befd':'#80eaff'
      c.globalAlpha=random()*.65+.14
      if(r>.93){
        c.beginPath()
        for(let j=0;j<8;j++){
          const size=j%2?1:4
          c.lineTo(x+size*Math.cos(j*Math.PI/4),y+size*Math.sin(j*Math.PI/4))
        }
        c.fill()
      } else c.fillRect(x,y,.6+r*1.7,.6+r*1.7)
    }
  }
  scatter()
  window.addEventListener('resize',scatter)
}
