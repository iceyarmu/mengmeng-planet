import * as T from 'three'
import {ball,box,group,disc,paint} from './art.js'
import plush from './plush.jpg'

const white=0xfff6df, rose=0xfc6174, honey=0xffb333, teal=0x44b7ad
function cloud(root,x,y,z,size,color){
  const tuft=group(root,x,y,z)
  tuft.scale.setScalar(size)
  for(let i=-2;i<=2;i++){
    ball(tuft,color,i*.67,0,0,.86,1.12-Math.abs(i)*.28,.86)
  }
  return tuft
}
function balloon(root,x,y,z,color){
  const ship=group(root,x,y,z)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const panel=ball(ship,i%2?white:color,.52*Math.sin(a),0,.52*Math.cos(a),.34,1.15,.55)
    panel.rotation.y=a
    panel.rotation.x=.14
  }
  disc(ship,color,0,-1.04,0,.35,.19)
  for(const dx of [-.25,.25])disc(ship,0x965441,dx,-1.44,0,.025,.7)
  box(ship,0xc6854b,0,-1.82,0,.68,.42,.58,.1)
  box(ship,honey,0,-1.68,0,.75,.1,.66)
  return ship
}
export function skyWorld(root){
  const map=new T.TextureLoader().load(plush)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(3,3)
  const cotton=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.05,color:0xfff9ff})
  const horizon=paint(c=>{
    const gradient=c.createLinearGradient(0,0,0,512)
    gradient.addColorStop(0,'#509ced')
    gradient.addColorStop(.52,'#8ad8ff')
    gradient.addColorStop(.68,'#fff3ce')
    gradient.addColorStop(1,'#fcb7ce')
    c.fillStyle=gradient
    c.fillRect(0,0,512,512)
  })
  const dome=new T.Mesh(new T.SphereGeometry(45,48,32),new T.MeshBasicMaterial({map:horizon,side:T.BackSide}))
  root.add(dome)
  const rainbow=group(root,0,-.65,-7)
  for(const [i,color] of [0xff8291,0xffac6b,0xffdf73,0x88dfbc,0x83bcff,0xc6a4fd].entries()){
    const stripe=new T.Mesh(new T.TorusGeometry(4.34-i*.22,.125,10,70,Math.PI),new T.MeshBasicMaterial({color}))
    rainbow.add(stripe)
  }
  const mist=[]
  for(let i=-5;i<=5;i++){
    mist.push(cloud(root,i*3.2,.15+Math.cos(i*3)*.4,-8,1.3,0xfff5fc))
    mist.push(cloud(root,i*3.6,-2.7+Math.sin(i*5)*.4,-1,1.35,0xf1e8ff))
    cloud(root,i*3.5,-2.9,4.3,1.2,cotton)
  }
  const ships=[balloon(root,-5,3,-4.9,honey),balloon(root,5.1,3,-4.6,rose)]
  const windmill=group(root,0,.42,-5.6)
  cloud(windmill,0,-.42,0,.87,cotton)
  ball(windmill,0x95ce80,0,.03,0,1.26,.3,.88)
  box(windmill,white,0,.78,0,1,1.22,.88,.1)
  const roof=new T.Mesh(new T.ConeGeometry(.88,1,10),new T.MeshStandardMaterial({color:rose}))
  roof.position.y=1.76
  windmill.add(roof)
  const rotor=group(windmill,0,1.24,.59)
  for(let i=0;i<4;i++){
    const blade=group(rotor)
    blade.rotation.z=i*Math.PI/2
    box(blade,0xa96745,0,.62,0,.072,1.25,.08)
    box(blade,white,.15,.88,0,.26,.69,.09)
  }
  ball(rotor,honey,0,0,.09,.17)
  for(const side of [-1,1]){
    const island=group(root,side*5,0,0)
    for(const z of [-1.65,0,1.65])cloud(island,0,.24,z,.67,cotton)
    box(island,new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.045,color:side<0?0x77dfb3:0xffb389}),0,.84,0,2.8,.32,4.8,.18)
    for(const x of [-1.24,1.24]){
      for(let j=0;j<14;j++)box(island,white,x,1.005,j*.31-2,.035,.015,.16)
    }
    for(const z of [-2.2,2.2]){
      for(let j=0;j<8;j++)box(island,white,j*.31-1.1,1.005,z,.16,.015,.035)
    }
    for(let i=0;i<5;i++){
      const flower=group(island,side*(1+.22*Math.sin(i*4)),1.13,-1.98+i*.47)
      flower.rotation.x=-.65
      for(let j=0;j<5;j++)ball(flower,i%2?rose:white,.133*Math.sin(j*1.257),.133*Math.cos(j*1.257),0,.105)
      ball(flower,honey,0,0,.06,.103)
    }
    const prop=group(island,0,.37,2.45)
    for(const dx of [-.33,.33])ball(prop,teal,dx,0,0,.37,.12,.09)
    ball(prop,honey,0,0,.07,.18)
    prop.name='propeller'
  }
  const props=root.children.flatMap(item=>item.children.filter(child=>child.name==='propeller'))
  function platform(node){
    box(node,cotton,0,-.16,0,1.94,.32,1.78,.16)
    for(let i=-1;i<=1;i++)ball(node,cotton,i*.55,-.34,0,.57,.45,.99)
    for(let i=-3;i<=3;i++)box(node,teal,i*.22,.006,.7,.125,.022,.04)
  }
  function animate(t){
    rotor.rotation.z=t*.77+.38
    props.forEach(p=>p.rotation.z=t*5)
    mist.forEach((p,i)=>p.position.x=Math.floor(i/2-5)*(i%2?3.6:3.2)+Math.sin(t*.24+i)*.64)
    ships.forEach((p,i)=>{
      p.position.y=3+.23*Math.sin(t+i*3)
      p.rotation.z=.1*Math.cos(t*.68+i)
    })
  }
  return {platform,animate}
}
