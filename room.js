import * as T from 'three'
import {box,ball,disc,group,paint} from './art.js'
import plush from './plush.jpg'

export function room(root){
  let scene=root
  const parts={}
  function section(name){
    scene=group(root)
    parts[name]=scene
  }
  const platforms=[]
  function platform(x,z,w,d,h){
    platforms.push({x,z,w,d,h,parent:scene})
  }
  const wood=0xb5653c,cream=0xffedbc,teal=0x469d91,gold=0xffb22e
  const colors=[0xd75344,0xf9b83b,0x368382,0x7299ce,0xed8560]
  const grain=paint(c=>{
    c.fillStyle='#fff'
    c.fillRect(0,0,512,512)
    c.strokeStyle='#8a410f19'
    for(let j=0;j<110;j++){
      c.beginPath()
      for(let i=0;i<=512;i+=8)c.lineTo(i,j*5+7*Math.sin(i*.015+j*.3)+3*Math.sin(i*.051+j))
      c.stroke()
    }
  })
  const boards=[0xe79d5d,0xf1ac69,0xeaa462,0xebb171].map(color=>new T.MeshStandardMaterial({color,map:grain}))
  const nap=new T.TextureLoader().load(plush)
  nap.wrapS=nap.wrapT=T.RepeatWrapping
  nap.repeat.set(10,8)
  const cloth=color=>new T.MeshStandardMaterial({color,map:nap,bumpMap:nap,bumpScale:.035})
  for(let i=0;i<21;i++){
    for(let j=-4;j<=4;j++){
      box(scene,boards[(i*3+j+8)%4],j*4+i%2*2,-.12,i*.82-5.9,3.994,.24,.816,.018)
    }
  }
  box(scene,0xfce1b3,0,6,-5.7,40,13,.25)
  for(let i=-15;i<=15;i++)box(scene,0x86bbae,i*.65,.84,-5.5,.645,1.7,.16)
  box(scene,cream,0,1.72,-5.42,21,.17,.27)
  box(scene,cream,0,.15,-5.37,21,.3,.3)
  const sky=new T.MeshBasicMaterial({map:paint(c=>{
    const grad=c.createLinearGradient(0,0,0,512)
    grad.addColorStop(0,'#79d6fa')
    grad.addColorStop(1,'#fffbd1')
    c.fillStyle=grad
    c.fillRect(0,0,512,512)
    for(const [x,y,r,color] of [[90,150,46,'white'],[144,158,35,'white'],[395,110,46,'#fff6a6'],[50,535,220,'#99d493'],[318,530,165,'#7dc6a4'],[473,495,206,'#b3de71']]){
      c.fillStyle=color
      c.beginPath()
      c.arc(x,y,r,0,7)
      c.fill()
    }
  })})
  box(scene,sky,0,4.7,-5.49,6,4.9,.1,0)
  for(const x of [-3,0,3])box(scene,cream,x,4.7,-5.33,.15,5,.25)
  for(const y of [2.25,5,7.15])box(scene,cream,0,y,-5.33,6.2,.16,.25)
  box(scene,wood,0,2.22,-5.22,6.9,.18,.69)
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      box(scene,i%2?0xffbb48:0xffcc64,side*(2.78+i*.26),4.72,-5.02,.41,5.52,.43,.19)
    }
  }
  const cord=new T.QuadraticBezierCurve3(new T.Vector3(-3.6,4.9,-4.7),new T.Vector3(0,2,-4.7),new T.Vector3(3.6,4.9,-4.7))
  root.add(new T.Mesh(new T.TubeGeometry(cord,40,.018,6),new T.MeshStandardMaterial({color:wood})))
  for(let i=0;i<13;i++){
    const point=cord.getPoint((i+1)/14)
    const flag=new T.Mesh(new T.ConeGeometry(.32,.53,3),new T.MeshStandardMaterial({color:colors[i%5]}))
    flag.position.copy(point)
    flag.position.y-=.25
    flag.rotation.set(0,0,Math.PI+point.x*.11)
    root.add(flag)
  }
  // Woven oval rug with a dotted cream border.
  for(const [r,color] of [[4.25,0xb54733],[4.14,cream],[4.04,0xed7652],[3.64,cream],[3.58,0xef825f]]){
    disc(scene,r===3.58?cloth(color):color,0,.004*(5-r)*4,1,r,.03).scale.z=.74
  }
  for(let i=0;i<42;i++){
    const a=i*Math.PI/21
    ball(scene,cream,3.85*Math.cos(a),.04,1+2.84*Math.sin(a),.085,.016,.074)
  }
  section('sofa')
  const velvet=cloth(0x7ad5c3)
  // Sofa and loose pillows
  box(scene,0x296f69,0,.48,-3.6,6.7,.69,2.27,.24)
  box(scene,teal,0,1.46,-4.45,6.77,2.16,.72,.34)
  for(let i=-1;i<=1;i++){
    box(scene,velvet,i*1.87,.978,-3.36,1.86,.53,1.94,.19)
    box(scene,velvet,i*1.87,1.87,-4.09,1.84,1.48,.55,.25).rotation.x=-.1
    ball(scene,teal,i*1.87,1.91,-3.8,.069)
  }
  platform(0,-3.52,6.78,2.26,1.23)
  platform(0,-4.42,6.78,.77,2.54)
  for(const side of [-1,1]){
    box(scene,teal,side*3.12,1.1,-3.46,.73,1.48,2.27,.31)
    platform(side*3.12,-3.46,.73,2.26,1.84)
    const pillow=box(scene,side===1?gold:0xff9873,side*2.09,1.81,-3.43,1.12,1.14,.5,.24)
    pillow.rotation.set(-.28,0,side*.28)
    for(let j=0;j<7;j++){
      const a=j*Math.PI*2/7
      ball(pillow,cream,.23*Math.cos(a),.23*Math.sin(a),.26,.115,.115,.044)
    }
    ball(pillow,0xba653c,0,0,.27,.14,.14,.05)
  }
  section('pillow')
  box(scene,gold,-2.44,.32,-1.44,1.7,.62,1.25,.27)
  platform(-2.44,-1.44,1.7,1.25,.63)
  section('shelf')
  // Reading corner
  box(scene,0x935434,-5.27,2.19,-4.94,2.91,4.38,.3)
  for(const x of [-6.67,-3.88])box(scene,wood,x,2.19,-4.61,.17,4.38,1.1)
  for(let i=0;i<=4;i++){
    box(scene,wood,-5.27,.1+1.06*i,-4.61,2.96,.17,1.13)
    if(i===4)break
    for(let j=0;j<7;j++){
      const h=.49+.11*((i+3*j)%4)
      const x=-6.34+j*.344
      box(scene,colors[(i+j)%5],x,.2+1.06*i+h/2,-4.5,.31,h,.69)
      box(scene,cream,x,.33+1.06*i,-4.15,.28,.04,.02)
    }
  }
  platform(-5.27,-4.6,2.96,1.13,4.4)
  section('books')
  // Books leading up to the table
  for(let i=0;i<3;i++){
    box(scene,colors[i],2.34,.132+i*.258,.42,1.49,.258,1.38).rotation.y=.1*i
    box(scene,cream,2.34,.132+i*.258,1.11,1.33,.15,.02).rotation.y=.1*i
  }
  platform(2.34,.42,1.49,1.38,.77)
  section('table')
  box(scene,0xe39348,4.76,1.58,.46,3.2,.36,2.46,.15)
  platform(4.76,.46,3.2,2.46,1.76)
  for(const x of [3.57,5.95])for(const z of [-.34,1.26])disc(scene,wood,x,.75,z,.14,1.5)
  disc(scene,cream,5.6,2.1,.03,.33,.68)
  disc(scene,0x623124,5.6,2.445,.03,.293,.016)
  ball(scene,cream,5.96,2.12,.03,.2,.18,.06)
  section('plant')
  const pot=group(scene,5,.72,-3.98)
  for(let i=0;i<9;i++){
    const a=i*.34-1.36
    ball(pot,cream,.72*Math.sin(a),.05,.72*Math.cos(a),.064)
  }
  // Potted tree
  disc(scene,0xdb6f44,5,.66,-3.98,.72,1.32)
  disc(scene,0xffb375,5,1.24,-3.98,.82,.22)
  disc(scene,wood,5,2.17,-3.98,.105,2.12)
  for(let i=0;i<11;i++){
    const leaf=group(scene,5,2.03+i*.17,-3.98)
    leaf.rotation.y=i*2.42
    ball(leaf,[0x38835a,0x73ad46,0x91be4c][i%3],.57,.44,0,.39,.96,.22).rotation.z=-.92
  }
  platform(5,-4,1.55,1.55,4.7)
  section('abc')
  for(let i=0;i<3;i++){
    const x=i===2?-4.78:-5.38+i*1.18
    const y=i===2?1.71:.57
    box(scene,colors[i],x,y,.75,1.14,1.14,1.14,.13)
    const letter=new T.MeshBasicMaterial({map:paint(c=>{
      c.fillStyle='#fff3cc'
      c.font='bold 400px Arial'
      c.textAlign='center'
      c.fillText('ABC'[i],256,400)
    }),transparent:true})
    box(scene,letter,x,y,1.33,.98,.98,.01,0).castShadow=false
  }
  platform(-4.79,.75,2.32,1.14,1.14)
  platform(-4.78,.75,1.14,1.14,2.28)
  platforms.arrange=n=>{
    parts.sofa.visible=n!==3
    parts.abc.visible=n>=2 && n!==3
    parts.books.visible=n>0 && n!==3
    parts.table.visible=n===2 || n===4
    parts.pillow.visible=n>0 && n!==3
  }
  return platforms
}
