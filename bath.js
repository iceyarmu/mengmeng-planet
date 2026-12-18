import * as T from 'three'
import {box,disc} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBathWorld} from './bath-world.js'
import {createBathSound} from './bath-sound.js'
import {rememberMoment} from './memories.js'
import {getMuted,setMuted} from './world-save.js'
import './mobile-chapter.js'
import {upgradeScene,enhanceChapterIntro,createStoryCard,MEDIA} from './cinema.js'

const $=id=>document.getElementById(id)
const dialog=document.querySelector('dialog')
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp,smoothstep}=T.MathUtils

// ===== Renderer & Scene =====
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(55,1,.08,140)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
upgradeScene(renderer,scene,{exposure:1.05,envIntensity:.44})
enhanceChapterIntro(3)
const canvas=renderer.domElement
document.body.prepend(canvas)

function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

const world=buildBathWorld(scene)
const sound=createBathSound()

// ===== Characters =====
// 0: 萌萌 (Player), 3: 宝宝熊 (Stranded on Sponge Raft inside Whirlpool!)
const bear=travelActor(scene,0)
const baby=travelActor(scene,3)
const p=bear.root.position
p.set(0,0,20.5)
bear.root.rotation.y=PI
baby.root.position.set(world.arena.x,world.arena.y+.45,world.arena.z)

// Ground shadow disc
const shade=disc(scene,new T.MeshBasicMaterial({color:0x103048,transparent:true,opacity:.28}),0,0,0,.56,.012)
shade.castShadow=false

// ===== Dual Magic Hoodie Strings =====
function makeCord(){
  const m=disc(scene,new T.MeshBasicMaterial({color:0xffffff}),0,0,0,.032,1)
  m.castShadow=false
  m.visible=false
  m.join=(a,b)=>{
    m.visible=true
    m.position.lerpVectors(a,b,.5)
    m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
  }
  return m
}
const cords=[makeCord(),makeCord()]

// ===== Water Droplets & Soap Bubble Burst Particles =====
const particles=Array.from({length:48},(_,i)=>{
  const m=box(scene,[0x7ceeff,0xffffff,0xffa6d0,0xffe478,0x8ef5dc][i%5],0,0,0,.13,.13,.13,.04)
  m.castShadow=false
  m.visible=false
  return {mesh:m,vel:V(),age:99,life:1}
})
function burst(origin,count=18,speed=6.2){
  let spawned=0
  for(const pt of particles){
    if(spawned>=count)break
    pt.mesh.visible=true
    pt.mesh.position.copy(origin)
    const a=Math.random()*PI*2
    const up=.35+Math.random()*.95
    pt.vel.set(cos(a)*speed*(.4+Math.random()*.8),up*speed,sin(a)*speed*(.4+Math.random()*.8))
    pt.age=0
    pt.life=.55+Math.random()*.5
    spawned++
  }
}
function updateParticles(dt){
  for(const pt of particles){
    if(!pt.mesh.visible)continue
    pt.age+=dt
    if(pt.age>=pt.life){pt.mesh.visible=false;continue}
    pt.vel.y-=12*dt
    pt.mesh.position.addScaledVector(pt.vel,dt)
    pt.mesh.rotation.x+=dt*6
    pt.mesh.rotation.y+=dt*6
    pt.mesh.scale.setScalar(1-pt.age/pt.life)
  }
}

// ===== Save State =====
const saveKey='mengmeng.bath.v1'
let state={
  waterIdx:0,
  gatePlate:false,
  photo:false,
  pearls:[],
  latches:[],
  plugged:false,
  toys:[]
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(state,raw)
}catch{}

function persist(){
  try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}
}

// Apply saved progress
world.setWaterLevel(state.waterIdx||0)
if(state.gatePlate)world.setGatePlatePressed(true)
if(state.photo)world.photoFrame.visible=false
state.pearls.forEach(i=>{if(world.pearls[i])world.pearls[i].collected=true})
state.latches.forEach(i=>{if(world.latches[i])world.latches[i].opened=true})
if(state.plugged){
  world.setWhirlpoolPlugged()
  baby.root.position.set(1.8,0,19.4)
}

function recordToy(id){
  if(!state.toys.includes(id)){
    state.toys.push(id)
    persist()
  }
}

// ===== Runtime Variables =====
let phase='title' // 'title' | 'intro' | 'play' | 'ending'
let time=0,introTime=0,endingTime=0
let yaw=0,pitch=.3,camDist=7.0
let vx=0,vy=0,vz=0
let ground=true,coyote=0,jumpBuffer=0
let wetness=0            // 0 (fluffy dry) .. 100 (soaked heavy plush!)
let wasInWater=false
let shakeTime=0          // Cute water shake-off animation!
let dryerTime=0          // Fluffy hairdryer breeze animation!
let inDuck=false         // Piloting Giant Rubber Duck Ship!
let activeBubble=null    // Inside one of the Bubble Elevators!
let xyloPlaying=false
let dizzy=0
let idleTime=0
let dripTimer=0
let soapCooldown=0
let activeHook=null
let grapple=null
let currentZone=''
let noticeUntil=0
let actionFn=null
let stickX=0,stickY=0
let endingShotTaken=false
const keys=new Set()

const waterNames=['低水位','中水位','高水位']
const zones=[
  {id:'vanity',name:'16 · 第一滴水',sub:'转动水龙头改变水位 · 踩水吸水变重可压下机关'},
  {id:'tub',name:'17 · 小黄鸭号',sub:'驾驶橡皮鸭航行浴缸海洋 · 高水位可驶向毛巾架'},
  {id:'bubbles',name:'18 · 泡泡升降机',sub:'钻进彩虹泡泡 · 空格上升 / Shift 下降飞向花洒台'},
  {id:'flume',name:'19 · 下水道漂流',sub:'高速瓷砖水道冲浪 · 躲避滚动的气泡浴球！'},
  {id:'whirlpool',name:'20 · 巨大的漩涡',sub:'踩重 (吸水) 或用帽绳打开 3 枚锁扣，拉下橡胶塞救出宝宝熊！'}
]

