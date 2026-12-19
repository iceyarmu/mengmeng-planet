import * as T from 'three'
import {group,disc,ball,box,paint} from './art.js'

const cream=0xfff4da, gold=0xffbf35, oak=0xb26437, mint=0x3cb5a4, red=0xee4646
const {sin,cos,PI}=Math
const {smoothstep,lerp}=T.MathUtils

function pancakes(plate){
  for(let i=0;i<3;i++){
    disc(plate,0xf6bc5c,0,.044+i*.077,0,.254,.068)
    disc(plate,0xbf6327,0,.078+i*.077,0,.256,.017)
  }
  ball(plate,0xe98412,0,.239,0,.209,.02,.212)
  box(plate,0xffe86b,0,.276,0,.157,.046,.12,.01).rotation.y=.33
  for(let i=0;i<4;i++){
    const angle=.36+i*PI/2
    const drop=group(plate)
    drop.rotation.y=angle
    ball(drop,0xe98412,0,.222,.209,.041,.024,.077)
    ball(drop,0xe98412,0,.173,.249,.038,.086,.032)
  }
}

function noodles(plate){
  ball(plate,cream,0,.136,0,.322,.154,.322)
  disc(plate,red,0,.182,0,.32,.037)
  disc(plate,0xc44720,0,.253,0,.269,.018)
  for(let i=0;i<8;i++){
    const strand=new T.Mesh(new T.TorusGeometry(.168,.022,6,24),new T.MeshStandardMaterial({color:0xffd763}))
    strand.rotation.set(PI/2+sin(i)*.19,0,0)
    strand.position.set(.056*cos(i*2),.262+i*.008,.042*sin(i*2))
    plate.add(strand)
  }
  for(let i=0;i<3;i++)ball(plate,red,.116*sin(i*2),.33,.104*cos(i*2),.066)
  ball(plate,0x64aa3d,0,.397,-.02,.055,.024,.112).rotation.y=.52
}

function cake(plate){
  disc(plate,0xffdc98,0,.142,0,.26,.25)
  disc(plate,red,0,.139,0,.264,.041)
  disc(plate,0xfff4e5,0,.27,0,.273,.058)
  for(let i=0;i<9;i++){
    const a=i*2*PI/9
    ball(plate,0xfff4e5,.222*cos(a),.302,.222*sin(a),.071,.058,.071)
  }
  for(let i=0;i<3;i++){
    const a=i*2*PI/3
    const berry=group(plate,.11*cos(a),.38,.11*sin(a))
    berry.rotation.z=-.29*cos(a)
    ball(berry,red,0,0,0,.084,.112,.084)
    for(const side of [-1,1]){
      ball(berry,0xffde8b,side*.035,.02,.076,.011)
      ball(berry,0x52a956,side*.028,.103,0,.063,.026,.033)
    }
  }
}

function bearCurry(plate){
  // Golden amber curry pool filling the plate
  disc(plate,0xd98722,0,.068,0,.315,.046)
  // Cute veggies nestled in the curry
  for(const [x,z,c] of [[-.17,.14,0xee6c2e],[.18,.13,0xee6c2e],[-.21,-.03,0x4ea854],[.21,-.05,0x4ea854],[0,.21,0xffcf5a]]){
    ball(plate,c,x,.105,z,.055,.042,.055)
  }
  // Fluffy white rice sleeping teddy bear head & ears tucked in the curry!
  const bear=group(plate,0,.115,-.06)
  ball(bear,0xfffbf0,0,.045,0,.155,.115,.135)
  for(const s of [-1,1]){
    ball(bear,0xfffbf0,s*.12,.11,-.07,.055,.045,.055)
    ball(bear,0x2f1f1c,s*.055,.12,.065,.018,.014,.014)
  }
  ball(bear,0x2f1f1c,0,.105,.105,.022,.016,.016)
  // Cozy curry blanket over bear's tummy
  ball(plate,0xe39428,0,.105,.12,.22,.075,.14)
}

