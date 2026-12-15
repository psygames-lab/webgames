import Phaser from 'phaser'
import {start, type Relay} from '../../shared/starter.ts'

function initial():Relay {
  return {column:2,target:3,hits:0,paused:false,started:false}
}
function step(s:Relay,actions:string[],emit=(tag:string,data:Record<string,unknown>)=>{}){
  for(const action of actions){
    if(action==='pause'||action==='resume'){
      s.paused=action==='pause'
      emit(action,{})
      continue
    }
    if(!s.started){
      s.started=true
      emit('round_start',{})
    }
    s.column=Math.max(0,Math.min(4,s.column+(action==='left'?-1:1)))
    if(s.column===s.target){
      emit('hit',{column:s.column,hits:++s.hits})
      s.target=(s.target+2)%5
      if(s.hits===5)break
    }
  }
  return s
}

let current=initial()
class Signals extends Phaser.Scene {
  create(){
    const pads=Array.from({length:5},(_,i)=>this.add.star(80+i*110,65,5,12,26,0xffcd62))
    const runner=this.add.rectangle(300,137,70,16,0x71ffdb)
    this.tweens.add({targets:pads,angle:360,duration:4200,repeat:-1})
    this.events.on('update',()=>{
      pads.forEach((pad,i)=>pad.setScale(i===current.target?1:.45).setAlpha(i===current.target?1:.3))
      runner.x=80+110*current.column
    })
  }
}
new Phaser.Game({type:Phaser.AUTO,parent:'field',scene:Signals,width:600,height:200,
  backgroundColor:'#100f2c',input:{keyboard:false},audio:{noAudio:true},banner:false})
function draw(s:Relay){current=s}

start('relay-phaser',initial,step,draw)