function say(msg,dur=3.2){
  $('line').textContent=msg
  $('line').hidden=false
  noticeUntil=time+dur
}

function detectZone(){
  if(p.x<1.0&&p.z<-11.4&&p.y>=2.4)return zones[4]
  if(p.x>=-2.2&&p.z<-12.0&&p.y>=2.8)return zones[3]
  if(p.x>7.2&&p.z<13.5)return zones[2]
  if(p.x<7.2&&p.z<12.2&&p.z>-11.2)return zones[1]
  return zones[0]
}

function updateHud(){
  const z=detectZone()
  if(z.id!==currentZone){
    currentZone=z.id
    $('zoneName').textContent=z.name
    $('zoneSub').textContent=z.sub
  }
  const opened=world.latches.filter(l=>l.opened).length
  let goalText=''
  if(state.plugged){
    goalText='♥ 大漩涡已堵住 · 宝宝熊获救 · 自由航海中'
  }else if(opened>=3){
    goalText='用帽绳 (F) 拉下橡胶塞堵住大漩涡！'
  }else if(z.id==='whirlpool'){
    goalText='打开黄铜排水锁扣 '+opened+'/3（吸水变重踩下，或按 F 帽绳扯开）'
  }else{
    goalText='航行浴缸并穿过泡泡塔与水道，赶在排水前救出宝宝熊！'
  }
  $('goal').textContent=goalText
  $('stars').textContent='✦ '+state.pearls.length+'/3'+(state.photo?'　♥ 合影':'')
  const stateLabel=inDuck?'小黄鸭号':activeBubble?'泡泡升降机':wetness>=35?'吸水变重':'蓬松轻盈'
  $('modeBadge').textContent=stateLabel+' · '+waterNames[world.waterIdx]
  $('wetBtn').classList.toggle('active',wetness>=35)
}

// ===== Dialog / Help / Map =====
function popup(title,body,buttons,art){
  keys.clear();stickX=stickY=0
  dialog.querySelector('h2').textContent=title
  dialog.querySelector('.mm-story-cg')?.remove()
  if(art)dialog.querySelector('h2').after(createStoryCard({...art,dark:true}))
  dialog.querySelector('p').textContent=body
  const row=dialog.querySelector('.btns')
  row.replaceChildren()
  for(const [label,fn,primary] of buttons){
    const b=document.createElement('button')
    b.textContent=label
    if(primary)b.className='gold'
    b.onclick=()=>{dialog.close();fn?.()}
    row.append(b)
  }
  dialog.showModal()
}

function resetChapter(){
  try{localStorage.removeItem(saveKey)}catch{}
  location.reload()
}

function teleportTo(x,y,z,msg){
  inDuck=false
  if(activeBubble){activeBubble.occupied=false;activeBubble=null}
  grapple=null
  p.set(x,y,z)
  vx=vy=vz=0
  camPos.set(clamp(x,-25,25),y+3.8,clamp(z+6.8,-24.5,24.8))
  camLook.set(x,y+1.25,z)
  say(msg,2.8)
  checkInteractions()
  updateHud()
}

function openMap(){
  const stars=(state.plugged?1:0)+(state.photo?1:0)+(state.pearls.length>=3||state.toys.length>=3?1:0)
  const body=
    '当前星级：'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'\n'+
    '海洋珍珠：'+state.pearls.length+' / 3　｜　隐藏合影：'+(state.photo?'已找到 ♥':'放高水位后乘小黄鸭去西北角毛巾架')+'\n'+
    '浴室彩蛋：已体验 '+state.toys.length+' / 4（起雾镜子 / 粉色吹风机 / 滑溜肥皂 / 牙刷木琴）\n'+
    '毛绒吸水状态：'+(wetness>=35?'吸水变重（可压下重型黄铜机关！）':'蓬松干爽（跳得更高）')+'\n\n'+
    'WASD 移动 · 空格 跳跃/泡泡上升 · Shift 甩水/泡泡下降\n'+
    'F 或右键 魔法帽绳 · E 互动 / 驾驶小黄鸭号'
  popup('第四章 · 浴室大航海',body,[
    ['继续航海',null,true],
    ['回地垫洗手台',()=>teleportTo(0,0,20.5,'回到了温暖的条纹地垫')],
    ['去水龙头与小黄鸭',()=>teleportTo(-13.2,2.0,15.6,'来到了水龙头露台，试试调水位吧！')],
    ['去泡泡升降机',()=>teleportTo(13.2,2.4,8.6,'来到了泡泡升降塔！钻进大泡泡试试~')],
    ['去花洒漂流起点',()=>teleportTo(18.0,11.2,-16.2,'站上了花洒滑梯起点，冲呀！')],
    ['去大漩涡平台',()=>teleportTo(-4.5,3.4,-13.6,'抵达大漩涡边缘，快救宝宝熊！')],
    ['重玩本章',()=>popup('重新开始第四章？','会清除本章的水位、珍珠与合影进度。',[['取消'],['重新开始',resetChapter,true]])]
  ])
}
$('help').onclick=openMap

sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{
  sound.setMuted(!sound.muted)
  setMuted(sound.muted)
  $('mute').textContent=sound.muted?'🔇':'🔊'
}

// ===== Start / Resume =====
const hasProgress=state.gatePlate||state.photo||state.pearls.length>0||state.latches.length>0||state.plugged
if(hasProgress)$('start').textContent='继续浴室大航海'

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  if(hasProgress){
    enterPlay()
    return
  }
  phase='intro'
  introTime=0
  sound.splash(true)
  say('哗啦啦……水龙头滴下第一滴水，整间浴室变成了一片蓝晶晶的海洋！',3.4)
}