function dinnerTable(root){
  const table=group(root,3.4,0,3.1)
  const check=paint(c=>{
    c.fillStyle='#fff2d6'
    c.fillRect(0,0,512,512)
    c.fillStyle='#f159415e'
    for(let i=0;i<512;i+=64){
      c.fillRect(i,0,32,512)
      c.fillRect(0,i,512,32)
    }
  })
  check.wrapS=T.RepeatWrapping
  check.repeat.x=2
  for(const x of [-1.4,1.4]){
    for(const z of [-.61,.61])disc(table,oak,x,.49,z,.111,.98)
  }
  box(table,oak,0,.986,0,3.46,.161,1.82,.08)
  box(table,new T.MeshStandardMaterial({map:check}),0,1.069,0,3.48,.066,1.84,.03)
  const service=group(table,0,1.11,0)
  const places=[[-.64,-.4],[.64,-.4],[-1.23,.38],[1.23,.38],[0,.324]]
  places.forEach(([x,z],i)=>{
    const dish=group(service,x,0,z)
    if(i===4)dish.scale.setScalar(1.29)
    disc(dish,cream,0,.028,0,.381,.052)
    disc(dish,mint,0,.052,0,.357,.017)
    disc(dish,cream,0,.065,0,.329,.015)
  })
  for(const x of [-1.32,1.32,-.68,.68]){
    const mug=group(service,x,0,Math.abs(x)>1?-.47:.55)
    disc(mug,mint,0,.144,0,.132,.282)
    disc(mug,cream,0,.283,0,.133,.026)
    disc(mug,0x8e4e2a,0,.294,0,.115,.01)
    ball(mug,mint,.134,.147,0,.078,.085,.041)
  }
  const dishes=[]
  function setRecipe(id){
    if(!dishes[id]){
      const food=group(service,0,.075,0)
      const portion=group(food)
      const prepare=[pancakes,noodles,cake,bearCurry][id]??pancakes
      prepare(portion)
      places.forEach(([x,z],i)=>{
        const dish=i===0?portion:portion.clone()
        dish.position.set(x,0,z)
        dish.scale.setScalar(i===4?1.12:.83)
        if(i)food.add(dish)
      })
      dishes[id]=food
    }
    dishes.forEach((group,i)=>group.visible=i===id)
  }
  const steam=Array.from({length:9},(_,i)=>{
    const mat=new T.MeshBasicMaterial({color:0xfff7eb,transparent:true,depthWrite:false})
    const puff=ball(service,mat,0,0,0,.023,.1,.023)
    puff.castShadow=false
    puff.userData.seed=i/9
    return puff
  })
  function floatSteam(time,cold){
    for(const puff of steam){
      const f=(time*.8+puff.userData.seed)%1
      const phase=f*6.28+puff.userData.seed*25
      const x=cold ? .68+.04*sin(phase) : .12*cos(phase)
      puff.position.set(x,.465+f*.55,cold ? .55 : .32)
      puff.material.opacity=.6*sin(PI*f)
      puff.rotation.z=.44*cos(phase)
    }
  }
  return {table,setRecipe,floatSteam}
}

function setPlaces(table,actors){
  const seats=[
    [-.96,-1.37,.24],[.96,-1.37,-.24],[-2.02,.23,1.12],[2.02,.23,-1.12],[0,-1.45,0],
    [-1.92,-.92,.72],[1.92,-.92,-.72]
  ]
  return actors.map((actor,id)=>{
    const [x,z,yaw]=seats[id]??seats[0]
    const cushion=.645+(2.05-actor.height)*.46
    const stool=group(table,x,0,z)
    disc(stool,oak,0,cushion*.5,0,.202,cushion)
    disc(stool,mint,0,cushion-.078,0,.415,.16)
    const spoon=group(actor.arms[1],0,-.54,0)
    box(spoon,oak,0,-.066,0,.046,.273,.046)
    ball(spoon,cream,0,-.254,0,.096,.1,.04)
    const bite=ball(spoon,gold,0,-.253,-.045,.081,.081,.063)
    spoon.visible=false
    const position=new T.Vector3(x+3.4,cushion,z+13.1)
    return {actor,stool,position,yaw,spoon,bite}
  })
}

