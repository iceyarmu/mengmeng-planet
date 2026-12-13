import * as T from 'three'
import {ball,box,disc,group,paint} from './art.js'
import plush from './plush.jpg'

const ivory=0xffefd0, honey=0xffb22c, salmon=0xff7962, walnut=0x945038
const oak=0xd58a52, mint=0x70c9b1, sea=0x277778, night=0x394575
const fabric=new T.TextureLoader().load(plush)
fabric.wrapS=fabric.wrapT=T.RepeatWrapping
fabric.repeat.set(5,4)
function cloth(color){
  return new T.MeshStandardMaterial({color,map:fabric,bumpMap:fabric,bumpScale:.024})
}
function circle(c,x,y,r,color){
  c.fillStyle=color
  c.beginPath()
  c.arc(x,y,r,0,2*Math.PI)
  c.fill()
}
export function windowView(root,x,shade,z=-4.76,yaw=0){
  const frame=group(root,x,3.16,z)
  frame.rotation.y=yaw
  const view=new T.MeshBasicMaterial({color:0x9edfff})
  root.userData.window={frame,view}
  box(frame,view,0,0,0,4.69,2.32,.046,0).castShadow=false
  for(const dx of [-2.32,0,2.32])box(frame,ivory,dx,0,.08,.092,2.42,.11)
  for(const y of [-1.16,.16,1.16])box(frame,ivory,0,y,.08,4.75,.095,.125)
  box(frame,oak,0,-1.26,.12,5.2,.12,.47)
  box(frame,walnut,0,1.31,.2,5.32,.086,.097)
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      box(frame,shade,(1.95+j*.217)*side,.02,.235,.29,2.6,.24,.115)
    }
    box(frame,ivory,2.15*side,-.41,.36,.76,.108,.08)
  }
}
function plant(root,x,z){
  const pot=group(root,x,0,z)
  disc(pot,0xd36849,0,.38,0,.41,.76)
  disc(pot,ivory,0,.72,0,.465,.14)
  disc(pot,walnut,0,.81,0,.384,.046)
  disc(pot,sea,0,1.25,0,.039,1.16)
  for(let i=0;i<8;i++){
    const stem=group(pot,0,.94+i*.118,0)
    stem.rotation.y=i*2.39
    ball(stem,[0x3b9a68,0x78b74f,0x549f79][i%3],.3,.27,0,.173,.542,.234).rotation.z=-.85
  }
}
function rug(root,x,z,width,depth,base){
  const carpet=group(root,x,0,z)
  const map=paint(c=>{
    circle(c,256,256,256,'#ffebc4')
    circle(c,256,256,245,base)
    circle(c,256,256,208,'#ffebc4')
    circle(c,256,256,203,base)
    for(let i=0;i<42;i++){
      const theta=i*Math.PI/21
      circle(c,256+226*Math.cos(theta),256+226*Math.sin(theta),6,'#fff5cf')
    }
    for(let i=0;i<10;i++){
      const theta=i*Math.PI/5
      const cx=256+154*Math.cos(theta),cy=256+154*Math.sin(theta)
      for(let j=0;j<5;j++){
        const a=j*.4*Math.PI
        circle(c,cx+13*Math.cos(a),cy+13*Math.sin(a),9,'#fff5dc')
      }
      circle(c,cx,cy,9,'#ffbe3f')
    }
  })
  const material=new T.MeshStandardMaterial({map,alphaTest:.5,bumpMap:fabric,bumpScale:.016})
  const shape=new T.Mesh(new T.PlaneGeometry(width,depth),material)
  shape.rotation.x=-Math.PI/2
  shape.position.y=.03
  shape.receiveShadow=true
  carpet.add(shape)
}
function television(root){
  const cabinet=group(root,-4.28,0,-3.51)
  cabinet.rotation.y=.22
  for(const side of [-1,1]){
    box(cabinet,walnut,side*.87,.22,0,.16,.47,.58)
    box(cabinet,ivory,side*.6,.545,.48,1.14,.4,.07)
    ball(cabinet,oak,side*.6,.55,.54,.073)
  }
  box(cabinet,oak,0,.56,0,2.48,.58,.98,.105)
  box(cabinet,walnut,0,.86,0,2.57,.11,1.1)
  box(cabinet,salmon,0,1.64,0,2.2,1.42,.73,.18)
  const screen=new T.MeshBasicMaterial({map:paint(c=>{
    c.fillStyle='#57aff1'
    c.fillRect(0,0,512,512)
    for(let i=0;i<4;i++)circle(c,64+22*i,89,28,'#fffef2')
    circle(c,412,580,288,'#54c197')
    circle(c,47,606,269,'#2b997c')
    c.fillStyle='#ef9f5a'
    c.fillRect(0,430,512,82)
    c.fillStyle='#9ed64a'
    c.fillRect(0,419,512,29)
    for(let j=0;j<3;j++){
      circle(c,307+71*j,225-64*j,29,'#c77b20')
      circle(c,307+71*j,220-64*j,24,'#ffe565')
    }
    circle(c,181,332,72,'#168ee5')
    for(const side of [-1,1]){
      circle(c,181+side*44,398,25,'#8c573d')
      circle(c,181+side*61,161,37,'#905538')
    }
    circle(c,181,223,91,'#af724c')
    for(const side of [-1,1])circle(c,181+side*37,216,11,'#351e1a')
    circle(c,181,256,36,'#ffbf88')
    circle(c,181,248,17,'#311c1c')
  })})
  box(cabinet,night,-.16,1.65,.364,1.69,1.17,.105,.05)
  box(cabinet,screen,-.16,1.65,.424,1.54,1.04,.03,0).castShadow=false
  for(const y of [1.45,1.91]){
    disc(cabinet,ivory,.858,y,.373,.14,.124).rotation.x=Math.PI/2
    box(cabinet,walnut,.858,y,.443,.042,.17,.042).rotation.z=.62
  }
  for(const s of [-1,1]){
    box(cabinet,night,s*.214,2.6,0,.036,.73,.038).rotation.z=-s*.66
    ball(cabinet,honey,s*.435,2.89,0,.067)
  }
}