function enterPlay(){
  phase='play'
  $('intro').hidden=true
  $('hud').hidden=false
  yaw=0
  pitch=.28
  camPos.set(p.x,p.y+3.6,min(25.0,p.z+6.8))
  camLook.set(p.x,p.y+1.25,p.z)
  updateHud()
  if(!state.plugged)say('毛绒熊吸水会变重 (压机关)，吹风机能吹干变轻！按 E 驾驶小黄鸭号~',4.2)
}

// ===== Water Level Change Helper =====
function changeWaterLevel(nextIdx){
  const cur=world.waterIdx
  const clamped=world.setWaterLevel(nextIdx)
  state.waterIdx=clamped
  persist()
  sound.faucet(clamped>=cur)
  say('水位调整为「'+waterNames[clamped]+'」'+(clamped===2?'——快乘小黄鸭号驶向西北角高处毛巾架！':clamped===1?'——刚好停靠东侧泡泡码头与洗发水灯塔！':'——浴缸里的海绵礁岛露出来啦！'),3.6)
  updateHud()
}

// ===== Open Whirlpool Latch =====
function openLatch(idx){
  const l=world.latches[idx]
  if(!l||l.opened)return
  l.opened=true
  if(!state.latches.includes(idx)){
    state.latches.push(idx)
    persist()
  }
  sound.heavyClick()
  burst(l.pos,24,6.5)
  const left=world.latches.filter(k=>!k.opened).length
  if(left>0){
    say('咔哒！松开了一枚排水锁扣，还剩 '+left+' 枚！',2.8)
  }else{
    sound.chime(4)
    say('3 枚锁扣全部松开！快用帽绳 (F) 拉下橡胶塞堵住大漩涡！',4.2)
  }
  updateHud()
}

// ===== Plush Shake Off Water (Shift) =====
function triggerShake(){
  if(phase!=='play'||grapple||inDuck||activeBubble)return
  if(wetness<=5){
    say('毛绒绒已经很蓬松干爽啦~',1.6)
    return
  }
  wetness=max(0,wetness-38)
  shakeTime=.75
  sound.shakeOff()
  burst(p.clone().add(V(0,1.0,0)),16,5.5)
  say(wetness<35?'甩甩毛——水分甩干，身体又轻盈起来啦！':'甩掉了一些水珠，去粉色吹风机前能彻底吹干哦~',2.4)
  updateHud()
}

// ===== Magic Hoodie Strings =====
function findBestHook(){
  if(phase!=='play'||grapple||inDuck||activeBubble)return null
  const forward=V(-sin(yaw),0,-cos(yaw))
  let best=null,bestScore=Infinity
  for(const h of world.hooks){
    if(!h.active)continue
    const dist=p.distanceTo(h.pos)
    if(dist>h.radius||dist<1.1)continue
    const dir=h.pos.clone().sub(p).normalize()
    const align=forward.dot(V(dir.x,0,dir.z).normalize())
    const score=dist-(align>0?align*3.2:-2.2)
    if(score<bestScore){
      bestScore=score
      best=h
    }
  }
  return best
}

function fireHoodieStrings(){
  if(phase!=='play'||dialog.open||grapple||inDuck||activeBubble)return
  const h=findBestHook()
  if(!h){
    sound.stringShoot()
    say('附近没有帽绳挂钩，靠近发光圆环再按 F 试试~',2.0)
    return
  }
  sound.stringShoot()
  bear.root.rotation.y=Math.atan2(h.pos.x-p.x,h.pos.z-p.z)
  grapple={
    hook:h,
    kind:h.kind,
    start:time,
    dur:h.kind==='boss'?1.15:h.kind==='swing'?.64:.62,
    origin:p.clone()
  }
}

function updateGrapple(dt){
  if(!grapple)return false
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  const target=grapple.hook.pos
  const chestL=p.clone().add(V(-.18,1.05,0))
  const chestR=p.clone().add(V(.18,1.05,0))
  cords[0].join(chestL,target)
  cords[1].join(chestR,target)

  if(grapple.kind==='swing'){
    const dest=target.clone().add(V(0,.5,0))
    p.lerpVectors(grapple.origin,dest,smoothstep(t,0,1))
    p.y+=sin(t*PI)*1.8
    vx=vy=vz=0
    if(t>=1){
      vy=5.5
      grapple=null
      cords.forEach(c=>c.visible=false)
      sound.chime(1)
    }
  }else if(grapple.kind==='waterUp'||grapple.kind==='waterDown'||grapple.kind==='waterCycle'){
    bear.pivot.rotation.x=-.35*sin(t*PI)
    if(t>=1){
      const k=grapple.kind
      grapple=null
      cords.forEach(c=>c.visible=false)
      if(k==='waterUp')changeWaterLevel(world.waterIdx+1)
      else if(k==='waterDown')changeWaterLevel(world.waterIdx-1)
      else changeWaterLevel((world.waterIdx+1)%3)
    }
  }else if(grapple.kind==='latch'){
    bear.pivot.rotation.x=-.32*sin(t*PI)
    const idx=Number(grapple.hook.id.split('-')[1])
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      openLatch(idx)
    }
  }else if(grapple.kind==='boss'){
    bear.pivot.rotation.x=-.42*sin(t*PI)
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      triggerVictory()
    }
  }
  return true
}

// ===== Victory & Ending =====
function triggerVictory(){
  state.plugged=true
  persist()
  world.setWhirlpoolPlugged()
  burst(V(world.arena.x,world.arena.y+1.4,world.arena.z),46,9.5)
  sound.plugDrain()
  sound.fanfare()
  phase='ending'
  endingTime=0
  endingShotTaken=false
  inDuck=false
  if(activeBubble){activeBubble.occupied=false;activeBubble=null}
  $('hud').hidden=true
  $('reticle').hidden=true
  p.set(world.arena.x-1.6,world.arena.y,world.arena.z+4.4)
  baby.root.position.set(world.arena.x+1.5,world.arena.y,world.arena.z+4.4)
  world.duckPal.root.position.set(world.arena.x,world.arena.y,world.arena.z+5.3)
  bear.root.rotation.y=.35
  baby.root.rotation.y=-.35
  world.duckPal.root.rotation.y=0
  say('啵咚！橡胶塞稳稳堵住了排水口！宝宝熊：萌萌船长万岁！',4.4)
}

