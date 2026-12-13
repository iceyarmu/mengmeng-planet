import * as T from 'three'
import {cookie,group} from './art.js'
import {kit} from './coast.js'
import {travelActor} from './travel-actors.js'
import {names} from './world-save.js'

const friends=[
  ['大饼熊',-56,58,.69,0x54291f,0xfffdf1,'这阵海风，好像我们一起去过的青岛呀。'],
  ['贝贝',-6.4,-11.2,1,0x966044,0x265a9b,'看我的围巾飘起来了！从屋顶能看见好多船。'],
  ['乐乐',-61,-41,.89,0x9c754e,0xfff7d8,'蓝帽衫还是这么合身！冷的时候就把帽子戴上哦。'],
  ['小猕猕',-23,-64,.65,0x984926,0x984926,'嗡嗡嗡！蜜蜂跟着花香走，我跟着蜂蜜走。'],
  ['小丑鱼',0,84,.85,0xff7a23,0xffffff,'游累了就靠在我身上吧，今天的梦是海盐味的。'],
  ['Lucas',47,-6,.7,0xffcfad,0xfff8ed,'咿呀！小手伸过来，紧紧握住了你的爪爪。'],
  ['小果冻',54,52,.76,0xfff8e9,0xfff8e9,'汪！我一路追着小螃蟹，跑到了这片沙滩。'],
  ['猫猫',62,-33.2,.67,0x9497a5,0xbfc2cf,'嘘，听见了吗？我和咪咪在玩捉迷藏。'],
  ['咪咪',9,-13.78,.67,0xfffdf2,0xfffdf2,'我藏在灯塔后面，尾巴都收好啦。猫猫还没发现我吧？']
]
export const shells=[
  [.9,5.2],[3.8,-3],[11.7,-8],[-.8,-11.7],[-15,2.9],
  [-16,-52],[15,-60],[-2,-73],[-45,-20],[-70,-27],[-52,-4],
  [44,-17],[56,-41],[69,-15],[-40,35],[-61,43],[33,43],[56,36],
  [-8,70],[8,64]
]
export const clues=[
  '风铃码头，留意饼干的香味','风车花田，找找干草车','松果山，去帐篷旁听风',
  '蜜糖沙洲，找粉色阳伞','海风小镇，抬头看看红瓦','松果山，穿过高高的石拱',
  '风车花田，听蜜蜂嗡嗡叫','珊瑚湾，到南岸下水看看','樱花岛，找树下的野餐毯',
  '椰风岛，看看彩色小屋','樱花岛，绕到亭子背面','灯塔岬，到塔后找一找'
]

const dark=0x291d27,cream=0xffe0af,navy=0x153258,white=0xfff8e7
const {clamp,damp}=T.MathUtils
const faceSphere=new T.SphereGeometry(1,20,14)

function fishModel(root,fur){
  const body=group(root,0,.31,0)
  const {orb,finish}=kit(body)
  orb(fur,0,0,0,.54,.49,.81)
  for(const z of [.26,-.41]){
    const scale=Math.sqrt(1-(z/.81)**2)
    orb(dark,0,0,z,.565*scale,.51*scale,.21)
    orb(white,0,0,z,.574*scale,.521*scale,.16)
  }
  orb(fur,0,.43,-.15,.085,.18,.31)
  for(const s of [-1,1]){
    orb(fur,s*.52,-.085,-.16,.28,.12,.17)
    orb(dark,s*.23,.08,.718,.072,.088,.045)
    orb(white,s*.23-.014,.11,.757,.021)
    orb(0xff7752,s*.291,-.018,.68,.069,.031,.021)
    orb(dark,s*.041,-.075,.805,.052,.012,.013).rotation.z=s*.4
  }
  finish()
  const tail=group(body,0,0,-.69)
  const fin=kit(tail)
  for(const side of [-1,1]){
    fin.orb(dark,0,side*.11,-.28,.112,.26,.256).rotation.x=side*-.64
    fin.orb(fur,0,side*.095,-.24,.125,.21,.226).rotation.x=side*-.64
  }
  fin.finish()
  return (t,stride,walk,hello)=>{
    tail.rotation.y=Math.sin(t*7)*(.45+hello*.57)
    body.position.y=.31+.085*Math.sin(t*2.6)+hello*.22
    body.rotation.z=.115*Math.cos(t*2.6)
    body.rotation.x=.11*Math.sin(t*3)+hello*.21*Math.cos(t*9)
  }
}

