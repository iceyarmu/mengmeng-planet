import * as T from 'three'
import {box,ball,disc,paint,group} from './art.js'

const honey=0xe3a35e,cream=0xffedce,ink=0x512f2c,mint=0x5eb898,gold=0xffcb52,coral=0xef5e52

function pouf(root){
  const body=group(root)
  disc(body,0x953638,0,.085,0,.45,.16)
  ball(body,0xec4855,0,.34,0,.656,.327,.656)
  disc(body,0xf5676c,0,.566,0,.51,.103)
  for(let i=0;i<18;i++){
    const angle=i*2.4
    const radius=i%2?.63:.65
    ball(body,0xffdc8f,radius*Math.sin(angle),i%2?.454:.3,radius*Math.cos(angle),.035,.056,.035)
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    ball(body,0x7aad54,.15*Math.sin(a),.658,.15*Math.cos(a),.085,.023,.18).rotation.y=a
  }
  ball(body,0x4b8d46,0,.678,0,.075,.03,.075)
  let pulse=0
  root.userData.trigger=()=>{pulse=1}
  return t=>{
    if(pulse>0){
      pulse=Math.max(0,pulse-.035)
      const s=1+Math.sin(pulse*Math.PI*3)*.12*pulse
      body.scale.set(s,1/s,s)
    }else body.scale.set(1,1,1)
  }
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
  // Falling 3D bouncy orange on shake!
  const dropOrange=group(root,.55,.22,.45)
  ball(dropOrange,0xff971d,0,0,0,.145)
  ball(dropOrange,0x46834c,.04,.13,0,.09,.032,.05).rotation.z=.35
  dropOrange.visible=false
  let shake=0,dropAge=99
  root.userData.trigger=()=>{shake=1;dropAge=0;dropOrange.visible=true}
  return t=>{
    if(shake>0)shake=Math.max(0,shake-.028)
    tree.rotation.z=.024*Math.sin(t*1.47)+Math.sin(t*28)*.16*shake
    if(dropAge<2.6){
      dropAge+=.016
      const p=Math.min(1,dropAge/.55)
      const bounce=p<1?1.4*(1-p*p):Math.abs(Math.sin((dropAge-.55)*9))*Math.max(0,1-(dropAge-.55)*.9)*.35
      dropOrange.position.set(.32+Math.min(dropAge,.9)*.48,.145+bounce,.28+Math.min(dropAge,.9)*.36)
      dropOrange.rotation.z=-dropAge*5
      dropOrange.scale.setScalar(dropAge>2.1?Math.max(.01,(2.6-dropAge)/.5):1)
    }else dropOrange.visible=false
  }
}

