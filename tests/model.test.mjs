import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Replay,StudyTools} from 'psyweb'
import {initial,step,boards,W,H,hz,target} from '../shared/pacman/model.ts'

test('every collectible can be reached from the launch pad',()=>{
  for (const [i,board] of boards.entries()) {
    const map=board.join('')
    const {pilot,dots}=initial(i+1)
    const seen=new Set([pilot.from])
    for(const cell of seen) {
      for(const offset of [1,-1,W,-W]) {
        const next=cell+offset
        if(map[next]==='.' || map[next]==='*' || map[next]===' ')seen.add(next)
      }
    }
    for(const [cell,dot] of [...dots].entries())if(dot!==' ')assert.ok(seen.has(cell))
  }
})

test('a queued turn at the star preserves the pause boundary in input replay',async()=>{
  const s=initial()
  const study=new StudyTools({game_name:'pacman-canvas',build_version:'pacman-canvas/2',metadata:{
    replay:{version:'draft-1',seed:s.rng,state_schema:'pacman-canvas/2',input_map:'pacman-canvas/2',
      initial_state:initial(),step_usec:1e6/60}}})
  await study.apply({participant_label:'test',study_blocks:true})
  const run=await study.play()
  let tick=0
  const advance=(...actions)=>{
    step(s,actions,(name,data)=>study.observe(name,data))
    run.recordStep(++tick,actions,s)
  }
  advance('+ArrowLeft')
  while(tick<62)advance()
  advance('+ArrowDown')
  while(tick<69)advance()
  assert.equal(s.score,120)
  advance('pause')
  const frozen=structuredClone(s)
  advance()
  assert.deepEqual(s,frozen)
  advance('resume')
  assert.equal(s.pilot.y,frozen.pilot.y)
  advance('+KeyS')
  assert.ok(s.pilot.y>frozen.pilot.y)
  await study.stop()
  const player=new Replay(run.manifest,run.rows)
  let copy
  player.simulate(p=>copy=p.initial_state,actions=>step(copy,actions))
  assert.deepEqual(copy,s)
  assert.deepEqual(run.rows.filter(row=>row.event_type==='block').map(row=>row.event_tag),
    ['block_start','block_end','break_start','break_end','block_start','block_end'])
})

test('a collision costs one life, preserves collected dust and eventually ends the run',()=>{
  const s=initial()
  const events=[]
  for(let i=0;i<3000 && s.phase!=='lost';i++)
    step(s,s.phase==='ready'?['+ArrowLeft']:[],tag=>events.push(tag))
  assert.equal(s.phase,'lost')
  assert.equal(s.lives,0)
  assert.equal(events.filter(t=>t==='life_lost').length,3)
  assert.equal(events.filter(t=>t==='nova_pickup').length,1)
  assert.equal(events.at(-1),'game_over')
})

test('movement stops between tiles on release, reverses immediately and respects physical key order',()=>{
  const s=initial()
  step(s,['+KeyA'])
  assert.ok(Math.abs(s.pilot.x-(10-8/hz))<1e-8)
  const stopped={...s.pilot}
  step(s,['-KeyA'])
  for(let i=0;i<30;i++)step(s,[])
  assert.deepEqual(s.pilot,stopped)
  step(s,['+ArrowLeft','+KeyA','-ArrowLeft'])
  assert.ok(s.pilot.x<stopped.x)
  step(s,['+KeyD'])
  assert.ok(Math.abs(s.pilot.x-stopped.x)<1e-8)
  step(s,['-KeyD','-KeyA'])
  assert.deepEqual(s.held,[])
})

test('early and late turns keep the pilot on the lane and do not skip the junction',()=>{
  for(const tick of [5,9]){
    const s=initial()
    for(let i=0;i<tick;i++)step(s,i?[]:['+KeyA'])
    const before={...s.pilot}
    step(s,['+KeyW'])
    assert.ok(s.pilot.y<13)
    assert.ok(Math.abs(s.pilot.x-before.x)<=8/hz+1e-8)
    for(let i=0;i<4;i++)step(s,[])
    assert.equal(s.pilot.x,9)
  }
})

test('a short turn tap is buffered while moving, but releasing all keys clears it',()=>{
  const s=initial()
  step(s,['+ArrowLeft'])
  // The exit below column 5 is still one tile ahead when the tap is released.
  for(let i=0;i<29;i++)step(s,[])
  step(s,['+ArrowDown','-ArrowDown'])
  for(let i=0;i<7;i++)step(s,[])
  assert.equal(s.pilot.dir,1)
  step(s,['-ArrowLeft'])
  assert.equal(s.turn,-1)
  assert.equal(s.buffer,0)
})

test('drones share a scatter clock, then pursue four distinct targets',()=>{
  const s=initial()
  for(let i=0;i<7*hz-1;i++)step(s,i===0?['+KeyA']:i===1?['-KeyA']:[])
  assert.equal(s.wave,0)
  assert.equal(s.drones[2].wait,hz+1)
  step(s,[])
  assert.equal(s.wave,1)
  s.pilot.from=10+13*W
  s.pilot.dir=3
  s.drones[0].from=5+3*W
  s.drones[3].from=13+11*W
  assert.deepEqual([0,1,2,3].map(i=>target(s,i)),[[10,13],[6,9],[11,19],[0,H+1]])
  s.drones[3].from=1+W
  assert.deepEqual(target(s,3),[10,13])
})

test('a nova pickup suspends patrol time and produces replayable evasive turns',()=>{
  const s=initial()
  for(let i=0;i<68;i++)step(s,i===0?['+KeyA']:[])
  assert.equal(s.power,6*hz)
  const wave=s.waveTicks
  const copy=structuredClone(s)
  for(let i=0;i<hz*5;i++){
    const actions=i===0?['-KeyA']:[]
    step(s,actions)
    step(copy,actions)
  }
  assert.deepEqual(copy,s)
  assert.equal(s.waveTicks,wave)
})