function outfits(body,id){
  const {orb,cube,pole,line}=body
  if(id===3||id===4||id===5){
    pole(id===5?white:navy,0,.9,0,.418,.125)
    if(id===3){
      for(const s of [-1,1]){
        line(navy,[.38*s,.905,.17],[0,.65,.384],.053)
        for(const y of [.56,.428])orb(0xf4a436,s*.189,y,.321,.035)
      }
      orb(0xec3639,0,.667,.402,.074)
    }else{
      cube(id===5?white:navy,.139,.672,.365,.168,.492,.078)
      for(let k=0;k<3;k++)cube(id===5?navy:cream,.139,.492+k*.133,.411,.171,.061,.024)
      if(id===4){
        for(const s of [-1,1])orb(cream,.089*s,.889,.41,.096,.081,.055)
        orb(0xf8b934,0,.883,.453,.046)
      }
    }
  }
  if(id===6)orb(0xffc58c,0,.606,.3,.256,.315,.096)
  if(id===8){
    orb(0x9acfff,0,.699,.34,.253,.192,.052)
    for(const s of [-1,1])orb(white,s*.072,.715,.393,.047)
    orb(white,0,.661,.393,.075,.059,.023)
  }
  if(id===9){
    pole(0xff6774,0,.91,0,.423,.084)
    orb(0xffbd3d,0,.81,.363,.071)
  }
  if(id>=10)orb(white,0,.612,.266,.329,.367,.116)
}

function face(head,id,fur){
  const baby=id===8,dog=id===9,mouse=id>=10
  const {orb,line,finish}=kit(head)
  orb(fur,0,0,0,.565,.515,.475)
  const eyes=group(head,0,.024,.442)
  const gaze=kit(eyes)
  for(const s of [-1,1]){
    if(dog){
      orb(fur,s*.52,-.074,0,.192,.404,.237).rotation.z=s*.21
      for(let j=0;j<4;j++)orb(fur,s*(.55+.046*Math.sin(j)),.086-j*.13,.113,.173)
    }else if(!baby){
      const height=id===6?.018:.364
      orb(fur,s*.419,height,0,.204,mouse?.279:.204,.128).rotation.z=-s*.285
      orb(mouse?0xf9abb3:0x733e31,s*.428,height,.069,.144,mouse?.2:.138,.084).rotation.z=-s*.285
    }else{
      orb(0xffbf96,s*.53,-.052,0,.082,.119,.094)
    }
    if(id===6)orb(0xffca8a,s*.181,.029,.395,.205,.211,.079)
    if(mouse||id===9)orb(id===9?fur:white,s*.311,-.146,.244,.225,.192,.16)
    gaze.orb(dark,s*.209,0,.012,.068,.081,.046)
    gaze.orb(white,s*.209-.018,.028,.05,.021)
    gaze.orb(0x9d7671,s*.209+.025,-.03,.051,.009)
    orb(0xff9b85,s*.32,-.102,.387,.079,.036,.031)
  }
  gaze.finish()
  if(baby){
    orb(0x412d29,0,.361,-.093,.493,.211,.39)
    for(let i=-1;i<=1;i++)orb(0x412d29,i*.122,.398,.176,.121,.115,.121)
    orb(0xff9689,0,-.152,.454,.072,.041,.043)
  }else{
    const snout=mouse||id===9?white:id===3?0xc06c36:cream
    orb(snout,0,-.146,.422,.239,.166,.133)
    orb(mouse?0xd97778:dark,0,-.113,.547,mouse?.061:.097,.061,.047)
    orb(0xffead3,-.021,-.093,.591,.012)
    line(dark,[0,-.17,.553],[0,-.215,.549],.009)
    for(const s of [-1,1]){
      line(dark,[0,-.215,.549],[s*.077,-.193,.548],.011)
      if(mouse)for(const y of [-.147,-.21])line(0x785257,[s*.193,y,.47],[s*.49,y-.036,.499],.007)
    }
    if(dog)orb(0xff8294,0,-.243,.54,.052,.061,.021)
  }
  if(id===5){
    orb(navy,0,.412,0,.552,.233,.487)
    orb(0x2b4c98,0,.366,.367,.41,.052,.311)
    orb(0xffcf4b,0,.507,.404,.065)
  }
  if(id===9){
    for(let j=-2;j<=2;j++)orb(fur,j*.14,.38,.161,.171)
    for(const s of [-1,1])orb(0xff426a,s*.092,.511,.283,.109,.094,.063)
    orb(0xffc168,0,.51,.336,.062)
  }
  finish()
  for(const mesh of head.children){
    if(mesh.geometry?.type==='SphereGeometry')mesh.geometry=faceSphere
  }
  return eyes
}