function showEndingModal(){
  const stars=1+(state.photo?1:0)+(state.pearls.length>=3||state.toys.length>=3?1:0)
  const rating='★'.repeat(stars)+'☆'.repeat(3-stars)
  const summary=
    rating+'\n\n'+
    '大漩涡化作平静如镜的泡泡海，暖暖的夕阳光透过磨砂玻璃洒进来。\n'+
    '宝宝熊甩甩耳朵上的水珠，小鸭子嘎嘎欢快地拍着翅膀。\n'+
    '隔壁书房的书桌上，一支彩色铅笔悄悄动了起来……\n\n'+
    '⭐ 堵住大漩涡救出宝宝熊　✓\n'+
    (state.photo?'⭐ 隐藏泡泡浴合影（已存入成长相册）　✓\n':'☆ 隐藏泡泡浴合影（放高水位乘小黄鸭去西北角毛巾架）\n')+
    (state.pearls.length>=3||state.toys.length>=3
      ?'⭐ 大航海探索大师（珍珠 '+state.pearls.length+'/3 · 彩蛋 '+state.toys.length+'/4）　✓'
      :'☆ 大航海探索大师（珍珠 '+state.pearls.length+'/3 · 彩蛋 '+state.toys.length+'/4）')
  popup('第四章 · 浴室大航海',summary,[
    ['前往第五章 · 书桌上的魔法世界',()=>location.href='./desk.html',true],
    ['继续留在浴室航海',()=>{
      phase='play'
      $('hud').hidden=false
      updateHud()
    }],
    ['回萌萌的家',()=>location.href='./index.html'],
    ['回第三章',()=>location.href='./fridge.html'],
    ['再玩一次',resetChapter]
  ],{img:MEDIA.chapters[3].img,caption:MEDIA.chapters[3].caption})
}

// ===== Context Interactions (E Key) =====
const near2d=(x,z,r)=>hypot(p.x-x,p.z-z)<r

function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||grapple)return

  function offer(label,fn){
    $('use').hidden=false
    $('use').textContent='E　'+label
    actionFn=fn
  }

  // Exit Bubble Elevator
  if(activeBubble){
    return offer('戳破泡泡跳出来',()=>{
      activeBubble.occupied=false
      activeBubble=null
      vy=5.5;ground=false
      sound.bubblePop()
      burst(p.clone().add(V(0,.8,0)),16,5)
      updateHud()
    })
  }

  // Exit Rubber Duck Ship (or grab High-Water Photo straight from deck!)
  if(inDuck){
    if(!state.photo&&world.waterIdx===2&&near2d(-15.2,-10.2,4.6)){
      return offer('收好泡泡浴隐藏合影！',collectHiddenPhoto)
    }
    return offer('跳下小黄鸭号',()=>{
      inDuck=false
      if(world.waterIdx>=2&&near2d(-16.2,-10.2,5.4))p.set(-16.0,4.9,-9.8)
      else if(world.waterIdx>=1&&p.x>2.5)p.set(8.4,2.9,clamp(p.z,-.2,4.4))
      else if(world.waterIdx>=1&&p.x<-15.5&&p.z<-1.0)p.set(-19.2,3.0,-4.5)
      else if(world.waterIdx===0&&near2d(-15.0,5.2,4.4))p.set(-15.0,1.4,5.2)
      else p.set(2.4,1.5,12.8)
      vy=5.5;ground=false
      sound.quack()
      say('轻盈跃上码头啦！',1.8)
      updateHud()
    })
  }

  // Board Giant Rubber Duck Ship!
  const dp=world.duckBoat.position
  if(p.distanceTo(dp)<5.2){
    return offer('驾驶小黄鸭号启航！',()=>{
      inDuck=true
      p.set(dp.x,dp.y+1.0,dp.z)
      vx=vy=vz=0
      sound.quack()
      say('嘎嘎！小黄鸭号起航！WASD 航行，空格鸣笛，调整水位可去不同高台！',3.6)
      updateHud()
    })
  }

  // Enter Bubble Elevator
  for(const bl of world.bubbleLifts){
    if(p.distanceTo(V(bl.x,bl.y,bl.z))<3.3){
      return offer('钻进彩虹泡泡升降机',()=>{
        activeBubble=bl
        bl.occupied=true
        vx=vy=vz=0
        sound.bubbleIn()
        say('飘进彩虹泡泡啦！按住空格上升、Shift 下降、WASD 移动，E 跳出~',3.4)
        updateHud()
      })
    }
  }

  // Hidden Photo on Bath Caddy Shelf
  if(!state.photo&&near2d(-15.2,-10.2,3.4)&&p.y>=4.0){
    return offer('收好泡泡浴隐藏合影！',collectHiddenPhoto)
  }

  // Foggy Bathroom Mirror Easter Egg
  if(near2d(6.5,23.2,3.4)&&p.y<2.0){
    return offer(world.mirrorClean?'再对着镜子做个鬼脸':'擦亮起雾的镜子',()=>{
      world.setMirrorClean()
      recordToy('mirror')
      sound.chime(2)
      burst(V(6.5,2.6,23.8),14,4.5)
      say('萌萌对着镜子吐吐舌头做鬼脸：略略略~ 好可爱！',3.0)
    })
  }

  // Toothbrush Xylophone Easter Egg
  if(near2d(11.8,21.6,3.2)&&p.y<2.2){
    return offer(xyloPlaying?'停下牙刷木琴':'敲响彩虹牙刷木琴',()=>{
      xyloPlaying=!xyloPlaying
      recordToy('brush')
      sound.chime(3)
      say(xyloPlaying?'叮咚叮咚！彩色牙刷奏出了欢快的浴室交响曲~':'牙刷木琴停下来了。',2.8)
    })
  }

  // Giant Pink Hairdryer manual boost
  if(near2d(14.0,17.5,3.2)&&p.y<2.4){
    return offer('站进粉色吹风机吹干毛毛',()=>{
      wetness=0
      dryerTime=2.2
      recordToy('dryer')
      sound.dryer()
      burst(p.clone().add(V(0,1.2,0)),18,5.5)
      say('呼呼呼——好暖的风！毛毛吹得又蓬松又轻盈，跳跃力满格！',3.2)
      updateHud()
    })
  }

  // Little Sailor Duck chat
  const palPos=world.duckPal.root.position
  if(near2d(palPos.x,palPos.z,3.0)&&p.y<1.8){
    return offer('和小鸭子嘎嘎说话',()=>{
      sound.quack()
      say(state.plugged
        ?'嘎嘎：今天的水手探险满分！下次还一起坐小黄鸭号！'
        :'嘎嘎：大漩涡快把宝宝熊吸走啦！先踩湿压机关，再拧水龙头坐小黄鸭号去泡泡塔吧！',4.4)
    })
  }

  // Faucet Valves direct E shortcuts
  if(near2d(-13.2,14.2,3.2)&&p.y>=1.2){
    return offer('拧开水龙头升高水位',()=>changeWaterLevel(world.waterIdx+1))
  }
  if(near2d(-18.8,14.2,3.2)&&p.y>=1.2){
    return offer('拧开排水阀降低水位',()=>changeWaterLevel(world.waterIdx-1))
  }
  if(near2d(9.5,3.8,3.2)&&p.y>=2.0){
    return offer('切换浴缸水位 (低/中/高)',()=>changeWaterLevel((world.waterIdx+1)%3))
  }

  // Boss Stopper direct E shortcut
  const bh=world.hooks.find(h=>h.id==='boss-stopper')
  if(bh?.active&&p.distanceTo(bh.pos)<7.5){
    return offer('拉下橡胶塞堵住大漩涡！',fireHoodieStrings)
  }
}

