import * as T from 'three'
import {ball,box,disc,group,paint} from './art.js'

const honey=0xd78a46, oak=0xac5934, ivory=0xffedc9, milk=0xfff8e4
const mint=0x78c9ae, teal=0x288e89, coral=0xe85b4a, gold=0xffb637, navy=0x344766

function plant(root,x,y,z,size){
  const pot=group(root,x,y,z)
  pot.scale.setScalar(size)
  disc(pot,coral,0,.18,0,.21,.36)
  disc(pot,ivory,0,.31,0,.24,.09)
  for(let i=0;i<6;i++){
    const branch=group(pot,0,.33,0)
    branch.rotation.y=i*2.4
    ball(branch,i%2?0x61ad64:0x328865,.14,.18+i*.023,0,.11,.31,.083).rotation.z=-.95+i*.13
  }
}

function table(root,x,z,w,d,h,color){
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      disc(root,oak,x+side*(w*.5-.21),(h-.1)*.5,z+end*(d*.5-.2),.096,h-.1)
    }
  }
  box(root,color,x,h-.085,z,w,.17,d,.085)
}

function cloth(draw){
  return new T.MeshStandardMaterial({map:paint(draw)})
}

function cabinet(root,x,width,ovenWidth=0){
  box(root,teal,x,.57,-4.05,width,1.14,1.29)
  box(root,honey,x,1.16,-4.05,width+.06,.16,1.42,.076)
  const doorWidth=(width-ovenWidth)*.5
  for(const side of [-1,1]){
    const door=x+side*(ovenWidth+doorWidth)*.5
    box(root,mint,door,.61,-3.39,doorWidth-.042,1,.11,.055)
    ball(root,honey,door-side*(doorWidth*.5-.16),.89,-3.306,.067)
  }
}

function breakfast(root,block){
  const gingham=cloth(c=>{
    c.fillStyle='#ffefc6'
    c.fillRect(0,0,512,512)
    c.fillStyle='#f35e4770'
    for(let i=0;i<512;i+=64){
      c.fillRect(i,0,32,512)
      c.fillRect(0,i,512,32)
    }
  })
  const tableRoot=group(root,3.8,0,3.33)
  table(tableRoot,0,0,2.9,1.34,1.07,honey)
  block(3.8,3.33,2.9,1.34)
  box(tableRoot,gingham,0,1.09,0,1.4,.05,1.36)
  disc(tableRoot,ivory,0,1.15,0,.47,.125)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    const x=.234*Math.cos(a),z=.234*Math.sin(a)
    ball(tableRoot,i%2?gold:coral,x,1.36,z,.18)
    ball(tableRoot,0x438b4f,x+.07,1.55,z,.105,.035,.052).rotation.z=.42
  }
  for(const [x,z] of [[2.25,2.43],[5.35,2.43]]){
    disc(root,honey,x,.28,z,.25,.56)
    disc(root,teal,x,.57,z,.43,.16)
    block(x,z,.86,.86)
  }
}

