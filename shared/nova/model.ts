// Positions are integer twelfths of a cell. Only the fixed-step simulation changes them.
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
export const W = 21, H = 17, U = 12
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
export const tile = (x:number, y:number) => Math.round(y/U)*W + Math.round(x/U)
const atCenter = (p:Actor) => !(p.x % U || p.y % U)
const next = (cell:number,d:number) => cell + dx[d] + W*dy[d]
function actor(x:number, y:number, dir:number) {
  return {x:x*U,y:y*U,dir,wait:0}
}
type Actor = ReturnType<typeof actor>
const spawn = () => ({
  pilot: actor(10,13,-1), turn:-1, power:0, streak:0,
  drones:[actor(5,3,0),actor(15,3,2),actor(10,7,2),actor(13,11,0)]
})
export function initial(level = 1) {
  const dots = walls(level).replace(/[^.*]/g,' ')
  return {...spawn(),level, dots, left:dots.trim().replaceAll(' ','').length, score:0, lives:3,
    elapsed:0, age:0, paused:false, delay:0,
    phase:'ready' as 'ready'|'run'|'crash'|'clear'|'lost'|'won'}
}
export type State = ReturnType<typeof initial>
export type Notice = (tag:string, data:Record<string,unknown>)=>void

function move(p:Actor) {
  p.x += dx[p.dir]
  p.y += dy[p.dir]
}

function steer(s:State, p:Actor, i:number) {
  const cell = tile(p.x,p.y), map = walls(s.level)
  let choices = [0,1,2,3].filter(d=>map[next(cell,d)] !== '#')
  if (choices.length > 1) choices = choices.filter(d=>d !== (p.dir+2)%4)
  if (choices.length === 1) return choices[0]
  // Distinct pursuit, ambush, patrol and interception targets.
  let x = s.pilot.x/U, y = s.pilot.y/U
  const ahead = i === 1 ? 4 : i === 3 ? 2 : 0
  x += (dx[s.pilot.dir] || 0)*ahead
  y += (dy[s.pilot.dir] || 0)*ahead
  if ((Math.floor(s.age/240)+i)%4 === 0 || (i===2 && Math.hypot(x-p.x/U,y-p.y/U)<5)) {
    x = i%2 ? 19 : 1
    y = i<2 ? 1 : 15
  }
  const distance = (d:number) => (p.x/U+dx[d]-x)**2 + (p.y/U+dy[d]-y)**2
  return choices.sort((a,b)=>(distance(a)-distance(b)) * (s.power ? -1 : 1))[0]
}

export function step(s:State, actions:string[], emit:Notice = ()=>{}) {
  const event = (tag:string, extra = {}) => emit(tag, {level:s.level,score:s.score,lives:s.lives,...extra})
  for (const action of actions) {
    if (action==='pause' || action==='resume') {
      s.paused = action==='pause'
      event(action)
    } else if (!s.paused && directions.includes(action)) s.turn=directions.indexOf(action)
  }
  if (s.paused || s.phase==='lost' || s.phase==='won') return s
  s.elapsed++
  if (s.delay>0) {
    if (--s.delay) return s
    if (s.phase==='clear') {
      if (s.level === boards.length) {
        s.phase='won'
        event('game_won')
        return s
      }
      Object.assign(s, initial(s.level+1), {score:s.score,lives:s.lives,elapsed:s.elapsed})
    } else {
      if (!s.lives) {
        s.phase='lost'
        event('game_over')
        return s
      }
      Object.assign(s, spawn(), {age:0, phase:'ready'})
    }
  }
  const p=s.pilot, map=walls(s.level)
  if (s.phase==='ready') {
    if (s.turn<0 || map[next(tile(p.x,p.y),s.turn)]==='#') return s
    s.phase='run'
    event('round_start')
  }
  s.age++
  if (s.power) s.power--
  if (atCenter(p)) {
    const cell=tile(p.x,p.y)
    if (s.turn>=0 && map[next(cell,s.turn)]!=='#') {
      p.dir=s.turn
      s.turn=-1
    }
    if (map[next(cell,p.dir)]==='#') p.dir=-1
  } else if (s.turn===(p.dir+2)%4) {
    p.dir=s.turn
    s.turn=-1
  }
  if (p.dir>=0) move(p)
  if (atCenter(p)) {
    const cell=tile(p.x,p.y), dot=s.dots[cell]
    if (dot!==' ') {
      s.dots=s.dots.slice(0,cell)+' '+s.dots.slice(cell+1)
      s.left--
      s.score+=dot==='*'?50:10
      if (dot==='*') {s.power=390; s.streak=0}
      event(dot==='*'?'nova_pickup':'stardust',{cell,left:s.left})
      if (!s.left) {
        s.phase='clear'
        s.delay=75
        s.score+=500
        event('level_clear')
        return s
      }
    }
  }
  for (const [i,drone] of s.drones.entries()) {
    if (drone.wait) {drone.wait--; continue}
    if (s.age % (s.power ? 2 : 3+s.level)) {
      if (atCenter(drone)) drone.dir=steer(s,drone,i)
      move(drone)
    }
    if (s.age<75 || Math.hypot(drone.x-p.x,drone.y-p.y)>U*0.69) continue
    if (s.power) {
      s.score+=100 * ++s.streak
      Object.assign(drone,spawn().drones[i],{wait:180})
      event('drone_disabled',{drone:i,streak:s.streak})
    } else {
      s.lives--
      s.phase='crash'
      s.delay=65
      event('life_lost',{drone:i})
      break
    }
  }
  return s
}
