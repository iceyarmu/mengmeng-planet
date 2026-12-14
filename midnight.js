import * as T from 'three'
import {group as G,box as B,ball as O,disc as D,paint} from './art.js'
const wood=0xad6549,honey=0xe29961,cream=0xffe2ae,dark=0x392843,blue=0x325580
const colors=[0xe26459,0x47afa9,0xffbd55,0x778edf,0xff9294]
const glow=color=>new T.MeshBasicMaterial({color})
function panel(parent,x,y,z,w,h,draw,angle=0){
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:paint(draw)}))
  parent.add(plane)
  plane.position.set(x,y,z)
  plane.rotation.y=angle
  return plane
}
function text(c,bg,fg,msg,size=100){
  c.fillStyle=bg;c.fillRect(0,0,512,512)
  c.fillStyle=fg;c.font='bold '+size+'px sans-serif';c.textAlign='center'
  c.fillText(msg,256,256+size*.32)
}
export function livingRoom(s){
  const solids=[]
  function solid(x,z,w,d,h,low=0){
    const bounds=new T.Box3(new T.Vector3(x-w/2,low,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
    solids.push(bounds)
    return bounds
  }
  const lamp=(x,y,z,color,power,range)=>{
    const l=new T.PointLight(color,power,range,1.65)
    l.position.set(x,y,z);s.add(l);return l
  }
  s.background=new T.Color(0x292843)
  s.add(new T.HemisphereLight(0xc9deff,0xffb7a6,1.25))
  const moon=new T.DirectionalLight(0xabcaff,1.55)
  moon.position.set(14,20,-5);s.add(moon)
  moon.castShadow=true
  Object.assign(moon.shadow.camera,{left:-22,right:22,top:21,bottom:-21})
  moon.shadow.mapSize.set(2048,2048)
  for(let i=0;i<26;i++)
    B(s,[0x9d6153,0xac7058,0xa66552][i%3],0,-.11,i-12.5,32,.22,.997,.009)
  for(let i=0;i<4;i++){
    const side=G(s),w=i%2?26:32,z=i%2?-16:-13
    side.rotation.y=i*Math.PI/2
    B(side,0x475179,0,7,z-.16,w,14,.32,0)
    B(side,blue,0,1.6,z,w,3.2,.14)
    for(let j=0;j<w;j+=2)B(side,0x53648a,j-w/2,1.6,z+.1,.09,3,.1,0)
    for(const y of [.23,3.2])B(side,0xbb906b,0,y,z+.1,w,.26,.23)
  }
  // Window, layered skyline and curtains
  const window=G(s,15.74,7,-3)
  window.rotation.y=-Math.PI/2
  panel(window,0,0,0,14,9,c=>{
    const grad=c.createLinearGradient(0,0,0,512)
    grad.addColorStop(0,'#101443');grad.addColorStop(1,'#8499ef')
    text(c,grad,'white','')
    for(let i=0;i<95;i++)c.fillRect(i*73%512,i*i*83%330,2,3)
    c.shadowColor='#b0eaff';c.shadowBlur=55;c.fillStyle='#ffefc9'
    c.beginPath();c.ellipse(330,127,36,56,0,0,7);c.fill();c.shadowBlur=0
    for(let i=0;i<16;i++){
      let y=306+i*71%135
      c.fillStyle='#202753';c.fillRect(i*34,y,35,230)
      c.fillStyle='#ffd486'
      for(let j=0;j<4;j++)c.fillRect(i*34+7+j%2*15,y+11+j*23,6,9)
    }
  })
  for(const x of [-7,0,7])B(window,cream,x,0,.12,.22,9,.2)
  for(const y of [-4.5,0,4.5])B(window,cream,0,y,.12,14,.2,y<0?1.4:.25)
  for(const sign of [-1,1])for(let i=0;i<5;i++)
    B(window,i%2?0x6666a5:0x8587c7,sign*(6.45+i*.44),-.9,.48,1,11.6,.76,.37)
  lamp(13,6,-3,0x739aff,100,15)
  D(s,0xcd7258,11,1,-9,1.35,2)
  D(s,honey,11,2,-9,1.5,.34)
  solid(11,-9,2.7,2.7,2.2)
  for(let i=0;i<15;i++){
    const leaf=G(s,11,2,-9);leaf.rotation.y=i*2.4
    O(leaf,i%2?0x368878:0x69b187,0,1.5+i%4*.43,1,.62,2.4,.25).rotation.x=.3+i%4*.17
  }
  // Sofa
  const sofa=G(s,0,0,-9.6)
  for(const x of [-6,6])for(const z of [-2,2]){
    B(sofa,wood,x,.87,z,.65,1.74,.65)
    solid(x,z-9.6,.65,.65,1.74)
  }
  B(sofa,0x24536a,0,2,0,14,.8,5.6,.37)
  solid(0,-9.6,14,5.6,3.35,1.6)
  for(const x of [-4,0,4]){
    B(sofa,0x489797,x,2.82,.45,4,1.06,4.7,.45)
    B(sofa,0x387f89,x,4.25,-2,4.08,4.2,1.55,.66).rotation.x=-.11
    for(const dx of [-1,1])O(sofa,0x296477,x+dx,4.9,-1.14,.13,.13,.07)
  }
  solid(0,-11.6,12,1.55,6.35,3.35)
  for(const sign of [-1,1]){
    B(sofa,0x317984,sign*6.45,3.4,0,1.57,3.3,5.66,.7)
    solid(6.45*sign,-9.6,1.57,5.66,5.05,2)
    const pillow=G(sofa,4.6*sign,4.4,-.23)
    pillow.rotation.z=-sign*.31
    B(pillow,sign>0?0xeb775e:0xffb84d,0,0,0,2.25,2.25,1.35,.62)
    O(pillow,cream,0,0,.65,.21,.21,.08)
  }
  const clock=G(s,0,9,-12.65)
  D(clock,honey,0,0,0,1.8,.34).rotation.x=Math.PI/2
  D(clock,cream,0,0,.2,1.59,.1).rotation.x=Math.PI/2
  for(let i=0;i<12;i++)B(clock,dark,1.37*Math.sin(i*.524),1.37*Math.cos(i*.524),.27,.11,.2,.04).rotation.z=-i*.524
  B(clock,dark,0,.54,.31,.12,1.25,.1)
  O(clock,wood,0,0,.4,.17)
  D(s,wood,-9.5,.15,-9,1.4,.3)
  D(s,honey,-9.5,3,-9,.13,6)
  const shade=new T.Mesh(new T.CylinderGeometry(1.28,2,2.55,48),glow(0xffce88))
  s.add(shade);shade.position.set(-9.5,6.8,-9)
  lamp(-9.5,5.45,-8.6,0xff9f48,155,16)
  solid(-9.5,-9,1,1,8)
  B(s,0xd48054,-4.6,.84,-5.64,2.5,1.68,2.18,.28)
  B(s,0xffbf67,-4.6,1.82,-5.64,2.55,.32,2.22,.15)
  solid(-4.6,-5.64,2.55,2.22,1.98)
  // Rug and coffee table
  const rug=panel(s,0,.018,1,19,14,c=>{
    text(c,'#ac4952','#ffc877','')
    for(const k of [7,16,43,48])c.strokeStyle='#efab78',c.lineWidth=3,c.strokeRect(k,k,512-2*k,512-2*k)
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      c.fillStyle=i*j%3?'#df815e':'#ffc780'
      c.fillRect(29+i*30,29+j*30,5,5)
    }
    c.translate(256,256);c.rotate(Math.PI/4)
    for(const k of [158,147,88])c.strokeRect(-k,-k,k*2,k*2)
  })
  rug.rotation.x=-Math.PI/2
  B(s,honey,0,3,1,8,.54,4.6,.26)
  solid(0,1,8,4.6,3.27,2.73)
  for(const x of [-3.4,3.4])for(const z of [-.63,2.63]){
    B(s,wood,x,1.4,z,.5,2.8,.5);solid(x,z,.5,.5,2.8)
  }
  D(s,cream,2,3.88,1,.63,1.2);D(s,0x613842,2,4.49,1,.55,.03)
  const handle=new T.Mesh(new T.TorusGeometry(.41,.1,8,24),new T.MeshStandardMaterial({color:cream}))
  s.add(handle);handle.position.set(2.62,3.92,1)
  for(let i=0;i<3;i++)B(s,colors[i],-1.8,3.42+i*.31,1,2.7,.31,2).rotation.y=i*.24

  const shelf=G(s,-14.45,0,1)
  shelf.rotation.y=Math.PI/2
  for(const x of [-5,5])B(shelf,wood,x,5,0,.4,10,2.8)
  for(let k=0;k<4;k++){
    B(shelf,honey,0,.45+3.1*k,0,10,.36,2.8)
    for(let i=0;i<13&&k<3;i++){
      if(k===0&&i>3&&i<9)continue
      const h=1.5+(i*7+k*3)%5*.22
      B(shelf,colors[(i+k)%5],-4.3+i*.71,.63+k*3.1+h/2,0,.65,h,2)
      B(shelf,cream,-4.3+i*.71,1+k*3.1,1,.57,.09,.02,0)
    }
  }
  solid(-14.45,1,2.8,10,10)
  const remote=G(s,-12.98,4.35,1)
  B(remote,dark,0,0,0,.44,1.7,.89)
  for(let i=0;i<4;i++)O(remote,i?cream:glow(0xff4944),.23,.52-i*.35,0,.08,.12,.14)
  const cube=G(s,-8,0,1)
  B(cube,colors[2],0,1,0,2,2,2,.16)
  for(let i=0;i<4;i++){
    const face=G(cube);face.rotation.y=i*Math.PI/2
    panel(face,0,1,1.01,1.62,1.62,c=>text(c,'#ffdf93','#b35239','★',354))
  }
  const block=solid(-8,1,2,2,2)
  for(const z of [-.13,2.13])B(s,cream,-10,.04,z,5,.02,.065,0)
  const tv=G(s,0,0,11.4);tv.rotation.y=Math.PI
  B(tv,wood,0,1.53,0,16,3,2.9,.18)
  solid(0,11.4,16,2.9,3.03)
  for(const x of [-5.2,5.2]){
    B(tv,honey,x,1.53,1.46,5.1,2.6,.19)
    O(tv,cream,x,1.5,1.64,.21)
    B(tv,dark,x,3.37,0,.35,.75,1)
  }
  B(tv,dark,0,7,0,13,7,.52,.22)
  solid(0,11.4,13,.52,10.5,3.03)
  const screen=panel(tv,0,7,.27,12.5,6.47,c=>{
    text(c,'#181b35','#61557d','☾',136)
  })
  const signal=paint(c=>{
    text(c,'#364d83','#ffdb97','叶　杯　灯',74)
    c.font='36px sans-serif';c.fillText('★    午夜频道    ★',256,116);c.fillText('找出三个数字',256,418)
  })
  const drawer=G(tv,0,0,1.5)
  B(drawer,honey,0,1.5,0,5,2.62,.3)
  B(drawer,cream,0,1.5,.22,1.55,.24,.34)
  B(drawer,wood,0,.43,-1,5,.33,2)
  const torch=G(drawer,0,1,-.8)
  B(torch,colors[2],0,0,0,1.65,.58,.58)
  O(torch,glow(0xffffcc),.8,0,0,.33)
  const drawerBox=solid(0,10,5,.3,2.81)
  const car=G(s,10,0,6)
  B(car,0xe34135,0,.51,0,1.6,.65,2.4,.26)
  B(car,cream,0,.89,-.55,1.53,.42,.48)
  for(const x of [-.82,.82]){
    O(car,glow(0xffecac),x*.61,.58,1.16,.15)
    for(const z of [-.76,.76])D(car,dark,x,.4,z,.4,.35).rotation.z=1.57
  }
  const bot=G(s,12,0,10)
  D(bot,dark,0,.44,0,1.47,.84);D(bot,cream,0,.87,0,1.44,.17)
  D(bot,blue,0,1,0,.54,.21);D(bot,glow(0xff4848),0,1.12,0,.23,.07)
  const yarn=[[-8,6],[-8,-3.4],[8,-3.4],[8,6]].map(([x,z],i)=>{
    const spool=G(s,x,0,z)
    D(spool,honey,0,.64,0,.52,1.28)
    for(let j=0;j<7;j++)D(spool,0xff4874,0,.24+j*.13,0,.65,.145)
    panel(spool,0,1.3,0,.78,.78,c=>text(c,'#ffdda8','#8d3050',i+1,380)).rotation.x=-Math.PI/2
    return spool
  })
  const pin=G(s,2,0,-10)
  B(pin,0xcd5040,0,.46,0,1.1,.92,1.1)
  O(pin,cream,0,.51,.57,.19)
  const photo=G(s,13,.8,-11.85)
  B(photo,honey,0,0,0,2,1.56,.2)
  panel(photo,0,0,.12,1.76,1.32,c=>{
    text(c,'#fcdeb1','#eb7070','♥',130)
    for(let i=0;i<4;i++){
      let x=80+i*116,y=i%2?340:155
      for(const a of [-1,1,0]){
        c.beginPath();c.fillStyle='#9d623f';c.arc(x+44*a,y-42*Math.abs(a),a?24:56,0,7);c.fill()
      }
      for(const a of [-1,1]){c.fillStyle='#372335';c.fillRect(x+a*21,y,9,12)}
    }
  })
  // Painted number tags
  for(const [x,y,z,n,a] of [[11,1,-7.61,4,0],[-9.5,1.7,-8.8,2,0],[2,3.9,.36,7,Math.PI]]){
    panel(s,x,y,z,.85,.85,c=>text(c,'#ffdb90','#853947',n,390),a)
  }
  return {solids,block,cube,remote,screen,signal,drawer,drawerBox,torch,car,bot,yarn,pin,photo,sofa}
}