function collectHiddenPhoto(){
  state.photo=true
  world.photoFrame.visible=false
  persist()
  sound.fanfare()
  burst(V(-15.2,5.6,-10.2),28,6.5)
  renderer.render(scene,camera)
  rememberMoment('bath-photo','浴室大航海的泡泡浴合影',canvas)
  popup('♥ 泡泡浴大合影','防水相框背面写着：\n「泡泡堆得比耳朵还高，小黄鸭游在最前面，\n晒完太阳毛毛香喷喷的！」\n\n（已收录进萌萌的家 · 成长相册）',[['收好照片',null,true]])
  updateHud()
}

// ===== Input Handling =====
function handlePress(code){
  sound.unlock()
  if(phase==='intro'){enterPlay();return}
  if(phase!=='play'||dialog.open)return
  idleTime=0
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='ShiftLeft'||code==='ShiftRight'){
    if(!activeBubble)triggerShake()
    return
  }
  if(code==='Space'){
    if(inDuck){
      sound.quack()
      burst(world.duckBoat.position.clone().add(V(0,1.2,0)),12,4.5)
      return
    }
    jumpBuffer=.14
  }
}

onkeydown=e=>{
  if(dialog.open)return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  keys.add(e.code)
  if(!e.repeat)handlePress(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();stickX=stickY=0}

canvas.oncontextmenu=e=>{
  e.preventDefault()
  fireHoodieStrings()
}

function bindDrag(el,onMove,onEnd){
  el.onpointerdown=e=>{
    if(e.button===2)return
    el.setPointerCapture(e.pointerId)
    let lx=e.clientX,ly=e.clientY
    el.onpointermove=a=>{
      if(a.pointerId!==e.pointerId)return
      onMove(a.clientX-lx,a.clientY-ly,a)
      lx=a.clientX;ly=a.clientY
    }
    el.onlostpointercapture=()=>{el.onpointermove=null;onEnd?.()}
  }
}
bindDrag(canvas,(dx,dy)=>{
  if(phase!=='play')return
  yaw-=dx*.0075
  pitch=clamp(pitch+dy*.005,-.06,1.18)
})
bindDrag($('pad'),(_,__,e)=>{
  const rect=$('pad').getBoundingClientRect()
  const cx=e.clientX-rect.left-rect.width/2
  const cy=e.clientY-rect.top-rect.height/2
  const r=max(40,hypot(cx,cy))
  stickX=cx/r;stickY=cy/r
  $('pad').firstChild.style.transform=`translate(${38*stickX}px,${38*stickY}px)`
},()=>{
  stickX=stickY=0
  $('pad').firstChild.style.transform=''
})

$('jump').onpointerdown=e=>{e.preventDefault();keys.add('Space');handlePress('Space')}
$('jump').onpointerup=()=>keys.delete('Space')
$('jump').onpointercancel=()=>keys.delete('Space')
$('wetBtn').onpointerdown=e=>{e.preventDefault();keys.add('ShiftLeft');handlePress('ShiftLeft')}
$('wetBtn').onpointerup=()=>keys.delete('ShiftLeft')
$('wetBtn').onpointercancel=()=>keys.delete('ShiftLeft')
$('stringBtn').onpointerdown=e=>{e.preventDefault();handlePress('KeyF')}
$('use').onpointerdown=e=>{e.preventDefault();handlePress('KeyE')}

// ===== Physics & Movement =====
function stepPhysics(dt){
  if(shakeTime>0)shakeTime=max(0,shakeTime-dt)
  if(dryerTime>0)dryerTime=max(0,dryerTime-dt)
  if(soapCooldown>0)soapCooldown=max(0,soapCooldown-dt)

  // Always keep unoccupied Duck Boat floating cleanly on current waterY!
  if(!inDuck){
    world.duckBoat.position.y=world.waterY+.05+sin(time*2.6)*.08
    world.duckBoat.rotation.z=sin(time*1.8)*.04
  }

  if(updateGrapple(dt))return

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')
  const inputLen=hypot(inX,inZ)
  const moving=inputLen>.12

  // ===== MODE 1: GIANT RUBBER DUCK SHIP SAILING =====
  if(inDuck){
    idleTime=0
    const shipSpeed=8.2
    let tx=0,tz=0
    if(moving){
      const ang=yaw+Math.atan2(inX,inZ)
      bear.root.rotation.y=ang
      tx=sin(ang)*shipSpeed*min(1,inputLen)
      tz=cos(ang)*shipSpeed*min(1,inputLen)
    }
    vx=damp(vx,tx,4.2,dt)
    vz=damp(vz,tz,4.2,dt)
    const nx=clamp(world.duckBoat.position.x+vx*dt,world.tub.minX+2.0,world.tub.maxX-2.0)
    const nz=clamp(world.duckBoat.position.z+vz*dt,world.tub.minZ+2.1,world.tub.maxZ-2.1)
    world.duckBoat.position.x=nx
    world.duckBoat.position.z=nz
    world.duckBoat.position.y=world.waterY+.05+sin(time*3.5)*.08
    world.duckBoat.rotation.y=bear.root.rotation.y
    world.duckBoat.rotation.z=clamp(-vx*.025,-.16,.16)
    p.set(nx,world.duckBoat.position.y+.98,nz)
    shade.position.set(nx,world.waterY+.04,nz)
    bear.animate(time,dt,false,false,false,'sit')
    updateCollectiblesAndPals(dt)
    checkInteractions()
    return
  }

  // ===== MODE 2: RAINBOW BUBBLE ELEVATOR =====
  if(activeBubble){
    idleTime=0
    const moveSpd=5.2
    let tx=0,tz=0
    if(moving){
      const ang=yaw+Math.atan2(inX,inZ)
      bear.root.rotation.y=ang
      tx=sin(ang)*moveSpd*min(1,inputLen)
      tz=cos(ang)*moveSpd*min(1,inputLen)
    }
    const rise=(keys.has('Space')?1:0)-(keys.has('ShiftLeft')||keys.has('ShiftRight')?1:0)
    activeBubble.x=clamp(activeBubble.x+tx*dt,7.5,24.2)
    activeBubble.z=clamp(activeBubble.z+tz*dt,-14.0,11.5)
    activeBubble.y=clamp(activeBubble.y+rise*4.8*dt,activeBubble.minY+1.0,activeBubble.maxY+.6)
    p.set(activeBubble.x,activeBubble.y-.75,activeBubble.z)
    shade.position.set(p.x,.05,p.z)
    bear.animate(time,dt,false,true,false,'swim')
    updateCollectiblesAndPals(dt)
    checkInteractions()
    return
  }

  // ===== MODE 3: ON-FOOT + WET/DRY PLUSH PHYSICS + WATERSLIDE =====
  if(moving||!ground)idleTime=0
  else idleTime+=dt

  const isWet=wetness>=35
  const flumeHit=world.flumeSurfaceAt(p.x,p.z)
  const onFlume=flumeHit&&abs(p.y-flumeHit.y)<.75

  const baseSpeed=onFlume?9.6:isWet?4.85:5.9
  let targetVx=0,targetVz=0
  if(moving){
    const ang=yaw+Math.atan2(inX,inZ)
    bear.root.rotation.y=ang
    targetVx=sin(ang)*baseSpeed*min(1,inputLen)
    targetVz=cos(ang)*baseSpeed*min(1,inputLen)
  }

  const accel=ground?(onFlume?3.2:13.0):4.8
  vx=damp(vx,targetVx,accel,dt)
  vz=damp(vz,targetVz,accel,dt)

  // Waterslide Flume downhill push (-X)
  if(onFlume&&ground){
    vx-=dt*15.0
    vx=max(vx,-13.0)
    wetness=min(100,wetness+dt*40)
  }

  // Giant Whirlpool pull when standing inside the wet whirlpool circle (radius < 5.8)
  const dWhirl=hypot(p.x-world.arena.x,p.z-world.arena.z)
  if(!state.plugged&&p.y>=2.8&&dWhirl<5.8&&dWhirl>.8){
    // Whirlpool mist wets Mengmeng so you can press Heavy Latches immediately!
    wetness=min(100,wetness+dt*45)
    const pullDir=V(world.arena.x-p.x,0,world.arena.z-p.z).normalize()
    const tang=V(-pullDir.z,0,pullDir.x)
    const strength=clamp(1-dWhirl/5.8,.2,1)*6.2
    vx+=(pullDir.x*strength+tang.x*2.4)*dt
    vz+=(pullDir.z*strength+tang.z*2.4)*dt
  }

  // Jump buffering + Coyote time (Dry jumps high 11.2, Wet heavy jumps shorter 8.4!)
  jumpBuffer=max(0,jumpBuffer-dt)
  coyote=ground?.14:max(0,coyote-dt)
  if(jumpBuffer>0&&coyote>0){
    vy=isWet?8.5:11.2
    ground=false
    coyote=0
    jumpBuffer=0
    sound.jump(isWet)
  }

  vy-=(isWet?27.5:23.8)*dt
  vy=max(vy,-26)

  const radius=.45,height=1.84
  const hitsBox=b=>
    p.x+radius>b.min.x&&p.x-radius<b.max.x&&
    p.z+radius>b.min.z&&p.z-radius<b.max.z&&
    p.y<b.max.y-.06&&p.y+height>b.min.y+.04

  const oldX=p.x
  p.x=clamp(p.x+vx*dt,-26.0,26.0)
  if(world.solids.some(hitsBox)){p.x=oldX;vx=0}

  const oldZ=p.z
  p.z=clamp(p.z+vz*dt,-25.0,25.0)
  if(world.solids.some(hitsBox)){p.z=oldZ;vz=0}

  // Floor detection
  let floorY=0
  for(const b of world.solids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.32)floorY=max(floorY,b.max.y)
    }
  }
  const flm=world.flumeSurfaceAt(p.x,p.z)
  if(flm&&p.y>=flm.y-.85)floorY=max(floorY,flm.y)

  p.y+=vy*dt
  if(p.y<=floorY){
    p.y=floorY
    vy=0
    ground=true
  }else{
    ground=false
  }

  // Check if touching water (Bathtub Ocean or Shallow Puddle!)
  const inTubWater=
    p.x>world.tub.minX+.2&&p.x<world.tub.maxX-.2&&
    p.z>world.tub.minZ+.2&&p.z<world.tub.maxZ-.2&&
    p.y<world.waterY-.05
  const inPuddle=near2d(-6.8,17.5,2.1)&&p.y<.35
  const touchingWater=inTubWater||inPuddle

  if(touchingWater){
    if(!wasInWater){
      sound.splash(inTubWater)
      burst(p.clone().add(V(0,.4,0)),14,4.8)
    }
    wetness=100
    if(inTubWater){
      // Gently buoy Mengmeng up to swim/float on water surface so you never sink!
      p.y=max(p.y,world.waterY-.55)
      if(keys.has('Space'))vy=max(vy,7.5)
    }
  }else if(wasInWater&&wetness>=40){
    // Exiting water -> automatic adorable plush shake-off!
    shakeTime=.8
    sound.shakeOff()
    burst(p.clone().add(V(0,1.0,0)),12,4.6)
    say('爬上岸甩一甩水珠！现在身体吸水变重，可以压下重型黄铜机关啦~',3.2)
  }
  wasInWater=touchingWater

  // Hairdryer automatic warm breeze blow-dry!
  if(p.x>11.0&&p.x<15.2&&abs(p.z-17.5)<1.8&&p.y<2.8){
    if(wetness>0||(!state.toys.includes('dryer')&&dryerTime<=0)){
      wetness=0
      dryerTime=2.4
      recordToy('dryer')
      sound.dryer()
      say('吹风机把毛毛吹得暖暖蓬松，又能跳得高高啦！',2.6)
    }
  }

  // Slippery Pink Soap Bar Easter Egg!
  if(near2d(-2.5,14.2,1.5)&&p.y<.65&&soapCooldown<=0){
    soapCooldown=1.2
    recordToy('soap')
    const ang=bear.root.rotation.y
    vx=sin(ang)*14.0;vz=cos(ang)*14.0;vy=4.8;ground=false
    sound.soapSlip()
    burst(p.clone().add(V(0,.3,0)),14,5.5)
    say('呜哇——踩到滑溜溜的香皂冲出去了！',2.2)
  }

  // Heavy Wet-Plush Pressure Plate #1 check at (-9.5, 0, 17.5)
  if(!state.gatePlate&&near2d(-9.5,17.5,1.5)&&p.y<.6){
    if(wetness>=35){
      state.gatePlate=true
      world.setGatePlatePressed(true)
      persist()
      sound.heavyClick()
      burst(V(-9.5,.6,17.5),24,6)
      say('咚！吸水变重的萌萌压下了黄铜机关，毛巾捷径桥升起来啦！',3.6)
    }else if(time>noticeUntil-1){
      say('这个重型机关压不动……先踩进旁边小水洼吸水变重再来试试吧！',2.8)
    }
  }

  // 3 Heavy Whirlpool Latch Plates check (step on while Wet!)
  for(const l of world.latches){
    if(!l.opened&&near2d(l.x,l.z,1.65)&&abs(p.y-world.arena.y)<.7){
      if(wetness>=35){
        openLatch(l.id)
      }else if(time>noticeUntil-1){
        say('需要吸水变重才能踩下锁扣，或者直接按 F 用帽绳扯开！',2.6)
      }
    }
  }

  // Fizzy Bath Bomb collision on Waterslide Flume
  for(const bb of world.bathBombs){
    if(p.distanceTo(bb.node.position)<bb.r+.55&&dizzy<=0){
      dizzy=.7
      vz=(p.z>=bb.z?1:-1)*7.5;vy=5.5;ground=false
      sound.bubblePop()
      burst(p.clone().add(V(0,.8,0)),16,5.8)
      say('噗嗤！撞到香喷喷的气泡浴球弹开了~',2.0)
    }
  }
  dizzy=max(0,dizzy-dt)

  // Dripping water droplets while wet!
  if(isWet){
    dripTimer-=dt
    if(dripTimer<=0){
      dripTimer=.42
      burst(p.clone().add(V(0,.9,0)),2,2.2)
    }
  }

  // Shadow & Mengmeng Animations
  shade.position.set(p.x,floorY+.035,p.z)
  shade.scale.setScalar(clamp(1-max(0,p.y-floorY)*.07,.35,1))

  const horizSpeed=hypot(vx,vz)
  let action=''
  if(inTubWater)action='swim'
  else if(xyloPlaying&&near2d(11.8,21.6,4.0)&&horizSpeed<.3)action='wave'
  else if(idleTime>7.5)action='sit'
  bear.animate(time,dt,horizSpeed>.25,!ground&&!inTubWater,dizzy>0,action,{speed:horizSpeed,idle:idleTime})
  if(shakeTime>0){
    bear.pivot.rotation.y=sin(time*48)*.42
    bear.pivot.rotation.z=sin(time*42)*.18
  }else if(dryerTime>0){
    bear.pivot.rotation.y=0
    bear.pivot.rotation.z=sin(time*28)*.12
  }else{
    bear.pivot.rotation.y=0
    bear.pivot.rotation.z=xyloPlaying&&near2d(11.8,21.6,4.0)&&horizSpeed<.3?sin(time*7)*.18:0
  }

  updateCollectiblesAndPals(dt)
  checkInteractions()
}

