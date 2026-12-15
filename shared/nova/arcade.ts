import './style.css'
import {initial,step,directions,type State} from './model.ts'
import type {Engine,View} from './view.ts'
import {btn,el,screen,icon,worlds,names,engines} from './screen.ts'
import {recording,hz,openReplay,sessionReplay} from '../recording.ts'
import rules from './telemetry/markers.json'

screen()
const loaders={
  canvas:()=>import('../../games/nova-canvas/renderer.ts'),
  phaser:()=>import('../../games/nova-phaser/renderer.ts'),
  three:()=>import('../../games/nova-three/renderer.ts')
}
let engine=document.documentElement.dataset.engine as Engine
let view:View
let stage:'loading'|'menu'|'starting'|'live'|'ending'|'replay'='loading'
let state=initial()
let best=Number(localStorage.getItem('nova-best'))
let pending:string[]=[]
let unmount:()=>void
const dialog=el('settings') as HTMLDialogElement
const help=el('instructions') as HTMLDialogElement
const rec=recording<State>('nova_dash',initial,step,rules,reason=>{
  menu('Capture interrupted · '+reason+'. Review the session in Study Tools.')
})
const totals=[1,2,3].map(level=>initial(level).left)
const history=rec.mount(el('panel'),label=>{
  dialog.close()
  el('configured').textContent=label
  el('message').textContent=label?'Capture starts when you play.':''
})

