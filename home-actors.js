import * as T from 'three'
import {ball, box, disc, group, paint, addFleece} from './art.js'
import plushUrl from './plush.jpg'
import {names,readSave} from './world-save.js'
import {buildBubu} from './bubu-actor.js'
import {buildCauliflower,buildCarrot} from './veggie-actors.js'

const {sin,cos}=Math
const denim=0x075ac5
const ivory=0xffe9b5
const ink=0x251d24
const cream=0xffedbf
const scarlet=0xe4353e
const family=[
  {height:1.90, fur:0xb88360, nosePad:0xd7a16c},
  {height:2.05, fur:0x80462e, nosePad:0xb47248},
  {height:1.55, fur:0xffebc0, nosePad:0xfff1d5, top:0xffcd28},
  {height:1.25, fur:0xd99a5f, nosePad:0xffcd8d, top:scarlet}
]
let plush
export const actorsReady=new Promise(resolve=>{
  plush=new T.TextureLoader().load(plushUrl,resolve)
})
plush.colorSpace=T.SRGBColorSpace
plush.wrapS=plush.wrapT=T.RepeatWrapping
plush.repeat.set(5,3)

function mesh(parent,geometry,material,x=0,y=0,z=0){
  const item=new T.Mesh(geometry,material)
  item.position.set(x,y,z)
  item.castShadow=item.receiveShadow=true
  parent.add(item)
  return item
}
function piping(parent,color,width,points){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const tube=new T.TubeGeometry(path,points.length*4,width,7)
  return mesh(parent,tube,new T.MeshStandardMaterial({color}))
}

// Short fibres following the surface normals soften the outline at close range.
// Cache geometry & material per fur color so repeated builds (e.g. Bay boot + souvenir stage) are instant.
const fleeceCache=new Map()
function fleece(parent,color){
  const key=typeof color==='number'?color:color.getHex()
  let cached=fleeceCache.get(key)
  if(!cached){
    let seed=27
    const random=()=> (seed=seed*16807%2147483647)/2147483647
    const count=6500
    const positions=new Float32Array(count*9)
    const normals=new Float32Array(count*9)
    const colors=new Float32Array(count*9)
    const axis=new T.Vector3(),across=new T.Vector3(),tint=new T.Color()
    let p=0
    for(let i=0;i<count;i++){
      const angle=i*2.399963
      const height=(i+.5)/(count*.5)-1
      const radius=Math.sqrt(1-height*height)
      axis.set(radius*sin(angle),height,radius*cos(angle))
      across.set(cos(angle),0,-sin(angle))
      const width=.0055+.0125*random(),length=.009+.027*random()
      tint.set(color).multiplyScalar(.55+.47*random())
      for(let j=0;j<3;j++){
        const u=j===2?1+length:.996
        const v=j===0?-width:width
        positions[p]=axis.x*u+across.x*v
        positions[p+1]=axis.y*u-(j===2?.013:0)
        positions[p+2]=axis.z*u+across.z*v
        normals[p]=axis.x
        normals[p+1]=axis.y
        normals[p+2]=axis.z
        colors[p]=tint.r
        colors[p+1]=tint.g
        colors[p+2]=tint.b
        p+=3
      }
    }
    const pile=new T.BufferGeometry()
    pile.setAttribute('position',new T.BufferAttribute(positions,3))
    pile.setAttribute('normal',new T.BufferAttribute(normals,3))
    pile.setAttribute('color',new T.BufferAttribute(colors,3))
    const surface=new T.MeshLambertMaterial({vertexColors:true})
    cached={pile,surface}
    fleeceCache.set(key,cached)
  }
  mesh(parent,cached.pile,cached.surface).castShadow=false
}

let cachedBlueCotton
function blueCotton(){
  if(cachedBlueCotton)return cachedBlueCotton
  const yarn=paint(ctx=>{
    ctx.fillStyle='#e5edf8'
    ctx.fillRect(0,0,512,512)
    ctx.lineWidth=2
    ctx.lineCap='round'
    for(let x=0;x<512;x+=8){
      for(let y=-8;y<=512;y+=8){
        ctx.strokeStyle='#cddbec'
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.lineTo(x+4,y+5)
        ctx.lineTo(x+8,y)
        ctx.stroke()
        ctx.strokeStyle='#ffffff'
        ctx.beginPath()
        ctx.moveTo(x,y+3)
        ctx.lineTo(x+4,y+8)
        ctx.stroke()
      }
    }
  })
  yarn.wrapS=yarn.wrapT=T.RepeatWrapping
  yarn.repeat.set(3,1.25)
  cachedBlueCotton=new T.MeshStandardMaterial({color:0x128aff,map:yarn,bumpMap:yarn,bumpScale:.004})
  return cachedBlueCotton
}

