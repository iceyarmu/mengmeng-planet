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
  // Two warm cocoa mugs on the breakfast table!
  for(const mx of [-.95,.95]){
    const mug=group(tableRoot,mx,1.07,-.15)
    disc(mug,mint,0,.12,0,.11,.24)
    disc(mug,0x7d4525,0,.245,0,.095,.012)
    ball(mug,mint,.11,.12,0,.06,.07,.03)
  }
  const bowl=group(tableRoot,0,0,0)
  bowl.userData.fixtureId='fruitbowl'
  bowl.userData.fixtureAction=()=>{
    bowl.position.y=.14
    setTimeout(()=>bowl.position.y=0,220)
  }
  disc(bowl,ivory,0,1.15,0,.47,.125)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    const x=.234*Math.cos(a),z=.234*Math.sin(a)
    ball(bowl,i%2?gold:coral,x,1.36,z,.18)
    ball(bowl,0x438b4f,x+.07,1.55,z,.105,.035,.052).rotation.z=.42
  }
  for(const [x,z] of [[2.25,2.43],[5.35,2.43]]){
    disc(root,honey,x,.28,z,.25,.56)
    disc(root,teal,x,.57,z,.43,.16)
    block(x,z,.86,.86)
  }
  return {
    x:3.8,y:.66,z:3.33,yaw:0,approach:[3.8,1.55],
    slots:[
      {x:2.25,y:.66,z:2.43,yaw:1.04,approach:[2.25,1.38]},
      {x:5.35,y:.66,z:2.43,yaw:-1.04,approach:[5.35,1.38]}
    ]
  }
}

