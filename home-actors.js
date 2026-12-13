import * as T from 'three'
import {ball, box, group, paint} from './art.js'
import plushUrl from './plush.jpg'
import {names} from './world-save.js'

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
function fleece(parent,color){
  let seed=27
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const positions=[],normals=[],colors=[]
  const axis=new T.Vector3(),across=new T.Vector3(),tint=new T.Color()
  for(let i=0;i<12000;i++){
    const angle=i*2.399963
    const height=(i+.5)/6000-1
    const radius=Math.sqrt(1-height*height)
    axis.set(radius*sin(angle),height,radius*cos(angle))
    across.set(cos(angle),0,-sin(angle))
    const width=.004+.011*random(),length=.009+.027*random()
    tint.set(color).multiplyScalar(.55+.47*random())
    for(let j=0;j<3;j++){
      const u=j===2?1+length:.996
      const v=j===0?-width:width
      positions.push(axis.x*u+across.x*v,axis.y*u-(j===2?.013:0),axis.z*u+across.z*v)
      normals.push(axis.x,axis.y,axis.z)
      colors.push(tint.r,tint.g,tint.b)
    }
  }
  const pile=new T.BufferGeometry()
  pile.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  pile.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  pile.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const surface=new T.MeshLambertMaterial({vertexColors:true})
  mesh(parent,pile,surface).castShadow=false
}

function blueCotton(){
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
  return new T.MeshStandardMaterial({color:0x128aff,map:yarn,bumpMap:yarn,bumpScale:.004})
}

function hoodie(body,knit){
  // The hem curves around the stomach and rises slightly over the sides.
  const profile=[[.02,.05],[.412,.05],[.425,.079],[.419,.105],[.43,.118],
    [.42,.17],[.417,.28],[.371,.365],[.303,.401],[.01,.408]]
  const cloth=new T.LatheGeometry(profile.map(pair=>new T.Vector2(...pair)),56)
  const points=cloth.attributes.position
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=points.getZ(i)
    points.setY(i,points.getY(i)+x*x*.14+.009*sin(11*x+2*z))
  }
  cloth.computeVertexNormals()
  mesh(body,cloth,knit).scale.z=.92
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
  const bib=new T.PlaneGeometry(.427,.42,24,1)
  const vertices=bib.attributes.position
  for(let i=0;i<vertices.count;i++){
    vertices.setZ(i,.92*Math.sqrt(.433**2-vertices.getX(i)**2))
  }
  const logo=mesh(body,bib,new T.MeshBasicMaterial({map:label,transparent:true}),0,.187,0)
  logo.castShadow=false
  for(const s of [-1,1]){
    piping(body,ivory,.011,[[s*.19,.336,.303],[s*.225,.21,.352],[s*.242,.091,.344],[s*.248,.031,.339]])
    ball(body,ivory,s*.248,.031,.339,.022,.031,.022)
  }
  const hood=group(body,0,.323,-.277)
  ball(hood,denim,0,.032,.06,.438,.167,.306)
  ball(hood,knit,0,-.037,-.078,.37,.222,.234)
  for(const s of [-1,1]){
    piping(hood,0x429ef3,.027,[[0,.04,-.302],[s*.17,.076,-.258],[s*.344,.121,-.14],[s*.382,.09,.092],[s*.303,.035,.337]])
    piping(hood,denim,.008,[[s*.083,-.229,-.181],[s*.239,-.128,-.228],[s*.351,.026,-.136]])
  }
  piping(hood,0x176dc7,.007,[[0,-.25,-.14],[0,-.183,-.252],[0,-.081,-.308],[0,.04,-.302]])
  return hood
}

function plaid(){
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
  return new T.MeshStandardMaterial({map})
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
    box(body,scarlet,-.171,.066,.389,.161,.524,.062).rotation.z=-.19
  }
}

