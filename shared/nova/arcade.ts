import './style.css'
import {initial,step,directions,keys,powerTicks,type State} from './model.ts'
import type {Engine,View} from './view.ts'
import {btn,el,screen,icon} from './screen.ts'
import {recording,hz,openReplay,sessionReplay} from '../recording.ts'
import rules from './telemetry/markers.json'

export function launch(engine:Engine, world:string, create:(root:HTMLElement)=>View) {
  screen(world)
  const view=create(el('board'))
  const bestKey='nova-best-'+engine
  let stage:'menu'|'starting'|'live'|'ending'|'replay'='menu'
  let state=initial()
  let best=Number(localStorage.getItem(bestKey))
  let pending:string[]=[]
  let unmount:()=>void
  const dialog=el('settings') as HTMLDialogElement
  const help=el('instructions') as HTMLDialogElement
  const rec=recording<State>('nova_dash',initial,step,rules,reason=>{
    menu('Capture interrupted · '+reason+'. Review the session in Study Tools.')
  },2)
  rec.study.config.onWarning=(message:string)=>{el('indicator').textContent='⚠ '+message}
  rec.study.config.onReplay=(session:Parameters<typeof sessionReplay>[0])=>review(sessionReplay(session))
  rec.study.config.onRemove=updateReplay
  rec.study.config.metadata.edition=world
  rec.study.config.metadata.replay.seed=state.rng
  const totals=[1,2,3].map(level=>initial(level).left)
  const history=rec.mount(el('panel'),label=>{
    dialog.close()
    el('configured').textContent=label?[rec.study.settings?.participant_label,label].filter(Boolean).join(' · '):''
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
  function updateReplay(){
    btn('replay').disabled=!rec.study.history.some(s=>s.rows.some((row:{event_tag:string})=>row.event_tag==='frame_sample'))
  }
  btn('study').onclick=()=>{
    history()
    updateReplay()
    el('detail').textContent=''
    dialog.showModal()
  }
  function controls(){
    const playing=['live','starting','ending'].includes(stage)
    document.body.classList.toggle('playing',playing)
    const tools=document.querySelector('.utilities')!
    const home=playing?el('live'):document.querySelector('header')!
    if(tools.parentElement!==home)home.append(tools)
    for(const id of ['play','study'])btn(id).disabled=stage!=='menu'
    el('menu').hidden=stage!=='menu'
    el('review').hidden=stage!=='replay'
    el('live').hidden=!playing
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
    el('world').textContent='0'+state.level+' / '+world
    el('progress').textContent=state.power?'NOVA · '+(state.power/hz).toFixed(1)+'s':'0'+state.level+' · '+state.left+' left'
    document.querySelector('progress')!.value=state.power?state.power/powerTicks(state.level):1-state.left/totals[state.level-1]
  }
  function menu(message='',result=''){
    stage='menu'
    pointer=null
    pending=[]
    el('message').textContent=message
    if(!result)state=initial()
    controls()
    hud()
    banner(result,result?digits(state.score)+' points':'')
  }
  btn('angle').hidden=!view.tilt
  btn('angle').onclick=()=>view.tilt?.()
  function updateBanner(){
    if(state.paused)banner('Paused','Resume when ready')
    else if(state.phase==='ready')banner('','Hold a direction to launch')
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
    el('indicator').textContent=rec.study.session?.warning|| (rec.study.label?'● '+rec.study.label:'')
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
    resetPointer()
    stage='ending'
    controls()
    banner('Finishing…')
    if(state.score>best){
      best=state.score
      localStorage.setItem(bestKey,String(best))
    }
    try{
      const run=await rec.stop(reason)
      const result=state.phase==='lost'?'Game over':state.phase==='won'?'All clear!':'Run ended'
      if(stage!=='ending')return
      const message=!run?'':!run.manifest?.recording.complete?'Incomplete log · Check Study Tools.':
        run.storageError?'Local save failed · Export in Study Tools before leaving.':'Run saved · Export or replay in Study Tools.'
      menu(message,result)
    }catch(e){if(stage==='ending')menu('Interrupted · '+(e as Error).message)}
  }
  function pause(){
    if(stage!=='live')return
    resetPointer()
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
    if(keys[code]===undefined&&!['Space','Escape','F2','KeyP'].includes(code))return
    event.preventDefault()
    if(event.repeat)return
    if(stage==='live')rec.raw('keyboard:0',code,1)
    if(code==='F2'||(stage==='starting'&&code==='Escape'))finish()
    else if(keys[code]===undefined)pause()
    else if(!state.paused&&stage==='live')pending.push('+'+code)
  })
  window.addEventListener('keyup',({code})=>{
    if(stage!=='live')return
    if(keys[code]!==undefined||['Space','Escape','KeyP'].includes(code))rec.raw('keyboard:0',code,0)
    if(!state.paused&&keys[code]!==undefined)pending.push('-'+code)
  })
  let pointer:{id:number,x:number,y:number,dir:string}|null=null
  function resetPointer(){
    if(!pointer)return
    rec.raw('pointer:0','button0',0)
    if(pointer.dir)pending.push('-'+pointer.dir)
    pointer=null
  }
  const board=el('board')
  board.onpointerdown=e=>{
    if(stage!=='live'||state.paused||pointer)return
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dir:''}
    board.setPointerCapture(e.pointerId)
    rec.raw('pointer:0','button0',1)
  }
  board.onpointermove=e=>{
    if(!pointer||e.pointerId!==pointer.id)return
    const x=e.clientX-pointer.x,y=e.clientY-pointer.y
    if(Math.hypot(x,y)<10)return
    const dir=directions[Math.abs(x)>Math.abs(y)?(x>0?0:2):(y>0?1:3)]
    if(pointer.dir!==dir){
      pending.push('+'+dir)
      if(pointer.dir)pending.push('-'+pointer.dir)
      pointer.dir=dir
    }
    pointer.x=e.clientX
    pointer.y=e.clientY
  }
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
    if(pointer?.id===e.pointerId)resetPointer()
  }

  for(const key of document.querySelectorAll<HTMLButtonElement>('#pad button')){
    key.onpointerdown=e=>{
      if(stage!=='live'||state.paused)return
      e.preventDefault()
      key.setPointerCapture(e.pointerId)
      rec.raw('pointer:0',key.dataset.dir!,1)
      pending.push('+'+key.dataset.dir)
    }
    key.onlostpointercapture=()=>{
      if(stage!=='live')return
      rec.raw('pointer:0',key.dataset.dir!,0)
      if(!state.paused)pending.push('-'+key.dataset.dir)
    }
  }

  function review(replay:ReturnType<typeof sessionReplay>){
    if(!replay.frames.length)throw Error('No frames in this session.')
    dialog.close()
    stage='replay'
    controls()
    banner()
    el('message').textContent=''
    const legacy=replay.manifest.build_version==='nova_dash/1'
    unmount=rec.review(el('transport'),replay,s=>{
      state=legacy?structuredClone(s):s
      // Version 1 recorded positions in twelfths of a tile.
      if(legacy)for(const actor of [state.pilot,...state.drones]){
        actor.x/=12
        actor.y/=12
      }
      hud()
    })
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
    view.draw(state,time)
    requestAnimationFrame(animate)
  }
  menu()
  requestAnimationFrame(animate)
}