export function furnishLounge(root,block){
  windowView(root,-.38,honey)
  rug(root,-.35,.38,7.9,5.66,'#ec7860')
  const sofa=group(root,-.38,0,-3.53)
  const velvet=cloth(mint)
  box(sofa,sea,0,.4,0,4.67,.55,1.77,.18)
  box(sofa,velvet,0,1.21,-.7,4.56,1.44,.52,.2)
  for(let i=-1;i<=1;i++){
    box(sofa,velvet,i*1.27,.809,.135,1.27,.38,1.51,.147)
    ball(sofa,sea,i*1.27,1.5,-.425,.063)
  }
  for(const s of [-1,1]){
    box(sofa,velvet,s*2.115,1,.032,.53,.81,1.78,.23)
    const cushion=group(sofa,s*1.41,1.366,.086)
    cushion.rotation.set(-.3,0,s*.23)
    box(cushion,s<0?salmon:honey,0,0,0,.82,.82,.37,.174)
    for(let i=0;i<6;i++){
      ball(cushion,ivory,.166*Math.sin(i*Math.PI/3),.166*Math.cos(i*Math.PI/3),.186,.093,.093,.049)
    }
    ball(cushion,oak,0,0,.2,.1,.1,.051)
  }
  block(-.38,-3.53,4.77,1.8)
  television(root)
  block(-4.28,-3.51,2.68,1.57)
  plant(root,2.56,-3.45)
  block(2.56,-3.45,.93,.93)
  return {
    sofa:{x:-.38,y:1,z:-3.18,yaw:0,approach:[-.38,-1.86]},
    tv:{x:-4.28,y:1.62,z:-3.51,yaw:.22,approach:[-3.8,-1.82]}
  }
}