let cachedHoodieCloth,cachedHoodieBib,cachedHoodieLogo
function hoodie(body,knit){
  // The hem curves around the stomach and rises slightly over the sides.
  if(!cachedHoodieCloth){
    const profile=[[.02,.05],[.412,.05],[.425,.079],[.419,.105],[.43,.118],
      [.42,.17],[.417,.28],[.371,.365],[.303,.401],[.01,.408]]
    cachedHoodieCloth=new T.LatheGeometry(profile.map(pair=>new T.Vector2(...pair)),56)
    const points=cachedHoodieCloth.attributes.position
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),z=points.getZ(i)
      points.setY(i,points.getY(i)+x*x*.14+.009*sin(11*x+2*z))
    }
    cachedHoodieCloth.computeVertexNormals()
  }
  mesh(body,cachedHoodieCloth,knit).scale.z=.92
  if(!cachedHoodieLogo){
    const label=paint(ctx=>{
      ctx.font='900 132px Arial'
      ctx.textAlign='center'
      ctx.lineJoin='round'
      for(const [i,letter] of Array.from('LOVE').entries()){
        const x=83+114*i
        ctx.lineWidth=11
        ctx.strokeStyle='#064997'
        ctx.strokeText(letter,x,317)
        ctx.fillStyle=['#ffda52','#ff998e','#fffdeb','#b7e864'][i]
        ctx.fillText(letter,x,311)
      }
    })
    cachedHoodieBib=new T.PlaneGeometry(.427,.42,24,1)
    const vertices=cachedHoodieBib.attributes.position
    for(let i=0;i<vertices.count;i++){
      vertices.setZ(i,.92*Math.sqrt(.433**2-vertices.getX(i)**2))
    }
    cachedHoodieLogo=new T.MeshBasicMaterial({map:label,transparent:true})
  }
  const logo=mesh(body,cachedHoodieBib,cachedHoodieLogo,0,.187,0)
  logo.castShadow=false
  const strings=[]
  for(const s of [-1,1]){
    const sp=group(body,s*.19,.336,.303)
    piping(sp,ivory,.011,[[0,0,0],[s*.035,-.126,.049],[s*.052,-.245,.041],[s*.058,-.305,.036]])
    ball(sp,ivory,s*.058,-.305,.036,.022,.031,.022)
    strings.push(sp)
  }
  const hood=group(body,0,.323,-.277)
  ball(hood,denim,0,.032,.06,.438,.167,.306)
  ball(hood,knit,0,-.037,-.078,.37,.222,.234)
  for(const s of [-1,1]){
    piping(hood,0x429ef3,.027,[[0,.04,-.302],[s*.17,.076,-.258],[s*.344,.121,-.14],[s*.382,.09,.092],[s*.303,.035,.337]])
    piping(hood,denim,.008,[[s*.083,-.229,-.181],[s*.239,-.128,-.228],[s*.351,.026,-.136]])
  }
  piping(hood,0x176dc7,.007,[[0,-.25,-.14],[0,-.183,-.252],[0,-.081,-.308],[0,.04,-.302]])
  return {hood,strings,scarfTail:null}
}

let cachedPlaid
function plaid(){
  if(cachedPlaid)return cachedPlaid
  const map=paint(c=>{
    c.fillStyle='#de3444'
    c.fillRect(0,0,512,512)
    for(let i=0;i<2;i++){
      for(let j=0;j<512;j+=64){
        c.fillStyle='#172f54c9'
        c.fillRect(j,0,22,512)
        c.fillStyle='#fff9dccc'
        c.fillRect(j+30,0,4,512)
      }
      c.translate(512,0)
      c.rotate(Math.PI/2)
    }
  })
  cachedPlaid=new T.MeshStandardMaterial({map})
  return cachedPlaid
}

function outfit(body,index,top){
  if(index===0)return hoodie(body,top)
  ball(body,top,0,.205,0,.418,.32,.368)
  if(index===1){
    for(let j=0;j<3;j++){
      ball(body,cream,0,.28-j*.106,.37-j*j*.006,.027,.027,.016)
    }
    for(const side of [-1,1]){
      box(body,0x263659,side*.16,.35,.298,.24,.089,.042).rotation.z=side*.36
    }
  }else if(index===2){
    for(const side of [-1,1])ball(body,ink,side*.128,.216,.352,.049,.058,.025)
    ball(body,0xff8410,0,.091,.342,.153,.056,.079)
    ball(body,0xe55817,0,.068,.383,.107,.015,.037)
  }else{
    box(body,cream,0,.155,.36,.22,.346,.031)
    for(let i=0;i<3;i++)box(body,0x164875,0,.045+i*.093,.381,.21,.032,.013)
    ball(body,scarlet,0,.31,0,.465,.154,.392)
    const scarfTail=group(body,-.145,.30,.385)
    box(scarfTail,scarlet,-.026,-.234,.004,.161,.524,.062).rotation.z=-.19
    return {hood:null,strings:[],scarfTail}
  }
  return {hood:null,strings:[],scarfTail:null}
}

function buildAccessory(head,index){
  const node=group(head)
  if(index===0){
    // 萌萌: Golden Star Ear Hairpin
    node.position.set(-.29,.35,.15)
    node.rotation.z=.26
    const gold=new T.MeshStandardMaterial({color:0xffd44d,emissive:0x664000,emissiveIntensity:.22,roughness:.3})
    const shape=new T.Shape()
    for(let i=0;i<10;i++){
      const r=i%2?.055:.115,a=i*Math.PI/5
      if(i===0)shape.moveTo(Math.sin(a)*r,Math.cos(a)*r)
      else shape.lineTo(Math.sin(a)*r,Math.cos(a)*r)
    }
    shape.closePath()
    const star=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.026,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:2}),gold)
    star.position.z=-.013
    node.add(star)
  }else if(index===1){
    // 熊哥哥: Cozy Cream Chef Toque
    node.position.set(.04,.48,-.02)
    node.rotation.z=-.11
    const white=new T.MeshStandardMaterial({color:0xfff9ec,roughness:.8})
    disc(node,white,0,.07,0,.22,.16)
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5
      ball(node,white,Math.cos(a)*.12,.21,Math.sin(a)*.12,.14,.12,.14)
    }
    ball(node,white,0,.25,0,.16,.13,.16)
    disc(node,0xd9444a,0,.01,0,.228,.045)
  }else if(index===2){
    // 小笨笨: Coral Seashell Ear Clip
    node.position.set(.44,.16,.16)
    node.rotation.set(.1,.35,-.32)
    const coral=new T.MeshStandardMaterial({color:0xff8da1,roughness:.4})
    for(let j=-2;j<=2;j++){
      const lobe=ball(node,coral,j*.028,Math.abs(j)*-.01,0,.028,.085,.028)
      lobe.rotation.z=-j*.26
    }
    ball(node,0xfff6dc,0,-.05,.02,.032)
  }else if(index===3){
    // 宝宝熊: Starry Blue Knit Nightcap with Golden Pom-Pom
    node.position.set(-.05,.45,-.03)
    node.rotation.z=.22
    const capMat=new T.MeshStandardMaterial({color:0x6ea6ea,roughness:.85})
    const rim=new T.Mesh(new T.TorusGeometry(.24,.055,8,20),new T.MeshStandardMaterial({color:0xfff5db,roughness:.85}))
    rim.rotation.x=Math.PI/2
    node.add(rim)
    const cone=new T.Mesh(new T.ConeGeometry(.24,.56,16),capMat)
    cone.position.set(-.05,.24,-.03)
    cone.rotation.z=.28
    node.add(cone)
    ball(node,0xffd75e,-.22,.48,-.03,.085)
  }
  node.visible=false
  return node
}

