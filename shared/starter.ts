import {recording,hz,sessionReplay,type Simulation} from './recording.ts'
import './starter.css'

const node=(id:string)=>document.getElementById(id)!
const button=(id:string)=>node(id) as HTMLButtonElement
export type Relay={column:number,target:number,hits:number,paused:boolean,started:boolean}

// The starter handles the browser lifecycle. Replace the example rules and renderer in main.ts.
export function start(game:string,initial:()=>Relay,step:Simulation<Relay>,draw:(s:Relay)=>void){
  const rec=recording(game,initial,step,[{id:'hit',match:{event_type:'gameplay',event_tag:'hit'},code:17}],
    reason=>menu('Interrupted · '+reason))
  const panel=node('settings') as HTMLDialogElement
  const history=rec.mount(node('panel'),label=>{
    panel.close()
    node('study').textContent='Study Tools'+(label?' · '+label:'')
  })
  let state=initial(), phase='menu', actions:string[]=[]
  let unmount:()=>void
  function menu(message:string){
    phase='menu'
    node('menu').hidden=false
    node('playback').hidden=node('controls').hidden=true
    node('status').textContent=message
    button('review').disabled=!rec.study.history.some(s=>s.rows.some((r:{event_tag:string})=>r.event_tag==='frame_sample'))
  }
  function show(s:Relay){
    draw(s)
    node('status').textContent=[phase==='review'?'Replay':rec.study.label||'Free play',s.hits+' / 5',s.paused?'Paused':''].filter(Boolean).join(' · ')
  }
  async function stop(){
    if(phase==='starting'){await rec.stop('cancelled');return}
    if(phase!=='live')return
    phase='closing'
    try {
      const run=await rec.stop(state.hits===5?'completed':'stopped')
      menu(state.hits+' / 5'+(run?' · Export in Study Tools → Sessions.':''))
    } catch(error){menu((error as Error).message)}
  }
  button('play').onclick=async()=>{
    phase='starting'
    node('menu').hidden=true
    node('controls').hidden=false
    node('status').textContent='Preparing…'
    state=initial()
    actions=[]
    button('pause').textContent='Pause'
    try{
      await rec.start()
      phase='live'
      show(state)
    } catch(error){menu((error as Error).message)}
  }
  function pause(){
    if(phase!=='live')return
    rec.advance(state,[...actions,state.paused?'resume':'pause'])
    actions=[]
    button('pause').textContent=state.paused?'Resume':'Pause'
    show(state)
    if(state.hits===5)stop()
  }
  button('pause').onclick=pause
  button('end').onclick=stop
  button('study').onclick=()=>{history();panel.showModal()}
  button('review').onclick=()=>{
    phase='review'
    node('menu').hidden=true
    node('playback').hidden=false
    const run=rec.study.history.find(s=>s.rows.some((row:{event_tag:string})=>row.event_tag==='frame_sample'))!
    unmount=rec.review(node('timeline'),sessionReplay(run),show)
  }
  button('back').onclick=()=>{unmount();draw(initial());menu('')}
  for(const id of ['left','right'])button(id).onclick=()=>{
    if(phase!=='live'||state.paused)return
    rec.raw('pointer:0','button0',1)
    actions.push(id)
    rec.raw('pointer:0','button0',0)
  }
  window.addEventListener('keydown',e=>{
    if(e.code==='F2'){stop();return}
    if(phase!=='live'||!['ArrowLeft','ArrowRight','Space'].includes(e.code))return
    e.preventDefault()
    if(e.repeat)return
    rec.raw('keyboard:0',e.code,1)
    if(e.code==='Space')pause()
    else if(!state.paused)actions.push(e.code==='ArrowLeft'?'left':'right')
  })
  window.addEventListener('keyup',e=>{
    if(phase==='live'&&['ArrowLeft','ArrowRight','Space'].includes(e.code))rec.raw('keyboard:0',e.code,0)
  })
  window.addEventListener('blur',()=>{if(!state.paused)pause()})
  let last=performance.now(),acc=0
  function frame(now:number){
    acc+=Math.min(150,now-last)
    last=now
    while(acc>=1000/hz){
      if(phase==='live'&&!state.paused){
        rec.advance(state,actions)
        if(actions.length)show(state)
        actions=[]
        if(state.hits===5)stop()
      }
      acc-=1000/hz
    }
    requestAnimationFrame(frame)
  }
  draw(state)
  menu('Move left or right to catch the gold signal five times.')
  requestAnimationFrame(frame)
}
