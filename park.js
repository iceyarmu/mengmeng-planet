import * as T from 'three'
import {box,disc} from './art.js'
import {fairground,pawMarker} from './fairground.js'
import {travelActor} from './travel-actors.js'
import {readSave,savePark,saveWheelPhoto,names,parkNames} from './world-save.js'
import {parkSunset} from './park-sunset.js'
import {rememberMoment} from './memories.js'
import {makeStar} from './levels.js'
import {upgradeScene,mountFloatingCinemaBar,MEDIA,createStoryCard,playCinema,syncCollectionBadges} from './cinema.js'

const ui=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({antialias:true})
const canvas=renderer.domElement
document.body.append(canvas)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene()
scene.background=new T.Color(0x78cbf5)
scene.fog=new T.FogExp2(0xaee4ff,.0115)
upgradeScene(renderer,scene,{exposure:.9,envIntensity:.12})
mountFloatingCinemaBar({videoKey:'wheel',videoLabel:'🎬 摩天轮短片',galleryTab:'cinema'})
const camera=new T.PerspectiveCamera(50,1,.08,130)
function resize(){
  renderer.setPixelRatio(Math.min(1.4,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
addEventListener('orientationchange',()=>{setTimeout(resize,90);setTimeout(resize,280)},{passive:true})
resize()
const sun=new T.DirectionalLight(0xffe8bd,2.38)
sun.position.set(-15,26,11)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,far:75})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.035
sun.shadow.bias=-.00022
scene.add(sun,new T.HemisphereLight(0xf6f6ff,0xdca580,1.15))
const world=new T.Group()
scene.add(world)
const park=fairground(world)
const sharedSeats=[park.cabins,park.ponies,park.train.slice(1)]
const seatHeight=[.08,.4,.98]
const seatOrder=[0,1,-1,2]
const {player,guests,park:progress,wishes}=readSave()
const found=new Set(progress)
const bear=travelActor(scene,player)
const pos=bear.root.position
const shade=disc(scene,new T.MeshBasicMaterial({color:0x532828,transparent:true,opacity:.21}),0,0,0,.48,.012)
shade.castShadow=false
const clamp=T.MathUtils.clamp
const tau=2*Math.PI
const distance=(x,z)=>Math.hypot(pos.x-x,pos.z-z)
const stamps=[
  [-8,-4,'搭乘座舱升到最高处。'],
  [7,-4,'骑上小马，转过半圈。'],
  [-15,8,'在外圈铁轨旁等车，坐过四分之一圈。'],
  [3,12,'开小车依次穿过三个金色星标。'],
  [-7,5,'靠近滑梯，滑到底。'],
  [7,5,'留在蹦床上，连续弹跳三次。'],
  [-10,1,'升空后在最高处跳下。'],
  [0,-8,'沿彩色积木爬到城堡顶。'],
  [0,-20,'在池塘边坐上小鸭船。']
]
// Keep progress tied to the original three meeting spots, even when the leader changes.
const friends=[[0,-14,'城堡后'],[3,-21,'池塘边'],[-19,5,'西边树林']].map(([x,z,place],i)=>{
  const index=player===i+1 ? 0 : i+1
  const actor=travelActor(world,index)
  const invited=guests.includes(index)
  const id=9+i
  const marker=pawMarker(world,x,z)
  return {actor,name:names[index],id,x,z,place,marker,invited,following:invited||found.has(id)}
})
const companion=player===1 ? (guests.includes(0)?0:guests[0]) : 1
const partner=friends.find(f=>f.invited&&f.actor.index===companion)
const sunset=wishes.wheel==='active'&&partner ? parkSunset(scene,sun) : null
ui('meetUp').hidden=wishes.wheel!=='active'||!!partner
ui('viewPhoto').hidden=!wishes.photo
function score(){
  const rides=stamps.filter((_,i)=>found.has(i)).length
  ui('score').textContent='印章 '+rides+'/9　爪印 '+(found.size-rides)+'/3'
}
score()
let time=0,messageUntil=0
function say(text,seconds=2.4){
  ui('notice').textContent=text
  messageUntil=time+seconds
}
let audio
function sound(frequency){
  if(!audio)return
  const tone=audio.createOscillator(),gain=audio.createGain()
  tone.connect(gain).connect(audio.destination)
  tone.frequency.value=frequency
  tone.frequency.exponentialRampToValueAtTime(frequency*1.5,audio.currentTime+.16)
  gain.gain.value=.07
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.28)
  tone.start()
  tone.stop(audio.currentTime+.3)
}
const streamers=Array.from({length:40},(_,i)=>{
  const bit=box(scene,[0xf64436,0xffcf36,0xfffcec,0x47bbdc][i%4],0,0,0,.1,.19,.045,0)
  bit.visible=bit.castShadow=false
  return bit
})
let wonAt=-10,firstStamp
function earn(id){
  if(found.has(id))return
  if(id<stamps.length&&!stamps.some((_,i)=>found.has(i)))firstStamp=parkNames[id]
  found.add(id)
  score()
  wonAt=time
  sound(740)
  if(id<9)say(parkNames[id]+'印章到手！回家打开背包摆放纪念品',4)
  else{
    const friend=friends[id-9]
    friend.following=true
    say(friend.invited?'和'+friend.name+'一起收集了爪印！':'找到'+friend.name+'啦，收到了伙伴爪印！')
  }
  if(found.size===12)say('游乐场大团圆！回家打开背包摆放纪念品',5)
  if(!savePark([...found]))say('本次进度仅保存在当前页面')
}
const stars=Array.from({length:4},(_,i)=>{
  const star=makeStar()
  scene.add(star)
  const x=[12,0,-12,0][i],z=[0,-12,0,-9][i]
  star.position.set(x,i===3?5.5:1.15,z)
  star.scale.setScalar(1.65)
  return star
})
const keys=new Set(),stick=new T.Vector2()
const dialog=document.querySelector('dialog')
let yaw,pitch,zoom,vy,jumps,rolling,ride,nearest,bounces,carGoal
let jumpRequested=false
function clearInput(){
  keys.clear()
  stick.set(0,0)
  ui('pad').firstChild.style.transform=''
  jumpRequested=false
}
function reset(){
  if(ride?.pair)endSunset()
  ride=nearest=null
  vy=bounces=rolling=carGoal=jumps=yaw=0
  pitch=.30
  zoom=10.6
  messageUntil=0
  park.balloon.position.y=0
  pos.set(0,.08,7.5)
  friends.forEach(({actor,x,z,following},i)=>{
    if(following)actor.root.position.set([-1.55,1.55,2.95][i],.08,pos.z)
    else actor.root.position.set(x,.08,z)
    actor.root.rotation.y=0
  })
  park.car.position.set(2.2,.06,11.6)
  park.car.rotation.y=Math.PI/2
  bear.root.rotation.y=0
  bear.pivot.rotation.x=0
  bear.root.scale.setScalar(1)
  clearInput()
  dialog.close()
}
reset()
function showPhoto(){
  clearInput()
  ui('parkMap').hidden=true
  ui('souvenir').hidden=false
  ui('sunsetPrint').src=wishes.photo
  ui('photoText').textContent='熊哥哥说「快看，整个游乐场都变成蜂蜜色了！」'
  ui('framePhoto').textContent=wishes.wheel==='done'?'回家看合照':'回家挂合照'
  if(wishes.wheel==='done'&&!ui('watchWheelFilm')){
    const btn=document.createElement('button')
    btn.id='watchWheelFilm'
    btn.type='button'
    btn.textContent='🎬 重播摩天轮纪念短片'
    btn.onclick=()=>{dialog.close();playCinema('wheel')}
    ui('keepPlaying').before(btn)
  }
  dialog.showModal()
}
ui('viewPhoto').onclick=showPhoto
ui('keepPlaying').onclick=()=>dialog.close()
function guide(){
  clearInput()
  ui('parkMap').hidden=false
  ui('souvenir').hidden=true
  if(found.size>0&&!ui('parkHeroArt')){
    const card=createStoryCard({img:MEDIA.worlds.park.img,caption:MEDIA.worlds.park.caption,video:'wheel'})
    card.id='parkHeroArt'
    ui('guide').before(card)
  }
  ui('guide').replaceChildren()
  const missing=friends.filter(f=>!found.has(f.id))
  ui('tip').textContent=missing.length
    ? missing.map(f=>f.invited?'和'+f.name+'去'+f.place+'收爪印':'去'+f.place+'找'+f.name).join('，')+'。'
    : '伙伴都到齐啦！一起去坐摩天轮、旋转木马和小火车吧。'
  function pin(node,x,z){
    node.style.left=clamp(50+x*2.1,10,90)+'%'
    node.style.top=clamp(50+z*2.1,6,94)+'%'
    ui('guide').append(node)
  }
  stamps.forEach(([x,z,hint],id)=>{
    const button=document.createElement('button')
    button.textContent=(found.has(id)?'✓ ':'')+parkNames[id]
    if(found.has(id))button.className='done'
    button.onclick=()=>ui('tip').textContent=hint
    if(id===0&&sunset&&!wishes.photo){
      button.className='sunset'
      ui('tip').textContent='和'+partner.name+'坐上摩天轮，升到最高处会自动拍下夕阳合照。'
    }
    pin(button,x,z)
  })
  pin(document.createElement('i'),pos.x,pos.z)
  dialog.showModal()
}
ui('book').onclick=ui('map').onclick=guide
ui('close').onclick=()=>dialog.close()
ui('back').onclick=reset

