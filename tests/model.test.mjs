import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Replay,StudyTools} from 'psyweb'
import {initial,step,boards,W,U,tile} from '../shared/nova/model.ts'

test('every collectible can be reached from the launch pad',()=>{
  for (const [i,board] of boards.entries()) {
    const map=board.join('')
    const {pilot,dots}=initial(i+1)
    const seen=new Set([tile(pilot.x,pilot.y)])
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
  const study=new StudyTools({game_name:'nova_dash',build_version:'nova_dash/1',metadata:{
    replay:{version:'draft-1',seed:0,state_schema:'nova_dash/1',input_map:'nova_dash/1',
      initial_state:initial(),step_usec:1e6/60}}})
  await study.apply({participant_label:'test',study_blocks:true})
  const run=await study.play()
  let tick=0
  const advance=(...actions)=>{
    step(s,actions,(name,data)=>study.observe(name,data))
    run.recordStep(++tick,actions,s)
  }
  advance('left')
  for(let i=1;i<8*U+1;i++)advance()
  advance('down')
  while(tick<9*U)advance()
  assert.equal(s.score,120)
  advance('pause')
  const frozen=structuredClone(s)
  advance()
  assert.deepEqual(s,frozen)
  advance('resume')
  assert.equal(s.pilot.y,13*U+1)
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
    step(s,s.phase==='ready'?['left']:[],tag=>events.push(tag))
  assert.equal(s.phase,'lost')
  assert.equal(s.lives,0)
  assert.equal(events.filter(t=>t==='life_lost').length,3)
  assert.equal(events.filter(t=>t==='nova_pickup').length,1)
  assert.equal(events.at(-1),'game_over')
})