export function furnishKitchen(root,block){
  // An enamel pot sits over the oven, directly across from the interaction point.
  cabinet(root,-3.75,3.78,1.33)
  block(-3.75,-4.05,3.85,1.48)
  const range=group(root,-3.75,0,-4.05)
  box(range,ivory,0,.61,.68,1.33,1.08,.135,.06)
  box(range,navy,0,.506,.756,1.12,.6,.06)
  box(range,honey,0,.842,.85,1,.09,.105)
  for(const x of [-.42,0,.42])ball(range,coral,x,1,.76,.075)
  disc(range,navy,0,1.28,0,.55,.072)
  disc(range,coral,0,1.56,0,.448,.51)
  ball(range,ivory,0,1.828,0,.49,.105,.49)
  ball(range,oak,0,1.966,0,.128,.094,.128)
  for(const side of [-1,1])box(range,oak,side*.514,1.696,0,.31,.102,.18)
  const tiles=cloth(c=>{
    c.fillStyle='#fff9df'
    c.fillRect(0,0,512,512)
    for(let i=0;i<8;i++){
      for(let j=0;j<6;j++){
        c.fillStyle=(i+j)%2?'#aedfd6':'#d6f0e1'
        c.fillRect(i*64,j*86,61,82)
      }
    }
  })
  box(range,tiles,0,2.5,-.716,3.79,2.86,.07,0)
  box(range,honey,0,3.18,-.46,3.82,.15,.59)
  box(range,honey,0,2.841,-.45,3.4,.075,.072)
  for(const [i,color] of [teal,ivory,coral].entries()){
    const x=i*.75-.75
    box(range,oak,x,2.65,-.45,.07,.41,.068)
    disc(range,color,x,2.285,-.45,.256,.13).rotation.x=Math.PI/2
  }
  for(const [i,color] of [ivory,gold,ivory].entries()){
    const x=i*.565+.05, h=.64-.1*i
    disc(range,color,x,3.255+h*.5,-.46,.217,h)
    disc(range,oak,x,3.26+h,-.46,.231,.088)
    ball(range,teal,x,3.255+h*.5,-.244,.085,.092,.027)
  }
  plant(range,-1.29,3.26,-.455,1.13)
  disc(range,ivory,-1.33,1.41,.05,.2,.34)
  for(const tilt of [-.25,.24]){
    const spoon=group(range,-1.33,1.53,.05)
    spoon.rotation.z=tilt
    disc(spoon,oak,0,.153,0,.029,.32)
    ball(spoon,honey,0,.38,0,.085,.143,.05)
  }
  box(range,ivory,1.235,1.296,0,1.023,.085,.72)
  ball(range,honey,1.24,1.36,0,.46,.21,.27)
  for(const dx of [-.21,0,.21])ball(range,ivory,1.24+dx,1.51,0,.05,.05,.126).rotation.y=.38

  const fridge=group(root,4.83,0,-4.05)
  block(4.83,-4.05,1.72,1.55)
  box(fridge,teal,0,1.57,0,1.73,3.14,1.39,.2)
  for(const [h,y] of [[1.84,.97],[1.15,2.53]]){
    box(fridge,mint,0,y,.67,1.71,h,.32,.155)
    box(fridge,ivory,-.54,y,.865,.125,.55,.14,.06)
  }
  const note=group(fridge,.16,2.49,.851)
  note.rotation.z=.16
  box(note,milk,0,0,0,.62,.795,.03)
  ball(note,coral,0,.326,.04,.07)
  ball(note,gold,0,-.058,.029,.195,.16,.021)
  for(const side of [-1,1]){
    ball(note,gold,side*.145,.079,.029,.07,.07,.021)
    ball(note,navy,side*.07,-.039,.05,.023)
  }
  ball(note,oak,0,-.111,.048,.04,.029,.018)
  cabinet(root,2.87,1.9)
  block(2.87,-4.05,1.96,1.48)
  plant(root,2.8,1.24,-4.055,1.63)
  breakfast(root,block)
  return {x:-3.75,z:-4.05,yaw:Math.PI,approach:[-3.75,-2.45]}
}

function bookcase(root){
  const shelves=group(root,-3.82,0,-4.22)
  box(shelves,oak,0,2,-.403,3.62,4,.13)
  for(const x of [-1.77,0,1.77])box(shelves,honey,x,2,.026,.144,4,.945)
  const colors=[coral,navy,mint,ivory,teal,gold]
  for(let row=0;row<=4;row++){
    const y=.144+.965*row
    box(shelves,honey,0,y,0,3.791,.122,1.02)
    if(row===4)break
    for(const s of [-1,1]){
      if(row===2&&s===1){
        plant(shelves,.867,y+.059,0,.81)
        continue
      }
      for(let j=0;j<5;j++){
        const x=s*.882+(j-2)*.314
        const h=.49+.08*((j*2+row)%5)
        const color=colors[(j+row+(s===1?2:0))%colors.length]
        box(shelves,color,x,y+.06+h/2,.07,.299,h,.718,.02)
        box(shelves,honey,x,y+.235,.432,.251,.043,.027,.009)
      }
    }
  }
}