function updateCollectiblesAndPals(dt){
  // Collect Ocean Pearls
  for(const pr of world.pearls){
    if(!pr.collected&&p.distanceTo(V(pr.x,pr.y,pr.z))<1.85){
      pr.collected=true
      if(!state.pearls.includes(pr.id)){
        state.pearls.push(pr.id)
        persist()
      }
      burst(V(pr.x,pr.y,pr.z),22,6.5)
      sound.chime(state.pearls.length)
      say('收集到「'+pr.label+'」！('+state.pearls.length+'/3)',3.0)
      updateHud()
    }
  }

  // Sailor Duck Pal animation
  const dpNear=near2d(world.duckPal.root.position.x,world.duckPal.root.position.z,5.5)
  world.duckPal.animate(time,dpNear||state.plugged)

  // Baby Bear animation (clinging to sponge raft inside whirlpool OR reunited!)
  if(!state.plugged){
    baby.root.position.set(world.arena.x,world.spongeRaft.position.y+.2,world.arena.z)
    baby.root.rotation.y=Math.atan2(p.x-baby.root.position.x,p.z-baby.root.position.z)
    baby.animate(time,dt,false,true,false,'wave')
  }else if(phase==='play'){
    baby.animate(time,dt,false,false,false,'wave')
  }
}

