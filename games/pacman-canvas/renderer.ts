import {W,H,type State} from '../../shared/pacman/model.ts'
import {colors,eachWall,type View} from '../../shared/pacman/view.ts'

export function create(root:HTMLElement):View {
  const canvas=document.createElement('canvas')
  const unit=64
  canvas.width=W*unit
  canvas.height=H*unit
  root.append(canvas)
  const ctx=canvas.getContext('2d')!
  const backdrop=document.createElement('canvas')
  backdrop.width=canvas.width
  backdrop.height=canvas.height
  const bg=backdrop.getContext('2d')!
  let current=0
  function grid(level:number) {
    current=level
    bg.setTransform(unit,0,0,unit,unit/2,unit/2)
    bg.fillStyle='#080d22'
    bg.fillRect(-.5,-.5,W,H)
    const shape=new Path2D()
    eachWall(level,(x,y,_l,r,_u,d)=>{
      shape.moveTo(x,y)
      shape.lineTo(x+(r?1:.001),y)
      if(d){shape.moveTo(x,y);shape.lineTo(x,y+1)}
    })
    bg.lineCap='round'
    const hue=['#5185fc','#c282ff','#45dfbe'][level-1]
    bg.shadowColor=hue
    bg.shadowBlur=19
    for(const [w,c] of [[.62,'#12204e'],[.54,hue],[.435,'#14235b'],[.29,'#142047']] as const){
      bg.lineWidth=w
      bg.strokeStyle=c
      bg.stroke(shape)
      bg.shadowBlur=0
    }
    bg.fillStyle='#7191ff55'
    for(let x=0;x<W;x+=2)for(let y=0;y<H;y+=2)bg.fillRect(x-.043,y-.043,.086,.086)
  }
  function ellipse(x:number,y:number,a:number,b:number,c:string) {
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.ellipse(x,y,a,b,0,0,Math.PI*2)
    ctx.fill()
  }
  function capsule(x:number,y:number,w:number,h:number,c:string) {
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.roundRect(x,y,w,h,h/2)
    ctx.fill()
  }
  function star(x:number,y:number,r:number,c:string){
    ctx.fillStyle=c
    ctx.beginPath()
    for(let i=0;i<8;i++){
      const t=i*Math.PI/4, size=i%2?r*.42:r
      ctx.lineTo(x+size*Math.cos(t),y+size*Math.sin(t))
    }
    ctx.closePath()
    ctx.fill()
  }
  function helmet(color:string, pilot:boolean, dir:number, pulse:number) {
    ctx.shadowColor=color
    ctx.shadowBlur=20
    for(const side of [-1,1]){
      ctx.save()
      ctx.scale(side,1)
      ctx.rotate(.4)
      capsule(.06,-.6,.19,.46,color)
      capsule(.39,-.16,.16,.34,color)
      ctx.restore()
    }
    ellipse(0,0,.485,.45,color)
    ctx.shadowBlur=0
    ellipse(-.035,-.083,.405,.33,pilot?'#e0fff6':'#ffffff42')
    const look=dir===0?.07:dir===2?-.07:0
    ctx.translate(look,dir===3?-.055:.04)
    capsule(-.4,-.19,.8,.45,'#080925')
    if(pilot) {
      for(const i of [-1,1]) capsule(i*.155-.05,-.104,.1,.22,'#66ffe1')
    } else {
      ellipse(0,.022,.153,.153,color)
      ellipse(.015,-.01,.083,.083,'white')
    }
    if(pulse>0){
      ctx.strokeStyle=color
      ctx.lineWidth=.036
      ctx.beginPath()
      ctx.arc(0,0,.6+pulse*.07,0,Math.PI*2)
      ctx.stroke()
    }
  }
  const trail:[number,number][]=[]
  let lastAge=0
  function draw(s:State,t:number) {
    if(s.level!==current)grid(s.level)
    ctx.setTransform(1,0,0,1,0,0)
    ctx.drawImage(backdrop,0,0)
    ctx.setTransform(unit,0,0,unit,unit/2,unit/2)
    const blink=(Math.sin(t*5)+1)/2
    for(let i=0;i<s.dots.length;i++) {
      const x=i%W, y=Math.floor(i/W)
      if(s.dots[i]==='.') {
        ellipse(x,y,.156,.156,'#fbbf4633')
        ellipse(x,y,.093,.093,'#ffdf95')
      } else if(s.dots[i]==='*'){
        ctx.shadowColor='#fbad2f'
        ctx.shadowBlur=18
        star(x,y,.36+blink*.08,'#ffcb47')
        star(x,y,.24,'#fffad8')
        ctx.shadowBlur=0
      }
    }
    const p=s.pilot
    if(s.age!==lastAge){
      if(s.age!==lastAge+1)trail.length=0
      trail.unshift([p.x,p.y])
      if(trail.length>13)trail.pop()
      lastAge=s.age
    }
    trail.forEach(([x,y],i)=>ellipse(x,y,.22-i*.016,.22-i*.016,'#1effbb44'))
    for(const [i,d] of s.drones.entries()){
      ctx.save()
      ctx.globalAlpha=d.wait ? .32 : d.returning ? .62 : 1
      ctx.translate(d.x,d.y+.05*Math.sin(t*5+i))
      const size=d.returning ? .58 : .92
      ctx.scale(size,size)
      helmet(s.power ? '#717798':colors[i],false,d.dir,0)
      ctx.restore()
    }
    ctx.save()
    ctx.translate(p.x,p.y)
    if(s.phase==='crash')ctx.rotate(t*12)
    helmet(s.power?'#ffca3e':'#45f9c7',true,p.dir,s.power||s.phase==='ready'?blink:0)
    ctx.restore()
  }
  return {draw,destroy:()=>canvas.remove()}
}