function model(root,id,fur,shirt){
  if(id===7)return fishModel(root,fur)
  const torso=group(root)
  const body=kit(torso)
  body.orb(shirt,0,.65,0,.45,.5,.36)
  outfits(body,id)
  body.finish()
  const head=group(torso,0,1.33,0)
  const eyes=face(head,id,fur)
  const limbs=[]
  for(const side of [-1,1]){
    const foot=group(root,side*.2,.398,0)
    const leg=kit(foot)
    leg.orb(fur,0,-.13,0,.177,.225,.173)
    leg.orb(fur,0,-.254,.076,.185,.145,.204)
    leg.finish()
    const hand=group(torso,side*.364,.874,0)
    const arm=kit(hand)
    arm.orb(fur,0,-.214,0,.119,.269,.132)
    arm.orb(shirt,0,-.077,0,.147,.166,.147)
    arm.orb(fur,0,-.425,.047,.141,.153,.154)
    if(id===6&&side===1){
      arm.orb(0xff892a,.033,-.587,.069,.168)
      arm.orb(0x57a74b,.129,-.472,.144,.104,.047,.053)
    }
    arm.finish()
    limbs.push({side,foot,hand})
  }
  const tail=group(torso,0,.485,-.286)
  const extra=kit(tail)
  if(id===6||id>=9){
    for(let i=0;i<6;i++){
      const r=id===6?.092:.149
      extra.orb(fur,i*.079,.035*i*i,-i*.07,r)
    }
  }else if(id===4){
    for(let i=0;i<6;i++)extra.cube(i%2?navy:cream,.119,.418,-.13*i,.186,.063,.133)
  }
  extra.finish()

  function animate(t,stride,walk,hello){
    const sway=Math.sin(stride)*walk
    const beat=Math.sin(t*3+id)
    head.rotation.z=.047*beat+hello*.117
    head.rotation.y=.149*Math.sin(t*1.3+id)*(1-walk)*(1-hello)
    head.rotation.x=-.053+.041*beat+hello*.104*Math.sin(t*8)
    const blink=Math.abs((t+id*1.4)%3.9-1.8)
    eyes.scale.y=clamp(blink*13,.09,1)
    torso.position.y=.014*beat+.053*Math.abs(sway)+.047*hello*Math.abs(Math.sin(t*7))
    torso.rotation.z=sway*.071
    tail.rotation.y=id===4?.38*Math.sin(4*t):(.39+.58*hello)*Math.sin(8*t+id)
    tail.rotation.x=id===4?.171*Math.sin(5*t):0
    for(const {side,foot,hand} of limbs){
      foot.rotation.x=side*sway*.49
      hand.rotation.z=side*.316
      hand.rotation.x=-side*sway*.48
      if(side===1){
        if(id===6){
          hand.rotation.x=-1.36-.267*hello
          hand.rotation.z=.208+.211*hello
        }else{
          hand.rotation.z+=hello*(1.59+.41*Math.cos(t*12))
        }
      }
    }
  }
  animate(0,0,0,0)
  return animate
}

// Distances from home along a clear stretch of dock, ridge, lane or beach.
const routes=[
  [0,.57,.51],[1.64,.15,.96],[.91,.32,.66],[1.77,0,.62],
  [.83,0,.59],[1.92,-.16,.87],[1.35,.07,1.17],[2.02,.98,1.35],
  [0,0,0],[1.86,.09,1.98],[.83,.09,.81],[.92,0,.87]
]
// The first three meeting spots keep their save IDs when the player changes.
const meetingSpots=[
  [-1,1.85,'我把最后一块蜂蜜饼干留给你啦。吃完一起去看灯塔吧！'],
  [14,-47,'我想到啦！朝墙跑，按住跳跃，就能爬到屋顶上去！'],
  [-71,-7,'这次旅行，我把海浪的声音装进小贝壳里了。']
]

export function family(scene,floor,player,members){
  const household=meetingSpots.map(([x,z,message],id)=>{
    const index=player===id+1?0:id+1
    const companion=members.find(member=>member.index===index)
    const actor=companion??travelActor(scene,index)
    const {root}=actor
    if(!companion){
      root.position.set(x,floor(x,z),z)
      if(id===0)cookie(actor.body,0,.37,.65).scale.setScalar(.59)
    }
    function portrait(){
      const guest=travelActor(new T.Group(),index)
      guest.animate(0,0,false,false)
      return guest.root
    }
    return {id,root,name:names[index],size:actor.height/1.9,message,actor,companion,portrait}
  })
  const locals=friends.map(([name,x,z,size,fur,shirt,message],i)=>{
    const id=i+meetingSpots.length
    const y=Math.max(0,floor(x,z))
    const root=group(scene,x,y,z)
    root.scale.setScalar(size)
    const animate=model(root,id,fur,shirt)
    function portrait(){
      const pose=new T.Group()
      pose.scale.setScalar(size)
      model(pose,id,fur,shirt)
      return pose
    }
    return {id,root,size,name,message,animate,portrait}
  })
  return [...household,...locals].map(friend=>{
    const {x,y,z}=friend.root.position
    return {...friend,x,y,z,homeX:x,homeZ:z,stride:0,walk:0,hello:0,progress:0,direction:1,wait:friend.id*.173}
  })
}

