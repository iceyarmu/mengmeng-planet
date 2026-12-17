import * as T from 'three'
import {group,box,disc} from './art.js'

const red=0xf55446, blue=0x358dce, teal=0x11ac99, pink=0xff7b91
const cream=0xfff3c6, gold=0xffb32a, wood=0xb35a36, ink=0x38314a
const palette=[red,gold,teal,pink,blue]
const tau=2*Math.PI
const sphere=new T.SphereGeometry(1,14,10)
const materials=new Map()
function shape(parent,geometry,color,x,y,z){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
  const node=new T.Mesh(geometry,materials.get(color))
  node.position.set(x,y,z)
  node.castShadow=node.receiveShadow=true
  parent.add(node)
  return node
}
function puff(parent,color,x,y,z,w,h=w,d=w){
  const node=shape(parent,sphere,color,x,y,z)
  node.scale.set(w,h,d)
  return node
}
function ring(parent,color,x,y,z,r,width){
  return shape(parent,new T.TorusGeometry(r,width,8,64),color,x,y,z)
}
function cone(parent,color,x,y,z,r,h){
  return shape(parent,new T.ConeGeometry(r,h,16),color,x,y,z)
}
function button(parent,color,x,y,z,r){
  return disc(parent,color,x,y,z,r,.12).rotation.x=Math.PI/2
}
function garden(world){
  const lawn=disc(world,0x91d66e,0,-.25,0,29,.5)
  lawn.castShadow=false
  const sea=disc(world,0x64c6d9,0,-.98,0,85,1)
  sea.castShadow=false
  const path=0xffd797
  disc(world,path,0,.009,1,4.4,.03).castShadow=false
  for(let i=0;i<8;i++){
    const branch=group(world)
    branch.rotation.y=tau*i/8
    box(branch,path,0,.007,8,2.7,.024,15,0).castShadow=false
  }
  for(const r of [10.3,13.6,16.6,17.7]){
    ring(world,r<15?cream:ink,0,.07,0,r,.083).rotation.x=Math.PI/2
  }
  const road=shape(world,new T.RingGeometry(10.3,13.6,100),0x7888a4,0,.044,0)
  road.rotation.x=-Math.PI/2
  road.castShadow=false
  for(let i=0;i<108;i++){
    const a=tau*i/108
    const rail=group(world)
    rail.rotation.y=a
    box(rail,wood,0,.035,17.15,.32,.095,1.7,0).castShadow=false
    if(i%2===0)box(rail,cream,0,.065,12,.72,.025,.12,0).castShadow=false
  }
  const trees=[]
  for(let i=0;i<50;i++){
    const a=tau*i/50
    const x=Math.cos(a),z=Math.sin(a)
    const hill=0x67b88b
    puff(world,i%2?hill:0x90d99a,x*40,-1,z*40,6,5+3*Math.sin(i*8),6).castShadow=false
    if(i%3===0){
      for(let k=-1;k<=1;k++)puff(world,0xfff9ed,x*44+k*2,10+4*Math.cos(i*3),z*44,3,k===0?2:1,2).castShadow=false
    }
    const tx=x*(23+i%3),tz=z*(23+i%3)
    const s=.8+.38*Math.cos(i*4)
    trees.push([tx,tz,.58*s+.22])
    const tree=group(world,tx,0,tz)
    tree.scale.setScalar(s)
    disc(tree,wood,0,1,0,.28,2)
    puff(tree,i%2?0x33ac77:0x67c348,0,2.8,0,1.44,2.1,1.44)
    for(let j=0;j<3;j++)puff(tree,gold,Math.cos(j*2)*1.22,2.8+j*.29,Math.sin(j*2)*1.22,.19)
  }
  const flowerSpots=[]
  for(let i=0;i<80;i++){
    const a=i*2.4, r=i%3===0?14.8:5.7+i%5
    const x=r*Math.sin(a),z=r*Math.cos(a)
    if(Math.min(Math.abs(x),Math.abs(z),Math.abs(Math.abs(x)-Math.abs(z))*.7)<1.65)continue
    flowerSpots.push([x,z])
    const flowers=group(world,x,.09,z)
    for(let j=0;j<5;j++)puff(flowers,i%2?cream:pink,.14*Math.sin(j*tau/5),.08,.14*Math.cos(j*tau/5),.107).castShadow=false
    puff(flowers,gold,0,.135,0,.115).castShadow=false
  }
  return {trees,flowerSpots}
}