function buildChefGear(head,body){
  const hat=group(head,0,.46,-.02)
  const white=new T.MeshStandardMaterial({color:0xfffaf0,roughness:.78})
  disc(hat,white,0,.07,0,.24,.15)
  disc(hat,0xd9444a,0,.01,0,.248,.042)
  for(let i=0;i<6;i++){
    const a=i*Math.PI*2/6
    ball(hat,white,Math.cos(a)*.13,.2,Math.sin(a)*.13,.14,.12,.14)
  }
  ball(hat,white,0,.25,0,.16,.13,.16)
  hat.visible=false

  const apron=group(body,0,-.06,.31)
  const tex=paint(c=>{
    c.fillStyle='#fff6e0'
    c.fillRect(0,0,512,512)
    c.fillStyle='#f06b5460'
    for(let i=0;i<512;i+=64){
      c.fillRect(i,0,28,512)
      c.fillRect(0,i,512,28)
    }
    c.fillStyle='#ffcb54'
    c.fillRect(140,260,232,140)
    c.strokeStyle='#d47b3a';c.lineWidth=10;c.strokeRect(140,260,232,140)
  })
  const mat=new T.MeshStandardMaterial({map:tex,roughness:.8})
  box(apron,mat,0,-.02,0,.48,.52,.07,.03)
  box(apron,0xfff6e0,0,.3,-.02,.28,.14,.05,.02)
  apron.visible=false
  return {hat,apron}
}

function props(body,rightArm){
  const book=group(body,0,.016,.58)
  for(const side of [-1,1]){
    const page=group(book)
    page.rotation.y=side*.28
    box(page,0x267e83,side*.21,0,0,.42,.46,.053)
    box(page,cream,side*.207,0,-.042,.39,.423,.049)
    for(let i=0;i<4;i++)box(page,0xe1b372,side*.193,.134-i*.075,-.069,.27,.022,.009)
  }
  box(book,0xf75444,0,-.16,-.076,.049,.29,.02)
  const spoon=group(rightArm||body,0,-.48,.06)
  spoon.rotation.x=Math.PI/2-.25
  box(spoon,0xb55e30,0,-.16,0,.048,.56,.048)
  ball(spoon,0xc97534,0,-.46,0,.105,.13,.055)
  const toy=group(body)
  ball(toy,0xffb332,0,0,0,.19)
  ball(toy,0xff6c61,0,0,0,.195,.06,.195)
  // Cute miniature 3D snack prop (cookie / berry / orange) held during hand-feeding!
  const snack=group(body,0,.38,.52)
  const cookieNode=group(snack)
  ball(cookieNode,0xeba544,0,0,0,.135,.135,.045)
  for(const [cx,cy] of [[-.05,.04],[.05,.03],[0,-.04],[-.04,-.03],[.04,-.05]]){
    ball(cookieNode,0x5a301a,cx,cy,.036,.022,.022,.015)
  }
  const berryNode=group(snack)
  ball(berryNode,0xe83b4a,0,0,0,.1,.135,.1)
  ball(berryNode,0x49a64f,0,.12,0,.075,.032,.075)
  const orangeNode=group(snack)
  ball(orangeNode,0xff9626,0,0,0,.115,.105,.115)
  ball(orangeNode,0x4ea84f,.03,.1,0,.045,.02,.03)
  const snackNodes={cookie:cookieNode,berry:berryNode,orange:orangeNode}
  snack.visible=false
  function setSnack(kind='cookie'){
    for(const [k,n] of Object.entries(snackNodes))n.visible=k===kind
  }
  setSnack('cookie')
  return {book,spoon,toy,snack,setSnack}
}

export function buildActor(parent,index){
  const {height,fur:color,nosePad}=family[index]
  const dog=index===2
  const top=index===0 ? blueCotton() : index===1 ? plaid() : family[index].top
  const fur=new T.MeshStandardMaterial({color,map:plush,bumpMap:plush,bumpScale:.035})
  const root=group(parent)
  root.name=names[index]
  root.scale.setScalar(height/(dog ? 1.825 : 1.88))
  const rig=group(root)
  const body=group(rig,0,.65,0)
  const head=group(body,0,.695,.035)
  const legs=[], arms=[], eyes=[], happyEyes=[], highlights=[], cheeks=[], ears=[]
  const happyGeo=new T.TorusGeometry(.062,.016,6,14,Math.PI)
  const happyMat=new T.MeshStandardMaterial({color:ink})
  ball(body,fur,0,0,0,.385,.44,.32)
  ball(body,cream,0,-.046,.19,.275,.285,.18)
  const tail=ball(body,fur,0,-.18,-.312,.125)
  const {hood,strings,scarfTail}=outfit(body,index,top)
  const skull=ball(head,fur,0,0,0,.52,.48,.445)
  addFleece(skull,fur.color,index===0?6200:3600)
  for(const side of [-1,1]){
    const leg=group(rig,.188*side,.415,0)
    legs.push(leg)
    ball(leg,fur,0,-.17,0,.153,.225,.155)
    ball(leg,dog ? ink : fur,0,-.285,.058,.166,.137,.225)
    ball(leg,dog ? 0x493641 : nosePad,0,-.399,.078,.095,.021,.123)
    if(index===0){
      ball(leg,0x8c523a,0,-.419,.044,.072,.014,.064)
      for(const j of [-1,0,1]){
        ball(leg,0x8c523a,j*.047,-.413,.129+(1-Math.abs(j))*.02,.019,.012,.026)
      }
    }
    const arm=group(body,.364*side,.255,0)
    arms.push(arm)
    ball(arm,fur,0,-.296,0,.13,.302,.13)
    ball(arm,dog ? ink : fur,0,-.51,0,.133,.132,.135)
    ball(arm,top,0,-.093,0,.16,.199,.167)
    if(index===0){
      ball(arm,nosePad,-side*.087,-.517,.066,.056,.094,.071)
      ball(arm,denim,0,-.204,0,.153,.056,.149)
      ball(arm,top,0,-.192,0,.156,.045,.152)
    }
    const ear=group(head,side*(dog ? .433 : .365),dog ? .18 : .345,-.035)
    ears.push(ear)
    if(dog){
      ball(ear,0xe4b87c,side*.067,-.182,.052,.128,.32,.188)
    }else{
      ball(ear,fur,0,0,0,.185,.19,.114)
      ball(ear,0x74452d,0,.011,.076,.121,.125,.055)
    }
    if(!dog)ball(head,0x78482e,side*.216,.003,.379,.122,.15,.052)
    const eye=group(head,side*.216,.006,dog ? .405 : .425)
    eyes.push(eye)
    ball(eye,ink,0,0,0,.069,.084,.04)
    const hl=ball(eye,0xffffff,-.018,.03,.037,.018)
    hl.castShadow=false
    highlights.push(hl)
    const happy=new T.Mesh(happyGeo,happyMat)
    happy.position.set(side*.216,-.014,dog ? .43 : .452)
    happy.visible=false
    head.add(happy)
    happyEyes.push(happy)
    const cheek=ball(head,0xee9074,side*.323,-.11,.337,.064,.026,.02)
    cheek.castShadow=false
    cheeks.push(cheek)
  }
  ball(head,nosePad,0,-.155,.405,.242,.183,.147)
  ball(head,ink,0,-.118,.55,.107,.072,.047)
  box(head,0x482824,0,-.209,.548,.012,.061,.012)
  for(const side of [-1,1]){
    box(head,0x482824,.032*side,-.237,.539,.074,.013,.012).rotation.z=side*.26
  }
  const mouthOpen=ball(head,0x7c2d3a,0,-.242,.542,.048,.046,.028)
  mouthOpen.castShadow=false
  mouthOpen.scale.setScalar(.0001)
  mouthOpen.visible=false
  const accessory=buildAccessory(head,index)
  const chefGear=buildChefGear(head,body)
  root.traverse(o=>{o.userData.actorPart='body'})
  head.traverse(o=>{o.userData.actorPart='head'})
  return {root,height,rig,body,head,legs,arms,eyes,happyEyes,highlights,cheeks,mouthOpen,ears,tail,hood,strings,scarfTail,accessory,chefGear}
}

