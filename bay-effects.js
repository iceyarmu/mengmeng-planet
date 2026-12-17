import * as T from 'three'
import {cookie,group} from './art.js'

function contactTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const c=canvas.getContext('2d')
  const gradient=c.createRadialGradient(48,48,1,48,48,48)
  gradient.addColorStop(0,'#331b14c4')
  gradient.addColorStop(.53,'#39180a60')
  gradient.addColorStop(1,'#39180a00')
  c.fillStyle=gradient
  c.fillRect(0,0,96,96)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function bayEffects(scene,bear,pals,extraMembers=[]){
  const root=group(scene)
  const snack=cookie(bear.body,0,.26,.63)
  snack.visible=false
  const extra=extraMembers.filter(m=>!pals.some(f=>f.actor===m))
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:contactTexture(),transparent:true,depthWrite:false
  }),1+pals.length+extra.length)
  shadow.frustumCulled=false
  root.add(shadow)
  const shape=new T.Object3D()
  const particles=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),140)
  particles.frustumCulled=false
  root.add(particles)
  const pieces=[]
  const fleck=new T.Color()
  function burst(kind,x,y,z,count){
    const water=kind==='water'
    const dust=kind==='dust'
    const speed=dust?.78:water?1.9:2.7
    const colors=water?[0xdcffff,0xacf5ff]:dust?[0xf2c497,0xffdeac]:
      kind==='shell'?[0xffc92b,0xfff7ac]:[0xff7f68,0xffb39d,0xffca50]
    for(let i=0;i<count;i++){
      const a=(i+Math.random())*Math.PI*2/count
      const r=(.35+Math.random()*.48)*speed
      pieces.push({
        x,y,z,age:0,lifetime:(.32+Math.random()*.27)*(dust?.53:water?.84:1.4),
        dx:Math.cos(a)*r,dz:Math.sin(a)*r,dy:speed*(1+Math.random()*.7),
        gravity:water?15:9,scale:dust?.067:water?.084:.103,color:colors[i%colors.length]
      })
    }
  }
  const waves=Array.from({length:8},()=>{
    const ring=new T.Mesh(new T.RingGeometry(.92,1,44),new T.MeshBasicMaterial({color:0xebffff,transparent:true,depthWrite:false}))
    ring.rotation.x=-Math.PI/2
    root.add(ring)
    return ring
  })
  let nextRipple=0,index=0
  function update(dt,t,floor,swimming,speed,eating){
    const pos=bear.root.position
    snack.visible=eating>0
    if(snack.visible){
      snack.position.y=.37+Math.sin(t*12)*.05
      snack.scale.setScalar(.51*Math.min(1,eating*1.8))
    }
    shape.rotation.set(-Math.PI/2,0,0)
    function contact(id,x,y,z,r){
      shape.position.set(x,y+.017,z)
      shape.scale.set(1.75*r,1.37*r,1)
      shape.updateMatrix()
      shadow.setMatrixAt(id,shape.matrix)
    }
    function travelingShadow(id,{x,y,z},size){
      const ground=floor(x,z)
      contact(id,x,ground,z,ground<0?0:size/(1+.29*Math.max(0,y-ground)))
    }
    travelingShadow(0,pos,bear.height/1.9)
    for(const f of pals){
      if(f.companion)travelingShadow(1+f.id,f,f.size)
      else contact(1+f.id,f.x,f.y,f.z,f.size)
    }
    extra.forEach((m,i)=>travelingShadow(1+pals.length+i,m.root.position,m.height/1.9))
    shadow.instanceMatrix.needsUpdate=true
    if(swimming&&t>nextRipple){
      const ring=waves[index++%waves.length]
      ring.position.set(pos.x,.019,pos.z)
      ring.userData.birth=t
      nextRipple=t+(speed>.8?.16:.72)
      if(speed>.8)burst('water',pos.x,.04,pos.z,4)
    }
    for(const wave of waves){
      const age=t-(wave.userData.birth??-5)
      wave.visible=age<1.14
      wave.scale.setScalar(.42+age*.93)
      wave.material.opacity=.57*(1-age/1.14)
    }
    let count=0
    for(let i=pieces.length-1;i>=0;i--){
      const p=pieces[i]
      p.age+=dt
      if(p.age>=p.lifetime||count>=particles.instanceMatrix.count){
        pieces.splice(i,1)
        continue
      }
      const age=p.age
      shape.position.set(p.x+age*p.dx,p.y+age*(p.dy-.5*p.gravity*age),p.z+age*p.dz)
      shape.rotation.set(0,i,age*5)
      shape.scale.setScalar(p.scale*(1-age/p.lifetime))
      shape.scale.y*=1.58
      shape.updateMatrix()
      particles.setMatrixAt(count,shape.matrix)
      particles.setColorAt(count++,fleck.setHex(p.color))
    }
    particles.count=count
    particles.instanceMatrix.needsUpdate=true
    if(count)particles.instanceColor.needsUpdate=true
  }
  return {root,snack,burst,update}
}
