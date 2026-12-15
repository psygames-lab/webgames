import {W,H,walls,type State} from './model.ts'
export const colors = ['#ff526d','#c083ff','#ff9239','#46cbff']
export type Engine = 'canvas'|'phaser'|'three'
export interface View {
  draw(state:State, seconds:number):void
  destroy():void
  tilt?():void
}
export function eachWall(level:number, paint:(x:number,y:number,l:boolean,r:boolean,u:boolean,d:boolean)=>void) {
  const map=walls(level)
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const i=y*W+x
    if(map[i]==='#') paint(x,y,x>0&&map[i-1]==='#',x<W-1&&map[i+1]==='#',map[i-W]==='#',map[i+W]==='#')
  }
}
