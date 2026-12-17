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
  frame.userData.fixtureId='window'
  const view=new T.MeshBasicMaterial({color:0x9edfff})
  root.userData.window={frame,view}
  box(frame,view,0,0,0,4.69,2.32,.046,0).castShadow=false
  for(const dx of [-2.32,0,2.32])box(frame,ivory,dx,0,.08,.092,2.42,.11)
  for(const y of [-1.16,.16,1.16])box(frame,ivory,0,y,.08,4.75,.095,.125)
  box(frame,oak,0,-1.26,.12,5.2,.12,.47)
  box(frame,walnut,0,1.31,.2,5.32,.086,.097)
  const curtains=[]
  for(const side of [-1,1]){
    const cGrp=group(frame,0,0,0)
    for(let j=0;j<3;j++){
      box(cGrp,shade,(1.95+j*.217)*side,.02,.235,.29,2.6,.24,.115)
    }
    box(cGrp,ivory,2.15*side,-.41,.36,.76,.108,.08)
    curtains.push({node:cGrp,side})
  }
  let drawn=false
  frame.userData.fixtureAction=()=>{
    drawn=!drawn
    for(const {node,side} of curtains){
      node.position.x=drawn?-side*.92:0
      node.scale.x=drawn?1.22:1
    }
    return drawn?'drawn':'open'
  }
}
function plant(root,x,z){
  const pot=group(root,x,0,z)
  pot.userData.fixtureId='houseplant'
  disc(pot,0xd36849,0,.38,0,.41,.76)
  disc(pot,ivory,0,.72,0,.465,.14)
  disc(pot,walnut,0,.81,0,.384,.046)
  const foliage=group(pot,0,0,0)
  disc(foliage,sea,0,1.25,0,.039,1.16)
  const blooms=[]
  for(let i=0;i<8;i++){
    const stem=group(foliage,0,.94+i*.118,0)
    stem.rotation.y=i*2.39
    ball(stem,[0x3b9a68,0x78b74f,0x549f79][i%3],.3,.27,0,.173,.542,.234).rotation.z=-.85
    if(i>=5){
      const fl=ball(stem,i%2?0xffd858:0xff89a4,.52,.42,0,.095,.095,.095)
      fl.visible=false
      blooms.push(fl)
    }
  }
  const drops=Array.from({length:6},(_,i)=>{
    const d=ball(pot,0x72dbff,Math.cos(i*1.1)*.24,2.1,Math.sin(i*1.1)*.24,.045,.07,.045)
    d.castShadow=false
    d.visible=false
    return d
  })
  let watered=0,anim=0
  pot.userData.fixtureAction=()=>{
    watered++
    anim=1
    blooms.forEach((fl,i)=>{fl.visible=i<watered})
    const step=()=>{
      anim=Math.max(0,anim-.045)
      foliage.scale.set(1+Math.sin(anim*Math.PI*3)*.08*anim,1+Math.sin(anim*Math.PI*2)*.1*anim,1+Math.sin(anim*Math.PI*3)*.08*anim)
      drops.forEach((d,i)=>{
        d.visible=anim>.05
        const p=(1-anim+i*.12)%1
        d.position.y=2.35-p*1.45
      })
      if(anim>0)requestAnimationFrame(step)
      else{foliage.scale.set(1,1,1);drops.forEach(d=>{d.visible=false})}
    }
    step()
    return Math.min(watered,blooms.length)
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
  const tvCanvas=document.createElement('canvas')
  tvCanvas.width=tvCanvas.height=256
  const tvCtx=tvCanvas.getContext('2d')
  const tvTex=new T.CanvasTexture(tvCanvas)
  tvTex.colorSpace=T.SRGBColorSpace
  tvTex.generateMipmaps=false
  tvTex.minFilter=T.LinearFilter

  const channels=[
    ['萌萌大冒险卡通',(c,t)=>{
      c.fillStyle='#57aff1';c.fillRect(0,0,256,256)
      const cx=(t*24)%300-44
      for(let i=0;i<3;i++)circle(c,cx+i*14,44,14,'#fffef2')
      circle(c,206,290,144,'#54c197');circle(c,24,303,134,'#2b997c')
      c.fillStyle='#ef9f5a';c.fillRect(0,215,256,41)
      c.fillStyle='#9ed64a';c.fillRect(0,209,256,15)
      for(let j=0;j<3;j++){
        const cy=112-j*30+Math.sin(t*4+j)*7
        circle(c,152+j*36,cy,14,'#c77b20');circle(c,152+j*36,cy-2,11,'#ffe565')
      }
      const hop=Math.abs(Math.sin(t*4.5))*22
      const bx=90+Math.sin(t*1.6)*14,by=166-hop
      circle(c,bx,by,34,'#168ee5')
      for(const side of [-1,1]){circle(c,bx+side*22,by+30,12,'#8c573d');circle(c,bx+side*30,by-82,18,'#905538')}
      circle(c,bx,by-54,44,'#af724c')
      for(const side of [-1,1])circle(c,bx+side*18,by-57,5.5,'#351e1a')
      circle(c,bx,by-38,18,'#ffbf88');circle(c,bx,by-42,8.5,'#311c1c')
    }],
    ['海湾冲浪实况',(c,t)=>{
      c.fillStyle='#54cbf0';c.fillRect(0,0,256,140)
      c.fillStyle='#1995b8';c.fillRect(0,140,256,116)
      circle(c,205,46,24+Math.sin(t*2)*2,'#ffe37a')
      for(let i=0;i<7;i++){
        const wx=((i*44+t*26)%300)-22
        circle(c,wx,165+Math.sin(t*3+i)*8,22,'#7ae6f5')
      }
      const bx=128+Math.sin(t*1.3)*28,by=148+Math.sin(t*3.6)*6
      c.save();c.translate(bx,by);c.rotate(Math.sin(t*3.6)*.1)
      c.fillStyle='#e84a3c';c.beginPath();c.moveTo(-26,0);c.lineTo(26,0);c.lineTo(14,14);c.lineTo(-14,14);c.fill()
      c.fillStyle='#fff6dc';c.beginPath();c.moveTo(0,-54);c.lineTo(30,-2);c.lineTo(0,-2);c.fill()
      c.restore()
    }],
    ['游乐场晚霞摩天轮',(c,t)=>{
      const g=c.createLinearGradient(0,0,0,256)
      g.addColorStop(0,'#6d5aa6');g.addColorStop(.55,'#f79a6b');g.addColorStop(1,'#ffd782')
      c.fillStyle=g;c.fillRect(0,0,256,256)
      c.strokeStyle='#fff4d2';c.lineWidth=7
      c.beginPath();c.arc(128,124,72,0,Math.PI*2);c.stroke()
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+t*.55
        circle(c,128+Math.cos(a)*72,124+Math.sin(a)*72,11,['#ff6b81','#ffd166','#2ec4b6','#6fa8ff'][i%4])
      }
      circle(c,128,124,10,'#fff4d2')
    }],
    ['午夜 FM 98.6 星空电台',(c,t)=>{
      c.fillStyle='#161a3d';c.fillRect(0,0,256,256)
      circle(c,192,58,28,'#ffe694');circle(c,204,49,24,'#161a3d')
      for(let i=0;i<24;i++){
        const r=1.5+Math.abs(Math.sin(t*2.4+i))*2.1
        circle(c,(i*47)%240+8,(i*29)%170+8,r,'#fff7cc')
      }
      c.strokeStyle='#ff8fa3';c.lineWidth=4.5;c.beginPath()
      for(let x=12;x<244;x+=6){
        const y=188+Math.sin(x*.09+t*5)*18*Math.sin((x/256)*Math.PI)
        if(x===12)c.moveTo(x,y);else c.lineTo(x,y)
      }
      c.stroke()
      c.fillStyle='#ffe28a';c.font='bold 22px Arial';c.textAlign='center';c.fillText('FM 98.6',128,234)
    }],
    ['萌萌美食厨房秀',(c,t)=>{
      c.fillStyle='#ffe8c2';c.fillRect(0,0,256,256)
      c.fillStyle='#78c9ae';c.fillRect(0,174,256,82)
      c.fillStyle='#3d3448';c.fillRect(58,162,140,22);c.fillRect(192,166,46,12)
      const flip=Math.abs(Math.sin(t*3.2))
      const py=146-flip*78
      c.save();c.translate(128,py);c.rotate(flip*Math.PI)
      c.fillStyle='#f6bc5c';c.beginPath();c.ellipse(0,0,46,16,0,0,Math.PI*2);c.fill()
      c.fillStyle='#c96d29';c.beginPath();c.ellipse(0,-4,40,9,0,0,Math.PI*2);c.fill()
      c.restore()
      for(let i=0;i<5;i++){
        const sy=78+Math.sin(t*5+i)*14
        circle(c,52+i*38,sy,6,'#ff9a3c')
      }
      c.fillStyle='#b84a28';c.font='bold 22px Microsoft YaHei,sans-serif';c.textAlign='center';c.fillText('🍳 美食大作战',128,44)
    }],
    ['晚安星光音乐会',(c,t)=>{
      const g=c.createLinearGradient(0,0,0,256)
      g.addColorStop(0,'#272357');g.addColorStop(1,'#533d82')
      c.fillStyle=g;c.fillRect(0,0,256,256)
      const cols=['#ff8fa3','#ffd166','#72efdd','#a5b4fc','#fca5a5','#fde047']
      for(let i=0;i<6;i++){
        const h=34+Math.abs(Math.sin(t*4.5+i*.9))*88
        c.fillStyle=cols[i]
        c.fillRect(24+i*36,216-h,24,h)
      }
      circle(c,128,62,24,'#fff2b2')
      circle(c,140,54,20,'#322a66')
      c.fillStyle='#fff6d8';c.font='bold 20px Arial';c.textAlign='center';c.fillText('♪ LIVE CONCERT ♪',128,242)
    }]
  ]
  const chGlows=[0x68c6ff,0x3bd8f5,0xffaa64,0x8598ff,0xffbe68,0xc494ff]
  let chIdx=0,lastTvDraw=-1,tvOn=true,antennaBounce=0
  const tvLight=new T.PointLight(chGlows[0],0,6.5,1.6)
  tvLight.position.set(0,1.65,1.15)
  cabinet.add(tvLight)
  const screen=new T.MeshBasicMaterial({map:tvTex})
  function drawTv(t,force=false){
    if(!force&&t-lastTvDraw<.08)return
    lastTvDraw=t
    if(!tvOn){
      tvCtx.fillStyle='#1f2230';tvCtx.fillRect(0,0,256,256)
      tvCtx.fillStyle='#ffffff22';tvCtx.fillRect(36,28,74,18)
      tvTex.needsUpdate=true
      tvLight.intensity=0
      return
    }
    channels[chIdx][1](tvCtx,t)
    tvTex.needsUpdate=true
    tvLight.color.setHex(chGlows[chIdx])
    tvLight.intensity=1.2+Math.sin(t*4)*.15
    if(antennaBounce>0){
      antennaBounce=Math.max(0,antennaBounce-.06)
      antennas.forEach((a,i)=>{a.rotation.z=(i===0?1:-1)*.66+Math.sin(t*36)*.22*antennaBounce})
    }
  }
  const antennas=[]
  box(cabinet,night,-.16,1.65,.364,1.69,1.17,.105,.05)
  box(cabinet,screen,-.16,1.65,.424,1.54,1.04,.03,0).castShadow=false
  const dialGroup=group(cabinet,0,0,0)
  dialGroup.userData.fixtureId='tvdial'
  const knobs=[]
  for(const y of [1.45,1.91]){
    disc(dialGroup,ivory,.858,y,.373,.14,.124).rotation.x=Math.PI/2
    const k=box(dialGroup,walnut,.858,y,.443,.042,.17,.042)
    k.rotation.z=.62
    knobs.push(k)
  }
  dialGroup.userData.fixtureAction=()=>{
    tvOn=true
    chIdx=(chIdx+1)%channels.length
    antennaBounce=1
    drawTv(performance.now()*.001,true)
    knobs.forEach(k=>{k.rotation.z+=.75})
    return channels[chIdx][0]
  }
  root.userData.nextTvChannel=dialGroup.userData.fixtureAction
  root.userData.toggleTvPower=()=>{
    tvOn=!tvOn
    antennaBounce=.7
    drawTv(performance.now()*.001,true)
    return tvOn?channels[chIdx][0]:null
  }
  root.userData.tickTv=t=>drawTv(t,false)
  for(const s of [-1,1]){
    const rod=group(cabinet,s*.214,2.24,0)
    rod.rotation.z=-s*.66
    box(rod,night,0,.36,0,.036,.73,.038)
    ball(rod,honey,0,.74,0,.067)
    antennas.push(rod)
  }
  drawTv(0,true)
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
    cushion.userData.fixtureId='cushion'
    cushion.userData.fixtureAction=()=>{
      let p=1
      const hop=()=>{
        p=Math.max(0,p-.065)
        cushion.position.y=1.366+Math.sin(p*Math.PI)*.34
        cushion.rotation.z=s*.23+Math.sin(p*Math.PI*2)*.26
        cushion.scale.set(1+.18*Math.sin(p*Math.PI),1-.14*Math.sin(p*Math.PI),1+.14*Math.sin(p*Math.PI))
        if(p>0)requestAnimationFrame(hop)
        else{cushion.position.y=1.366;cushion.rotation.z=s*.23;cushion.scale.set(1,1,1)}
      }
      hop()
    }
    box(cushion,s<0?salmon:honey,0,0,0,.82,.82,.37,.174)
    for(let i=0;i<6;i++){
      ball(cushion,ivory,.166*Math.sin(i*Math.PI/3),.166*Math.cos(i*Math.PI/3),.186,.093,.093,.049)
    }
    ball(cushion,oak,0,0,.2,.1,.1,.051)
  }
  // Cozy warm peach-cream knit sofa throw blanket! Folded on armrest at rest, drapes OVER lounging plushie's legs!
  const throwFolded=group(sofa,2.08,1.38,.25)
  box(throwFolded,cloth(0xffc996),0,.08,0,.64,.14,1.22,.06)
  box(throwFolded,ivory,0,.13,0,.65,.05,.24,.02)
  const throwDraped=group(sofa,-.44,1.5,.22)
  throwDraped.rotation.z=.08
  box(throwDraped,cloth(0xffc996),0,0,0,.92,.24,.96,.12)
  box(throwDraped,ivory,.38,.08,0,.18,.12,.98,.05)
  for(let i=-1;i<=1;i++)box(throwDraped,salmon,i*.22,.125,.02,.06,.014,.62,0)
  throwDraped.visible=false
  root.userData.setSofaBlanket=on=>{
    throwDraped.visible=!!on
    throwFolded.visible=!on
  }
  root.userData.tuckSofaBlanket=()=>{
    if(!throwDraped.visible)return
    throwDraped.scale.set(1.06,.9,1.05)
    setTimeout(()=>throwDraped.scale.set(1,1,1),220)
  }
  block(-.38,-3.53,4.77,1.8)
  television(root)
  block(-4.28,-3.51,2.68,1.57)
  plant(root,2.56,-3.45)
  block(2.56,-3.45,.93,.93)
  return {
    sofa:{
      x:-.38,y:1,z:-3.18,yaw:0,approach:[-.38,-1.86],
      lounge:{x:-.06,y:1.0,z:-3.32,yaw:-Math.PI/2,approach:[-.38,-1.86]},
      slots:[
        {x:-.38,y:1,z:-3.18,yaw:0,approach:[-.38,-1.86]},
        {x:-1.56,y:1,z:-3.18,yaw:.18,approach:[-1.56,-1.86]},
        {x:.76,y:1,z:-3.18,yaw:-.18,approach:[.76,-1.86]}
      ]
    },
    tv:{x:-4.28,y:1.62,z:-3.51,yaw:.22,approach:[-3.8,-1.82]}
  }
}

