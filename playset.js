import {skyWorld} from './sky.js'
import * as T from 'three'
import {box,ball,disc,group} from './art.js'

const cream=0xfff1cc, coral=0xef554b, mint=0x56c8b5, gold=0xffbb31, blue=0x428ad2
function landscape(root,theme){
  const night=theme==='night'
  const town=theme==='town'
  const train=theme==='train'
  const water=night ? 0x474692 : 0x49bbdc
  box(root,train?0xecaa64:town?0x77c68b:water,0,-.28,0,70,.5,70)
  const glow=new T.MeshBasicMaterial({color:0xffefad})
  ball(root,glow,3,4,-8,1)
  for(let i=-6;i<=6;i++){
    const x=i*2.4
    if(night){
      for(let j=0;j<4;j++)ball(root,glow,x+Math.sin(j*7+i),3+j+Math.cos(i*5+j),-9,.055)
    }
    ball(root,night?0x38447b:0x7ac988,x,-1,-8,3,3+Math.sin(i),2.9)
    if(town){
      const h=1.8+Math.cos(i*4)*.65
      box(root,[coral,cream,gold,mint][(i+6)%4],x,h/2,-5,2,h,1.6)
      for(const dx of [-.5,.5])box(root,0x497aa3,x+dx,h-.58,-4.18,.47,.6,.07)
      box(root,0xb54938,x,h,-5,2.24,.24,1.87)
    }
  }
  if(town){
    box(root,0x5b6880,0,0,0,23,.08,3.2)
    for(let i=-10;i<=10;i++)box(root,cream,i,.05,0,.53,.02,.1)
    for(const z of [-1.5,1.5])box(root,cream,0,.05,z,23,.02,.065)
  }
  if(train){
    for(let i=-3;i<=3;i++){
      const x=i*2.55
      box(root,0x754027,x,.62,-4.7,2.5,.25,1.44)
      for(const dx of [-.76,.76])disc(root,0x403849,x+dx,.4,-4,.36,.25).rotation.x=Math.PI/2
      box(root,[mint,coral,blue,gold][(i+3)%4],x,1.4,-4.7,2.13,1.36,1.36)
      if(i===0)disc(root,0x454056,x,2.42,-4.7,.32,.96)
      else for(const dx of [-.47,.47])box(root,cream,x+dx,1.56,-4,.59,.58,.1)
    }
  }
  if(night||theme==='castle'){
    for(let i=-2;i<=2;i++){
      const h=i===0?4.7:2.7+Math.abs(i)*.6
      const x=i*1.68
      box(root,night?0x8673bb:cream,x,h/2,-5,1.66,h,1.6)
      box(root,glow,x,h-.86,-4.18,.49,.97,.07,.16)
      if(i%2===0){
        const roof=new T.Mesh(new T.ConeGeometry(1.4,1.8,8),new T.MeshStandardMaterial({color:night?0xeb6991:coral}))
        roof.position.set(x,h+.88,-5)
        root.add(roof)
        disc(root,gold,x,h+2,-5,.035,.88)
        box(root,gold,x+.32,h+2.22,-5,.68,.38,.06)
      }
    }
    for(let i=0;i<50;i++)ball(root,night?0x9075ce:0x95e7fa,9*Math.sin(i*2),-.02,6*Math.cos(i*17),.28,.046,.064)
  }
}

function vehicle(root,sky){
  const node=group(root)
  if(!sky){
    disc(node,0x253346,0,-.25,0,.94,.37)
    disc(node,cream,0,-.1,0,.96,.22)
    disc(node,mint,0,.01,0,.66,.03)
    for(const side of [-1,1]){
      ball(node,0x81ffed,.22*side,-.28,.92,.065,.08,.04)
      box(node,0x374957,side*.8,-.48,.69,.51,.04,.085).rotation.y=side*-.67
    }
  }else{
    sky.platform(node)
  }
  return node
}

export function playset(scene,level){
  const root=group(scene)
  const sky=level.theme==="sky" ? skyWorld(root) : null
  if(!sky)landscape(root,level.theme)
  const surfaces=[]
  const top={town:gold,castle:0x9cd260,night:0x9491de,train:0xe69b4a}
  for(const [x,z,w,d,h=1] of level.islands){
    surfaces.push({x,z,w,d,h})
    if(sky)continue
    box(root,level.theme==='night'?0x493977:0xb46946,x,h/2-.12,z,w-.12,h,d-.12,.18)
    box(root,top[level.theme],x,h-.13,z,w,.26,d,.12)
    for(let i=1;i<w;i++)ball(root,cream,x-w/2+i,h-.43,z+d/2-.05,.066)
  }
  const rides=(level.rides??[]).map(spec=>{
    const ride={...spec,node:vehicle(root,sky),h:1.22,w:1.86,d:1.76}
    surfaces.push(ride)
    return ride
  })
  let crate,bridge,button
  if(level.crate){
    const node=group(root)
    crate={node,x:level.crate[0],z:0,w:1.58,d:1.6,h:2.25}
    surfaces.push(crate)
    box(node,0xb46435,0,1.62,0,1.56,1.24,1.56,.07)
    for(const side of [-1,1]){
      box(node,0xffc56c,0,1.62,.79,1.64,.17,.06).rotation.z=side*.63
      box(node,gold,0,1.62+side*.53,0,1.62,.17,1.63)
    }
    for(const z of [-.88,.88])box(root,cream,(crate.x+level.crate[1])/2,1.01,z,level.crate[1]-crate.x+1.6,.025,.06)
    if(level.bridge){
      const [left,right]=level.bridge
      const planks=group(root)
      bridge={node:planks,x:(left+right)/2,w:right-left,z:0,d:1.6,h:1}
      surfaces.push(bridge)
      for(let i=0;i<10;i++)box(planks,i%2?gold:0xf68942,left+bridge.w*(i+.5)/10,.91,0,bridge.w/10-.015,.18,1.6)
      button=disc(root,coral,level.crate[1],1.05,0,1,.12)
    }
  }
  function reset(){
    if(crate){
      crate.x=crate.node.position.x=level.crate[0]
      if(bridge){
        bridge.enabled=bridge.node.visible=false
        button.visible=true
      }
    }
  }
  function move(time,pos,dx){
    sky?.animate(time)
    for(const [i,ride] of rides.entries()){
      const spec=level.rides[i]
      const axis=ride.robot?'x':'z'
      const aboard=pos.y===ride.h && covers(ride,pos.x,pos.z)
      const t=(1-Math.cos(time*2*Math.PI/ride.period))/2
      const value=T.MathUtils.lerp(spec[axis],spec.to,t)
      if(aboard)pos[axis]+=value-ride[axis]
      ride[axis]=value
      ride.node.position.set(ride.x,ride.h,ride.z)
    }
    if(crate && dx>0 && pos.y===1 && Math.abs(pos.z)<.91 && pos.x<crate.x && crate.x-pos.x<=.94+dx){
      crate.x=crate.node.position.x=Math.min(level.crate[1],crate.x+dx*.58)
      if(bridge && crate.x===level.crate[1] && !bridge.enabled){
        bridge.node.visible=bridge.enabled=true
        button.visible=false
        return true
      }
    }
    return false
  }
  return {root,surfaces,rides,bridge,move,reset}
}

export function covers(p,x,z){
  if(p.enabled===false)return false
  if(p.robot)return Math.hypot(x-p.x,z-p.z)<1.12
  return Math.abs(x-p.x)<p.w/2+.14 && Math.abs(z-p.z)<p.d/2+.14
}
