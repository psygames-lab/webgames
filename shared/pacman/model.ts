// Pacman web rules are shared by all renderers and by input replay.
const layout = [
  '#####################',
  '#.........#.........#',
  '#.###.###.#.###.###.#',
  '#*..#...........#..*#',
  '###.#.#.#####.#.#.###',
  '#.....#...#...#.....#',
  '#.###.###.#.###.###.#',
  '#...#...........#...#',
  '#.#.#.##.###.##.#.#.#',
  '#.#....#.....#....#.#',
  '#.####.#.###.#.####.#',
  '#...#...........#...#',
  '###.#.###...###.#.###',
  '#*.......   .......*#',
  '#.###.###...###.###.#',
  '#.........#.........#',
  '#####################'
]
export const W = 21, H = 17
export const directions = ['right', 'down', 'left', 'up']
export const dx = [1, 0, -1, 0], dy = [0, 1, 0, -1]
export const boards = [layout, layout.map((line, y) => {
  if (y === 4) return '#.#.###.#.#.#.###.#.#'
  if (y === 8) return '###.#.###.#.###.#.###'
  if (y === 10) return '#.##.#.##. .##.#.##.#'
  return line
}), layout.map((line, y) => {
  if (y === 2) return '#.#.###.#####.###.#.#'
  if (y === 14) return '#.#.###.##.##.###.#.#'
  if (y === 6) return '#.###.#.#####.#.###.#'
  if (y === 10) return '#.##.#.##.#.##.#.##.#'
  if (y === 12) return '#.#.###.#...#.###.#.#'
  return line
})]
const maps = boards.map(b => b.join(''))
export const walls = (level: number) => maps[level - 1]
export const hz=60
const releaseTicks=[0,0,8*hz,16*hz]
const releasePickups=[0,0,30,60]
export const keys:Record<string,number>={
  ArrowRight:0,KeyD:0,ArrowDown:1,KeyS:1,ArrowLeft:2,KeyA:2,ArrowUp:3,KeyW:3,
  right:0,down:1,left:2,up:3
}
const order=[3,2,1,0] // Up, left, down, right wins ties.
const waves=[7,20,7,20,5,20,5]
const corners=[[W-3,-3],[2,-3],[W-1,H+1],[0,H+1]]
const next=(cell:number,d:number)=>cell+dx[d]+W*dy[d]
const opposite=(d:number)=>(d+2)%4
const row=(cell:number)=>Math.floor(cell/W)
const open=(s:State,cell:number,d:number)=>walls(s.level)[next(cell,d)]!=='#'
export const powerTicks=(level:number)=>(6-(level-1)*.5)*hz

// Positions are measured in tiles. "from" is the last junction reached, even mid-turn.
function actor(x:number,y:number,dir:number,wait=0) {
  const from=y*W+x
  return {x,y,from,to:from,dir,wait,returning:false}
}
type Actor=ReturnType<typeof actor>
const pads=[[5,3],[15,3],[10,7],[13,11]]
const spawn=()=>({
  pilot:actor(10,13,2),held:[] as string[],turn:-1,buffer:0,power:0,streak:0,
  drones:pads.map(([x,y],i)=>actor(x,y,[0,2,2,0][i],releaseTicks[i])),
  wave:0,waveTicks:waves[0]*hz,collected:0,age:0
})
export function initial(level=1) {
  const dots=walls(level).replace(/[^.*]/g,' ')
  return {...spawn(),level,dots,left:dots.replaceAll(' ','').length,score:0,lives:3,
    elapsed:0,paused:false,delay:0,rng:41,
    phase:'ready' as 'ready'|'run'|'crash'|'clear'|'lost'|'won'}
}
export type State=ReturnType<typeof initial>
export type Notice=(tag:string,data:Record<string,unknown>)=>void

function reverse(p:Actor) {
  p.dir=opposite(p.dir)
  const old=p.from
  p.from=p.to
  p.to=old
}

function reverseDrones(s:State) {
  for(const d of s.drones) {
    if(d.wait||d.returning)continue
    if(d.from!==d.to)reverse(d)
    else if(open(s,d.from,opposite(d.dir))){
      d.dir=opposite(d.dir)
      d.to=next(d.from,d.dir)
    }
  }
}

// The perpendicular offset shrinks as we enter the new lane, without a snap to center.
function advance(p:Actor,distance:number,choose:()=>number,arrive:()=>void) {
  while(distance>1e-8) {
    if(p.from===p.to){
      const dir=choose()
      if(dir<0)return
      p.dir=dir
      p.to=next(p.from,dir)
    }
    const x=p.to%W,y=row(p.to)
    const remaining=Math.abs(dx[p.dir] ? x-p.x : y-p.y)
    const moved=Math.min(distance,remaining)
    p.x+=Math.max(-moved,Math.min(moved,x-p.x))
    p.y+=Math.max(-moved,Math.min(moved,y-p.y))
    distance-=moved
    if(remaining-moved>1e-8)return
    p.x=x
    p.y=y
    p.from=p.to
    arrive()
  }
}

function movePilot(s:State,distance:number,eat:()=>void) {
  const p=s.pilot
  if(!s.held.length)return
  const wanted=s.turn>=0?s.turn:keys[s.held[0]]
  if(p.from!==p.to){
    if(wanted===opposite(p.dir))reverse(p)
    else if(wanted%2!==p.dir%2){
      const along=dx[p.dir]?(p.x-p.from%W)*dx[p.dir]:(p.y-row(p.from))*dy[p.dir]
      const aligned=dx[p.dir]?p.y===row(p.from):p.x===p.from%W
      const junction=along>=.58?p.to:along<=.42&&s.turn>=0?p.from:-1
      if(aligned&&junction>=0&&open(s,junction,wanted)){
        p.from=junction
        p.to=next(junction,wanted)
        p.dir=wanted
        s.turn=-1
        eat()
      }
    }
  }
  if(s.phase!=='run')return
  advance(p,distance,()=>{
    if(s.phase!=='run')return -1
    if(s.turn>=0&&open(s,p.from,s.turn)){
      const turn=s.turn
      s.turn=-1
      return turn
    }
    for(const key of s.held)if(open(s,p.from,keys[key]))return keys[key]
    return -1
  },eat)
}