export function updatePals(pals,pos,time,dt,speaking,floor){
  for(const f of pals){
    if(f.companion){
      f.x=f.root.position.x
      f.y=f.root.position.y
      f.z=f.root.position.z
      continue
    }
    const [spanX,spanZ,speed]=routes[f.id]
    const dx=pos.x-f.x,dz=pos.z-f.z
    const distance=Math.hypot(dx,dz)
    const close=Math.abs(pos.y-f.y)<1.9&&distance<3.67
    const talking=f===speaking
    const meeting=f.id===0&&Math.abs(pos.y-f.y)<1.23&&Math.abs(dx)<3.4&&pos.z>.26&&pos.z<8.32
    const oldX=f.x,oldZ=f.z
    if(!talking){
      if(meeting){
        // Leave the central walking lane free as he comes out to offer the cookie.
        const goal=clamp(pos.z-.88,1.12,5.52)
        f.z+=clamp(goal-f.z,-2.58*dt,2.58*dt)
        f.progress=(f.z-f.homeZ)/spanZ
      }else if(f.id===0&&Math.abs(f.z-f.homeZ)>spanZ){
        f.z+=clamp(f.homeZ-f.z,-1.4*dt,1.4*dt)
        f.progress=(f.z-f.homeZ)/spanZ
      }else if(!close&&speed){
        f.wait-=dt
        if(f.wait<=0){
          f.progress+=f.direction*speed*dt/Math.hypot(spanX,spanZ)
          if(Math.abs(f.progress)>=1){
            f.progress=f.direction
            f.direction*=-1
            f.wait=f.id===7?.15:1.7
          }
          f.x=f.homeX+spanX*f.progress
          f.z=f.homeZ+spanZ*f.progress
        }
      }
    }
    const stepX=f.x-oldX,stepZ=f.z-oldZ
    const moved=Math.hypot(stepX,stepZ)
    let angle=.3*Math.sin(time*.73+f.id)
    if(close||talking||meeting)angle=Math.atan2(dx,dz)
    else if(moved>.0001&&f.id!==0)angle=Math.atan2(stepX,stepZ)
    const turn=angle-f.root.rotation.y
    f.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-7*dt))
    f.y=Math.max(0,floor(f.x,f.z))
    f.root.position.set(f.x,f.y,f.z)
    f.stride+=moved*7.25/f.size
    f.walk=damp(f.walk,Math.min(1,moved/Math.max(dt,.0001)),14,dt)
    f.hello=damp(f.hello,talking?1:close?.42:0,7,dt)
    if(f.actor){
      const action=f.id===0?'eat':talking?'wave':''
      f.actor.animate(time,dt,f.walk>.1,false,false,action)
    }else f.animate(time,f.stride,f.walk,f.hello)
  }
}

export function treasures(scene,floor){
  const items=shells.map(([x,z])=>({x,z,y:Math.max(0,floor(x,z))+.52}))
  const geometry=new T.SphereGeometry(1,12,8)
  const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({emissive:0x773500}),items.length*8)
  scene.add(mesh)
  const part=new T.Object3D()
  const shell=new T.Object3D()
  const ribs=[]
  for(let i=-3;i<=3;i++){
    const a=i*.31
    part.position.set(Math.sin(a)*.23,Math.cos(a)*.23-.13,0)
    part.rotation.z=-a
    part.scale.set(.09,.24,.084)
    part.updateMatrix()
    ribs.push(part.matrix.clone())
  }
  part.position.set(0,-.153,0)
  part.rotation.z=0
  part.scale.set(.16,.077,.078)
  part.updateMatrix()
  ribs.push(part.matrix.clone())
  for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,new T.Color(i%2?0xffb128:0xffe367))
  mesh.frustumCulled=false
  const m=new T.Matrix4()
  return function update(t,found){
    let count=0
    items.forEach(({x,y,z},i)=>{
      if(found.has(i))return
      shell.position.set(x,y+Math.sin(t*3+i)*.11,z)
      shell.rotation.y=t*1.7+i
      shell.updateMatrix()
      for(const rib of ribs)mesh.setMatrixAt(count++,m.multiplyMatrices(shell.matrix,rib))
    })
    mesh.count=count
    mesh.instanceMatrix.needsUpdate=true
  }
}
