import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import plushUrl from './plush.jpg'

const sphere = new T.SphereGeometry(1,32,20)
const unitBox = new T.BoxGeometry(1,1,1)
const unitCyl16 = new T.CylinderGeometry(1,1,1,16)
const materials = new Map()
export function group(parent,x=0,y=0,z=0){
  const node = new T.Group()
  node.position.set(x,y,z)
  parent.add(node)
  return node
}
function mesh(parent,geometry,color,x,y,z){
  if(!color.isMaterial && !materials.has(color)){
    materials.set(color,new T.MeshStandardMaterial({color}))
  }
  const node = new T.Mesh(geometry,color.isMaterial ? color : materials.get(color))
  node.position.set(x,y,z)
  node.castShadow = node.receiveShadow = true
  parent.add(node)
  return node
}
export function ball(parent,color,x,y,z,w,h=w,d=w){
  const node = mesh(parent,sphere,color,x,y,z)
  node.scale.set(w,h,d)
  return node
}
export function box(parent,color,x,y,z,w,h,d,r=.04){
  if(!r){
    const node = mesh(parent,unitBox,color,x,y,z)
    node.scale.set(w,h,d)
    return node
  }
  return mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),color,x,y,z)
}
export function disc(parent,color,x,y,z,r,h){
  return mesh(parent,new T.CylinderGeometry(r,r,h,64),color,x,y,z)
}
export function fastBox(parent,color,x,y,z,w,h,d){
  const node = mesh(parent,unitBox,color,x,y,z)
  node.scale.set(w,h,d)
  node.castShadow = false
  return node
}
export function fastDisc(parent,color,x,y,z,r,h){
  const node = mesh(parent,unitCyl16,color,x,y,z)
  node.scale.set(r,h,r)
  node.castShadow = false
  return node
}
export function paint(draw){
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function teddy(scene){
  const furMap = new T.TextureLoader().load(plushUrl)
  furMap.colorSpace = T.SRGBColorSpace
  furMap.wrapS = furMap.wrapT = T.RepeatWrapping
  furMap.repeat.set(5,3)
  const fur = new T.MeshStandardMaterial({color:0xb88360,map:furMap,bumpMap:furMap,bumpScale:.035})
  const blue = 0x138ee5
  const root = group(scene)
  const body = group(root,0,.65)
  ball(body,fur,0,0,0,.385,.44,.32)
  ball(body,0xffdfa4,0,-.04,.19,.275,.29,.18)
  ball(body,blue,0,.22,0,.42,.255,.37)
  ball(body,blue,0,.33,-.23,.43,.195,.28)
  ball(body,fur,0,-.18,-.31,.125)
  const logo = paint(c=>{
    c.font='1000 136px Arial'
    ;[... 'LOVE'].forEach((l,i)=>{
      c.fillStyle=['#ffe55c','#ffafb1','#fff','#a3ed50'][i]
      c.fillText(l,46+i*104,310)
    })
  })
  const print = mesh(body,new T.PlaneGeometry(.45,.45),new T.MeshBasicMaterial({map:logo,transparent:true}),0,.21,.375)
  print.castShadow=false
  const head=group(body,0,.695,.035)
  ball(head,fur,0,0,0,.52,.48,.445)
  const legs=[], arms=[], eyes=[], crosses=[]
  for(const side of [-1,1]){
    const leg=group(root,.188*side,.415,0)
    legs.push(leg)
    ball(leg,fur,0,-.17,0,.153,.225,.155)
    ball(leg,fur,0,-.285,.058,.166,.137,.225)
    const arm=group(body,side*.364,.27,0)
    arms.push(arm)
    ball(arm,fur,0,-.295,0,.126,.31,.126)
    ball(arm,blue,0,-.08,0,.16,.18,.16)
    ball(head,fur,side*.365,.345,-.035,.185,.19,.114)
    ball(head,0x694131,side*.375,.36,.04,.121,.125,.055)
    ball(head,0x835536,side*.216,.003,.379,.122,.15,.052)
    const eye=group(head,side*.216,0,.425)
    eyes.push(eye)
    const cross=group(head,side*.216,0,.447)
    crosses.push(cross)
    for(const tilt of [-.78,.78]){
      box(cross,0x311c1c,0,0,0,.175,.033,.035,.015).rotation.z=tilt
    }
    ball(eye,0x201923,0,0,0,.069,.084,.04)
    ball(eye,0xffffff,-.018,.03,.037,.018)
    ball(head,0xee9074,side*.323,-.11,.337,.064,.026,.02)
  }
  ball(head,0xd7a16c,0,-.155,.405,.242,.183,.147)
  ball(head,0x271e23,0,-.118,.55,.107,.072,.047)
  box(head,0x482824,0,-.209,.548,.012,.061,.012)
  for(const side of [-1,1]){
    box(head,0x482824,.032*side,-.237,.539,.074,.013,.012).rotation.z=side*.26
  }
  let stride=0
  function animate(time,dt,running,air,dizzy=false,action=''){
    pivot.rotation.x=0
    pivot.position.y=.94
    stride+=dt*11
    const sway=running ? Math.sin(stride) : 0
    body.rotation.z=sway*.08
    body.position.y=.65-pivot.position.y+Math.sin(time*3)*.012+Math.abs(sway)*.052
    head.rotation.z=Math.sin(time*1.8)*.055
    head.rotation.x=.035*Math.sin(time*3)-.1
    for(let i=0;i<2;i++){
      const side=i*2-1
      eyes[i].visible=!dizzy
      arms[i].position.set(side*.364,.27,0)
      arms[i].rotation.y=0
      legs[i].rotation.z=0
      crosses[i].visible=dizzy
      eyes[i].scale.y=time%3.6<.13 ? .08 : 1
      legs[i].rotation.x=air ? -.56 : sway*side*.71
      arms[i].rotation.z=side*(air ? 1.55 : .26)
      arms[i].rotation.x=-sway*side*.65
      if(action==='swim'){
        arms[i].rotation.z=side*(1.45+.61*Math.sin(stride*.57))
        arms[i].rotation.x=-.63
        head.rotation.x=-.44
      }else if(action==='climb'){
        arms[i].rotation.x=-2.44+side*sway*.53
        legs[i].rotation.x=-.42-side*sway*.6
      }else if(action==='wave'&&i===1){
        arms[i].rotation.z=2.22+.48*Math.sin(time*13)
        arms[i].rotation.x=0
      }
    }
  }
  const pivot=group(root,0,.94)
  for(const part of [body,...legs]){
    pivot.add(part)
    part.position.y-=.94
  }
  function react(kind,t){
    animate(t,0,false,false)
    const wave=Math.sin(Math.PI*t)
    const beat=Math.abs(Math.sin(Math.PI*3*t))
    if(kind==='win'){
      pivot.position.y+=.52*beat
      head.rotation.z=.14*Math.sin(t*12)
      for(const [i,arm] of arms.entries()){
        arm.rotation.z=(i*2-1)*(1.8+.85*beat)
        legs[i].rotation.x=(i*2-1)*beat*.6
      }
      return
    }
    const sit=Math.min(1,wave*3)
    const rub=kind==='rub'
    pivot.position.y-=.22*sit
    head.rotation.x+=sit*(rub ? .14 : .28*beat)
    head.rotation.z=.13*Math.sin(t*16)
    for(const [i,arm] of arms.entries()){
      const side=i*2-1
      eyes[i].scale.y=1-.9*sit
      legs[i].rotation.x=-1.47*sit
      legs[i].rotation.z=side*.22*sit
      arm.rotation.order='YXZ'
      arm.position.z=(rub ? .19 : .24)*sit
      arm.position.x=side*(.364+(rub ? .04 : .16)*sit)
      arm.rotation.y=-side*(rub ? .32 : .08)*sit
      arm.rotation.z=side*.17*(1-sit)
      arm.rotation.x=-sit*(rub ? 1.98+.33*beat : .06+beat*1.37)
    }
  }
  return {root,animate,pivot,react,body}
}

export function cookie(scene,x,y,z){
  const root=group(scene,x,y,z)
  const face=group(root)
  disc(face,0xb05a1e,0,0,0,.315,.105)
  disc(face,0xffb441,0,.045,0,.303,.076)
  for(const [u,v] of [[-.14,.11],[.1,.16],[.015,-.034],[.17,-.104],[-.15,-.129]]){
    ball(face,0x63331c,u,.083,v,.046,.032,.047)
  }
  face.rotation.x=1.23
  return root
}

const fleeceCache=new Map()
export function addFleece(parent,color,count=4200){
  const hex=typeof color==='number'?color:color.getHex()
  const key=hex+'_'+count
  let cached=fleeceCache.get(key)
  if(!cached){
    let seed=27+(hex&255)
    const random=()=>(seed=seed*16807%2147483647)/2147483647
    const positions=new Float32Array(count*9)
    const normals=new Float32Array(count*9)
    const colors=new Float32Array(count*9)
    const axis=new T.Vector3(),across=new T.Vector3(),tint=new T.Color()
    let p=0
    for(let i=0;i<count;i++){
      const angle=i*2.399963
      const height=(i+.5)/(count*.5)-1
      const radius=Math.sqrt(Math.max(0,1-height*height))
      axis.set(radius*Math.sin(angle),height,radius*Math.cos(angle))
      across.set(Math.cos(angle),0,-Math.sin(angle))
      const width=.006+.013*random(),length=.01+.028*random()
      tint.set(hex).multiplyScalar(.58+.44*random())
      for(let j=0;j<3;j++){
        const u=j===2?1+length:.996
        const v=j===0?-width:width
        positions[p]=axis.x*u+across.x*v
        positions[p+1]=axis.y*u-(j===2?.013:0)
        positions[p+2]=axis.z*u+across.z*v
        normals[p]=axis.x
        normals[p+1]=axis.y
        normals[p+2]=axis.z
        colors[p]=tint.r
        colors[p+1]=tint.g
        colors[p+2]=tint.b
        p+=3
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(positions,3))
    geo.setAttribute('normal',new T.BufferAttribute(normals,3))
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    cached={geo,mat:new T.MeshLambertMaterial({vertexColors:true})}
    fleeceCache.set(key,cached)
  }
  const m=new T.Mesh(cached.geo,cached.mat)
  m.castShadow=false
  m.receiveShadow=true
  parent.add(m)
  return m
}