// Return paths use the shortest corridor to each drone's own launch pad.
const homeRoutes=boards.map(board=>pads.map(([x,y])=>{
  const maze=board.join(''), queue=[y*W+x], back=new Map<number,number>()
  back.set(queue[0],-1)
  for(const cell of queue)for(const d of order){
    const adjacent=next(cell,d)
    if(maze[adjacent]==='#'||back.has(adjacent))continue
    back.set(adjacent,opposite(d))
    queue.push(adjacent)
  }
  return back
}))

export function target(s:State,i:number) {
  if(s.wave%2===0)return corners[i]
  const p=s.pilot,x=p.from%W,y=row(p.from)
  const vx=p.dir===3?-1:dx[p.dir],vy=dy[p.dir]
  if(i===1)return [x+4*vx,y+4*vy]
  if(i===2){
    const lead=s.drones[0].from
    return [2*(x+2*vx)-lead%W,2*(y+2*vy)-row(lead)]
  }
  const cell=s.drones[i].from
  if(i===3&&(x-cell%W)**2+(y-row(cell))**2<64)return corners[i]
  return [x,y]
}

function steer(s:State,d:Actor,i:number) {
  if(d.returning){
    const home=homeRoutes[s.level-1][i].get(d.from)!
    if(home!==-1)return home
    d.returning=false
    d.wait=hz
    return -1
  }
  const choices=order.filter(dir=>dir!==opposite(d.dir)&&open(s,d.from,dir))
  if(!choices.length)return opposite(d.dir)
  if(s.power){
    s.rng=s.rng*16807%2147483647
    return choices[s.rng%choices.length]
  }
  const [x,y]=target(s,i)
  const dist=(dir:number)=>(d.x+dx[dir]-x)**2+(d.y+dy[dir]-y)**2
  return choices.reduce((a,b)=>dist(b)<dist(a)?b:a)
}

function clearInput(s:State){
  s.held=[]
  s.turn=-1
  s.buffer=0
}

export function step(s:State,actions:string[],emit:Notice=()=>{}) {
  const event=(tag:string,extra={})=>emit(tag,{level:s.level,score:s.score,lives:s.lives,...extra})
  for(const action of actions){
    if(action==='pause'||action==='resume'){
      clearInput(s)
      s.paused=action==='pause'
      event(action)
      continue
    }
    const key=action.slice(1),dir=keys[key]
    if(s.paused||dir===undefined)continue
    s.held=s.held.filter(k=>k!==key)
    if(action[0]==='-'){
      if(!s.held.length)clearInput(s)
      continue
    }
    if(s.phase==='ready'){
      s.phase='run'
      event('round_start')
    }
    if(s.phase!=='run')continue
    s.held.unshift(key)
    s.turn=dir%2!==s.pilot.dir%2?dir:-1
    s.buffer=9 // 150 ms at 60 Hz
  }
  if(s.paused||s.phase==='lost'||s.phase==='won')return s
  s.elapsed++
  if(s.delay>0){
    if(--s.delay)return s
    if(s.phase==='clear'){
      if(s.level===boards.length){
        s.phase='won'
        event('game_won')
      }else Object.assign(s,initial(s.level+1),{score:s.score,lives:s.lives,elapsed:s.elapsed})
    }else if(!s.lives){
      s.phase='lost'
      event('game_over')
    }else Object.assign(s,spawn(),{phase:'ready'})
    return s
  }
  if(s.phase!=='run')return s
  s.age++
  if(s.power)s.power--
  else if(s.wave<waves.length&&--s.waveTicks===0){
    s.wave++
    s.waveTicks=(waves[s.wave]??0)*hz
    reverseDrones(s)
  }
  const p=s.pilot,speed=(8+.3*(s.level-1))/hz
  movePilot(s,speed,()=>{
    const cell=p.from,dot=s.dots[cell]
    if(dot===' ')return
    s.dots=s.dots.slice(0,cell)+' '+s.dots.slice(cell+1)
    s.left--
    s.collected++
    s.score+=dot==='*'?50:10
    if(dot==='*'){
      s.power=powerTicks(s.level)
      s.streak=0
      reverseDrones(s)
    }
    event(dot==='*'?'nova_pickup':'stardust',{cell,left:s.left})
    if(!s.left){
      s.phase='clear'
      s.delay=78
      s.score+=500
      event('level_clear')
    }
  })
  if(s.buffer>0 && --s.buffer===0)s.turn=-1
  if(s.phase!=='run')return s
  for(const [i,d] of s.drones.entries()){
    if(d.wait){
      if(d.wait===releaseTicks[i]-s.age+1&&s.collected>=releasePickups[i])d.wait=0
      else if(--d.wait)continue
    }
    advance(d,d.returning?16/hz:speed*(s.power ? .5 : .72),()=>steer(s,d,i),()=>{})
    if(d.wait||d.returning||(d.x-p.x)**2+(d.y-p.y)**2>.56)continue
    if(s.power){
      s.score+=200<<Math.min(s.streak++,3)
      d.returning=true
      event('drone_disabled',{drone:i,streak:s.streak})
    }else{
      s.lives--
      s.phase='crash'
      s.delay=hz
      clearInput(s)
      event('life_lost',{drone:i})
      break
    }
  }
  return s
}