// ===== Dynamic Camera State Machine =====
const camPos=V(0,8,25)
const camLook=V(0,2.5,12)

function updateCamera(dt){
  if(phase==='title'||phase==='intro'){
    const t=phase==='title'?0:(introTime+=dt)
    const a=smoothstep(t,0,4.2)
    const b=smoothstep(t,4.2,7.6)
    const from=V(10.5,9.5,24.2).lerp(V(-2.5,6.2,22.0),a)
    const look=V(-5.5,4.2,-6.0).lerp(V(0,1.6,18.0),a)
    const endPos=V(0,3.8,25.2)
    camera.position.copy(from.lerp(endPos,b))
    camera.lookAt(look)
    if(t>1.4&&t-dt<=1.4){
      say('「萌萌——大漩涡转得好快，我在海绵船上抓不住啦！」',3.0)
      sound.quack()
    }
    if(t>4.8&&t-dt<=4.8){
      say('踩进水里会吸水变重，乘小黄鸭号和彩虹泡泡去救宝宝熊吧！',3.0)
    }
    if(t>=7.6)enterPlay()
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    const ang=endingTime*.42
    const center=V(world.arena.x,world.arena.y+1.8,world.arena.z+3.2)
    const desired=V(center.x+sin(ang)*9.0,center.y+3.0,center.z+cos(ang)*9.0)
    camera.position.lerp(desired,1-Math.exp(-3.4*dt))
    camera.lookAt(center)
    bear.animate(time,dt,false,sin(time*8)>.4,false,'wave')
    baby.animate(time+.4,dt,false,sin(time*8+1)>.4,false,'wave')
    world.duckPal.animate(time,true)
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(scene,camera)
      rememberMoment('bath-reunion','浴室大航海的夕阳重逢',canvas)
    }
    if(endingTime>4.4&&!dialog.open)showEndingModal()
    return
  }

  const onFlume=currentZone==='flume'
  const inWhirl=currentZone==='whirlpool'
  const targetFov=onFlume?65:inDuck?60:inWhirl?59:55
  if(abs(camera.fov-targetFov)>.05){
    camera.fov=damp(camera.fov,targetFov,4,dt)
    camera.updateProjectionMatrix()
  }

  const targetDist=inDuck?9.2:inWhirl?9.2:activeBubble?8.4:(camera.aspect<1?8.0:6.8)
  camDist=damp(camDist,targetDist,5,dt)

  const focus=p.clone().add(V(0,1.25,0))
  const dir=V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
  const desiredPos=focus.clone().addScaledVector(dir,camDist)
  desiredPos.x=clamp(desiredPos.x,-26.1,26.1)
  desiredPos.z=clamp(desiredPos.z,-25.1,25.1)
  desiredPos.y=max(.8,desiredPos.y)

  camPos.lerp(desiredPos,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos)
  camera.lookAt(camLook)
}