let audio:AudioContext|undefined
let sound=localStorage.getItem('nova-sound')!=='off'
function soundIcon() {
  el('audio').innerHTML=icon(sound?'sound':'mute')
  el('audio').setAttribute('aria-pressed',String(sound))
}
function tone(hz:number,duration=.08,type:OscillatorType='sine'){
  if(!sound)return
  audio??=new AudioContext()
  const osc=audio.createOscillator(), gain=audio.createGain()
  osc.type=type
  osc.frequency.value=hz
  gain.gain.setValueAtTime(.053,audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime+duration)
}
soundIcon()
btn('audio').onclick=()=>{
  sound=!sound
  localStorage.setItem('nova-sound',sound?'on':'off')
  soundIcon()
  tone(770)
}
btn('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
btn('help').onclick=()=>help.showModal()
btn('gotit').onclick=()=>help.close()
btn('study').onclick=()=>{
  history()
  btn('replay').disabled=!rec.study.history.some(s=>s.rows.some((row:{event_tag:string})=>row.event_tag==='frame_sample'))
  el('detail').textContent=''
  dialog.showModal()
}
function controls(){
  for(const id of engines)btn(id).disabled=stage!=='menu'
  for(const id of ['play','study'])btn(id).disabled=stage!=='menu'
  el('menu').hidden=stage!=='menu' && stage!=='loading'
  el('review').hidden=stage!=='replay'
  el('live').hidden=!['live','starting','ending'].includes(stage)
  btn('pause').disabled=stage!=='live'
  btn('stop').disabled=stage==='ending'
  el('stop').innerHTML=icon('stop')+(stage==='starting'?' Cancel':' End run')
  el('pause').innerHTML=state.paused?icon('play')+' Resume':icon('pause')+' Pause'
}
function banner(title='',hint=''){
  el('banner').className=title?'':'ready'
  el('banner').hidden=!title&&!hint
  el('banner').innerHTML=title+(hint?'<small>'+hint+'</small>':'')
}
function digits(n:number){return String(n).padStart(5,'0')}
function hud(){
  el('score').textContent=digits(state.score)
  el('best').textContent=digits(Math.max(best,stage==='live'?state.score:0))
  el('lives').innerHTML=icon('heart').repeat(state.lives)
  el('lives').setAttribute('aria-label',state.lives+' lives')
  el('left').textContent=String(state.left)
  el('world').textContent='0'+state.level+' / '+worlds[engine]
  el('progress').textContent=state.power?'NOVA · '+(state.power/hz).toFixed(1)+'s':'Sector '+state.level+' / 3'
  document.querySelector('progress')!.value=state.power?state.power/390:1-state.left/totals[state.level-1]
}
function menu(message='',result=''){
  stage='menu'
  pending=[]
  el('message').textContent=message
  if(!result)state=initial()
  controls()
  hud()
  banner(result,result?digits(state.score)+' points':'')
}
async function choose(id:Engine){
  stage='loading'
  controls()
  banner('Loading…')
  engine=id
  document.documentElement.dataset.engine=id
  for(const key of engines)btn(key).setAttribute('aria-pressed',String(key===id))
  document.title='Nova Dash · '+names[id]
  const module=await loaders[id]()
  view?.destroy()
  el('board').replaceChildren()
  view=module.create(el('board'))
  btn('angle').hidden=!view.tilt
  btn('angle').onclick=()=>view.tilt?.()
  menu()
}
for(const key of engines)btn(key).onclick=()=>choose(key)
function updateBanner(){
  if(state.paused)banner('Paused','Resume when ready')
  else if(state.phase==='ready')banner('','Choose a direction to launch')
  else if(state.phase==='clear')banner('Sector clear')
  else if(state.phase==='crash')banner('Signal lost')
  else banner()
}
async function play(){
  if(stage!=='menu')return
  stage='starting'
  state=initial()
  pending=[]
  el('message').textContent=''
  el('indicator').textContent='Preparing…'
  controls()
  banner('Preparing…')
  rec.study.config.metadata.engine=engine
  tone(523)
  try {await rec.start()} catch(e){menu((e as Error).message);return}
  stage='live'
  el('indicator').textContent=rec.study.label?'● '+rec.study.label:'Free play'
  controls()
  hud()
  updateBanner()
}
async function finish(reason='stopped'){
  if(stage==='starting'){
    await rec.stop('cancelled')
    return
  }
  if(stage!=='live')return
  stage='ending'
  controls()
  banner('Finishing…')
  if(state.score>best){
    best=state.score
    localStorage.setItem('nova-best',String(best))
  }
  try{
    const run=await rec.stop(reason)
    const result=state.phase==='lost'?'Game over':state.phase==='won'?'All clear!':'Run ended'
    menu(run?'Run recorded · Export or replay in Study Tools before leaving.':'',result)
  }catch(e){menu('Interrupted · '+(e as Error).message)}
}
function pause(){
  if(stage!=='live')return
  const action=state.paused?'resume':'pause'
  rec.advance(state,[...pending,action])
  pending=[]
  controls()
  updateBanner()
  hud()
}
btn('play').onclick=()=>play()
btn('pause').onclick=pause
btn('stop').onclick=()=>finish()
window.addEventListener('blur',()=>{
  if(stage==='live'&&!state.paused)pause()
})
const keys:Record<string,string>={ArrowRight:'right',KeyD:'right',ArrowLeft:'left',KeyA:'left',
  ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'}
window.addEventListener('keydown',event=>{
  if(dialog.open||help.open||event.altKey||event.ctrlKey||event.metaKey)return
  const {code}=event
  if(stage==='menu'&&code==='Enter'&&!(document.activeElement instanceof HTMLButtonElement)){
    event.preventDefault()
    if(!event.repeat)play()
    return
  }
  if(code==='Escape'&&stage==='replay'){btn('leave').click();return}
  if(stage!=='live'&&stage!=='starting')return
  if(!keys[code]&&!['Space','Escape','F2','KeyP'].includes(code))return
  event.preventDefault()
  if(event.repeat)return
  if(stage==='live')rec.raw('keyboard:0',code,1)
  if(code==='F2'||(stage==='starting'&&code==='Escape'))finish()
  else if(!keys[code])pause()
  else if(!state.paused)pending.push(keys[code])
})
window.addEventListener('keyup',({code})=>{
  if(stage==='live'&&(keys[code]||['Space','Escape','KeyP'].includes(code)))rec.raw('keyboard:0',code,0)
})
let pointer:number[]=[]
el('board').onpointerdown=e=>{
  if(stage!=='live'||state.paused)return
  pointer=[e.clientX,e.clientY]
  el('board').setPointerCapture(e.pointerId)
  rec.raw('pointer:0','button0',1)
}
el('board').onpointercancel=()=>{
  if(stage==='live'&&pointer.length)rec.raw('pointer:0','button0',0)
  pointer=[]
}
el('board').onpointerup=e=>{
  if(stage!=='live'||!pointer.length)return
  rec.raw('pointer:0','button0',0)
  const x=e.clientX-pointer[0],y=e.clientY-pointer[1]
  if(Math.hypot(x,y)>12&&!state.paused)pending.push(directions[Math.abs(x)>Math.abs(y)?(x>0?0:2):(y>0?1:3)])
  pointer=[]
}

function review(replay:ReturnType<typeof sessionReplay>){
  if(!replay.frames.length)throw Error('No frames in this session.')
  dialog.close()
  stage='replay'
  controls()
  banner()
  el('message').textContent=''
  unmount=rec.review(el('transport'),replay,s=>{state=s;hud()})
}
btn('replay').onclick=()=>review(sessionReplay(rec.study.history.find(s=>s.rows.some((row:{event_tag:string})=>row.event_tag==='frame_sample'))!))
btn('leave').onclick=()=>{unmount();menu()}
const files=el('files') as HTMLInputElement
btn('browse').onclick=()=>files.click()
files.onchange=async()=>{
  try{review(await openReplay(Array.from(files.files!),'nova_dash'))}
  catch(e){el('detail').textContent=(e as Error).message}
  files.value=''
}

function tick(){
  const {score,lives,phase,power}=state
  rec.advance(state,pending)
  pending=[]
  if(state.lives!==lives)tone(95,.45,'sawtooth')
  if(state.score!==score)tone(state.power>power?1047:state.left%2?610:765,.11)
  if(state.phase!==phase)updateBanner()
  if(state.phase!==phase||state.score!==score||power)hud()
  if(state.phase==='lost'||state.phase==='won')finish('completed')
}
let last=performance.now(),acc=0
function animate(now:number){
  acc+=Math.min(150,now-last)
  last=now
  while(acc>=1000/hz){
    if(stage==='live'&&!state.paused)tick()
    acc-=1000/hz
  }
  const time=stage==='menu'?now/1000:state.elapsed/hz
  view?.draw(state,time)
  requestAnimationFrame(animate)
}
choose(engine)
requestAnimationFrame(animate)
