import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {W,H,type State} from '../../shared/pacman/model.ts'
import {colors,eachWall,type View} from '../../shared/pacman/view.ts'

export function create(root:HTMLElement):View {
  const scene=new THREE.Scene()
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})
  renderer.setSize(W*60,H*60,false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=THREE.PCFSoftShadowMap
  root.append(renderer.domElement)
  const camera=new THREE.OrthographicCamera(-11,11,11*H/W,-11*H/W,.1,90)
  const sun=new THREE.DirectionalLight(0xffedde,2.7)
  sun.position.set(-6,14,-6)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16})
  sun.shadow.bias=-.0004
  scene.add(sun,new THREE.HemisphereLight(0xe2f5ff,0xc899ff,1.55))
  const rim=new THREE.DirectionalLight(0x9a70ff,2)
  rim.position.set(3,2,9)
  scene.add(rim)
  const material=(color:string)=>new THREE.MeshStandardMaterial({color,roughness:.38})
  const lit=(color:string)=>new THREE.MeshBasicMaterial({color})
  function mesh(parent:THREE.Object3D, geo:THREE.BufferGeometry, mat:THREE.Material, x:number,y:number,z:number) {
    const m=new THREE.Mesh(geo,mat)
    m.position.set(x,y,z)
    m.castShadow=true
    m.receiveShadow=true
    parent.add(m)
    return m
  }
  const sphere=new THREE.SphereGeometry(1,24,16)
  const base=mesh(scene,new RoundedBoxGeometry(W+.4,.75,H+.45,4,.35),material('#26224e'),0,-.4,0)
  base.castShadow=false
  mesh(scene,new RoundedBoxGeometry(W+.19,.085,H+.25,2,.04),lit('#9362ee'),0,-.29,0)
  const wallMat=material('#8069ef')
  const wall=new THREE.InstancedMesh(new RoundedBoxGeometry(.96,.79,.96,3,.12),wallMat,W*H)
  const dots=new THREE.InstancedMesh(new THREE.SphereGeometry(.112,12,10),lit('#ffed99'),W*H)
  wall.receiveShadow=wall.castShadow=dots.castShadow=true
  scene.add(wall,dots)
  const crystal=new THREE.OctahedronGeometry(.37)
  const stars=Array.from({length:4},()=>mesh(scene,crystal,material('#ffb119'),0,0,0))
  const bots=[...colors,'#36ffd4'].map((color,i)=>{
    const group=new THREE.Group()
    const shell=material(color)
    const glass=lit('#101326')
    mesh(group,sphere,shell,0,0,0).scale.set(.46,.44,.44)
    mesh(group,sphere,glass,0,.145,.248).scale.set(.405,.272,.25)
    for(const side of [-1,1]) {
      const horn=mesh(group,new THREE.ConeGeometry(.13,.48,10),shell,side*.29,.29,-.09)
      horn.rotation.z=-side*.41
      mesh(group,sphere,shell,side*.42,0,0).scale.set(.12,.17,.14)
      if(i===4)mesh(group,sphere,lit('#96ffec'),side*.14,.24,.465).scale.set(.04,.1,.04)
    }
    if(i<4)mesh(group,sphere,lit('#fffbe1'),0,.23,.47).scale.setScalar(.111)
    scene.add(group)
    return {group,shell,color}
  })
  const ring=mesh(scene,new THREE.TorusGeometry(.57,.026,8,48),lit('#6fffdc'),0,.1,0)
  ring.rotation.x=Math.PI/2
  const matrix=new THREE.Matrix4()
  let level=0, lastDots='', side=0, angle=0
  function draw(s:State,t:number){
    if(s.level!==level){
      level=s.level
      wallMat.color.set(['#8069ef','#21b3a6','#c95c89'][level-1])
      let n=0
      eachWall(level,(x,y)=>wall.setMatrixAt(n++,matrix.makeTranslation(x-10,.35,y-8)))
      wall.count=n
      wall.instanceMatrix.needsUpdate=true
    }
    if(lastDots!==s.dots){
      lastDots=s.dots
      let n=0,m=0
      for(let i=0;i<lastDots.length;i++){
        const x=i%W-10, z=Math.floor(i/W)-8
        if(lastDots[i]==='.')dots.setMatrixAt(n++,matrix.makeTranslation(x,.2,z))
        if(lastDots[i]==='*')stars[m++].position.set(x,.46,z)
      }
      dots.count=n
      dots.instanceMatrix.needsUpdate=true
      stars.forEach((star,i)=>star.visible=i<m)
    }
    stars.forEach(star=>{
      star.rotation.y=t*2
      star.position.y=.54+.08*Math.sin(t*4)
    })
    ;[...s.drones,s.pilot].forEach((actor,i)=>{
      const {group,shell,color}=bots[i]
      group.scale.setScalar(actor.wait ? .55 : actor.returning ? .65 : 1)
      shell.color.set(actor.wait?'#655984':s.power?(i===4?'#ffe270':'#827992'):color)
      group.position.set(actor.x-10,.58+.047*Math.sin(t*4+i),actor.y-8)
      group.rotation.x=-.39
      group.rotation.y=actor.dir===0?.45:actor.dir===2?-.45:0
      group.rotation.z=i===4&&s.phase==='crash'?t*8:0
    })
    ring.position.set(s.pilot.x-10,.08,s.pilot.y-8)
    angle+=(side-angle)*.1
    camera.position.set(angle*6,25,13+Math.abs(angle)*3)
    camera.zoom=1-Math.abs(angle)*.19
    camera.updateProjectionMatrix()
    camera.lookAt(0,.08,0)
    renderer.render(scene,camera)
  }
  return {draw,tilt(){side=side===1?-1:side+1},destroy(){
    scene.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();obj.material.dispose()}})
    sun.shadow.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }}
}