export function createActor(parent,index){
  if(index===4){
    const bubu=buildBubu(parent)
    bubu.root.scale.setScalar(.92)
    bubu.root.traverse(o=>{o.userData.actorId=4})
    bubu.setOutfit?.(readSave().story?.bubuOutfit??[])
    const {book,spoon,toy,snack,setSnack}=props(bubu.body,bubu.arms[1])
    let sleepW=0,loungeW=0
    function animate(time,dt,pose='idle',moving=false,live=null){
      const sleep=pose==='sleep'
      const lounge=pose==='lounge'
      const walking=pose==='walk'||(pose==='carry'&&moving)
      const blend=dt===0?1:1-Math.exp(-10*dt)
      sleepW=T.MathUtils.lerp(sleepW,sleep?1:0,blend)
      loungeW=T.MathUtils.lerp(loungeW,lounge?1:0,blend)
      book.visible=pose==='read'
      spoon.visible=pose==='cook'&&!live?.hideCookProp
      toy.visible=pose==='play'
      snack.visible=pose==='eat'
      if(snack.visible){
        setSnack(live?.snack??'cookie')
        const chew=Math.sin(time*11)
        snack.position.set(0,.42+.06*Math.abs(chew),.54)
        snack.rotation.z=.15*chew
      }
      const mapped=['hug','sit','wave','yawn','rub','dance','tickle','pet','shy','chat','lookOut','cheer','eat','bump','toss','read','cook','play','lounge','bedJump'].includes(pose)?pose:''
      const motion={
        speed:walking?4.2:0,
        gazeYaw:live?.gazeYaw??0,
        gazePitch:live?.gazePitch??0,
        tilt:live?.tilt??0,
        rubX:live?.rubX??0,
        rubY:live?.rubY??0,
        mood:sleep?'sleepy':(live?.mood??'normal'),
        talk:live?.talk??0,
        wag:live?.wag??0,
        squish:live?.squish??0,
        cookAct:live?.cookAct??'',
        cookPulse:live?.cookPulse??0,
        onStep:live?.onStep
      }
      bubu.animate(time,dt,walking,false,false,mapped,motion)
      const loungeTilt=live?.mood==='sleepy'?-1.48:-1.26
      bubu.pivot.rotation.x=-Math.PI/2*sleepW+loungeTilt*loungeW
      if(sleepW>.001||loungeW>.001){
        const baseY=bubu.pivot.position.y
        const targetY=sleepW>loungeW?T.MathUtils.lerp(baseY,.45,sleepW):T.MathUtils.lerp(baseY,.52,loungeW)
        bubu.pivot.position.set(0,targetY,.94*sleepW+.12*loungeW)
        if(sleep||(lounge&&live?.mood==='sleepy'))for(const eye of bubu.eyes)eye.scale.y=.08
      }else{
        bubu.pivot.position.x=0
        bubu.pivot.position.z=0
      }
      const stir=Math.sin((time+6)*6)
      if(book.visible){book.rotation.x=.75+.07*Math.sin(time*3);book.position.set(0,.04,.62)}
      if(spoon.visible){spoon.position.set(0,-.41,.07);spoon.rotation.set(Math.PI/2-.22,0,.18*stir)}
      if(toy.visible){toy.position.set(0,.08+.22*Math.abs(stir),.68);toy.rotation.z=time*6}
    }
    animate(0,0,'idle',false)
    return {
      root:bubu.root,height:bubu.height*.92,rig:bubu.pivot,
      body:bubu.body,head:bubu.head,arms:bubu.arms,legs:bubu.legs,eyes:bubu.eyes,
      animate,poke:bubu.poke,setOutfit:bubu.setOutfit,setChefGear:bubu.setChefGear
    }
  }
  if(index===5||index===6){
    const veggie=index===5?buildCauliflower(parent):buildCarrot(parent)
    veggie.root.traverse(o=>{o.userData.actorId=index})
    veggie.setAccessory?.(readSave().social?.accessories?.[index]===true)
    const {book,spoon,toy,snack,setSnack}=props(veggie.body,veggie.arms[1])
    let sleepW=0,loungeW=0
    function animate(time,dt,pose='idle',moving=false,live=null){
      const sleep=pose==='sleep'
      const lounge=pose==='lounge'
      const walking=pose==='walk'||(pose==='carry'&&moving)
      const blend=dt===0?1:1-Math.exp(-10*dt)
      sleepW=T.MathUtils.lerp(sleepW,sleep?1:0,blend)
      loungeW=T.MathUtils.lerp(loungeW,lounge?1:0,blend)
      book.visible=pose==='read'
      spoon.visible=pose==='cook'&&!live?.hideCookProp
      toy.visible=pose==='play'
      snack.visible=pose==='eat'
      if(snack.visible){
        setSnack(live?.snack??'cookie')
        const chew=Math.sin(time*11)
        snack.position.set(0,.46+.06*Math.abs(chew),.56)
        snack.rotation.z=.15*chew
      }
      const motion={
        speed:walking?4.4:0,
        gazeYaw:live?.gazeYaw??0,
        gazePitch:live?.gazePitch??0,
        tilt:live?.tilt??0,
        rubX:live?.rubX??0,
        rubY:live?.rubY??0,
        mood:sleep?'sleepy':(live?.mood??'normal'),
        talk:live?.talk??0,
        wag:live?.wag??0,
        squish:live?.squish??0,
        cookAct:live?.cookAct??'',
        cookPulse:live?.cookPulse??0,
        onStep:live?.onStep
      }
      veggie.animate(time,dt,walking,false,false,pose,motion)
      if(sleepW>.001||loungeW>.001){
        const baseY=veggie.pivot.position.y
        const targetY=sleepW>loungeW?T.MathUtils.lerp(baseY,.46,sleepW):T.MathUtils.lerp(baseY,.54,loungeW)
        veggie.pivot.position.set(0,targetY,.88*sleepW+.14*loungeW)
      }else{
        veggie.pivot.position.x=0
        veggie.pivot.position.z=0
      }
      const stir=Math.sin((time+6)*6)
      if(book.visible){book.rotation.x=.75+.07*Math.sin(time*3);book.position.set(0,.22,.60)}
      if(spoon.visible){spoon.position.set(0,-.41,.07);spoon.rotation.set(Math.PI/2-.22,0,.18*stir)}
      if(toy.visible){toy.position.set(0,.24+.22*Math.abs(stir),.66);toy.rotation.z=time*6}
    }
    animate(0,0,'idle',false)
    return {
      root:veggie.root,height:veggie.height,rig:veggie.pivot,
      body:veggie.body,head:veggie.head,arms:veggie.arms,legs:veggie.legs,eyes:veggie.eyes,
      animate,poke:veggie.poke,setAccessory:veggie.setAccessory,setChefGear:veggie.setChefGear
    }
  }
  const {root,height,rig,body,head,legs,arms,eyes,happyEyes,highlights,cheeks,mouthOpen,ears,tail,hood,strings,scarfTail,accessory,chefGear}=buildActor(parent,index)
  root.traverse(o=>{o.userData.actorId=index})
  const {book,spoon,toy,snack,setSnack}=props(body,arms[1])
  function setAccessory(on){
    if(accessory)accessory.visible=!!on
  }
  function setChefGear(on){
    if(chefGear){
      chefGear.hat.visible=!!on
      chefGear.apron.visible=!!on
    }
  }
  setAccessory(readSave().social?.accessories?.[index])
  const {lerp,clamp}=T.MathUtils
  let stride=0,prevStrideSin=0
  let blinkClock=1.6+Math.random()*2.8,blinkProg=0,doubleBlink=false
  let gazeY=0,gazeX=0,tiltZ=0,mouthW=0,blushW=0,squishVal=0,squishVel=0
  let prevYaw=null,turnLag=0,turnVel=0,stopLean=0,wasWalking=false
  let prevPose='idle'
  const w={
    walk:0,sit:0,sleep:0,lounge:0,bedJump:0,hug:0,carry:0,held:0,read:0,cook:0,play:0,
    wave:0,yawn:0,rub:0,dance:0,tickle:0,pet:0,shy:0,chat:0,lookOut:0,cheer:0,
    eat:0,bump:0,toss:0,spin:0
  }
  function poke(strength=.16){
    squishVel-=strength*14
  }
  function animate(time,dt,pose='idle',moving=false,live=null){
    const t=time+index*1.61
    const walking=pose==='walk'||(pose==='carry'&&moving)
    if(pose!==prevPose&&dt>0){
      if(pose==='sit'||pose==='sleep'||pose==='lounge')squishVel-=1.35
      else if(pose==='cheer'||pose==='tickle'||pose==='toss'||pose==='spin'||pose==='bedJump')squishVel+=1.6
      else if(pose==='bump')squishVel-=2.1
      prevPose=pose
    }
    const blend=dt===0?1:1-Math.exp(-11*dt)
    const gazeBlend=dt===0?1:1-Math.exp(-7*dt)
    w.walk=lerp(w.walk,walking?1:0,blend)
    for(const k of ['sit','sleep','lounge','bedJump','hug','carry','held','read','cook','play','wave','yawn','rub','dance','tickle','pet','shy','chat','lookOut','cheer','eat','bump','toss','spin']){
      w[k]=lerp(w[k],pose===k?1:0,blend)
    }

    const prevS=prevStrideSin
    // Distinct per-character walking tempo! (Baby Bear toddles fast, Brother Bear walks calmly, Puppy trots briskly)
    const strideRate=[10.5,8.8,11.8,13.5][index]??10
    if(walking)stride+=dt*strideRate
    const curS=Math.sin(stride)
    if(walking&&dt>0&&((prevS<=0&&curS>0)||(prevS>=0&&curS<0))){
      live?.onStep?.()
    }
    prevStrideSin=curS
    const swing=curS*w.walk
    const breathRate=w.sleep>.5 ? 1.85 : [2.75,2.15,3.15,3.35][index]??2.6
    const breath=Math.sin(t*breathRate)
    const mood=live?.mood??'normal'
    const talk=live?.talk??0
    const wag=live?.wag??0
    const rubX=live?.rubX??0
    const rubY=live?.rubY??0

    // Real turning-velocity spring physics for ears, hoodie, drawstrings, scarf tail & tail!
    if(dt===0){
      prevYaw=root.rotation.y
      turnLag=0;turnVel=0;stopLean=0;wasWalking=walking
    }else{
      const yawNow=root.rotation.y
      if(prevYaw===null)prevYaw=yawNow
      const dYaw=Math.atan2(Math.sin(yawNow-prevYaw),Math.cos(yawNow-prevYaw))
      prevYaw=yawNow
      const angVel=clamp(dYaw/Math.max(dt,.008),-9,9)
      const springAcc=(-angVel*.085-turnLag)*64-turnVel*9.2
      turnVel+=springAcc*dt
      turnLag=clamp(turnLag+turnVel*dt,-.42,.42)
      if(wasWalking&&!walking)stopLean=.14
      wasWalking=walking
      stopLean=lerp(stopLean,0,1-Math.exp(-8*dt))
    }

    // Soft-plush spring squash & stretch
    if(dt===0){
      squishVal=0;squishVel=0
    }else{
      const targetSq=(live?.squish??0)+w.pet*-.085-w.sit*.025-Math.abs(rubX)*.05
      const acc=(targetSq-squishVal)*120-squishVel*14
      squishVel+=acc*dt
      squishVal=clamp(squishVal+squishVel*dt,-.2,.2)
    }
    const sy=1+squishVal+breath*.012
    const sxz=1-squishVal*.55-breath*.005
    rig.scale.set(sxz,sy,sxz)

    // Natural randomized blinking with occasional double-blink
    let blink=1
    if(dt>0){
      if(blinkProg>0){
        blinkProg-=dt
        const phase=1-clamp(blinkProg/.14,0,1)
        blink=1-Math.sin(phase*Math.PI)
        if(blinkProg<=0){
          blinkProg=0
          if(doubleBlink){doubleBlink=false;blinkClock=.16}
          else blinkClock=2.1+Math.random()*3.5
        }
      }else{
        blinkClock-=dt
        if(blinkClock<=0){
          blinkProg=.14
          doubleBlink=Math.random()<.18
        }
      }
    }

    // Smooth attention gaze + continuous hand-rub head follow
    gazeY=lerp(gazeY,clamp((live?.gazeYaw??0)+rubX*.28,-.68,.68),gazeBlend)
    gazeX=lerp(gazeX,clamp((live?.gazePitch??0)+rubY*.2,-.28,.3),gazeBlend)
    tiltZ=lerp(tiltZ,clamp((live?.tilt??0)-rubX*.34,-.32,.32),gazeBlend)

    const reach=clamp(w.hug+w.carry,0,1)
    book.visible=w.read>.25
    spoon.visible=w.cook>.25&&!live?.hideCookProp
    toy.visible=w.play>.25
    snack.visible=w.eat>.25
    const chew=Math.sin(t*11)*w.eat
    if(snack.visible){
      setSnack(live?.snack??'cookie')
      snack.position.set(0,.39+.06*Math.abs(chew),.51)
      snack.rotation.z=.16*chew
    }

    const groove=Math.sin(t*6.4)*w.dance
    const giggle=Math.sin(t*16)*w.tickle
    const bedHop=w.bedJump*Math.abs(Math.sin(t*6.8))*.56
    const hop=w.cheer*Math.abs(Math.sin(t*7.5))*.24+w.tickle*Math.abs(Math.sin(t*11))*.09+w.dance*Math.abs(Math.sin(t*6.4))*.05+w.toss*Math.abs(Math.sin(t*8))*.11+w.spin*Math.abs(Math.sin(t*9))*.09+bedHop
    const cookAct=live?.cookAct??''
    const cookPulse=live?.cookPulse??0

    // Keep the outside origin on the floor, seat, sofa, or middle of the mattress.
    const loungeTilt=mood==='sleepy'?-1.48:-1.26
    rig.rotation.x=-Math.PI/2*w.sleep+loungeTilt*w.lounge
    rig.rotation.y=w.spin>.01?(t*6.2)%(Math.PI*2)*w.spin:0
    rig.position.set(
      0,
      w.sleep*.449+w.lounge*.28-w.sit*.209+hop,
      w.sleep*.94+w.lounge*.66
    )
    const waddleMul=[1.05,.78,1.15,1.55][index]??1
    const bounceMul=[.056,.038,.062,.072][index]??.052
    body.rotation.set(
      .05*w.walk-.07*w.yawn+.06*w.pet+.05*w.lookOut-.06*w.sit+stopLean-.12*w.bump+.08*w.toss+.1*w.cook*Math.sin(t*5)*cookPulse,
      -swing*.09*waddleMul+groove*.13+giggle*.15+w.shy*.12*Math.sin(t*4)+w.lounge*.18,
      swing*.081*waddleMul+breath*.018+groove*.085+giggle*.095+w.pet*.05*Math.sin(t*3.6)+turnLag*.22-rubX*.1+w.bedJump*.14*Math.sin(t*6.8)
    )
    body.position.y=.65+breath*.013+Math.abs(swing)*bounceMul
    if(hood){
      hood.rotation.x=.09*w.walk*Math.cos(stride*2)+Math.abs(squishVal)*.25+stopLean*.9
      hood.rotation.z=-.08*swing-groove*.1+turnLag*.7
    }
    if(strings.length){
      strings.forEach((sp,si)=>{
        const s=si*2-1
        sp.rotation.z=turnLag*.95+giggle*.22-swing*.12+s*.05*Math.sin(t*5+si)
        sp.rotation.x=-.08*w.walk-stopLean*.8+Math.abs(swing)*.16
      })
    }
    if(scarfTail){
      scarfTail.rotation.z=turnLag*1.15+giggle*.25-swing*.18+.06*Math.sin(t*4.5)
      scarfTail.rotation.x=-.12*w.walk-stopLean*.9+Math.abs(swing)*.18
    }
    const dogWag=index===2?1.85:1
    tail.position.x=.045*swing+(w.pet*.11+w.tickle*.12+w.cheer*.11+w.dance*.08+w.eat*.1+w.spin*.14+wag*.11)*dogWag*Math.sin(t*(index===2?17:12))+turnLag*.14

    head.position.set(w.hug*.131,.695,lerp(.035,-.033,w.hug))
    const idleYaw=.08*Math.sin(t*1.1)*(1-w.walk)*(1-Math.min(1,Math.abs(gazeY)*2))
    let hx=breath*.032-.085+gazeX-.19*w.yawn+.12*w.rub-.07*w.pet-.14*w.cheer-.08*w.lookOut+.06*w.chat*Math.sin(t*7)+.12*w.eat+.06*chew-.14*w.bump
    let hy=idleYaw+gazeY+.07*w.chat*Math.sin(t*3.1)+giggle*.12
    let hz=Math.sin(t*1.65)*.048+tiltZ+.11*w.pet*Math.sin(t*3.4)+.11*groove+.07*w.rub*Math.sin(t*8)-.1*w.shy+.07*w.wave*Math.sin(t*6)+.1*w.bump*Math.sin(t*14)+turnLag*.25
    hx=lerp(hx,.025,w.sleep)
    hy=lerp(hy,.24,w.sleep)
    hz=lerp(hz,.026*breath,w.sleep)
    hy=lerp(hy,.51,w.hug)
    hz=lerp(hz,.13*breath,w.held)
    if(w.read>.01){
      book.rotation.x=.75+.07*breath
      hx=lerp(hx,.176,w.read)
      hy=lerp(hy,.18*Math.sin(t*3),w.read)
    }
    const stir=Math.sin(t*6)
    if(w.cook>.01){
      spoon.position.set(0,-.48,.06)
      spoon.rotation.set(Math.PI/2-.24,0,.18*stir)
      hx=lerp(hx,.18,w.cook)
    }
    if(w.lounge>.01){
      hx=lerp(hx,.34,w.lounge)
      hy=lerp(hy,.28+gazeY*.6,w.lounge)
      hz=lerp(hz,-.12+.03*breath,w.lounge)
    }
    if(w.bedJump>.01){
      hx=lerp(hx,-.14,w.bedJump)
    }
    if(w.play>.01){
      toy.position.set(0,.075+.236*Math.abs(stir),.66)
      toy.rotation.z=t*6
      hx=lerp(hx,.13-.09*Math.abs(stir),w.play)
    }
    head.rotation.set(hx,hy,hz)

    // Expressions: curved ^ ^ happy eyes, rosy cheeks, open mouth
    const isSleepy=mood==='sleepy'||w.yawn>.35||w.rub>.35
    const isHappy=w.sleep<.3&&w.bump<.3&&!isSleepy&&(mood==='happy'||w.pet>.35||w.tickle>.35||w.hug>.45||w.cheer>.45||w.eat>.45||w.bedJump>.35||w.lounge>.45)
    const wantBlush=(isHappy||mood==='shy'||w.shy>.3||w.pet>.25||w.eat>.3)?1:0
    blushW=lerp(blushW,wantBlush,gazeBlend)
    for(const cheek of cheeks){
      const sc=1+blushW*.38
      cheek.scale.set(.064*sc,.026*(1+blushW*.45),.02)
    }
    const wantMouth=clamp(
      w.yawn*.95+w.tickle*(.55+.35*Math.abs(Math.sin(t*13)))+talk*(.3+.55*Math.abs(Math.sin(t*16)))+(mood==='surprised'||w.bump>.3?.68:0)+w.chat*(.25+.35*Math.abs(Math.sin(t*12)))+w.eat*(.25+.55*Math.abs(Math.sin(t*11))),
      0,1
    )
    mouthW=lerp(mouthW,wantMouth,dt===0?1:1-Math.exp(-18*dt))
    mouthOpen.visible=mouthW>.05
    if(mouthOpen.visible){
      mouthOpen.scale.set(.036+.022*mouthW,.022+.044*mouthW,.026)
    }

    for(let i=0;i<2;i++){
      const side=i*2-1
      eyes[i].visible=!isHappy
      happyEyes[i].visible=isHappy
      const lidBase=isSleepy?(w.lounge>.4?.14:.46):mood==='surprised'||w.bump>.3?1.14:1
      const sleepShut=1-w.sleep*.91
      const rubShut=1-w.rub*.9
      eyes[i].scale.y=Math.max(.08,blink*lidBase*sleepShut*rubShut)
      highlights[i].position.set(-.018+gazeY*.022,.03-gazeX*.018,.037)
      ears[i].rotation.z=side*(
        .048*breath+.13*Math.abs(swing)
        +.11*w.pet*Math.sin(t*5)
        +.12*w.tickle*Math.sin(t*14)
        +.08*w.dance*Math.sin(t*6.4)
        +(mood==='curious'||mood==='surprised'||w.bump>.3?.14:0)
        -(isSleepy?.09:0)
      )+turnLag*(index===2?.75:.45)

      const leg=legs[i]
      let lx=side*swing*.69
      lx=lerp(lx,-1.49+.07*Math.sin(t*3.1+i*1.2),w.sit)
      lx=lerp(lx,-.59+side*.25*breath,w.held)
      lx=lerp(lx,Math.sin(t*6.4+i*Math.PI)*.18,w.dance)
      lx=lerp(lx,side*Math.abs(Math.sin(t*7.5))*.45,w.cheer)
      lx=lerp(lx,i===0?-.28+.11*Math.sin(t*2.4):-.62,w.lounge)
      lx=lerp(lx,side*Math.sin(t*6.8)*.55-.28,w.bedJump)
      const ly=side*(.26*w.sit+.12*w.lounge+.18*w.bedJump)
      leg.rotation.set(lx,ly,0,'YXZ')

      const arm=arms[i]
      const axPos=lerp(.364,lerp(.382,.48,w.hug),reach)*side
      const azPos=.136*reach+.18*(i===0?w.rub:0)+.14*w.shy+.14*w.eat
      arm.position.set(axPos,.255,azPos)

      let ax=-side*swing*.64
      let ay=0
      let az=side*(.258+.041*breath)
      // Sleep / held
      const rest=clamp(w.sleep+w.held,0,1)
      ax=lerp(ax,-.283,rest)
      az=lerp(az,side*lerp(.56,.84,w.held),rest)
      // Hug / carry
      ax=lerp(ax,lerp(-1.34,-1.55,w.hug),reach)
      ay=lerp(ay,-side*.097,reach)
      az=lerp(az,0,reach)
      // Read / play
      const holdProp=clamp(w.read+w.play,0,1)
      ax=lerp(ax,lerp(-1.13,-1.39-.22*stir,w.play),holdProp)
      ay=lerp(ay,-.34*side*w.play,holdProp)
      az=lerp(az,0,holdProp)
      // Cook (both arms lively & synced with interactive cooking!)
      if(w.cook>.001){
        if(i===1){
          const cAx=cookAct==='flip'?-1.6-cookPulse*.65:cookAct==='chop'?-1.38-Math.abs(Math.sin(t*14))*.42*Math.max(.35,cookPulse):cookAct==='whisk'?-1.48+.24*Math.sin(t*16):-1.42+breath*.12
          const cAy=cookAct==='whisk'?-.18+.36*Math.sin(t*16):-.16+stir*.22
          ax=lerp(ax,cAx,w.cook)
          ay=lerp(ay,cAy,w.cook)
          az=lerp(az,0,w.cook)
        }else{
          ax=lerp(ax,-.95+breath*.08,w.cook)
          ay=lerp(ay,.22,w.cook)
          az=lerp(az,-.18,w.cook)
        }
      }
      // Cozy sofa / reading-nook lounging (right paw relaxed behind pillow, left resting on tummy!)
      if(w.lounge>.001){
        if(i===1){
          ax=lerp(ax,-1.85+.05*breath,w.lounge)
          ay=lerp(ay,-.12,w.lounge)
          az=lerp(az,.62,w.lounge)
        }else{
          ax=lerp(ax,-.62+.06*breath,w.lounge)
          ay=lerp(ay,.34,w.lounge)
          az=lerp(az,-.26,w.lounge)
        }
      }
      // Joyful bed jumping!
      if(w.bedJump>.001){
        ax=lerp(ax,-.35-.32*Math.abs(Math.sin(t*6.8)),w.bedJump)
        az=lerp(az,side*(2.1+.42*Math.sin(t*6.8)),w.bedJump)
      }
      // Wave (right arm)
      if(i===1&&w.wave>.001){
        ax=lerp(ax,-.27,w.wave)
        az=lerp(az,2.19+.42*Math.sin(t*11),w.wave)
      }
      // Yawn (right paw covers mouth, left stretches)
      if(w.yawn>.001){
        if(i===1){ax=lerp(ax,-1.65+.1*Math.sin(t*7),w.yawn);ay=lerp(ay,-.28,w.yawn);az=lerp(az,.15,w.yawn)}
        else{ax=lerp(ax,-.45,w.yawn);az=lerp(az,-1.15,w.yawn)}
      }
      // Rub sleepy eye (left paw)
      if(i===0&&w.rub>.001){
        ax=lerp(ax,-2.15+.14*Math.sin(t*12),w.rub)
        ay=lerp(ay,.32,w.rub)
        az=lerp(az,-.18,w.rub)
      }
      // Dance / groove
      if(w.dance>.001){
        ax=lerp(ax,-1.0+.3*Math.sin(t*6.4+i*Math.PI),w.dance)
        az=lerp(az,side*(.6+.28*Math.sin(t*6.4+i*Math.PI)),w.dance)
      }
      // Tickle / giggle
      if(w.tickle>.001){
        ax=lerp(ax,-1.12+.28*Math.sin(t*14+i*Math.PI),w.tickle)
        az=lerp(az,side*(.92+.35*Math.sin(t*16)),w.tickle)
      }
      // Petted bliss
      if(w.pet>.001){
        ax=lerp(ax,-.42,w.pet)
        az=lerp(az,side*(.52+.16*Math.sin(t*5)),w.pet)
      }
      // Shy
      if(w.shy>.001){
        ax=lerp(ax,-1.52+.08*Math.sin(t*5),w.shy)
        ay=lerp(ay,-side*.36,w.shy)
        az=lerp(az,side*.2,w.shy)
      }
      // Chatting gestures
      if(w.chat>.001){
        ax=lerp(ax,-.62+.24*Math.sin(t*7+i*2),w.chat)
        az=lerp(az,side*.36,w.chat)
      }
      // Looking out window
      if(w.lookOut>.001){
        ax=lerp(ax,-.48,w.lookOut)
        az=lerp(az,side*.22,w.lookOut)
      }
      // Cheer
      if(w.cheer>.001){
        ax=lerp(ax,-.25,w.cheer)
        az=lerp(az,side*(2.15+.38*Math.sin(t*10+i)),w.cheer)
      }
      // Hand-fed snack eating (both paws lift snack to mouth)
      if(w.eat>.001){
        ax=lerp(ax,-1.68+.18*chew,w.eat)
        ay=lerp(ay,-side*.38,w.eat)
        az=lerp(az,side*.08,w.eat)
      }
      // Cute bump reaction (right paw rubs head, left spreads out)
      if(w.bump>.001){
        if(i===1){ax=lerp(ax,-2.08+.12*Math.sin(t*14),w.bump);ay=lerp(ay,-.28,w.bump);az=lerp(az,.12,w.bump)}
        else{ax=lerp(ax,-.35,w.bump);az=lerp(az,-.78,w.bump)}
      }
      // Ball toss / catch!
      if(w.toss>.001){
        ax=lerp(ax,-1.35-.35*Math.sin(t*8),w.toss)
        ay=lerp(ay,-side*.22,w.toss)
        az=lerp(az,side*.34,w.toss)
      }
      arm.rotation.set(ax,ay,az,'YXZ')
    }
  }
  animate(0,0)
  return {root,height,animate,poke,setAccessory,setChefGear,rig,body,head,arms,legs,eyes}
}