function prompt(){
  nearest=null
  function offer(id,d,r,node){
    if(d<=r&&pos.y<2.2&&(!nearest||d<nearest.d))nearest={id,d,node}
  }
  if(!ride){
    offer(0,distance(-8,-3.2),3)
    offer(1,distance(7.4,-3.6),3.9)
    offer(3,distance(park.car.position.x,park.car.position.z),2.55)
    offer(4,distance(-7,2.4),2.4)
    if(distance(-7,2.4)<2.4&&pos.y>=2.2&&pos.y<=4)nearest={id:4,d:0}
    offer(6,distance(-9,1),2.5)
    offer(8,distance(0,-21),4.1)
    for(const wagon of sharedSeats[2])offer(2,distance(wagon.position.x,wagon.position.z),3.25,wagon)
  }
  ui('action').hidden=!ride&&!nearest
  const action=ui('action')
  let title=ride?'离开'+parkNames[ride.id]:nearest?'体验'+parkNames[nearest.id]:''
  if(nearest?.id===0&&sunset&&!wishes.photo)title='和'+partner.name+'坐摩天轮'
  if(action.textContent!=='E · '+title)action.textContent='E · '+title
}
const point=new T.Vector3()
function endSunset(){
  ride.node.scale.setScalar(1)
  sunset.light(0)
}
function leave(){
  if(ride.pair)endSunset()
  if(ride.id===6 && pos.y>=7)earn(6)
  ride=null
  vy=5.5
  jumps=1
  jumpRequested=false
}
function interact(){
  if(dialog.open)return
  if(ride)return leave()
  if(!nearest)return
  const {id}=nearest
  let node=nearest.node
  if(id===0)node=park.cabins.reduce((a,b)=>a.getWorldPosition(point).y<b.getWorldPosition(point).y?a:b)
  if(id===1)node=park.ponies[0]
  const seats=sharedSeats[id]
  ride={id,node,start:time,seats,first:seats?.indexOf(node)}
  if(id===0&&sunset&&!wishes.photo){
    ride.pair=true
    node.scale.set(1.55,1.06,1)
    say('熊哥哥「坐稳啦，一起等太阳落山吧！」',3)
  }
  rolling=0
  bear.pivot.rotation.x=0
  jumpRequested=false
  sound(390)
  if(id===3){
    if(carGoal===3)carGoal=0
    say('沿环道开车，追逐金色星标')
  }
  if(id===6)say('升到高处再按跳跃，跳出吊篮')
}
ui('action').onclick=interact
function unlockAudio(){
  const Ctx=window.AudioContext||window.webkitAudioContext
  if(!audio&&Ctx)audio=new Ctx()
  if(audio?.state==='suspended')audio.resume().catch(()=>{})
}
addEventListener('pointerdown',unlockAudio,{passive:true})
addEventListener('keydown',e=>{
  if(dialog.open||e.repeat)return
  if(e.code==='Space')e.preventDefault()
  unlockAudio()
  keys.add(e.code)
  if(e.code==='KeyE')interact()
  if(e.code==='KeyM')guide()
  if(e.code==='Space')jumpRequested=true
  if(e.key==='Shift'&&!ride)rolling=.58
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',clearInput)
ui('jump').onpointerdown=()=>{unlockAudio();jumpRequested=true}
ui('roll').onpointerdown=()=>{unlockAudio();if(!ride)rolling=.58}
const pad=ui('pad')
pad.onpointerdown=e=>{unlockAudio();pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
pad.onpointermove=e=>{
  if(!pad.hasPointerCapture(e.pointerId))return
  const rect=pad.getBoundingClientRect()
  const r=Math.max(24,rect.width*.28)
  stick.set(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2).divideScalar(r).clampLength(0,1)
  pad.firstChild.style.transform='translate('+stick.x*r+'px,'+stick.y*r+'px)'
}
pad.onlostpointercapture=()=>{stick.set(0,0);pad.firstChild.style.transform=''}
const pTouches=new Map()
let pPinch=null
canvas.onpointerdown=e=>{
  unlockAudio()
  canvas.setPointerCapture(e.pointerId)
  pTouches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pTouches.size===2){
    const [a,b]=[...pTouches.values()]
    pPinch=Math.hypot(a.x-b.x,a.y-b.y)
  }
}
canvas.onpointermove=e=>{
  const prev=pTouches.get(e.pointerId)
  if(!prev)return
  const dx=e.clientX-prev.x,dy=e.clientY-prev.y
  prev.x=e.clientX;prev.y=e.clientY
  if(pTouches.size>=2){
    const [a,b]=[...pTouches.values()]
    const d=Math.hypot(a.x-b.x,a.y-b.y)
    if(pPinch)zoom=clamp(zoom-(d-pPinch)*.035,4,19)
    pPinch=d
    return
  }
  yaw-=dx*.006
  pitch=clamp(pitch+dy*.005,.08,1.32)
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  pTouches.delete(e.pointerId)
  if(pTouches.size<2)pPinch=null
}
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.007,4,19)
function floor(x,z){
  let h=.08
  if(Math.hypot(x-7,z-5)<1.87)h=.54
  if(Math.hypot(x-7.4,z+3.6)<3.1)h=.44
  if(Math.abs(x+7)<1 && z>3.25 && z<8.5)h=3.8-(z-3.2)*.68
  for(const p of park.platforms){
    if(Math.abs(x-p.x)<p.w/2+.1 && Math.abs(z-p.z)<p.d/2+.1)h=Math.max(h,p.h)
  }
  return h
}
function direction(){
  function pressed(a,b){return Number(keys.has(a)||keys.has(b))}
  const dir=new T.Vector2(stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
    stick.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp'))
  return dir.clampLength(0,1).rotateAround(new T.Vector2(),-yaw)
}
function drive(dir,dt){
  const car=park.car
  if(dir.length()>.05){
    const x=car.position.x+dir.x*11*dt,z=car.position.z+dir.y*11*dt
    if(floor(x,z)<.5&&Math.hypot(x,z)<21)car.position.set(x,.06,z)
    car.rotation.y=Math.atan2(dir.x,dir.y)
  }
  pos.copy(car.position)
  pos.y=1.04
  bear.root.rotation.y=car.rotation.y
  const goal=stars[carGoal]
  if(carGoal<3&&distance(goal.position.x,goal.position.z)<1.7){
    sound(490+90*carGoal)
    carGoal++
    if(carGoal===3){
      if(found.has(3))say('完成一圈！')
      earn(3)
    }
    else say('赛车星标 '+carGoal+' / 3',1)
  }
}
function board(root,offset){
  const {id,seats,first}=ride
  const together=ride.pair&&(root===bear.root||root===partner.actor.root)
  const seat=together?ride.node:seats[(first+seatOrder[offset]+seats.length)%seats.length]
  seat.getWorldPosition(root.position)
  root.position.y+=seatHeight[id]
  if(together){
    const side=root===bear.root?-1:1
    root.position.x+=side*.562
    root.rotation.y=-side*.15
  }else if(id===0)root.rotation.y=yaw
  if(id===1)root.rotation.y=Math.atan2(root.position.z+3.6,7.4-root.position.x)
  if(id===2)root.rotation.y=seat.rotation.y
}
function rideStep(dt,dir){
  const {id,start}=ride
  const age=time-start
  bear.root.rotation.y=yaw
  if(ride.seats)board(bear.root,0)
  switch(id){
    case 0:
      if(pos.y>9.65)earn(0)
      break
    case 1:
      if(age>3.68)earn(1)
      break
    case 2:
      if(age>4.35)earn(2)
      break
    case 3:
      drive(dir,dt)
      break
    case 4:{
      const t=Math.min(1,age/1.25)
      pos.set(-7,3.84-t*t*3.58,3.2+t*t*5.26)
      bear.root.rotation.y=0
      if(t===1){
        earn(4)
        leave()
      }
      break
    }
    case 6:
      park.balloon.position.y=Math.min(9,age*2.7)
      pos.copy(park.balloon.position)
      pos.y+=1.04
      break
    case 8:
      park.boat.getWorldPosition(pos)
      pos.y+=.46
      if(age>1.3)earn(8)
      break
  }
  bear.animate(time,dt,false,id===4,false,id===6?'':'sit')
  if(jumpRequested&&ride)leave()
}
function walk(dt,dir){
  rolling=Math.max(0,rolling-dt)
  if(jumpRequested&&jumps<2){
    vy=8.3
    sound(290+140*jumps++)
  }
  if(dir.length()>.04){
    const angle=Math.atan2(dir.x,dir.y)-bear.root.rotation.y
    bear.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*dt*19
  }
  if(rolling&&dir.length()<.04)dir.set(Math.sin(bear.root.rotation.y),Math.cos(bear.root.rotation.y))
  const speed=rolling?10:5.7
  vy-=19*dt
  pos.y+=vy*dt
  const x=pos.x+dir.x*speed*dt,z=pos.z+dir.y*speed*dt
  if(floor(x,pos.z)<=pos.y+.05)pos.x=x
  if(floor(pos.x,z)<=pos.y+.05)pos.z=z
  const r=Math.hypot(pos.x,pos.z)
  if(r>26){pos.x*=26/r;pos.z*=26/r}
  const h=floor(pos.x,pos.z)
  if(pos.y<=h){
    pos.y=h
    jumps=0
    vy=0
    if(distance(7,5)<1.84){
      bounces=Math.min(3,bounces+1)
      sound(335+bounces*75)
      vy=9+bounces*2.5
      jumps=1
      if(bounces===3)earn(5)
    }else bounces=0
    if(h>=4.25&&pos.z<-8)earn(7)
  }
  bear.animate(time,dt,dir.length()>.05,pos.y>h+.04||!!rolling)
  bear.pivot.rotation.x=rolling?tau*(1-rolling/.58):0
  bear.root.scale.setScalar(rolling ? .8 : 1)
}
function step(dt){
  time+=dt
  park.update(time)
  if(ride?.id!==6)park.balloon.position.y=Math.max(0,park.balloon.position.y-dt*3)
  const dir=direction()
  if(ride){
    bear.root.scale.setScalar(1)
    rideStep(dt,dir)
  }else walk(dt,dir)
  jumpRequested=false
  shade.visible=!ride
  shade.position.set(pos.x,floor(pos.x,pos.z)+.02,pos.z)
  const party=[pos]
  let seat=0
  for(const friend of friends){
    const {actor,x,z,id,marker}=friend
    const toy=actor.root
    if(!found.has(id)&&distance(x,z)<1.55&&pos.y<1.65)earn(id)
    marker.visible=!found.has(id)
    marker.position.y=(friend.invited?1.2:actor.height+.81)+Math.sin(time*3)*.095
    if(friend.following&&ride?.seats){
      board(toy,++seat)
      actor.animate(time+seat*.71,dt,false,false,false,'sit')
      continue
    }
    let walking=false
    if(friend.following){
      const leader=party.at(-1)
      const dx=leader.x-toy.position.x,dz=leader.z-toy.position.z
      const gap=Math.hypot(dx,dz)
      const posing=!ride && distance(0,7.5)<.1
      if(gap>1.6&&!posing){
        const stride=Math.min(gap-1.6,dt*8)
        toy.position.x+=stride*dx/gap
        toy.position.z+=stride*dz/gap
        toy.rotation.y=Math.atan2(dx,dz)
        walking=true
      }
      // Leave room for the leader to turn back through the line.
      for(const other of party){
        const space=Math.hypot(toy.position.x-other.x,toy.position.z-other.z)
        if(space>=1.1)continue
        const angle=Math.atan2(toy.position.x-other.x,toy.position.z-other.z)
        const shift=Math.min(1.1-space,dt*4)
        toy.position.x+=shift*Math.sin(angle)
        toy.position.z+=shift*Math.cos(angle)
      }
      party.push(toy.position)
    }
    toy.position.y=floor(toy.position.x,toy.position.z)
    actor.animate(time+(id-8)*.71,dt,walking,false)
  }
}
const target=new T.Vector3()
const viewRay=new T.Raycaster()
const faded=new Map()
const translucent=new Map()
function showBear(){
  // Only fade surfaces crossing the line of sight to the bear.
  for(const [mesh,material] of faded)mesh.material=material
  faded.clear()
  viewRay.ray.origin.copy(camera.position)
  viewRay.ray.direction.copy(pos).addScaledVector(camera.up,1).sub(camera.position)
  viewRay.far=viewRay.ray.direction.length()-.32
  viewRay.ray.direction.normalize()
  world.updateMatrixWorld()
  for(const {object} of viewRay.intersectObject(world,true)){
    if(faded.has(object)||object.isInstancedMesh)continue
    const material=object.material
    if(!translucent.has(material)){
      const ghost=material.clone()
      ghost.transparent=true
      ghost.opacity=.16
      ghost.depthWrite=false
      translucent.set(material,ghost)
    }
    faded.set(object,material)
    object.material=translucent.get(material)
  }
}
function sunsetRide(){
  const amount=T.MathUtils.smoothstep(pos.y,1.35,9.85)
  sunset.light(amount)
  const blend=T.MathUtils.smoothstep(time-ride.start,0,1.3)
  const distance=T.MathUtils.lerp(zoom,8+6*amount,blend)*(camera.aspect<1 ? 1.18 : 1)
  const angle=Math.atan2(Math.sin(yaw),Math.cos(yaw))*(1-blend)
  const elevation=T.MathUtils.lerp(pitch,.03,blend)
  ride.node.getWorldPosition(target)
  target.y+=.9
  camera.position.setFromSphericalCoords(distance,Math.PI/2-elevation,angle).add(target)
  camera.lookAt(target)
  if(pos.y>=10.225&&!ride.captured){
    ride.captured=true
    // Make sure the shutter catches both passengers between blinks.
    bear.animate(1,0,false,false,false,'sit')
    partner.actor.animate(1.6,0,false,false,false,'sit')
    const photo=sunset.snapshot(renderer,ride.node)
    if(saveWheelPhoto(photo)){
      wishes.photo=photo
      wishes.wheel='photo'
      ui('viewPhoto').hidden=false
      sound(988)
      showPhoto()
    }else say('照片保存失败，请回家确认同行伙伴和浏览器存储空间。',5)
  }
  sunset.aim(camera)
}
function render(){
  prompt()
  const compass=ui('compass')
  const toWheel=sunset&&!wishes.photo&&!ride&&nearest?.id!==0
  compass.hidden=!toWheel&&(ride?.id!==3||carGoal===3)
  compass.classList.toggle('wheel',!!toWheel)
  if(toWheel){
    const angle=Math.atan2(-3.2-pos.z,-8-pos.x)+yaw
    compass.firstElementChild.style.transform='rotate('+angle+'rad)'
    compass.lastElementChild.textContent='摩天轮 · '+Math.ceil(distance(-8,-3.2))+' m'
  }else if(!compass.hidden){
    const goal=stars[carGoal].position
    const angle=Math.atan2(goal.z-pos.z,goal.x-pos.x)+yaw
    compass.firstElementChild.style.transform='rotate('+angle+'rad)'
    compass.lastElementChild.textContent='星标 '+(carGoal+1)+' / 3'
  }
  ui('roll').hidden=!!ride
  if(time>messageUntil)ui('notice').textContent=''
  stars.forEach((star,i)=>{
    star.rotation.y=time*2
    star.visible=i===3 ? !found.has(7) : ride?.id===3&&i===carGoal
  })
  for(const [i,bit] of streamers.entries()){
    const age=time-wonAt
    bit.visible=age<1.36&&!ride?.pair
    if(!bit.visible)continue
    bit.position.copy(pos)
    bit.position.x+=2*Math.cos(i*2.4)*age
    bit.position.z+=2*Math.sin(i*2.4)*age
    bit.position.y+=1+age*(4+i%4-5*age)
    bit.rotation.set(age*6,i,age*5)
  }
  target.set(pos.x,pos.y+(ride?.id===0 ? .35 : 2.02),pos.z)
  const range=zoom*(camera.aspect<1?1.26:1)
  camera.position.setFromSphericalCoords(range,Math.PI/2-pitch,yaw).add(target)
  camera.lookAt(target)
  for(const {marker} of friends)marker.quaternion.copy(camera.quaternion)
  if(ride?.pair)sunsetRide()
  if(firstStamp&&time-wonAt>=.18){
    // Look in from below the carousel roof, even with the player's camera overhead.
    const lens=camera.clone()
    if(ride?.id===1){
      const angle=Math.atan2(pos.x-7.4,pos.z+3.6)+.52
      const focus=pos.clone()
      focus.y+=.48
      lens.position.setFromSphericalCoords(4.3,Math.PI/2-.06,angle).add(focus)
      lens.near=2.9
      lens.updateProjectionMatrix()
      lens.lookAt(focus)
    }
    renderer.render(scene,lens)
    rememberMoment('park-first','第一枚印章 · '+firstStamp,canvas)
    firstStamp=null
  }
  showBear()
  renderer.render(scene,camera)
}
let last=performance.now()
function frame(now){
  let remaining=clamp((now-last)/1000,0,.1)
  last=now
  if(!dialog.open){
    while(remaining>0){
      const dt=Math.min(.012,remaining)
      step(dt)
      remaining-=dt
    }
    render()
  }
  requestAnimationFrame(frame)
}
if(sunset)say('跟着箭头，和'+partner.name+'坐摩天轮拍夕阳合照。',5)
else say(guests.length ? names[player]+'和'+guests.map(id=>names[id]).join('、')+'一起出发！' : '自由探索 · 找齐 9 枚印章和 3 个伙伴爪印',3.8)
requestAnimationFrame(frame)