export function createFamilyTime(world,actors){
  const kitchen=world.interiors[2]
  let dining,seats,kind,recipe,player,original,elapsed
  const hidden=[]
  const mealShot={at:[3.4,1.37,13],yaw:-.035,pitch:.345,w:6.22,h:3.86}
  const wakeShot={at:[9.51,1.67,-2.57],yaw:.46,pitch:.38,w:4.12,h:4.45}
  function restore(){
    if(!original)return
    actors.forEach((a,i)=>{
      a.root.position.copy(original[i].position)
      a.root.rotation.y=original[i].yaw
      a.root.visible=original[i].visible
      a.animate(0,0,a.pose)
    })
    for(const obj of hidden)obj.visible=true
    hidden.length=0
    if(dining)dining.table.visible=false
    if(seats)for(const seat of seats)seat.spoon.visible=false
    original=null
  }
  function start(activity,recipeIndex=0,playerIndex=0){
    restore()
    kind=activity
    recipe=recipeIndex
    player=actors[playerIndex]
    elapsed=0
    original=actors.map(({root})=>({position:root.position.clone(),yaw:root.rotation.y,visible:root.visible}))
    for(const actor of actors)actor.root.visible=(kind==='meal'&&!actor.locked)||actor===player
    if(kind==='meal'){
      // Put the breakfast table, stools, and placed kitchen items away to make space for diners.
      for(const obj of kitchen.children){
        if(obj.visible&&obj.position.z>.2&&obj!==dining?.table){
          hidden.push(obj)
          obj.visible=false
        }
      }
      dining??=dinnerTable(kitchen)
      seats??=setPlaces(dining.table,actors)
      dining.table.visible=true
      dining.setRecipe(recipe)
      for(const {actor,stool,position,yaw,spoon,bite} of seats){
        const present=!actor.locked
        stool.visible=present
        spoon.visible=present
        if(!present)continue
        actor.root.position.copy(position)
        actor.root.rotation.y=yaw
        bite.material=(recipe===0||recipe===3)?goldBite:redBite
      }
    }
    tick(0)
  }
  const goldBite=new T.MeshStandardMaterial({color:gold})
  const redBite=new T.MeshStandardMaterial({color:red})
  function eat(dt){
    dining.floatSteam(elapsed,recipe===2)
    for(const [i,{actor,bite}] of seats.entries()){
      if(actor.locked)continue
      const phase=(elapsed+i*.41)%2.3
      const lift=smoothstep(phase,.28,.98)*(1-smoothstep(phase,1.23,1.89))
      actor.animate(elapsed,dt,'sit')
      actor.arms[1].rotation.set(-1.21-lift*.57,-.19-lift*.26,0,'YXZ')
      actor.arms[0].rotation.x=-1.18
      actor.head.rotation.x=.235-.146*lift+.04*sin(elapsed*12)
      bite.visible=phase<1.14
      if(phase>1.04&&phase<1.35)for(const eye of actor.eyes)eye.scale.y=.1
    }
    mealShot.yaw=-.09+.164*smoothstep(elapsed,0,5.6)
  }
  function wake(dt){
    const rise=smoothstep(elapsed,.99,2.17)
    const stand=smoothstep(elapsed,2.17,2.93)
    const stretch=smoothstep(elapsed,2.63,3.42)*(1-smoothstep(elapsed,4.01,4.69))
    player.root.position.set(9.52,.92,-2.66)
    player.root.rotation.y=0
    player.animate(elapsed,dt,'idle')
    player.rig.rotation.x=-PI/2*(1-rise)
    player.rig.position.set(0,lerp(.45,-.209,rise)+stand*.209,(1-rise)*.94)
    player.head.rotation.x=.16*rise-.53*stretch
    for(const i of [0,1]){
      if(elapsed<1.28||stretch>.8)player.eyes[i].scale.y=.1
      player.legs[i].rotation.x=-1.49*rise*(1-stand)
      player.arms[i].rotation.z=(i*2-1)*(.5+1.94*stretch)
    }
    wakeShot.pitch=.67-.43*rise
    wakeShot.at[1]=1.56+stand*.37
  }
  function tick(dt){
    if(!original)return
    elapsed+=dt
    const meal=kind==='meal'
    if(meal)eat(dt)
    else wake(dt)
    return {shot:meal?mealShot:wakeShot,progress:Math.min(1,elapsed/(meal?5.6:4.8))}
  }
  return {start,tick,restore}
}