function easel(root){
  const stand=group(root)
  for(const side of [-1,1])box(stand,honey,.267*side,.946,.06,.095,1.94,.096).rotation.z=side*.214
  box(stand,honey,0,.85,-.21,.11,1.79,.111).rotation.x=.31
  box(stand,0xb56739,0,.658,.211,1.23,.087,.272)
  box(stand,cream,0,1.156,.148,1.204,.937,.091)
  const defaultMap=paint(c=>{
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
  const picMat=new T.MeshBasicMaterial({map:defaultMap})
  box(stand,picMat,0,1.156,.199,1.11,.847,.014,0)
  box(stand,honey,0,1.668,.18,.34,.091,.145)
  for(const [i,c] of [0xf4516c,0xffb747,0x5cbbaa].entries())disc(stand,c,i*.113-.13,.74,.287,.048,.081)
  let customTex=null
  root.userData.setCanvasImage=img=>{
    if(customTex){customTex.dispose();customTex=null}
    if(!img){picMat.map=defaultMap;picMat.needsUpdate=true;return}
    const cv=document.createElement('canvas')
    cv.width=512;cv.height=390
    const ctx=cv.getContext('2d')
    const scale=Math.max(cv.width/img.width,cv.height/img.height)
    const w=img.width*scale,h=img.height*scale
    ctx.drawImage(img,(cv.width-w)/2,(cv.height-h)/2,w,h)
    customTex=new T.CanvasTexture(cv)
    customTex.colorSpace=T.SRGBColorSpace
    picMat.map=customTex
    picMat.needsUpdate=true
  }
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
  const keys=[]
  for(let i=0;i<14;i++){
    const x=(i-6.5)*.126
    const k=box(root,cream,x,.959,.271,.121,.099,.467,.014)
    keys.push(k)
    box(root,colors[i%7],x,.95,.51,.115,.084,.017,.006)
    if(![2,6].includes(i%7))box(root,ink,x+.064,1.031,.159,.063,.059,.261,.009)
  }
  for(const side of [-1,1]){
    box(root,cream,side*.185,1.26,.092,.36,.392,.04,.015).rotation.x=-.15
    for(const y of [1.21,1.29,1.37])box(root,ink,side*.189,y,.13,.255,.012,.011)
    ball(root,ink,side*.19,1.231,.134,.036,.029,.02)
  }
  const notes=Array.from({length:6},(_,i)=>{
    const n=ball(root,colors[i%7],(i-2.5)*.26,1.35,.25,.065,.065,.03)
    n.castShadow=false
    n.visible=false
    return n
  })
  let wave=0
  root.userData.trigger=()=>{wave=1.4}
  return t=>{
    if(wave>0){
      wave=Math.max(0,wave-.018)
      keys.forEach((k,i)=>{
        const d=Math.max(0,1-Math.abs((1.4-wave)*12-i))
        k.position.y=.959-d*.038
      })
      notes.forEach((n,i)=>{
        n.visible=true
        const f=(1.4-wave+i*.15)%1
        n.position.set((i-2.5)*.28+Math.sin(t*5+i)*.08,1.28+f*.95,.26)
        n.scale.setScalar(.065*Math.sin(f*Math.PI))
      })
    }else{
      keys.forEach(k=>{k.position.y=.959})
      notes.forEach(n=>{n.visible=false})
    }
  }
}

function recordPlayer(root){
  // Warm walnut vinyl cabinet + spinning disc + gleaming brass gramophone horn!
  box(root,0x8d4c2d,0,.44,0,.92,.88,.92,.07)
  box(root,honey,0,.91,0,1.0,.08,1.0,.03)
  box(root,cream,0,.42,.47,.72,.38,.04,.02)
  for(let i=-2;i<=2;i++)box(root,0x9f5934,i*.13,.42,.495,.05,.28,.02,0)
  const vinyl=group(root,-.04,.97,.02)
  disc(vinyl,0x241d29,0,0,0,.38,.03)
  disc(vinyl,coral,0,.02,0,.13,.025)
  ball(vinyl,gold,0,.038,0,.03)
  box(vinyl,0x453b52,.22,.02,0,.18,.01,.02,0)
  // Brass horn
  const hornBase=group(root,.32,.97,-.26)
  disc(hornBase,gold,0,.22,0,.055,.44)
  const bell=new T.Mesh(new T.ConeGeometry(.34,.56,20,1,true),new T.MeshStandardMaterial({color:0xf6c34d,roughness:.3,metalness:.45,side:T.DoubleSide}))
  bell.position.set(-.18,.52,.18)
  bell.rotation.set(.78,0,.55)
  hornBase.add(bell)
  const hornNotes=Array.from({length:5},(_,i)=>{
    const n=ball(root,[gold,coral,mint,0x82ccff,0xffa6c9][i],.14,1.65,-.08,.055,.055,.055)
    n.castShadow=false;n.visible=false
    return n
  })
  let boost=0
  root.userData.trigger=()=>{boost=1.4}
  return t=>{
    if(boost>0)boost=Math.max(0,boost-.014)
    vinyl.rotation.y=t*(1.4+boost*4.2)
    hornBase.scale.setScalar(1+Math.sin(t*14)*.05*Math.min(1,boost))
    hornNotes.forEach((n,i)=>{
      n.visible=boost>.08
      if(!n.visible)return
      const f=(t*.9+i/5)%1
      n.position.set(.08-f*.45+Math.sin(t*4+i)*.1,1.52+f*.85,-.04+f*.32)
      n.scale.setScalar(.055*Math.sin(f*Math.PI))
    })
  }
}

function starGlobe(root){
  disc(root,0x8c4c2f,0,.06,0,.38,.12)
  disc(root,gold,0,.44,0,.07,.72)
  const arc=new T.Mesh(new T.TorusGeometry(.54,.04,10,32,Math.PI),new T.MeshStandardMaterial({color:0xf4c34f,roughness:.3,metalness:.5}))
  arc.position.set(0,1.14,0)
  arc.rotation.z=-Math.PI/2
  root.add(arc)
  const sphere=group(root,0,1.14,0)
  sphere.rotation.z=.28
  const tex=paint(c=>{
    c.fillStyle='#1f5a8c'
    c.fillRect(0,0,512,512)
    c.fillStyle='#6fc282'
    // stylized continents (Asia/Beijing & Australia/Sydney!)
    c.beginPath();c.ellipse(310,165,98,64,.1,0,Math.PI*2);c.fill()
    c.beginPath();c.ellipse(355,345,58,42,-.15,0,Math.PI*2);c.fill()
    c.beginPath();c.ellipse(125,215,65,95,.2,0,Math.PI*2);c.fill()
    // Glowing golden flight route Sydney <-> Beijing!
    c.strokeStyle='#ffe27a';c.lineWidth=8;c.setLineDash([14,10])
    c.beginPath();c.moveTo(355,345);c.quadraticCurveTo(405,255,335,172);c.stroke();c.setLineDash([])
    c.fillStyle='#ff5e78'
    c.beginPath();c.arc(355,345,11,0,Math.PI*2);c.arc(335,172,11,0,Math.PI*2);c.fill()
  })
  const orb=new T.Mesh(new T.SphereGeometry(.46,24,18),new T.MeshStandardMaterial({map:tex,roughness:.4}))
  sphere.add(orb)
  const starPlane=ball(sphere,new T.MeshBasicMaterial({color:0xffe985}),0,0,.52,.048,.048,.048)
  starPlane.castShadow=false
  let spin=0
  root.userData.trigger=()=>{spin=1.2}
  return t=>{
    if(spin>0)spin=Math.max(0,spin-.012)
    sphere.rotation.y+=.008+spin*.14
    const a=t*(1.6+spin*4)
    starPlane.position.set(Math.sin(a)*.54,Math.cos(a*.7)*.22,Math.cos(a)*.54)
    starPlane.scale.setScalar(.04+spin*.028)
  }
}

function starTent(root){
  // Cozy reading teepee with warm fairy lights & cushion inside!
  const poleMat=new T.MeshStandardMaterial({color:0xb56d3d,roughness:.75})
  const tentMat=new T.MeshStandardMaterial({color:0xfff4dd,roughness:.85,side:T.DoubleSide})
  const trimMat=new T.MeshStandardMaterial({color:0xffb85c,roughness:.6})
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5
    const pole=new T.Mesh(new T.CylinderGeometry(.035,.045,2.45,8),poleMat)
    pole.position.set(Math.sin(a)*.48,1.15,Math.cos(a)*.48)
    pole.rotation.set(-Math.cos(a)*.38,0,Math.sin(a)*.38)
    root.add(pole)
  }
  const canopy=new T.Mesh(new T.ConeGeometry(1.06,2.1,5,1,true,0,Math.PI*1.62),tentMat)
  canopy.position.set(0,1.06,0)
  canopy.rotation.y=.6
  root.add(canopy)
  disc(root,0xf7c97e,0,.05,0,.92,.1)
  ball(root,coral,-.24,.22,-.12,.36,.18,.32)
  ball(root,mint,.28,.2,.05,.32,.16,.3)
  const star=ball(root,new T.MeshStandardMaterial({color:0xffe478,emissive:0xffa732,emissiveIntensity:.8}),0,2.22,0,.15)
  const tentLight=new T.PointLight(0xffcf70,.45,3.5,1.6)
  tentLight.position.set(0,1.15,0)
  root.add(tentLight)
  const fairyLights=[]
  for(let i=0;i<6;i++){
    const a=i*Math.PI*2/6
    const b=ball(root,new T.MeshBasicMaterial({color:i%2?0xffe98a:0xffa4b8}),Math.sin(a)*.62,1.15+Math.sin(i)*.15,Math.cos(a)*.62,.04)
    b.castShadow=false
    fairyLights.push(b)
  }
  let glow=0
  root.userData.trigger=()=>{glow=1.4}
  return t=>{
    if(glow>0)glow=Math.max(0,glow-.012)
    star.material.emissiveIntensity=.75+.25*Math.sin(t*3)+glow*1.2
    tentLight.intensity=.45+glow*2.4
    fairyLights.forEach((b,i)=>{b.scale.setScalar(.034+.016*Math.sin(t*5+i)+glow*.015)})
  }
}

function teaStand(root){
  // 3-tier honey afternoon tea & cookie stand!
  disc(root,gold,0,.05,0,.38,.1)
  disc(root,gold,0,.72,0,.045,1.35)
  const tiers=[[.34,.52],[.82,.42],[1.22,.3]]
  const treats=group(root)
  tiers.forEach(([y,r],idx)=>{
    disc(root,cream,0,y,0,r,.055)
    disc(root,gold,0,y-.03,0,r*.96,.02)
    const count=idx===2?3:5
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count+idx
      const rad=r*.58
      const c=[0xffb647,0xff7f96,0x7cd8be,0xf49a54][(i+idx)%4]
      ball(treats,c,Math.cos(a)*rad,y+.08,Math.sin(a)*rad,.11,.08,.11)
    }
  })
  ball(root,gold,0,1.42,0,.08)
  let hop=0
  root.userData.trigger=()=>{hop=1}
  return t=>{
    if(hop>0){
      hop=Math.max(0,hop-.028)
      treats.position.y=Math.abs(Math.sin(hop*Math.PI*3))*.14*hop
    }else treats.position.y=0
  }
}

export const pieces={
  pouf:{room:0,x:-4.5,z:1.25,w:1.36,d:1.36,h:.66,build:pouf},
  plant:{room:2,x:-4.75,z:2.65,w:1.54,d:1.54,h:2.02,build:plant},
  easel:{room:3,x:-3.75,z:-2.35,w:1.3,d:1.05,h:1.91,build:easel},
  piano:{room:1,x:3.65,z:3.8,w:2.12,d:1.1,h:1.6,build:piano},
  rug:{room:3,x:0,z:0,w:5.22,d:4.78,h:.047},
  record:{room:0,x:4.3,z:3.1,w:1.2,d:1.2,h:1.65,build:recordPlayer},
  globe:{room:3,x:4.25,z:-3.1,w:1.2,d:1.2,h:1.68,build:starGlobe},
  tent:{room:1,x:-4.1,z:2.8,w:2.1,d:2.1,h:2.35,build:starTent},
  fountain:{room:2,x:-4.1,z:-2.8,w:1.25,d:1.25,h:1.5,build:teaStand}
}
