import {StudyTools, Replay, mountReplay, mountStudyTools} from 'psyweb'

export const hz = 60
type EventSink = (tag:string, data:Record<string,unknown>)=>void
export type Simulation<S> = (state:S, actions:string[], emit?:EventSink)=>S
type Catalog = {id:string, code:number, match:Record<string,string>}

// The engine has no role in simulation or replay. Each game supplies its own state and update.
export function recording<S extends object>(game:string, initial:()=>S, step:Simulation<S>,
  rules:Catalog[], interrupt:(reason:string)=>void, revision=1) {
  const build = game+'/'+revision
  const study = new StudyTools({
    game_name:game, study_id:game, build_version:build, onInterrupt:interrupt,
    marker_config: {game_name:game,catalog_id:game+'.default',catalog_version:'1.0.0',
      rules:[...StudyTools.commonRules(),...rules]},
    metadata:{replay:{version:'draft-1',seed:0,initial_state:initial(),step_usec:1e6/hz,
      input_map:build,state_schema:build}}
  })
  let tick=0
  return {
    study,
    mount(root:HTMLElement, done:(label:string)=>void){return mountStudyTools(root,study,done)},
    async start(){
      tick=0
      const session=await study.play()
      session?.log('frame','frame_sample',{...initial(),tick})
    },
    raw(device:string,key:string,value:number){study.session?.recordInput(device,key,value)},
    advance(s:S,actions:string[]){
      const state=step(s,actions,(tag,data)=>study.observe(tag,data))
      study.session?.recordStep(++tick,actions,state)
      return state
    },
    async stop(reason:string){return study.stop(reason)},
    review(root:HTMLElement, replay:Replay, apply:(s:S)=>void){
      const render=()=>apply(replay.state ?? initial())
      replay.addEventListener('change',render)
      replay.seekRow(replay.frames[0])
      const unmount=mountReplay(root,replay)
      const verify=document.createElement('button')
      verify.textContent='Simulate inputs'
      const report=document.createElement('output')
      verify.onclick=()=>{
        replay.pause()
        if(replay.simulated){
          replay.useRecorded()
          verify.textContent='Simulate inputs'
          report.textContent='Recorded states'
          return
        }
        let isolated:S
        try {
          replay.simulate((profile: {initial_state:S,state_schema:string,input_map:string},version:string)=>{
            const sourceBuild = replay.manifest.game_name+'/'+revision
            if(version!==sourceBuild || profile.state_schema!==sourceBuild || profile.input_map!==sourceBuild) return null
            isolated=profile.initial_state
            return isolated
          },(actions:string[])=>isolated=step(isolated,actions))
          verify.textContent='Use recorded states'
          report.textContent='Verified · '+(replay.frames.length-1)+' steps'
        } catch(error) {report.textContent=(error as Error).message}
      }
      root.append(verify,report)
      return ()=>{replay.removeEventListener("change",render);unmount();root.replaceChildren()}
    }
  }
}

export function sessionReplay(session: {manifest:object,rows:object[]}) {
  return new Replay(session.manifest,session.rows)
}

export async function openReplay(files:File[],games:string[]){
  const manifest=files.find(f=>f.name.endsWith('.json'))
  const log=files.find(f=>f.name.endsWith('.jsonl'))
  if(!manifest||!log) throw Error('Choose the session manifest and raw events together.')
  const data=JSON.parse(await manifest.text())
  if (!games.includes(data.game_name) || log.name!==data.session_id+'_raw_events.jsonl') throw Error('Choose a matching session and event log for this game.')
  return Replay.fromJSONL(data,await log.text())
}