export function furnishStudy(root,block){
  bookcase(root)
  block(-3.82,-4.22,3.8,1.04)
  table(root,3.75,-4.05,3.6,1.52,1.15,honey)
  block(3.75,-4.05,3.6,1.52)
  const desk=group(root,3.75,1.15,-4.05)
  box(desk,teal,0,.024,.17,1.55,.056,.929)
  for(const side of [-1,1]){
    const page=group(desk,side*.3,.136,.17)
    page.rotation.z=side*.126
    box(page,ivory,0,0,0,.599,.11,.821)
    for(let i=0;i<4;i++)box(page,honey,0,.06,i*.118-.195,.42,.01,.036,0)
  }
  const globe=group(desk,-1.214,.66,-.122)
  disc(globe,oak,0,-.6,0,.31,.12)
  disc(globe,honey,0,-.47,0,.059,.22)
  globe.rotation.y=.342
  ball(globe,0x52acd1,0,0,0,.415)
  for(const [lon,lat] of [[-.6,.3],[-.3,-.55],[1,.1],[.61,.55],[-1.92,0],[2.4,-.2]]){
    const continent=group(globe)
    continent.rotation.order='YXZ'
    continent.rotation.y=lon
    continent.rotation.x=lat
    ball(continent,0x9dcc71,0,0,.393,.131,.168,.041)
  }
  disc(desk,teal,1.218,.054,0,.283,.108)
  disc(desk,oak,1.218,.57,0,.046,1.054)
  box(desk,oak,1.064,1.026,0,.393,.081,.076)
  const lamp=new T.MeshStandardMaterial({color:gold,emissive:0xffac37,emissiveIntensity:.36})
  ball(desk,lamp,.878,.985,0,.344,.236,.344)
  disc(desk,ivory,.878,.861,0,.325,.067)
  root.userData.setNight=amount=>{lamp.emissiveIntensity=.36+amount*.94}

  // Small framed landscape behind the reading desk.
  const landscape=cloth(c=>{
    c.fillStyle='#9bd7e4'
    c.fillRect(0,0,512,512)
    c.fillStyle='#fff2b8'
    c.beginPath()
    c.arc(341,148,83,0,Math.PI*2)
    c.fill()
    for(const [x,y,color] of [[460,553,'#3d9898'],[80,585,'#7dbf7d'],[330,695,'#f5be50']]){
      c.fillStyle=color
      c.beginPath()
      c.arc(x,y,329,0,Math.PI*2)
      c.fill()
    }
  })
  box(desk,oak,0,2.12,-.696,2.58,1.82,.14)
  box(desk,ivory,0,2.12,-.612,2.401,1.64,.045)
  box(desk,landscape,0,2.12,-.578,2.231,1.47,.042,0)

  // Low reading nook keeps the foreground open to the camera.
  block(-4.16,3.12,2.68,1.97)
  box(root,teal,-4.16,.347,3.12,2.68,.692,1.97,.305)
  box(root,mint,-4.16,.691,3.12,2.65,.414,1.91,.206)
  box(root,gold,-4.9,1.161,3.192,.602,.84,1.036,.244).rotation.z=.39
  for(const side of [-1,1]){
    box(root,coral,-3.668+side*.26,.959,3.17,.543,.117,.83).rotation.z=side*.12
    box(root,milk,-3.668+side*.26,1.024,3.17,.475,.071,.771).rotation.z=side*.12
  }
  plant(root,4.58,0,3.29,1.79)
  block(4.58,3.29,.92,.92)
  return {x:3.75,z:-4.05,yaw:Math.PI,approach:[3.75,-2.45]}
}
