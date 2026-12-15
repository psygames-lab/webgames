import * as THREE from 'three'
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

const scene=new THREE.Scene()
const camera=new THREE.OrthographicCamera(-6,6,2,-2,.1,50)
camera.position.set(0,5,9)
camera.lookAt(0,0,0)
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})
renderer.setSize(1200,400,false)
document.getElementById('field')!.append(renderer.domElement)
const sun=new THREE.DirectionalLight(0xffffff,3)
sun.position.set(2,5,3)
scene.add(sun,new THREE.AmbientLight(0xffffff,1.3))
const pads=Array.from({length:5},(_,i)=>{
  const pad=new THREE.Mesh(new THREE.OctahedronGeometry(.64),new THREE.MeshStandardMaterial({color:0xffc741}))
  pad.position.set((i-2)*2.2,.43,-.7)
  scene.add(pad)
  return pad
})
const runner=new THREE.Mesh(new THREE.BoxGeometry(1.4,.25,.7),new THREE.MeshStandardMaterial({color:0x71ffdb}))
runner.position.z=1.4
scene.add(runner)
function draw(s:Relay){
  pads.forEach((pad,i)=>{pad.scale.setScalar(i===s.target?1:.38);pad.material.color.setHex(i===s.target?0xffc741:0x434477)})
  runner.position.x=(s.column-2)*2.2
}
renderer.setAnimationLoop(time=>{
  pads.forEach(pad=>pad.rotation.y=time*.0018)
  renderer.render(scene,camera)
})

start('relay-three',initial,step,draw)