function props(body){
  const book=group(body,0,.016,.58)
  for(const side of [-1,1]){
    const page=group(book)
    page.rotation.y=side*.28
    box(page,0x267e83,side*.21,0,0,.42,.46,.053)
    box(page,cream,side*.207,0,-.042,.39,.423,.049)
    for(let i=0;i<4;i++)box(page,0xe1b372,side*.193,.134-i*.075,-.069,.27,.022,.009)
  }
  box(book,0xf75444,0,-.16,-.076,.049,.29,.02)
  const spoon=group(body)
  box(spoon,0xb55e30,0,0,0,.051,.65,.051)
  ball(spoon,0xc97534,0,-.32,0,.113,.14,.06)
  const toy=group(body)
  ball(toy,0xffb332,0,0,0,.19)
  ball(toy,0xff6c61,0,0,0,.195,.06,.195)
  return {book,spoon,toy}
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
  const legs=[], arms=[], eyes=[], ears=[]
  ball(body,fur,0,0,0,.385,.44,.32)
  ball(body,cream,0,-.046,.19,.275,.285,.18)
  const tail=ball(body,fur,0,-.18,-.312,.125)
  const hood=outfit(body,index,top)
  const skull=ball(head,fur,0,0,0,.52,.48,.445)
  if(index===0)fleece(skull,fur.color)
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
    ball(eye,0xffffff,-.018,.03,.037,.018)
    ball(head,0xee9074,side*.323,-.11,.337,.064,.026,.02)
  }
  ball(head,nosePad,0,-.155,.405,.242,.183,.147)
  ball(head,ink,0,-.118,.55,.107,.072,.047)
  box(head,0x482824,0,-.209,.548,.012,.061,.012)
  for(const side of [-1,1]){
    box(head,0x482824,.032*side,-.237,.539,.074,.013,.012).rotation.z=side*.26
  }
  return {root,height,rig,body,head,legs,arms,eyes,ears,tail,hood}
}

export function createActor(parent,index){
  const {root,height,rig,body,head,legs,arms,eyes,ears}=buildActor(parent,index)
  const {book,spoon,toy}=props(body)
  let stride=0
  function animate(time,dt,pose='idle',moving=false){
    const t=time+index*1.61
    const sit=pose==='sit'
    const sleep=pose==='sleep'
    const hug=pose==='hug'
    const carry=pose==='carry'
    const held=pose==='held'
    const walking=pose==='walk'||(carry&&moving)
    if(walking)stride+=dt*(index===3 ? 13 : 10)
    const swing=walking ? Math.sin(stride) : 0
    const breath=Math.sin(t*(sleep ? 1.9 : 3))
    const reach=hug||carry
    book.visible=pose==='read'
    spoon.visible=pose==='cook'
    toy.visible=pose==='play'
    // Keep the outside origin on the floor, seat, or middle of the mattress.
    rig.rotation.x=sleep ? -Math.PI/2 : 0
    rig.position.set(0,sleep ? .449 : sit ? -.209 : 0,sleep ? .94 : 0)
    body.rotation.z=swing*.081+breath*.018
    body.position.y=.65+breath*.013+Math.abs(swing)*.052
    head.position.set(hug ? .131 : 0,.695,hug ? -.033 : .035)
    head.rotation.set(breath*.035-.132,hug ? .51 : .09*Math.sin(t*1.2),Math.sin(t*1.8)*.06)
    if(sleep)head.rotation.set(.025,.24,.026*breath)
    if(held)head.rotation.z=.13*breath
    if(book.visible){
      book.rotation.x=.75+.07*breath
      head.rotation.x=.176
      head.rotation.y=.18*Math.sin(t*3)
    }
    const stir=Math.sin(t*6)
    if(spoon.visible){
      spoon.rotation.z=.26*stir
      spoon.position.set(.27+.108*stir,.18+.065*breath,.616)
      head.rotation.x=.16
    }
    if(toy.visible){
      toy.position.set(0,.075+.236*Math.abs(stir),.66)
      toy.rotation.z=t*6
      head.rotation.x=.13-.09*Math.abs(stir)
    }
    for(let i=0;i<2;i++){
      const side=i*2-1
      eyes[i].scale.y=sleep||hug||t%3.61<.116 ? .098 : 1
      ears[i].rotation.z=side*(.048*breath+.13*Math.abs(swing))
      const leg=legs[i]
      leg.rotation.set(side*swing*.69,0,0)
      if(sit)leg.rotation.set(-1.49,side*.26,0,'YXZ')
      if(held)leg.rotation.x=-.59+side*.25*breath
      const arm=arms[i]
      arm.position.set(.364*side,.255,0)
      arm.rotation.set(-side*swing*.64,0,side*(.258+.041*breath),'YXZ')
      if(reach){
        arm.position.x=side*(hug ? .48 : .382)
        arm.position.z=.136
        arm.rotation.set(hug ? -1.55 : -1.34,-side*.097,0,'YXZ')
      }else if(sleep||held){
        arm.rotation.x=-.283
        arm.rotation.z=side*(held ? .84 : .56)
      }else if(book.visible||toy.visible){
        const pitch=toy.visible ? -1.39-.22*stir : -1.13
        arm.rotation.set(pitch,toy.visible ? -.34*side : 0,0,'YXZ')
      }else if(spoon.visible&&i===1){
        arm.rotation.set(-1.48+breath*.12,-.16+stir*.172,0,'YXZ')
      }else if(pose==='wave'&&i===1){
        arm.rotation.z=2.19+.42*Math.sin(t*11)
        arm.rotation.x=-.27
      }
    }
  }
  animate(0,0)
  return {root,height,animate,rig,head,arms,legs,eyes}
}
