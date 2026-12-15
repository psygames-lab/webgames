import Phaser from 'phaser'
import {W,H,type State,initial} from '../../shared/pacman/model.ts'
import {eachWall,colors,type View} from '../../shared/pacman/view.ts'

const pilot=[
  '..11......11..','..121....121..','..1221111221..','.122222222221.',
  '.122333322221.','11222222222211','12200000000221','12001000010021',
  '12001000010021','12001000010021','.110000000011.','..1112222111..',
  '...11....11...','...33....33...']
const drone=[
  '.11........11.','.121......121.','..1211111121..','..1222222221..',
  '.122233332221.','11222222222211','12000000000021','12000111100021',
  '12000133100021','11000111100011','.110000000011.','..1111111111..',
  '...11....11...','..11......11..']
const T=32
const pos=(v:number)=>Math.round(v*T)+T/2
const gem=['...11...','...11...','..1221..','11233211','11233211','..1221..','...11...','...11...']

export function create(root:HTMLElement):View {
  let state=initial(), time=0
  class Circuit extends Phaser.Scene {
    field!: Phaser.GameObjects.Graphics
    bots:Phaser.GameObjects.Image[]=[]
    shards:Phaser.GameObjects.Image[]=[]
    sparks!:Phaser.GameObjects.Particles.ParticleEmitter
    level=0
    left=0
    lives=3
    create(){
      this.field=this.add.graphics()
      this.textures.generate('gem',{data:gem,pixelWidth:4,palette:{...Phaser.Create.Palettes.ARNE16,0:'#17122e',1:'#ff861e',2:'#ffd046',3:'#fff4a3'}})
      this.textures.generate('pixel',{data:['11','11'],pixelWidth:2,palette:{...Phaser.Create.Palettes.ARNE16,1:'#ffe685'}})
      this.textures.generate('dust',{data:['.1.','121','.1.'],pixelWidth:2,palette:{...Phaser.Create.Palettes.ARNE16,1:'#ffbb71',2:'#fffdd3'}})
      ;[...colors,'#79779a','#50fdd3','#ffcf50'].forEach((color,i)=>{
        this.textures.generate('bot'+i,{data:i>4?pilot:drone,pixelWidth:2,
          palette:{...Phaser.Create.Palettes.ARNE16,0:'#170d21',1:color,2:i>4?'#afffda':color,3:'#fffbe3'}})
      })
      for(let i=0;i<W*H;i++){
        this.shards.push(this.add.image((i%W+.5)*T,(Math.floor(i/W)+.5)*T,'dust'))
      }
      for(let i=0;i<5;i++) this.bots.push(this.add.image(0,0,'bot'+i))
      this.sparks=this.add.particles(0,0,'pixel',{speed:{min:15,max:68},lifespan:320,
        scale:{start:1,end:0},gravityY:110,emitting:false})
    }
    build(){
      this.level=state.level
      this.field.clear()
      const g=this.field
      const scheme=[[0x4b2054,0x8a3563,0xf06b69,0xffaf72],[0x39226e,0x753b95,0xb672ff,0xf8adff],[0x274265,0x356889,0x31b4cb,0x83ffe1]][this.level-1]
      eachWall(this.level,(x,y,l,r,u,d)=>{
        const a=x*T+(l?0:5),b=y*T+(u?0:5)
        const w=T-(l?0:5)-(r?0:5),h=T-(u?0:5)-(d?0:5)
        g.fillStyle(scheme[0]).fillRect(a,b,w,h+4)
        g.fillStyle(scheme[1]).fillRect(a,b,w,h)
        if (!u){
          g.fillStyle(scheme[2]).fillRect(a,b,w,5)
          g.fillStyle(scheme[3]).fillRect(a,b,w,2)
        }
        if (!l)g.fillStyle(scheme[2]).fillRect(a,b,3,h)
        if (!r)g.fillStyle(scheme[0]).fillRect(a+w-3,b,3,h)
        g.fillStyle(scheme[0],.55).fillRect(x*T+10,y*T+13,12,5)
        g.fillStyle(scheme[3],.45).fillRect(x*T+10,y*T+18,12,2)
      })
      this.tweens.killTweensOf(this.shards)
      const stars=this.shards.filter((_,i)=>state.dots[i]==='*')
      this.shards.forEach((s,i)=>s.setTexture(state.dots[i]==='*'?'gem':'dust').setScale(1))
      if(stars.length)this.tweens.add({targets:stars,scale:.72,duration:480,yoyo:true,repeat:-1,ease:'Sine.inOut'})
      this.left=state.left
    }
    update(){
      if(this.level!==state.level)this.build()
      const x=pos(state.pilot.x),y=pos(state.pilot.y)
      if(this.left===state.left+1)this.sparks.explode(7,x,y)
      this.left=state.left
      if(state.lives<this.lives)this.cameras.main.shake(145,.005)
      this.lives=state.lives
      this.shards.forEach((dot,i)=>dot.visible=state.dots[i]!==' ')
      state.drones.forEach((d,i)=>this.bots[i].setAlpha(d.wait ? .32 : d.returning ? .62 : 1).setScale(d.returning ? .62 : 1)
        .setTexture('bot'+(state.power?4:i)).setPosition(pos(d.x),pos(d.y)+Math.round(Math.sin(time*5+i)*2)))
      this.bots[4].setTexture(state.power?'bot6':'bot5').setPosition(x,y)
        .setAngle(state.phase==='crash'?time*480:state.pilot.dir===2?-7:7)
    }
  }
  const game=new Phaser.Game({type:Phaser.AUTO,parent:root,width:T*W,height:T*H,
    backgroundColor:'#1b102b',pixelArt:true,scene:Circuit,banner:false,
    audio:{noAudio:true},input:{keyboard:false,mouse:false,touch:false}})
  return {draw(s,t){state=s;time=t},destroy(){game.destroy(true)}}
}