export function furnishKitchen(root,block){
  // Dual-burner cozy kitchen range with glowing gas flames, liftable pot lid, frying skillet & baking oven!
  cabinet(root,-3.75,3.78,1.33)
  block(-3.75,-4.05,3.85,1.48)
  const range=group(root,-3.75,0,-4.05)
  box(range,ivory,0,.61,.68,1.33,1.08,.135,.06)
  const ovenWindowMat=new T.MeshStandardMaterial({color:navy,emissive:0xff8f2e,emissiveIntensity:0,roughness:.25})
  box(range,ovenWindowMat,0,.506,.756,1.12,.6,.06)
  const ovenLight=new T.PointLight(0xff9a3c,0,2.8,1.6)
  ovenLight.position.set(0,.52,1.05)
  range.add(ovenLight)
  box(range,honey,0,.842,.85,1,.09,.105)
  const stoveKnobs=[]
  for(const x of [-.42,0,.42]){
    const k=ball(range,coral,x,1,.76,.075)
    stoveKnobs.push(k)
  }

  // Stove top grates + glowing gas burner rings (left for enamel pot, right for skillet!)
  function makeBurner(bx,bz,r){
    const b=group(range,bx,1.255,bz)
    disc(b,navy,0,0,0,r,.032)
    const flames=[]
    const blueMat=new T.MeshBasicMaterial({color:0x4fd2ff,transparent:true,opacity:.92})
    const amberMat=new T.MeshBasicMaterial({color:0xff9c38,transparent:true,opacity:.92})
    for(let i=0;i<10;i++){
      const a=i*Math.PI*2/10
      const f=ball(b,i%2?amberMat:blueMat,Math.cos(a)*(r*.76),.045,Math.sin(a)*(r*.76),.036,.075,.036)
      f.castShadow=false
      f.visible=false
      flames.push({mesh:f,a,i})
    }
    return {group:b,flames}
  }
  const leftBurner=makeBurner(-.34,-.02,.44)
  const rightBurner=makeBurner(.48,.06,.37)
  const burnerLight=new T.PointLight(0xff9c3c,0,3.6,1.5)
  burnerLight.position.set(.05,1.52,.15)
  range.add(burnerLight)

  // Left burner: Enamel soup pot with visible simmering broth & liftable lid!
  const pot=group(range,-.34,0,-.02)
  pot.userData.fixtureId='pot'
  disc(pot,coral,0,1.53,0,.41,.46)
  const potRim=new T.Mesh(new T.TorusGeometry(.41,.024,10,36),new T.MeshStandardMaterial({color:navy,roughness:.4}))
  potRim.rotation.x=Math.PI/2
  potRim.position.y=1.762
  pot.add(potRim)
  const brothMat=new T.MeshStandardMaterial({color:0xf3a13b,emissive:0x662a00,emissiveIntensity:.22,roughness:.24})
  const broth=disc(pot,brothMat,0,1.745,0,.392,.032)
  const soupBubbles=Array.from({length:6},(_,i)=>{
    const m=ball(pot,0xffe6a6,Math.cos(i*1.1)*.18,1.765,Math.sin(i*1.1)*.18,.04,.028,.04)
    m.castShadow=false
    m.visible=false
    return m
  })
  const lid=group(pot,0,1.8,0)
  ball(lid,ivory,0,0,0,.44,.095,.44)
  ball(lid,oak,0,.128,0,.115,.085,.115)
  for(const side of [-1,1])box(pot,oak,side*.47,1.65,0,.26,.09,.16)

  // Right burner: Cast-iron frying skillet with wooden handle!
  const skillet=group(range,.48,1.3,.06)
  skillet.userData.fixtureId='skillet'
  disc(skillet,0x34384a,0,.04,0,.35,.08)
  disc(skillet,0x494f66,0,.078,0,.31,.015)
  const handle=group(skillet,0,.06,.34)
  handle.rotation.y=.22
  box(handle,oak,0,0,.24,.09,.065,.46,.025)
  let skilletBounce=0
  skillet.userData.fixtureAction=()=>{skilletBounce=1}

  let rattle=0
  let studioState={potFire:0,panFire:0,lidOpen:0,ovenGlow:0,brothColor:0xf3a13b,hideDefaultItems:false,hideSkillet:false,casualCook:false}
  pot.userData.fixtureAction=()=>{rattle=1}
  const steamPuffs=Array.from({length:8},(_,i)=>{
    const mat=new T.MeshBasicMaterial({color:0xfff9f0,transparent:true,depthWrite:false,opacity:.45})
    const p=ball(pot,mat,0,2.05,0,.055,.08,.055)
    p.castShadow=false
    p.userData.seed=i/8
    return p
  })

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
  disc(range,ivory,-1.36,1.41,-.06,.2,.34)
  for(const tilt of [-.25,.24]){
    const spoon=group(range,-1.36,1.53,-.06)
    spoon.rotation.z=tilt
    disc(spoon,oak,0,.153,0,.029,.32)
    ball(spoon,honey,0,.38,0,.085,.143,.05)
  }
  // Cutting board & idle bread loaf on the right side of the counter
  const prepBoard=group(range,1.32,1.28,.04)
  box(prepBoard,ivory,0,0,0,1.02,.075,.72,.02)
  const idleBread=group(prepBoard,0,.06,0)
  ball(idleBread,honey,0,.04,0,.4,.19,.24)
  for(const dx of [-.18,0,.18])ball(idleBread,ivory,dx,.17,0,.045,.045,.11).rotation.y=.38

  // Dedicated anchor inside range for the 3D Interactive Cooking Studio!
  const studioStage=group(range,0,1.24,0)

  root.userData.setKitchenCook=patch=>{
    Object.assign(studioState,patch)
    idleBread.visible=!studioState.hideDefaultItems
    skillet.visible=!studioState.hideSkillet
    brothMat.color.setHex(studioState.brothColor)
  }
  root.userData.kitchenAnchors={
    range,pot,lid,skillet,prepBoard,studioStage,ovenWindowMat,ovenLight
  }

  // Animated hinged Mint Fridge with glowing stocked interior!
  const fridge=group(root,4.83,0,-4.05)
  fridge.userData.fixtureId='fridge'
  block(4.83,-4.05,1.72,1.55)
  box(fridge,teal,0,1.57,-.06,1.73,3.14,1.28,.18)
  // Interior illuminated cavity & colorful snacks
  const fridgeInterior=group(fridge,0,0,.56)
  box(fridgeInterior,0xeefcff,0,1.58,0,1.46,2.78,.1,0)
  for(const sy of [.75,1.35,1.95,2.52])box(fridgeInterior,0xbceef2,0,sy,.06,1.44,.05,.24,0)
  // Snacks inside fridge: milk, pudding, strawberries, honey jar
  disc(fridgeInterior,0xffffff,-.42,2.14,.08,.12,.34)
  disc(fridgeInterior,0x5cb3ff,-.42,2.33,.08,.07,.06)
  ball(fridgeInterior,0xff7ea0,.12,2.08,.08,.16,.12,.14)
  ball(fridgeInterior,0xfff3d4,.12,2.19,.08,.11,.06,.11)
  disc(fridgeInterior,gold,.46,1.54,.08,.13,.28)
  ball(fridgeInterior,coral,-.25,1.46,.08,.13,.13,.13)
  ball(fridgeInterior,0xff9e3d,.05,1.46,.08,.14,.14,.14)
  const fridgeLight=new T.PointLight(0xd8f8ff,0,3.2,1.6)
  fridgeLight.position.set(0,1.8,.88)
  fridge.add(fridgeLight)
  // Hinged doors on right side (+0.84)
  const fridgeDoorPivot=group(fridge,.84,0,.64)
  for(const [h,y] of [[1.84,.97],[1.15,2.53]]){
    box(fridgeDoorPivot,mint,-.84,y,.03,1.71,h,.26,.14)
    box(fridgeDoorPivot,ivory,-1.38,y,.195,.125,.55,.12,.06)
  }
  const note=group(fridgeDoorPivot,-.68,2.49,.19)
  note.rotation.z=.16
  box(note,milk,0,0,0,.62,.795,.03)
  ball(note,coral,0,.326,.04,.07)
  ball(note,gold,0,-.058,.029,.195,.16,.021)
  for(const side of [-1,1]){
    ball(note,gold,side*.145,.079,.029,.07,.07,.021)
    ball(note,navy,side*.07,-.039,.05,.023)
  }
  ball(note,oak,0,-.111,.048,.04,.029,.018)
  let fridgeOpenTarget=0,fridgeCloseTimer=null
  fridge.userData.fixtureAction=()=>{
    fridgeOpenTarget=fridgeOpenTarget>.5?0:1
    clearTimeout(fridgeCloseTimer)
    if(fridgeOpenTarget>.5){
      fridgeCloseTimer=setTimeout(()=>{fridgeOpenTarget=0},3200)
    }
    return fridgeOpenTarget>.5
  }

  root.userData.tickKitchen=t=>{
    const potHeat=Math.max(studioState.potFire,studioState.casualCook?.85:0,rattle*.6)
    const panHeat=studioState.panFire
    const lidAmt=Math.max(studioState.lidOpen,studioState.casualCook?.65:0)

    if(rattle>0)rattle=Math.max(0,rattle-.025)
    if(skilletBounce>0){
      skilletBounce=Math.max(0,skilletBounce-.05)
      skillet.position.y=1.3+Math.sin(skilletBounce*Math.PI)*.16
      skillet.rotation.x=-Math.sin(skilletBounce*Math.PI)*.22
    }else{
      skillet.position.y=1.3
      skillet.rotation.x=0
    }

    // Animate lid smoothly open/ajar or rattling
    lid.position.set(
      T.MathUtils.lerp(lid.position.x,-lidAmt*.54,.16),
      T.MathUtils.lerp(lid.position.y,lidAmt>.1?1.88-lidAmt*.42:1.8+Math.abs(Math.sin(t*28))*.09*rattle+Math.max(0,Math.sin(t*5))*.01,.16),
      T.MathUtils.lerp(lid.position.z,-lidAmt*.28,.16)
    )
    lid.rotation.z=T.MathUtils.lerp(lid.rotation.z,lidAmt>.1?lidAmt*.95:Math.sin(t*22)*.14*rattle,.16)

    // Animate gas burner flames!
    for(const [burner,heat] of [[leftBurner,potHeat],[rightBurner,panHeat]]){
      for(const {mesh,i} of burner.flames){
        mesh.visible=heat>.04
        if(!mesh.visible)continue
        const flick=.75+.35*Math.sin(t*24+i*1.7)
        mesh.scale.set(.034*(.7+heat*.4),.075*heat*flick,.034*(.7+heat*.4))
        mesh.position.y=.035+.03*heat*flick
      }
    }
    burnerLight.intensity=(potHeat+panHeat)*(1.45+.22*Math.sin(t*22))

    // Oven interior glow!
    ovenWindowMat.emissiveIntensity=studioState.ovenGlow*(1.35+.15*Math.sin(t*8))
    ovenLight.intensity=studioState.ovenGlow*2.4

    // Soup bubbles inside pot!
    soupBubbles.forEach((b,i)=>{
      b.visible=potHeat>.15
      if(!b.visible)return
      const f=(t*(1.4+potHeat)+i/soupBubbles.length)%1
      const s=Math.sin(f*Math.PI)*(0.6+potHeat*.65)
      b.position.y=1.765+f*.055
      b.scale.set(.042*s,.032*s,.042*s)
    })

    // Rising steam puffs
    for(const p of steamPuffs){
      const f=(t*(.48+potHeat*.45)+p.userData.seed)%1
      const ang=f*5+p.userData.seed*12
      p.position.set(Math.sin(ang)*(.14+potHeat*.08),1.92+f*(.95+potHeat*.55),Math.cos(ang)*(.12+potHeat*.06))
      const sc=(.7+f*.95)*(1+potHeat*.45)
      p.scale.set(.055*sc,.085*sc,.055*sc)
      p.material.opacity=(.32+potHeat*.38+rattle*.2)*Math.sin(Math.PI*f)
    }

    // Smoothly hinge fridge door open/closed
    const targetYaw=fridgeOpenTarget*1.32
    fridgeDoorPivot.rotation.y+=(targetYaw-fridgeDoorPivot.rotation.y)*.16
    fridgeLight.intensity=fridgeDoorPivot.rotation.y*1.8
  }

  cabinet(root,2.87,1.9)
  block(2.87,-4.05,1.96,1.48)
  plant(root,2.8,1.24,-4.055,1.63)
  const dining=breakfast(root,block)
  return {
    stove:{x:-3.75,z:-4.05,yaw:Math.PI,approach:[-3.75,-2.76]},
    dining
  }
}