// ===== 3D-to-2D Magic Hoodie String Reticle =====
function updateReticle(){
  const reticle=$('reticle')
  activeHook=findBestHook()
  if(!activeHook||phase!=='play'||dialog.open){
    reticle.hidden=true
    return
  }
  const proj=activeHook.pos.clone().project(camera)
  if(proj.z>1){
    reticle.hidden=true
    return
  }
  const x=(proj.x*.5+.5)*innerWidth
  const y=(-proj.y*.5+.5)*innerHeight
  reticle.hidden=false
  reticle.style.left=clamp(x,70,innerWidth-70)+'px'
  reticle.style.top=clamp(y,70,innerHeight-90)+'px'
  $('reticleLabel').textContent='F · '+activeHook.label
}

// ===== Main Loop =====
let prevNow=performance.now()
function frame(now){
  const dt=min(.05,(now-prevNow)/1000)
  prevNow=now
  if(!dialog.open){
    time+=dt
    if(time>noticeUntil)$('line').hidden=true
    world.updateWorld(time,dt,xyloPlaying)
    sound.tickXylo(dt,xyloPlaying&&near2d(11.8,21.6,12))
    if(phase==='play')stepPhysics(dt)
    updateParticles(dt)
    updateCamera(dt)
    updateReticle()
    if(phase==='play')updateHud()
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