// Group repeated tree, flower and track pieces into shared GPU draws.
function batchScenery(root){
  const batches=new Map()
  root.updateMatrixWorld()
  root.traverse(mesh=>{
    if(!mesh.isMesh)return
    const geo=mesh.geometry
    const key=geo===sphere?'puff':JSON.stringify(geo.parameters)
    if(!key)return
    const id=geo.type+mesh.material.id+(mesh.castShadow?'c':'n')+key
    if(!batches.has(id))batches.set(id,[])
    batches.get(id).push(mesh)
  })
  for(const parts of batches.values()){
    if(parts.length<5)continue
    const first=parts[0]
    const batch=new T.InstancedMesh(first.geometry,first.material,parts.length)
    batch.castShadow=first.castShadow
    batch.receiveShadow=first.receiveShadow
    parts.forEach((part,i)=>{
      batch.setMatrixAt(i,part.matrixWorld)
      part.removeFromParent()
    })
    root.add(batch)
  }
}

function wheel(world){
  const stand=group(world,-8,0,-4)
  disc(stand,teal,0,.1,0,2.55,.2)
  for(const side of [-1,1]){
    box(stand,cream,side*1.07,2.86,-.55,.36,5.96,.46).rotation.z=side*.39
  }
  const spin=group(stand,0,5.65)
  const cabins=[]
  ring(spin,red,0,0,0,4.5,.17)
  ring(spin,gold,0,0,0,3.9,.085)
  for(let i=0;i<10;i++){
    const a=tau*i/10
    const spoke=group(spin)
    spoke.rotation.z=a
    box(spoke,cream,0,-2.25,0,.105,4.5,.12)
    const seat=group(spoke,0,-4.5,.78)
    const color=palette[i%5]
    box(seat,color,0,-.34,0,1.63,.7,1.25,.26)
    box(seat,cream,0,0,0,1.7,.14,1.31,.07)
    for(const side of [-1,1])disc(seat,cream,side*.66,.98,-.42,.047,2.18)
    box(seat,color,0,2.06,0,1.8,.23,1.36,.11)
    button(seat,gold,0,-.35,.64,.16)
    cabins.push(seat)
  }
  const wheelLights=[]
  for(let i=0;i<20;i++){
    const a=tau*i/20
    const bulbMat=new T.MeshStandardMaterial({color:0xfff4bd,emissive:palette[i%5],emissiveIntensity:.45})
    const bulb=new T.Mesh(sphere,bulbMat)
    bulb.position.set(Math.cos(a)*4.5,Math.sin(a)*4.5,.18)
    bulb.scale.setScalar(.13)
    spin.add(bulb)
    wheelLights.push(bulbMat)
  }
  let wheelSparkle=0
  button(spin,teal,0,0,.23,1.03)
  button(spin,cream,0,0,.33,.78)
  button(spin,gold,0,0,.43,.57)
  return {cabins,sparkle(){wheelSparkle=1.5},update(t){
    spin.rotation.z=t*.48
    cabins.forEach((seat,i)=>seat.rotation.z=-spin.rotation.z-tau*i/10)
    if(wheelSparkle>0)wheelSparkle=Math.max(0,wheelSparkle-.015)
    wheelLights.forEach((m,i)=>{
      m.emissiveIntensity=.35+wheelSparkle*(1.1+.7*Math.sin(t*14+i))+.25*Math.sin(t*3+i)
    })
  }}
}
function carousel(world){
  const base=group(world,7.4,0,-3.6)
  disc(base,red,0,.18,0,3.12,.36)
  disc(base,cream,0,.38,0,3,.1)
  disc(base,teal,0,2.3,0,.59,4.2)
  disc(base,gold,0,3.74,0,3.21,.26)
  for(let i=0;i<16;i++){
    const geo=new T.ConeGeometry(3.36,1.94,4,1,true,i*tau/16,tau/16)
    shape(base,geo,i%2?cream:red,0,4.79,0)
    puff(base,i%2?cream:red,3.06*Math.sin(i*tau/16),3.65,3.06*Math.cos(i*tau/16),.55,.35,.55)
  }
  puff(base,gold,0,5.82,0,.26)
  const spin=group(base)
  const ponies=[]
  for(let i=0;i<6;i++){
    const arm=group(spin)
    arm.rotation.y=tau*i/6
    disc(arm,gold,0,2,1.84,.052,3.4)
    const pony=group(arm,0,1,2.12)
    const color=palette[i%5]
    puff(pony,cream,0,0,0,.72,.36,.32)
    puff(pony,color,-.06,.23,0,.44,.18,.34)
    puff(pony,cream,.54,.42,0,.28,.51,.25).rotation.z=.39
    puff(pony,cream,.74,.69,0,.4,.28,.23)
    cone(pony,color,.56,1,0,.12,.31)
    for(const s of [-1,1]){
      puff(pony,ink,.75,.74,.21*s,.051)
      puff(pony,cream,s*.39,-.33,0,.13,.32,.12).rotation.z=s*.48
    }
    ponies.push(pony)
  }
  let carouselBoost=0,carouselAngle=0,lastCarouselT=0
  return {ponies,boost(){carouselBoost=1.5},update(t){
    const dt=lastCarouselT?Math.min(.05,Math.max(0,t-lastCarouselT)):0
    lastCarouselT=t
    if(carouselBoost>0)carouselBoost=Math.max(0,carouselBoost-dt*.45)
    carouselAngle+=dt*(.85+carouselBoost*1.15)
    spin.rotation.y=carouselAngle
    ponies.forEach((p,i)=>p.position.y=1.18+(.23+carouselBoost*.12)*Math.sin(t*(3+carouselBoost*2)+i))
  }}
}
function wheels(node){
  for(const side of [-1,1])for(const end of [-1,1]){
    disc(node,ink,side*.83,.39,end*.72,.384,.205).rotation.z=Math.PI/2
    disc(node,gold,side*.95,.39,end*.72,.18,.05).rotation.z=Math.PI/2
  }
}
function playground(world){
  const platforms=[]
  function block(x,z,w,d,h,color){
    box(world,color,x,h/2,z,w,h,d,.15)
    platforms.push({x,z,w,d,h})
  }
  for(const s of [-1,1]){
    block(s*2.3,-9,1.54,1.65,4.7,cream)
    disc(world,red,s*2.3,4.73,-9,1.03,.28)
    cone(world,blue,s*2.3,5.9,-9,1.18,2.3)
    puff(world,gold,s*2.3,7.07,-9,.16)
    box(world,teal,s*2.3,3.8,-8.16,.42,.83,.06)
  }
  block(0,-9,3.1,1.67,4.25,red)
  for(let i=-1;i<=1;i++)box(world,cream,i,4.45,-9,.51,.46,1.64)
  disc(world,cream,0,5.5,-9,.05,2.8)
  const castleFlag=box(world,gold,.59,6.55,-9,1.19,.66,.1)
  const stepBlocks=[]
  for(let i=1;i<=4;i++){
    const bx=(i%2-.5)*1.6,bz=-3.55-i,bh=.85*i
    const mesh=box(world,palette[i],bx,bh/2,bz,2,bh,1,.15)
    platforms.push({x:bx,z:bz,w:2,d:1,h:bh})
    stepBlocks.push({mesh,x:bx,z:bz,baseY:bh/2,h:bh,bounce:0,idx:i-1})
  }

  const slide=group(world,-7,0,2.4)
  block(-7,2.4,2,1.9,3.8,teal)
  const ramp=group(slide,0,2,3.45)
  ramp.rotation.x=Math.atan2(3.6,5.3)
  box(ramp,gold,0,-.09,0,1.86,.22,6.42)
  for(const side of [-1,1]){
    box(ramp,red,side*.96,.12,0,.17,.48,6.56)
    disc(slide,cream,side*.78,2,-1.14,.076,4.7)
  }
  for(let i=0;i<9;i++)box(slide,gold,0,.25+i*.43,-1.2,1.57,.11,.19)
  const mat=group(world,7,0,5)
  disc(mat,blue,0,.25,0,1.91,.5)
  ring(mat,pink,0,.5,0,1.78,.18).rotation.x=Math.PI/2
  for(let i=0;i<10;i++)puff(mat,cream,1.71*Math.cos(tau*i/10),.64,1.71*Math.sin(tau*i/10),.1)

  const balloon=group(world,-9,0,1)
  for(let i=0;i<10;i++){
    const a=i*tau/10
    puff(balloon,i%2?cream:red,.86*Math.sin(a),4.93,.86*Math.cos(a),.67,1.87,.67)
  }
  const flameMat=new T.MeshBasicMaterial({color:0xffad33,transparent:true,opacity:.95})
  const balloonFlame=new T.Mesh(new T.ConeGeometry(.38,.95,12),flameMat)
  balloonFlame.position.set(0,2.85,0)
  balloonFlame.visible=false
  balloon.add(balloonFlame)
  box(balloon,wood,0,.49,0,1.62,.89,1.53,.14)
  box(balloon,gold,0,.96,0,1.72,.18,1.63)
  for(const s of [-1,1])disc(balloon,cream,s*.71,2.3,0,.044,2.8)

  const lake=group(world,0,0,-21)
  disc(lake,0x49c6ef,0,.07,0,3.6,.099)
  const boat=group(lake,0,.2,0)
  puff(boat,gold,0,.14,0,1.1,.33,.62)
  puff(boat,cream,.74,.65,0,.47)
  puff(boat,red,1.14,.62,0,.28,.1,.29)
  for(const s of [-1,1])puff(boat,ink,.88,.77,.41*s,.073)
  return {platforms,balloon,balloonFlame,boat,lake,trampolineMat:mat,stepBlocks,castleFlag}
}
export function pawMarker(world,x,z){
  const badge=group(world,x,0,z)
  button(badge,gold,0,0,0,.47)
  button(badge,cream,0,0,.024,.39)
  puff(badge,red,0,-.105,.099,.17,.13,.044)
  for(const side of [-1,1]){
    puff(badge,red,side*.214,.056,.1,.066,.088,.04)
    puff(badge,red,side*.086,.174,.1,.063,.09,.04)
  }
  return badge
}
export function fairground(world){
  const {trees,flowerSpots}=garden(world)
  batchScenery(world)
  const ferris=wheel(world)
  const roundabout=carousel(world)
  const toys=playground(world)
  const transport=vehicles(world)
  let boatManual=false
  return {...toys,...transport,trees,flowerSpots,cabins:ferris.cabins,ponies:roundabout.ponies,
    sparkleWheel:ferris.sparkle,
    boostCarousel:roundabout.boost,
    setBoatManual(on){boatManual=!!on},
    update(t){
      ferris.update(t)
      roundabout.update(t)
      transport.update(t)
      toys.castleFlag.rotation.y=Math.sin(t*3.2)*.14
      if(!boatManual){
        toys.boat.position.set(2.25*Math.sin(t),.23+.09*Math.cos(4*t),2.25*Math.cos(t))
        toys.boat.rotation.y=t
      }else{
        toys.boat.position.y=.23+.08*Math.cos(5*t)
      }
    }
  }
}
function vehicles(world){
  const car=group(world,2.2,.06,11.6)
  box(car,red,0,.66,0,1.74,.57,2.56,.26)
  box(car,cream,0,1,-.94,1.62,.51,.43,.18)
  box(car,teal,0,.92,0,1.34,.22,1.47)
  for(const s of [-1,1])puff(car,cream,.46*s,.72,1.24,.19,.19,.09)
  wheels(car)
  const train=[]
  for(let i=0;i<5;i++){
    const wagon=group(world)
    train.push(wagon)
    const color=palette[i]
    box(wagon,color,0,.7,0,1.77,.5,2.65,.18)
    wheels(wagon)
    if(i===0){
      disc(wagon,teal,0,1.24,.51,.63,1.46).rotation.x=Math.PI/2
      disc(wagon,ink,0,1.97,.81,.26,.83)
      disc(wagon,red,0,2.37,.81,.34,.16)
      box(wagon,red,0,1.7,-.73,1.48,1.62,1)
      box(wagon,blue,0,1.98,-.73,1.54,.69,.69)
      box(wagon,gold,0,2.53,-.73,1.94,.27,1.42)
    }else{
      for(const s of [-1,1])box(wagon,color,0,1.12,s*1.13,1.68,.59,.23)
    }
  }
  return {car,train,update(t){
    train.forEach((wagon,i)=>{
      const a=t*.36-i*.17
      wagon.position.set(17.15*Math.sin(a),.16,17.15*Math.cos(a))
      wagon.rotation.y=Math.PI/2+a
    })
  }}
}