function bookcase(root){
  const shelves=group(root,-3.82,0,-4.22)
  shelves.userData.fixtureId='bookcase'
  box(shelves,oak,0,2,-.403,3.62,4,.13)
  for(const x of [-1.77,0,1.77])box(shelves,honey,x,2,.026,.144,4,.945)
  const colors=[coral,navy,mint,ivory,teal,gold]
  const books=[]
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
        const bk=group(shelves,x,y+.06+h/2,.07)
        box(bk,color,0,0,0,.299,h,.718,.02)
        box(bk,honey,0,-.12,.362,.251,.043,.027,.009)
        books.push(bk)
      }
    }
  }
  let popped=null
  shelves.userData.fixtureAction=()=>{
    if(popped)popped.position.z=.07
    popped=books[Math.floor(Math.random()*books.length)]
    popped.position.z=.32
    setTimeout(()=>{if(popped){popped.position.z=.07;popped=null}},1600)
  }
}

export function furnishStudy(root,block){
  bookcase(root)
  block(-3.82,-4.22,3.8,1.04)
  table(root,3.75,-4.05,3.6,1.52,1.15,honey)
  block(3.75,-4.05,3.6,1.52)
  const desk=group(root,3.75,1.15,-4.05)
  box(desk,teal,0,.024,.17,1.55,.056,.929)
  const deskBook=group(desk,0,0,0)
  deskBook.userData.fixtureId='deskbook'
  const pages=[]
  for(const side of [-1,1]){
    const page=group(deskBook,side*.3,.136,.17)
    page.rotation.z=side*.126
    box(page,ivory,0,0,0,.599,.11,.821)
    for(let i=0;i<4;i++)box(page,honey,0,.06,i*.118-.195,.42,.01,.036,0)
    pages.push(page)
  }
  deskBook.userData.fixtureAction=()=>{
    let f=1
    const flip=()=>{
      f=Math.max(0,f-.08)
      pages[1].rotation.z=-.126+Math.sin(f*Math.PI)*.85
      if(f>0)requestAnimationFrame(flip)
      else pages[1].rotation.z=-.126
    }
    flip()
  }
  const globe=group(desk,-1.214,.66,-.122)
  globe.userData.fixtureId='deskglobe'
  globe.userData.fixtureAction=()=>{
    let n=0
    const spin=()=>{globe.rotation.y+=.28;if(++n<14)requestAnimationFrame(spin)}
    spin()
  }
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
  const lampGroup=group(desk,0,0,0)
  lampGroup.userData.fixtureId='desklamp'
  disc(lampGroup,teal,1.218,.054,0,.283,.108)
  disc(lampGroup,oak,1.218,.57,0,.046,1.054)
  box(lampGroup,oak,1.064,1.026,0,.393,.081,.076)
  const lamp=new T.MeshStandardMaterial({color:gold,emissive:0xffac37,emissiveIntensity:.36})
  ball(lampGroup,lamp,.878,.985,0,.344,.236,.344)
  disc(lampGroup,ivory,.878,.861,0,.325,.067)
  const deskLight=new T.PointLight(0xffb85c,.3,4.2,1.6)
  deskLight.position.set(.88,.72,.28)
  lampGroup.add(deskLight)
  let deskBoost=0,lastNight=0
  lampGroup.userData.fixtureAction=()=>{
    deskBoost=deskBoost?0:1
    lamp.emissiveIntensity=.36+lastNight*.94+deskBoost*.9
    deskLight.intensity=.3+lastNight*2.6+deskBoost*2.8
    return deskBoost
  }
  root.userData.setNight=amount=>{
    lastNight=amount
    lamp.emissiveIntensity=.36+amount*.94+deskBoost*.9
    deskLight.intensity=.3+amount*2.6+deskBoost*2.8
  }

  // Interactive swappable framed landscape paintings behind the reading desk!
  const paintings=[
    ['海湾晨光',c=>{
      c.fillStyle='#9bd7e4';c.fillRect(0,0,512,512)
      c.fillStyle='#fff2b8';c.beginPath();c.arc(341,148,83,0,Math.PI*2);c.fill()
      for(const [x,y,color] of [[460,553,'#3d9898'],[80,585,'#7dbf7d'],[330,695,'#f5be50']]){
        c.fillStyle=color;c.beginPath();c.arc(x,y,329,0,Math.PI*2);c.fill()
      }
    }],
    ['樱花岛晚霞',c=>{
      const g=c.createLinearGradient(0,0,0,512)
      g.addColorStop(0,'#7b62a8');g.addColorStop(.55,'#ff9ea8');g.addColorStop(1,'#ffe09e')
      c.fillStyle=g;c.fillRect(0,0,512,512)
      c.fillStyle='#fff4cc';c.beginPath();c.arc(170,190,62,0,Math.PI*2);c.fill()
      c.fillStyle='#ff7ea8';c.beginPath();c.arc(360,360,180,0,Math.PI*2);c.fill()
      c.fillStyle='#ffb7cf';c.beginPath();c.arc(120,410,150,0,Math.PI*2);c.fill()
      c.fillStyle='#ffe8f0'
      for(let i=0;i<18;i++){c.beginPath();c.arc((i*89)%480+16,(i*53)%320+40,6,0,Math.PI*2);c.fill()}
    }],
    ['星夜摩天轮',c=>{
      c.fillStyle='#1f2654';c.fillRect(0,0,512,512)
      c.fillStyle='#fff2b2'
      for(let i=0;i<24;i++){c.beginPath();c.arc((i*97)%490+10,(i*41)%290+14,3+(i%4),0,Math.PI*2);c.fill()}
      c.strokeStyle='#ffe48a';c.lineWidth=10;c.beginPath();c.arc(256,280,140,0,Math.PI*2);c.stroke()
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5
        c.fillStyle=['#ff6b81','#ffd166','#4cc9f0','#72efdd'][i%4]
        c.beginPath();c.arc(256+Math.cos(a)*140,280+Math.sin(a)*140,18,0,Math.PI*2);c.fill()
      }
    }],
    ['悉尼港月色',c=>{
      c.fillStyle='#19345c';c.fillRect(0,0,512,330)
      c.fillStyle='#1d587a';c.fillRect(0,330,512,182)
      c.fillStyle='#ffe79e';c.beginPath();c.arc(380,118,52,0,Math.PI*2);c.fill()
      c.fillStyle='#fff7e6'
      for(const [x,w,h] of [[140,110,120],[230,130,150],[320,90,95]]){
        c.beginPath();c.moveTo(x-w/2,330);c.quadraticCurveTo(x-w*.1,330-h,x+w/2,330);c.fill()
      }
      c.fillStyle='#ffe89c66';c.fillRect(340,360,84,12);c.fillRect(356,396,52,8)
    }]
  ]
  const paintingMats=paintings.map(([,fn])=>cloth(fn))
  let artIdx=0
  const artFrame=group(desk,0,2.12,-.696)
  artFrame.userData.fixtureId='painting'
  box(artFrame,oak,0,0,0,2.58,1.82,.14)
  box(artFrame,ivory,0,0,.084,2.401,1.64,.045)
  const artCanvas=box(artFrame,paintingMats[0],0,0,.118,2.231,1.47,.042,0)
  artFrame.userData.fixtureAction=()=>{
    artIdx=(artIdx+1)%paintings.length
    artCanvas.material=paintingMats[artIdx]
    return paintings[artIdx][0]
  }

  // Low cozy reading nook daybed — now genuinely sittable & loungeable!
  block(-4.16,3.12,2.68,1.97)
  const nook=group(root,-4.16,0,3.12)
  box(nook,teal,0,.347,0,2.68,.692,1.97,.305)
  box(nook,mint,0,.691,0,2.65,.414,1.91,.206)
  box(nook,gold,-.74,1.161,.072,.602,.84,1.036,.244).rotation.z=.39
  for(const side of [-1,1]){
    box(nook,coral,.492+side*.26,.959,.05,.543,.117,.83).rotation.z=side*.12
    box(nook,milk,.492+side*.26,1.024,.05,.475,.071,.771).rotation.z=side*.12
  }
  plant(root,4.58,0,3.29,1.79)
  block(4.58,3.29,.92,.92)
  return {
    desk:{x:3.75,z:-4.05,yaw:Math.PI,approach:[3.75,-2.45]},
    nook:{
      x:-4.16,y:.91,z:3.12,yaw:Math.PI/2,approach:[-4.16,1.52],
      lounge:{x:-4.08,y:.91,z:3.12,yaw:Math.PI/2,approach:[-4.16,1.52]}
    }
  }
}
