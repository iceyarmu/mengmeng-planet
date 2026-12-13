import * as T from 'three'
import {box,ball,disc,paint,group} from './art.js'

const honey=0xe3a35e,cream=0xffedce,ink=0x512f2c,mint=0x5eb898
function pouf(root){
  disc(root,0x953638,0,.085,0,.45,.16)
  ball(root,0xec4855,0,.34,0,.656,.327,.656)
  disc(root,0xf5676c,0,.566,0,.51,.103)
  for(let i=0;i<18;i++){
    const angle=i*2.4
    const radius=i%2?.63:.65
    ball(root,0xffdc8f,radius*Math.sin(angle),i%2?.454:.3,radius*Math.cos(angle),.035,.056,.035)
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    ball(root,0x7aad54,.15*Math.sin(a),.658,.15*Math.cos(a),.085,.023,.18).rotation.y=a
  }
  ball(root,0x4b8d46,0,.678,0,.075,.03,.075)
}
function plant(root){
  disc(root,0xcb6043,0,.291,0,.372,.56)
  disc(root,cream,0,.5,0,.425,.132)
  disc(root,ink,0,.574,0,.328,.022)
  disc(root,honey,0,.94,0,.073,.82)
  for(const side of [-1,1])ball(root,ink,side*.122,.34,.349,.035)
  ball(root,0x8f4338,0,.288,.369,.05,.024,.016)
  const tree=group(root,0,1.26)
  ball(tree,0x4d9661,0,.135,0,.56,.55,.56)
  for(let i=0;i<15;i++){
    const a=i*2.4
    const y=i*.062-.23
    const r=Math.sqrt(.245-(y-.17)**2)
    const x=Math.sin(a)*r,z=Math.cos(a)*r
    ball(tree,[0x5aa054,0x93c55d,0x61af67][i%3],x,y,z,.22,.202,.217)
    if(i%2===0){
      ball(tree,0xff971d,x*1.31,y-.075,z*1.31,.144)
      ball(tree,0x46834c,x*1.31+.042,y+.062,z*1.31,.098,.036,.058).rotation.z=.33
    }
  }
  return t=>tree.rotation.z=.024*Math.sin(t*1.47)
}
function easel(root){
  const stand=group(root)
  for(const side of [-1,1])box(stand,honey,.267*side,.946,.06,.095,1.94,.096).rotation.z=side*.214
  box(stand,honey,0,.85,-.21,.11,1.79,.111).rotation.x=.31
  box(stand,0xb56739,0,.658,.211,1.23,.087,.272)
  box(stand,cream,0,1.156,.148,1.204,.937,.091)
  const map=paint(c=>{
    c.fillStyle='#ffd58a'
    c.fillRect(0,0,512,512)
    function oval(x,y,w,h,color){
      c.fillStyle=color
      c.beginPath()
      c.ellipse(x,y,w,h,0,0,Math.PI*2)
      c.fill()
    }
    oval(371,118,67,86,'#ffffd9')
    oval(130,510,400,224,'#7cb683')
    oval(504,538,377,160,'#439874')
    const fur='#ae613e'
    for(const side of [-1,1])oval(205+side*84,147,46,55,fur)
    oval(205,426,109,119,'#188dd4')
    oval(205,243,121,148,fur)
    for(const side of [-1,1])oval(205+side*51,223,15,19,'#3c212b')
    oval(205,292,60,57,'#facb8e')
    oval(205,269,29,22,'#3c212b')
  })
  box(stand,new T.MeshBasicMaterial({map}),0,1.156,.199,1.11,.847,.014,0)
  box(stand,honey,0,1.668,.18,.34,.091,.145)
  for(const [i,c] of [0xf4516c,0xffb747,0x5cbbaa].entries())disc(stand,c,i*.113-.13,.74,.287,.048,.081)
}
function piano(root){
  box(root,0x217275,0,.791,-.195,1.99,1.45,.458,.09)
  box(root,mint,0,1.527,-.17,2.061,.114,.583)
  box(root,0x339798,0,.866,.181,2.058,.147,.686)
  for(const side of [-1,1]){
    box(root,mint,.951*side,.464,.25,.121,.917,.343)
    disc(root,honey,.95*side,.062,.25,.119,.113)
    ball(root,honey,side*.66,1.27,.045,.064)
  }
  box(root,cream,0,.421,.051,1.5,.119,.082)
  for(const side of [-1,1])box(root,honey,side*.12,.127,.148,.122,.066,.244)
  const colors=[0xef5c64,0xff9142,0xffd246,0x78c478,0x6acadc,0x597bd5,0xb680c2]
  for(let i=0;i<14;i++){
    const x=(i-6.5)*.126
    box(root,cream,x,.959,.271,.121,.099,.467,.014)
    box(root,colors[i%7],x,.95,.51,.115,.084,.017,.006)
    if(![2,6].includes(i%7))box(root,ink,x+.064,1.031,.159,.063,.059,.261,.009)
  }
  for(const side of [-1,1]){
    box(root,cream,side*.185,1.26,.092,.36,.392,.04,.015).rotation.x=-.15
    for(const y of [1.21,1.29,1.37])box(root,ink,side*.189,y,.13,.255,.012,.011)
    ball(root,ink,side*.19,1.231,.134,.036,.029,.02)
  }
}

export const pieces={
  pouf:{room:0,x:-4.5,z:1.25,w:1.36,d:1.36,h:.66,build:pouf},
  plant:{room:2,x:-4.75,z:2.65,w:1.54,d:1.54,h:2.02,build:plant},
  easel:{room:3,x:-3.75,z:-2.35,w:1.3,d:1.05,h:1.91,build:easel},
  piano:{room:1,x:3.65,z:3.8,w:2.12,d:1.1,h:1.6,build:piano},
  rug:{room:3,x:0,z:0,w:5.22,d:4.78,h:.047}
}