export function furnishBedroom(root,block){
  windowView(root,1.7,0x9891d8)
  rug(root,1.7,.34,5.58,4.47,'#648bc4')
  const bed=group(root,-2.48,0,-2.55)
  block(-2.48,-2.55,3.03,4.12)
  box(bed,oak,0,.43,0,3.03,.39,4.12,.15)
  box(bed,ivory,0,.76,0,2.96,.32,4.01,.15)
  box(bed,oak,0,1.2,-1.93,3.02,1.58,.23,.1)
  box(bed,cloth(0x9f93de),0,1.38,-1.78,2.59,.94,.19,.09)
  box(bed,ivory,0,.995,-1.27,2.4,.2,.9,.1)
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const top=end<0?2.11:.9
      disc(bed,oak,side*1.39,top/2,end*1.89,.126,top)
      ball(bed,honey,side*1.39,top,end*1.89,.169)
    }
  }
  box(bed,cloth(0x779de9),0,.979,1.57,2.96,.235,.84,.115)
  box(bed,0xa8dbff,0,1.09,1.19,2.97,.127,.215,.06)
  for(let i=-4;i<=4;i++)box(bed,ivory,i*.299,1.1,1.63,.114,.021,.114).rotation.y=Math.PI/4

  // The clownfish cushion from the family album.
  const fish=group(bed,.99,1.165,-.3)
  fish.rotation.set(-.72,-.2,0)
  ball(fish,0xff812d,0,0,0,.39,.236,.164)
  ball(fish,ivory,-.06,0,0,.064,.244,.173)
  ball(fish,0xff812d,.374,0,0,.116,.187,.07)
  ball(fish,night,-.228,.034,.128,.042)

  const stand=group(root,-4.93,0,-3.69)
  block(-4.93,-3.69,1.23,1.18)
  box(stand,oak,0,.48,0,1.23,.96,1.18,.091)
  for(const y of [.29,.66]){
    box(stand,ivory,0,y,.58,1.02,.302,.098)
    ball(stand,honey,0,y,.652,.072)
  }
  disc(stand,night,0,1,0,.277,.088)
  disc(stand,night,0,1.27,0,.054,.52)
  const lamp=new T.MeshStandardMaterial({color:honey,emissive:0xff922e})
  const shade=new T.Mesh(new T.CylinderGeometry(.26,.456,.57,14),lamp)
  shade.position.y=1.741
  stand.add(shade)
  const light=new T.PointLight(0xffa346,0,4)
  light.position.set(-4.9,1.58,-3.22)
  root.add(light)
  root.userData.setNight=amount=>{
    lamp.emissiveIntensity=.18+amount
    light.intensity=.25+4*amount
  }

  // Moon and stars above the bed.
  const mural=paint(c=>{
    c.fillStyle='#353368'
    c.fillRect(0,0,512,512)
    circle(c,261,258,174,'#ffdc89')
    circle(c,327,194,159,'#353368')
    for(let i=0;i<17;i++){
      const x=(i*97)%480+16, y=(i*39)%477+16
      circle(c,x,y,6+i%5,'#fff9ba')
    }
  })
  box(root,oak,-2.48,3.2,-4.765,1.93,1.93,.146)
  box(root,new T.MeshBasicMaterial({map:mural}),-2.48,3.2,-4.679,1.73,1.73,.038,0)
  plant(root,4.94,-3.47)
  block(4.94,-3.47,.93,.93)
  const chest=group(root,1.7,0,-4)
  block(1.7,-4,3.8,1.2)
  box(chest,oak,0,.58,0,3.8,1.16,1.2,.072)
  for(let i=-1;i<=1;i++){
    box(chest,[ivory,mint,ivory][i+1],i*1.21,.57,.606,1.14,.94,.076)
    ball(chest,walnut,i*1.21,.68,.663,.072)
    box(chest,[salmon,honey,night][i+1],-1.21,1.16+.067*(i+1.5),0,.82,.066,.56).rotation.y=i*.18
  }
  const clock=group(chest,1.24,1.55,0)
  for(const side of [-1,1]){
    ball(clock,salmon,side*.24,.257,0,.147)
    ball(clock,walnut,side*.19,-.33,0,.092)
  }
  disc(clock,salmon,0,0,0,.38,.24).rotation.x=Math.PI/2
  disc(clock,ivory,0,0,.128,.31,.036).rotation.x=Math.PI/2
  box(clock,night,0,.125,.152,.033,.25,.027)
  box(clock,night,.083,0,.152,.177,.036,.026)
  return {bed:{x:-2.48,y:.92,z:-2.55,yaw:0,approach:[-2.48,.55]}}
}