export function furnishBedroom(root,block){
  windowView(root,1.7,0x9891d8)
  rug(root,1.7,.34,5.58,4.47,'#648bc4')
  const bed=group(root,-2.48,0,-2.55)
  block(-2.48,-2.55,3.03,4.12)
  box(bed,oak,0,.43,0,3.03,.39,4.12,.15)
  const mattress=group(bed,0,0,0)
  box(mattress,ivory,0,.76,0,2.96,.32,4.01,.15)
  box(bed,oak,0,1.2,-1.93,3.02,1.58,.23,.1)
  box(bed,cloth(0x9f93de),0,1.38,-1.78,2.59,.94,.19,.09)
  box(mattress,ivory,0,.995,-1.27,2.4,.2,.9,.1)
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const top=end<0?2.11:.9
      disc(bed,oak,side*1.39,top/2,end*1.89,.126,top)
      ball(bed,honey,side*1.39,top,end*1.89,.169)
    }
  }
  box(mattress,cloth(0x779de9),0,.979,1.57,2.96,.235,.84,.115)
  box(mattress,0xa8dbff,0,1.09,1.19,2.97,.127,.215,.06)
  for(let i=-4;i<=4;i++)box(mattress,ivory,i*.299,1.1,1.63,.114,.021,.114).rotation.y=Math.PI/4
  root.userData.tickBed=(t,jumping)=>{
    if(jumping){
      const dip=Math.max(0,-Math.sin(t*6.8))
      mattress.scale.set(1+dip*.025,1-dip*.1,1+dip*.025)
      mattress.position.y=-dip*.05
    }else{
      mattress.scale.set(1,1,1)
      mattress.position.y=0
    }
  }

  // Daily pulled-up cozy starry blue quilts for both left & right bed sleep slots!
  const quilts=[-0.64,0.64].map(qx=>{
    const q=group(bed,qx,1.26,.22)
    box(q,cloth(0x779de9),0,0,0,1.28,.34,1.38,.16)
    box(q,0xa8dbff,0,.13,-.55,1.28,.16,.28,.08)
    for(const sx of [-.32,0,.32])box(q,0xfff3dd,sx,.18,.08,.09,.014,.09).rotation.y=.78
    q.visible=false
    return q
  })
  root.userData.setBlankets=(s0,s1)=>{
    quilts[0].visible=!!s0
    quilts[1].visible=!!s1
  }
  root.userData.tuckBlanket=slot=>{
    const q=quilts[slot]
    if(!q||!q.visible)return
    q.scale.set(1.06,.92,1.04)
    setTimeout(()=>q.scale.set(1,1,1),220)
  }

  // The clownfish cushion from the family album.
  const fish=group(bed,.99,1.165,-.3)
  fish.rotation.set(-.72,-.2,0)
  fish.userData.fixtureId='clownfish'
  fish.userData.fixtureAction=()=>{
    let p=1
    const flip=()=>{
      p=Math.max(0,p-.055)
      fish.position.y=1.165+Math.sin(p*Math.PI)*.48
      fish.rotation.set(-.72+p*Math.PI*2,-.2,Math.sin(p*Math.PI)*.25)
      fish.scale.set(1+.18*Math.sin(p*Math.PI),1-.14*Math.sin(p*Math.PI),1+.14*Math.sin(p*Math.PI))
      if(p>0)requestAnimationFrame(flip)
      else{fish.position.y=1.165;fish.rotation.set(-.72,-.2,0);fish.scale.set(1,1,1)}
    }
    flip()
  }
  ball(fish,0xff812d,0,0,0,.39,.236,.164)
  ball(fish,ivory,-.06,0,0,.064,.244,.173)
  ball(fish,0xff812d,.374,0,0,.116,.187,.07)
  ball(fish,night,-.228,.034,.128,.042)

  const stand=group(root,-4.93,0,-3.69)
  stand.userData.fixtureId='bedlamp'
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
  let lampBoost=0,lastNight=0
  stand.userData.fixtureAction=()=>{
    lampBoost=lampBoost?0:1
    lamp.emissiveIntensity=.18+lastNight+lampBoost*.85
    light.intensity=.25+4*lastNight+lampBoost*3.2
    return lampBoost
  }
  root.userData.setNight=amount=>{
    lastNight=amount
    lamp.emissiveIntensity=.18+amount+lampBoost*.85
    light.intensity=.25+4*amount+lampBoost*3.2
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
  const muralFrame=group(root,-2.48,3.2,-4.765)
  muralFrame.userData.fixtureId='mural'
  box(muralFrame,oak,0,0,0,1.93,1.93,.146)
  box(muralFrame,new T.MeshBasicMaterial({map:mural}),0,0,.086,1.73,1.73,.038,0)
  plant(root,4.94,-3.47)
  block(4.94,-3.47,.93,.93)
  const chest=group(root,1.7,0,-4)
  chest.userData.fixtureId='dresser'
  block(1.7,-4,3.8,1.2)
  box(chest,oak,0,.58,0,3.8,1.16,1.2,.072)
  const drawers=[]
  for(let i=-1;i<=1;i++){
    const dr=group(chest,i*1.21,0,0)
    box(dr,[ivory,mint,ivory][i+1],0,.57,.606,1.14,.94,.076)
    ball(dr,walnut,0,.68,.663,.072)
    box(dr,oak,0,.38,.12,1.06,.56,.88,.02)
    drawers.push(dr)
    box(chest,[salmon,honey,night][i+1],-1.21,1.16+.067*(i+1.5),0,.82,.066,.56).rotation.y=i*.18
  }
  let drawerOpen=false
  chest.userData.fixtureAction=()=>{
    drawerOpen=!drawerOpen
    const target=drawerOpen?.42:0
    const anim=()=>{
      const cur=drawers[1].position.z
      const next=cur+(target-cur)*.24
      drawers[1].position.z=Math.abs(target-next)<.01?target:next
      if(drawers[1].position.z!==target)requestAnimationFrame(anim)
    }
    anim()
    return drawerOpen
  }
  const clock=group(chest,1.24,1.55,0)
  clock.userData.fixtureId='alarm'
  clock.userData.fixtureAction=()=>{
    clock.rotation.z=.22
    setTimeout(()=>clock.rotation.z=-.2,90)
    setTimeout(()=>clock.rotation.z=.14,180)
    setTimeout(()=>clock.rotation.z=0,270)
  }
  for(const side of [-1,1]){
    ball(clock,salmon,side*.24,.257,0,.147)
    ball(clock,walnut,side*.19,-.33,0,.092)
  }
  disc(clock,salmon,0,0,0,.38,.24).rotation.x=Math.PI/2
  disc(clock,ivory,0,0,.128,.31,.036).rotation.x=Math.PI/2
  box(clock,night,0,.125,.152,.033,.25,.027)
  box(clock,night,.083,0,.152,.177,.036,.026)
  return {
    bed:{
      x:-2.48,y:.92,z:-2.55,yaw:0,approach:[-2.48,.55],
      slots:[
        {x:-3.12,y:.92,z:-2.55,yaw:.04,approach:[-3.12,.55]},
        {x:-1.84,y:.92,z:-2.55,yaw:-.04,approach:[-1.84,.55]}
      ]
    }
  }
}
