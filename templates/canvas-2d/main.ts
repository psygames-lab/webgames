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

const canvas=document.createElement('canvas')
canvas.width=1200
canvas.height=400
document.getElementById('field')!.append(canvas)
const pen=canvas.getContext('2d')!
pen.scale(2,2)
function draw(s:Relay){
  pen.clearRect(0,0,600,200)
  for(let i=0;i<5;i++){
    const active=i===s.target
    pen.fillStyle=active?'#ffc64f':'#38365e'
    pen.shadowColor=pen.fillStyle
    pen.shadowBlur=active?35:0
    pen.beginPath()
    pen.arc(80+i*110,65,active?23:10,0,Math.PI*2)
    pen.fill()
  }
  pen.shadowBlur=0
  pen.fillStyle='#71ffdb'
  pen.beginPath()
  pen.roundRect(45+s.column*110,126,70,16,8)
  pen.fill()
}

start('relay-canvas-2d',initial,step,draw)
