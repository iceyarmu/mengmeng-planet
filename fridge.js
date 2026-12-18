import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildFridgeWorld} from './fridge-world.js'
import {createFridgeSound} from './fridge-sound.js'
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
upgradeScene(renderer,scene,{exposure:1.05,envIntensity:.42})
enhanceChapterIntro(2)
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

const world=buildFridgeWorld(scene)
const sound=createFridgeSound()

// ===== Characters =====
// 0: 萌萌 (Player), 2: 小笨笨 (Frozen inside Ice Cube in Zone 13!)
const bear=travelActor(scene,0)
const friend=travelActor(scene,2)
const p=bear.root.position
p.set(0,0,21.5)
bear.root.rotation.y=PI
friend.root.position.set(world.frozenCenter.x,0,world.frozenCenter.z)
friend.root.rotation.y=-.6

// ===== Crispy Golden Buttered Toast Ski Board (吐司滑雪板) =====
const toastBoard=group(scene)
// Golden toast crumb & crust
box(toastBoard,0xf7c978,0,.1,0,1.15,.16,1.65,.06)
box(toastBoard,0xa65f24,0,.09,0,1.22,.14,1.72,.05)
// Cute pat of melting butter on the front tip of the toast!
box(toastBoard,0xffe875,0,.2,.42,.42,.09,.42,.04)
toastBoard.visible=false

// ===== Floating Warm Cocoa Lantern Orb (暖暖可可暖光) =====
const warmOrb=group(scene)
const warmCore=ball(warmOrb,new T.MeshBasicMaterial({color:0xffcf6e}),0,0,0,.22)
warmCore.castShadow=false
const warmHalo=ball(warmOrb,new T.MeshBasicMaterial({color:0xff9c38,transparent:true,opacity:.32,depthWrite:false}),0,0,0,.44)
warmHalo.castShadow=false
warmOrb.visible=false

// Ground shadow disc
const shade=disc(scene,new T.MeshBasicMaterial({color:0x112540,transparent:true,opacity:.28}),0,0,0,.56,.012)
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

// ===== Sparkle / Ice-Shatter / Milk-Splash Particles =====
const particles=Array.from({length:48},(_,i)=>{
  const m=box(scene,[0x9ef4ff,0xfff3b0,0xff9cc0,0xffffff,0xffc06b][i%5],0,0,0,.14,.14,.14,.03)
  m.castShadow=false
  m.visible=false
  return {mesh:m,vel:V(),age:99,life:1}
})
function burst(origin,count=18,speed=6.5){
  let spawned=0
  for(const pt of particles){
    if(spawned>=count)break
    pt.mesh.visible=true
    pt.mesh.position.copy(origin)
    const a=Math.random()*PI*2
    const up=.35+Math.random()*.95
    pt.vel.set(cos(a)*speed*(.4+Math.random()*.8),up*speed,sin(a)*speed*(.4+Math.random()*.8))
    pt.age=0
    pt.life=.55+Math.random()*.55
    spawned++
  }
}
function updateParticles(dt){
  for(const pt of particles){
    if(!pt.mesh.visible)continue
    pt.age+=dt
    if(pt.age>=pt.life){pt.mesh.visible=false;continue}
    pt.vel.y-=13*dt
    pt.mesh.position.addScaledVector(pt.vel,dt)
    pt.mesh.rotation.x+=dt*7
    pt.mesh.rotation.y+=dt*6
    pt.mesh.scale.setScalar(1-pt.age/pt.life)
  }
}

// ===== Persistent Save State =====
const saveKey='mengmeng.fridge.v1'
let state={
  toaster:false,
  reflector:false,
  meltPct:0,
  friendFreed:false,
  photo:false,
  crystals:[],
  seals:[],
  bossDefeated:false,
  toys:[]
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(state,raw)
}catch{}

function persist(){
  try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}
}

// Apply saved progress to world
if(state.toaster)world.setToasterOn(true)
if(state.reflector)world.setReflectorAligned(true)
if(state.friendFreed){
  world.setFriendFreed(true)
  friend.root.position.set(2.2,0,19.4)
}
if(state.photo)world.setPhotoFreed()
state.crystals.forEach(i=>{if(world.frostCrystals[i])world.frostCrystals[i].collected=true})
state.seals.forEach(i=>{if(world.seals[i])world.seals[i].broken=true})
if(state.bossDefeated)world.setBossDefeated()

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
let toastMode=false       // Riding golden toast ski board!
let inBoat=false          // Sailing the bottle-cap boat!
let warmCarry=0           // Remaining seconds of Warm Cocoa Lantern heat
let bellPlaying=false
let shiverTime=0
let dizzy=0
let idleTime=0
let activeHook=null
let grapple=null
let currentZone=''
let noticeUntil=0
let actionFn=null
let stickX=0,stickY=0
let endingShotTaken=false
let skiRunActive=false
let skateSfxCooldown=0
const keys=new Set()

const zones=[
  {id:'plaza',name:'冰箱门廊广场',sub:'自由探索冰雪城市 · Shift 踏上吐司滑雪板'},
  {id:'milk',name:'11 · 牛奶瀑布',sub:'乘红色瓶盖小船漂流 · 瀑布后藏着冰封秘密'},
  {id:'rink',name:'12 · 冰块溜冰场',sub:'低摩擦滑行漂移 · 穿过 3 个发光星环'},
  {id:'frozen',name:'13 · 冷冻的朋友',sub:'启动烤面包机、暖光反光镜或端热可可解冻小笨笨'},
  {id:'ski',name:'14 · 冰激凌雪崩',sub:'踏上吐司板高速滑雪 · 闪避滚落的冰激凌球！'},
  {id:'boss',name:'15 · 冰箱守护者',sub:'拉红暖阀升温 (+8°C) 融化冰封封印，再拉出冰齿轮！'}
]

function say(msg,dur=3.2){
  $('line').textContent=msg
  $('line').hidden=false
  noticeUntil=time+dur
}

function detectZone(){
  if(p.x<1.0&&p.z<-11.5&&p.y>=2.0)return zones[5]
  if(p.x>=-2.6&&p.z<-10.5&&p.y>=2.6)return zones[4]
  if(p.x>11.2&&p.z<15.5)return zones[3]
  if(p.x<-9.4&&p.z<17.2&&p.z>-2.0)return zones[1]
  if(p.x>=-8.2&&p.x<=11.2&&p.z>=-3.6&&p.z<=13.5)return zones[2]
  return zones[0]
}

function updateHud(){
  const z=detectZone()
  if(z.id!==currentZone){
    currentZone=z.id
    $('zoneName').textContent=z.name
    $('zoneSub').textContent=z.sub
  }
  const broken=world.seals.filter(s=>s.broken).length
  let goalText=''
  if(state.bossDefeated){
    goalText='❄ 冰箱温度已恢复 4°C · 自由游玩中'
  }else if(broken>=3){
    goalText='用帽绳 (F) 拉出守护者胸口卡住的冰齿轮！'
  }else if(z.id==='boss'){
    goalText=world.warmTimer>0
      ?'暖流生效中 ('+Math.ceil(world.warmTimer)+'s)！快扯碎冰封封印 '+broken+'/3'
      :'先拉动红暖阀 (+8°C) 融化冰封封印 ('+broken+'/3)'
  }else if(!state.friendFreed){
    goalText='寻找热源融化冰块救出小笨笨，并前往冷冻城堡！'
  }else{
    goalText='滑过冰激凌雪道，前往冷冻城堡温暖冰箱守护者！'
  }
  $('goal').textContent=goalText
  $('stars').textContent='❄ '+state.crystals.length+'/3'+(state.photo?'　♥ 合影':'')
  const tempVal=state.bossDefeated?'4°C':world.warmTimer>0?'+8°C':world.riverFrozen?'-18°C':'-6°C'
  const modeStr=inBoat?'瓶盖小船':toastMode?'吐司滑雪':warmCarry>0?'暖可可 '+Math.ceil(warmCarry)+'s':'小熊'
  $('modeBadge').textContent=modeStr+' · '+tempVal
  $('toastBtn').classList.toggle('active',toastMode)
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

function teleportTo(x,y,z,msg,enableToast=false){
  inBoat=false
  grapple=null
  p.set(x,y,z)
  vx=vy=vz=0
  toastMode=enableToast
  camPos.set(clamp(x,-25,25),y+3.8,clamp(z+6.8,-24.5,24.8))
  camLook.set(x,y+1.25,z)
  say(msg,2.8)
  updateHud()
}

function openMap(){
  const stars=(state.bossDefeated?1:0)+(state.photo?1:0)+(state.crystals.length>=3||state.toys.length>=3?1:0)
  const body=
    '当前星级：'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'\n'+
    '冰晶雪花：'+state.crystals.length+' / 3　｜　隐藏合影：'+(state.photo?'已找到 ♥':'冰封在牛奶瀑布后的石台上')+'\n'+
    '小笨笨：'+(state.friendFreed?'已解冻同行 ♥':'被冻在东侧吐司山谷')+'\n'+
    '冰箱彩蛋：已体验 '+state.toys.length+' / 4（冷气门缝 / 草莓布丁 / 冰激凌摇铃 / 溜冰星环）\n\n'+
    'WASD 移动 · 空格 跳跃 · Shift 踏上吐司滑雪板\n'+
    'F 或右键 发射魔法帽绳 · E 互动 / 上下瓶盖小船'
  popup('第三章 · 冰箱里的秘密大陆',body,[
    ['继续冒险',null,true],
    ['回冰箱门廊',()=>teleportTo(0,0,21.5,'回到了冰箱门廊广场')],
    ['去牛奶瀑布',()=>teleportTo(-9.2,0,14.5,'来到了牛奶瀑布码头！')],
    ['去吐司山谷',()=>teleportTo(15.2,0,9.5,'来到了烤面包机山谷！')],
    ['去雪山滑雪起点',()=>teleportTo(18.0,11.4,-14.5,'站上了冰激凌雪山！按 Shift 踩吐司滑雪吧~',true)],
    ['去冰箱守护者',()=>teleportTo(-5.2,3.0,-13.8,'抵达冷冻城堡！先拉红暖阀升温吧~')],
    ['重玩本章',()=>popup('重新开始第三章？','会清除本章的冰晶、解冻与合影进度。',[['取消'],['重新开始',resetChapter,true]])]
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
const hasProgress=state.toaster||state.reflector||state.friendFreed||state.photo||state.crystals.length>0||state.seals.length>0||state.bossDefeated
if(hasProgress)$('start').textContent='继续冰雪冒险'

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  if(hasProgress){
    enterPlay()
    return
  }
  phase='intro'
  introTime=0
  sound.shiver()
  say('咔嗒……打开冰箱门的瞬间，一阵冰凉白雾扑面而来！',3.2)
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
  if(!state.bossDefeated)say('按 Shift 踏上吐司滑雪板，按 F 使用魔法帽绳，先和企鹅企企打个招呼吧！',4.0)
}

// ===== Toast Ski Board Toggle =====
function toggleToast(force){
  if(phase!=='play'||grapple||inBoat)return
  const next=force===undefined?!toastMode:!!force
  if(next!==toastMode){
    toastMode=next
    sound.toastToggle(toastMode)
    if(toastMode){
      vy=max(vy,4.2)
      burst(p.clone().add(V(0,.2,0)),10,4.2)
      say('踏上香喷喷的黄油吐司滑雪板啦！',2.0)
    }
    updateHud()
  }
}

// ===== Thaw Progress for Frozen 小笨笨 =====
function addMelt(amount,reason){
  if(state.friendFreed)return
  state.meltPct=min(100,state.meltPct+amount)
  sound.melt()
  burst(world.frozenCenter.clone().add(V(0,1.5,0)),20,6)
  if(state.meltPct>=100){
    state.friendFreed=true
    world.setFriendFreed(true)
    sound.shatter(true)
    burst(world.frozenCenter.clone().add(V(0,1.6,0)),36,8.5)
    say('咔嚓！冰块融化了！小笨笨：阿嚏——好暖和，萌萌谢谢你！',4.2)
  }else{
    say(reason+'（冰块融化 '+state.meltPct+'%，再加把暖意吧！）',3.2)
  }
  persist()
  updateHud()
}

// ===== Break Frost Seal =====
function breakSeal(idx){
  const s=world.seals[idx]
  if(!s||s.broken)return
  if(world.warmTimer<=0){
    sound.bonk()
    say('封印结着硬冰！先拉动东侧红暖阀 (+8°C) 软化它！',2.8)
    return
  }
  s.broken=true
  if(!state.seals.includes(idx)){
    state.seals.push(idx)
    persist()
  }
  burst(s.pos,28,8)
  sound.shatter(false)
  const left=world.seals.filter(k=>!k.broken).length
  if(left>0){
    say('咔嚓！破开了一枚冰封封印，还剩 '+left+' 枚！',2.8)
  }else{
    sound.chime(4)
    say('全部 3 枚封印都破开了！快用帽绳 (F) 拉出守护者胸口的冰齿轮！',4.4)
  }
  updateHud()
}

// ===== Magic Hoodie Strings Targeting & Execution =====
function findBestHook(){
  if(phase!=='play'||grapple||inBoat)return null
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
  if(phase!=='play'||dialog.open||grapple||inBoat)return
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
    dur:h.kind==='boss'?1.15:h.kind==='swing'?.64:.65,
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
  }else if(grapple.kind==='toaster'){
    bear.pivot.rotation.x=-.32*sin(t*PI)
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      if(!state.toaster){
        state.toaster=true
        world.setToasterOn(true)
        sound.toastPop()
        warmCarry=40
        addMelt(50,'叮！热腾腾的肉桂吐司弹出来了，暖风吹向了冰块！')
      }
    }
  }else if(grapple.kind==='reflector'){
    bear.pivot.rotation.x=-.32*sin(t*PI)
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      if(!state.reflector){
        state.reflector=true
        world.setReflectorAligned(true)
        sound.chime(2)
        addMelt(50,'暖光反光镜对准冰块啦，金色的光线正在融化冰雪！')
      }
    }
  }else if(grapple.kind==='valve'){
    bear.pivot.rotation.x=-.35*sin(t*PI)
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      world.triggerWarmMode(14)
      sound.valve(true)
      burst(target,22,6)
      say('呼——红暖阀打开！温度升至 +8°C，快趁现在破开金色冰封封印！',3.8)
      updateHud()
    }
  }else if(grapple.kind==='coldvalve'){
    bear.pivot.rotation.x=-.35*sin(t*PI)
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      world.triggerColdFreeze()
      sound.valve(false)
      burst(target,22,6)
      say('咔嚓——蓝冷阀启动！-18°C 急冻把整条牛奶河冻成了闪亮冰道！',3.8)
      updateHud()
    }
  }else if(grapple.kind==='seal'){
    bear.pivot.rotation.x=-.32*sin(t*PI)
    const idx=Number(grapple.hook.id.split('-')[1])
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      breakSeal(idx)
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

// ===== Victory & Ending Sequence =====
function triggerVictory(){
  state.bossDefeated=true
  if(!state.friendFreed){
    state.friendFreed=true
    world.setFriendFreed(true)
  }
  persist()
  world.setBossDefeated()
  burst(V(world.arena.x,world.arena.y+3.3,world.arena.z+1.2),44,10)
  sound.shatter(true)
  sound.fanfare()
  phase='ending'
  endingTime=0
  endingShotTaken=false
  toastMode=false
  inBoat=false
  $('hud').hidden=true
  $('reticle').hidden=true
  // Position everyone on the Aurora Freezer Citadel deck for the warm reunion!
  p.set(world.arena.x-1.6,world.arena.y,world.arena.z+4.2)
  friend.root.position.set(world.arena.x+1.6,world.arena.y,world.arena.z+4.2)
  world.penguin.root.position.set(world.arena.x,world.arena.y,world.arena.z+5.1)
  bear.root.rotation.y=.35
  friend.root.rotation.y=-.35
  world.penguin.root.rotation.y=0
  say('霜霜：呼呼……冰齿轮松开啦！谢谢你们帮冰箱找回舒服的 4°C！',4.4)
}

function showEndingModal(){
  const stars=1+(state.photo?1:0)+(state.crystals.length>=3||state.toys.length>=3?1:0)
  const rating='★'.repeat(stars)+'☆'.repeat(3-stars)
  const summary=
    rating+'\n\n'+
    '极光照亮了整个冰箱大陆，雪花变成细碎的糖霜轻轻飘落。\n'+
    '守护者霜霜围上了红围巾，企鹅企企和小笨笨举起热可可干杯。\n'+
    '门外，传来浴室里哗啦啦的水流声……\n\n'+
    '⭐ 温暖冰箱守护者　✓\n'+
    (state.photo?'⭐ 隐藏冰屋合影（已存入成长相册）　✓\n':'☆ 隐藏冰屋合影（冰封在牛奶瀑布后面的石台上）\n')+
    (state.crystals.length>=3||state.toys.length>=3
      ?'⭐ 冰雪探索大师（冰晶 '+state.crystals.length+'/3 · 彩蛋 '+state.toys.length+'/4）　✓'
      :'☆ 冰雪探索大师（冰晶 '+state.crystals.length+'/3 · 彩蛋 '+state.toys.length+'/4）')
  popup('第三章 · 冰箱里的秘密大陆',summary,[
    ['前往第四章 · 浴室大航海',()=>location.href='./bath.html',true],
    ['继续留在冰箱大陆玩',()=>{
      phase='play'
      $('hud').hidden=false
      updateHud()
    }],
    ['回萌萌的家',()=>location.href='./index.html'],
    ['回第二章',()=>location.href='./blanket.html'],
    ['再玩一次',resetChapter]
  ],{img:MEDIA.chapters[2].img,caption:MEDIA.chapters[2].caption})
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

  // Boat exit / boarding
  if(inBoat){
    // Allow melting the Frozen Hidden Photo straight from the Bottle-Cap Boat!
    if(!state.photo&&near2d(-22.8,4.8,3.8)){
      return offer(warmCarry>0?'用暖暖可可融化冰封合影！':'查看冰封相框',()=>{
        if(warmCarry<=0){
          sound.shiver()
          say('相框冻得硬邦邦的！先去热可可杯或烤面包机带一团暖光过来吧~',3.4)
          return
        }
        collectHiddenPhoto()
      })
    }
    return offer('跳下瓶盖小船',()=>{
      inBoat=false
      // Hop neatly onto nearest safe ledge (Sugar Island, North Dock, or East Bank)
      if(near2d(-18.2,10.2,3.4))p.set(-18.2,1.0,10.2)
      else if(p.z<2.4)p.set(-15.5,1.0,-.4)
      else if(near2d(-22.8,4.8,3.6))p.set(-22.4,1.0,4.8)
      else p.set(-9.2,.2,clamp(p.z,2.0,16.0))
      vy=5.8;ground=false
      sound.splash()
      say('轻巧地跳上岸啦！',1.8)
      updateHud()
    })
  }

  // Board Bottle-Cap Boat
  const bp=world.boat.position
  if(near2d(bp.x,bp.z,3.4)&&p.y<2.0){
    return offer('坐上红色瓶盖小船',()=>{
      toastMode=false
      inBoat=true
      p.set(bp.x,.6,bp.z)
      vx=vy=vz=0
      sound.splash()
      say('启航啦！WASD 划动瓶盖小船，去牛奶瀑布后面探索秘密吧~',3.4)
      updateHud()
    })
  }

  // Hidden Family Photo on foot (if jumped onto grotto ledge or river frozen)
  if(!state.photo&&near2d(-22.8,4.8,3.2)){
    return offer(warmCarry>0?'用暖暖可可融化冰封合影！':'查看冰封相框',()=>{
      if(warmCarry<=0){
        sound.shiver()
        say('好硬的冰块！先去热可可杯或烤面包机取一团暖暖热源吧~',3.2)
        return
      }
      collectHiddenPhoto()
    })
  }

  // Warm Cocoa Mug Station at (0, 0, 16.2)
  if(near2d(0,16.2,3.0)&&p.y<2.4){
    return offer('端一团暖暖热可可光',()=>{
      warmCarry=45
      sound.melt()
      burst(V(0,2.3,16.2),16,4.5)
      say('抱上了热乎乎的可可暖光（45秒）！可以去融化牛奶瀑布后或山谷里的冰块~',3.6)
      updateHud()
    })
  }

  // Fridge Door Cold Mist Switch (Easter Egg 1)
  if(near2d(4.6,23.5,2.7)&&p.y<2.0){
    return offer('打开冰箱门缝冷气',()=>{
      world.spawnDoorMist()
      shiverTime=2.2
      recordToy('mist')
      sound.shiver()
      say('呼——好凉的冰箱白雾！萌萌忍不住打了个大寒战~',3.0)
    })
  }

  // Ice Cream Truck Bell (Easter Egg 2)
  if(near2d(7.2,18.8,2.7)&&p.y<2.2){
    return offer(bellPlaying?'停下冰激凌摇铃':'摇响冰激凌音乐铃',()=>{
      bellPlaying=!bellPlaying
      recordToy('bell')
      sound.chime(3)
      say(bellPlaying?'叮铃铃~冰激凌小车音乐响起来了，萌萌开心地跳起舞！':'音乐铃停了下来。',2.8)
    })
  }

  // Little Penguin Chat
  const pg=world.penguin.root.position
  if(near2d(pg.x,pg.z,3.0)&&p.y<1.8){
    return offer('和小企鹅企企说话',()=>{
      sound.chime(0)
      say(state.bossDefeated
        ?'企企：哈哈，4°C 滑冰最舒服了！下次还要一起踩吐司滑雪！'
        :'企企：冰箱守护者的温控器卡住啦！快按 Shift 踩上吐司滑雪板，滑过溜冰场和雪山去帮帮它吧！',4.4)
    })
  }

  // Frozen 小笨笨 Ice Cube direct warm thaw
  if(!state.friendFreed&&near2d(world.frozenCenter.x,world.frozenCenter.z,3.6)&&p.y<2.2){
    return offer(warmCarry>0?'用暖暖可可融化冰块':'敲敲大冰块',()=>{
      if(warmCarry>0){
        warmCarry=0
        addMelt(50,'热可可的暖意化开了一大片冰壳！')
      }else{
        sound.bonk()
        say('小笨笨被冻在里面了！按下烤面包机、对准暖光反光镜，或从热可可杯带暖光来融化它！',3.8)
      }
    })
  }

  // Cinnamon Toaster direct E shortcut
  if(near2d(22.2,12.0,3.8)&&p.y<2.6){
    if(!state.toaster){
      return offer('按下肉桂吐司烤炉开关',()=>{
        state.toaster=true
        world.setToasterOn(true)
        sound.toastPop()
        warmCarry=45
        addMelt(50,'叮！热腾腾的肉桂吐司弹出来了，暖风吹向了冰块！')
      })
    }
    return offer('在烤面包机旁补充暖光',()=>{
      warmCarry=45
      sound.melt()
      say('烤吐司好香好暖和！身上又充满暖暖可可光啦！',2.6)
      updateHud()
    })
  }

  // Warm Reflector Lamp direct E shortcut
  if(!state.reflector&&near2d(14.2,.8,3.2)&&p.y<2.8){
    return offer('转正暖光反光镜',()=>{
      state.reflector=true
      world.setReflectorAligned(true)
      sound.chime(2)
      addMelt(50,'暖光反光镜对准冰块啦，金色的光线正在融化冰雪！')
    })
  }

  // Summit Toast Ski Arch quick-launch!
  if(near2d(16.0,-14.6,3.4)&&p.y>10.4&&!toastMode){
    return offer('坐上黄油吐司滑雪出发！',()=>toggleToast(true))
  }

  // Thermostat Valve direct E shortcuts
  if(near2d(-1.8,-17.5,3.2)&&p.y>2.0){
    return offer('拉动红暖阀升温 (+8°C)',()=>{
      world.triggerWarmMode(14)
      sound.valve(true)
      burst(V(-1.8,4.6,-17.5),22,6)
      say('呼——红暖阀打开！温度升至 +8°C，快破开金色冰封封印！',3.6)
      updateHud()
    })
  }
  if(near2d(-14.6,-17.5,3.2)&&p.y>2.0){
    return offer('拉动蓝冷阀急冻牛奶河',()=>{
      world.triggerColdFreeze()
      sound.valve(false)
      burst(V(-14.6,4.6,-17.5),22,6)
      say('咔嚓——-18°C 急冻把整条牛奶河冻成了闪亮冰道！',3.6)
      updateHud()
    })
  }

  // Boss final pull shortcut
  const bh=world.hooks.find(h=>h.id==='boss-gear')
  if(bh?.active&&p.distanceTo(bh.pos)<6.8){
    return offer('拉出冰齿轮温暖守护者！',fireHoodieStrings)
  }
}

function collectHiddenPhoto(){
  state.photo=true
  world.setPhotoFreed()
  persist()
  sound.shatter(false)
  sound.fanfare()
  burst(V(-22.8,1.8,4.8),28,6.5)
  renderer.render(scene,camera)
  rememberMoment('fridge-photo','冰箱大陆的冰屋野餐合影',canvas)
  popup('♥ 冰封的野餐合影','冰块化开后，露出一张清凉可爱的照片：\n「夏天最热的那天，大家围着冰沙碗笑个不停，\n小企鹅还偷偷舔了一口草莓果酱！」\n\n（已收录进萌萌的家 · 成长相册）',[['收好照片',null,true]])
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
  if(code==='ShiftLeft'||code==='ShiftRight'){toggleToast();return}
  if(code==='Space'){jumpBuffer=.14}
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
$('toastBtn').onpointerdown=e=>{e.preventDefault();handlePress('ShiftLeft')}
$('stringBtn').onpointerdown=e=>{e.preventDefault();handlePress('KeyF')}
$('use').onpointerdown=e=>{e.preventDefault();handlePress('KeyE')}

// ===== Physics & Movement =====
function stepPhysics(dt,worldInfo){
  if(warmCarry>0)warmCarry=max(0,warmCarry-dt)
  if(shiverTime>0)shiverTime=max(0,shiverTime-dt)
  if(skateSfxCooldown>0)skateSfxCooldown=max(0,skateSfxCooldown-dt)

  if(updateGrapple(dt))return

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')
  const inputLen=hypot(inX,inZ)
  const moving=inputLen>.12

  // ===== BOTTLE-CAP BOAT PILOTING MODE =====
  if(inBoat){
    idleTime=0
    const boatSpeed=7.2
    let tx=0,tz=0
    if(moving){
      const moveAngle=yaw+Math.atan2(inX,inZ)
      bear.root.rotation.y=moveAngle
      tx=sin(moveAngle)*boatSpeed*min(1,inputLen)
      tz=cos(moveAngle)*boatSpeed*min(1,inputLen)
    }
    // Gentle downstream creamy milk current (+Z)!
    const currentZ=world.riverFrozen?0:1.1
    vx=damp(vx,tx,4.2,dt)
    vz=damp(vz,tz+currentZ,4.2,dt)
    const bx=clamp(world.boat.position.x+vx*dt,world.milkRiver.minX+1.4,world.milkRiver.maxX-1.2)
    const bz=clamp(world.boat.position.z+vz*dt,world.milkRiver.minZ+1.3,world.milkRiver.maxZ-1.3)
    // Avoid clipping into Sugar Island or buoys
    const hitsIsland=abs(bx-(-18.2))<2.75&&abs(bz-10.2)<2.75
    const hitsGrotto=abs(bx-(-22.8))<2.5&&abs(bz-4.8)<2.5
    if(!hitsIsland&&!hitsGrotto){
      world.boat.position.x=bx
      world.boat.position.z=bz
    }else{
      vx*=-.3;vz*=-.3
    }
    world.boat.position.y=.4+sin(time*4.2)*.06
    world.boat.rotation.y=bear.root.rotation.y
    world.boat.rotation.z=clamp(-vx*.03,-.18,.18)
    p.set(world.boat.position.x,world.boat.position.y+.36,world.boat.position.z)
    shade.position.set(p.x,.36,p.z)
    toastBoard.visible=false
    bear.animate(time,dt,false,false,false,'sit')
    updateCompanionsAndCollectibles(dt,worldInfo)
    checkInteractions()
    return
  }

  // ===== ON-FOOT / ICE-SKATING / TOAST-SKIING PHYSICS =====
  if(moving||!ground)idleTime=0
  else idleTime+=dt

  const onRink=p.x>=world.rink.minX&&p.x<=world.rink.maxX&&p.z>=world.rink.minZ&&p.z<=world.rink.maxZ&&p.y<.6
  const onFrozenRiver=world.riverFrozen&&p.x>=world.milkRiver.minX&&p.x<=world.milkRiver.maxX&&p.z>=world.milkRiver.minZ&&p.z<=world.milkRiver.maxZ&&p.y<.8
  const slopeHit=world.slopeSurfaceAt(p.x,p.z)
  const onSlope=slopeHit&&abs(p.y-slopeHit.y)<.75

  // Auto-hint when entering ski slope
  if(onSlope&&p.x>12.5&&!skiRunActive){
    skiRunActive=true
    if(!toastMode)say('按 Shift 踏上黄油吐司滑雪板，体验极速冰激凌滑雪！',2.6)
  }else if(!onSlope&&p.x<-1.5&&skiRunActive){
    skiRunActive=false
    sound.chime(4)
    burst(p.clone().add(V(0,1,0)),22,6.5)
    say('太棒了！顺着冰激凌雪道完美滑进冷冻城堡！',3.0)
  }

  const slippery=onRink||onFrozenRiver||toastMode||onSlope
  const baseSpeed=toastMode?(onSlope?10.8:8.6):(onRink||onFrozenRiver?7.2:5.7)
  let targetVx=0,targetVz=0
  if(moving){
    const moveAngle=yaw+Math.atan2(inX,inZ)
    bear.root.rotation.y=moveAngle
    targetVx=sin(moveAngle)*baseSpeed*min(1,inputLen)
    targetVz=cos(moveAngle)*baseSpeed*min(1,inputLen)
  }

  // Smooth inertia: snappy on snow, deliciously glidy on ice & toast board!
  const accel=ground?(slippery?(toastMode?2.8:3.4):13.5):4.6
  vx=damp(vx,targetVx,accel,dt)
  vz=damp(vz,targetVz,accel,dt)

  // Downhill ski acceleration on Ice Cream Avalanche slope (-X direction)!
  if(onSlope&&ground){
    vx-=dt*(toastMode?15.5:8.5)
    vx=max(vx,toastMode?-13.5:-7.5)
    if(toastMode&&skateSfxCooldown<=0){
      sound.skateSlide()
      skateSfxCooldown=.45
    }
  }

  // Jump buffering & coyote time
  jumpBuffer=max(0,jumpBuffer-dt)
  coyote=ground?.14:max(0,coyote-dt)
  if(jumpBuffer>0&&coyote>0){
    vy=toastMode?11.8:10.7
    ground=false
    coyote=0
    jumpBuffer=0
    sound.jump(toastMode)
  }

  vy-=24.2*dt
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

  // Floor & dynamic surface detection
  let floorY=0
  let landedJelly=null

  if(onRink)floorY=max(floorY,world.rink.topY)
  if(onFrozenRiver)floorY=max(floorY,world.milkRiver.y+.06)

  for(const b of world.solids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.32)floorY=max(floorY,b.max.y)
    }
  }
  const bridgeY=world.bridgeSurfaceAt(p.x,p.z)
  if(bridgeY!==null&&p.y>=bridgeY-.6)floorY=max(floorY,bridgeY)

  const rinkRampY=world.rinkRampSurfaceAt(p.x,p.z)
  if(rinkRampY!==null&&p.y>=rinkRampY-.6)floorY=max(floorY,rinkRampY)

  const slp=world.slopeSurfaceAt(p.x,p.z)
  if(slp&&p.y>=slp.y-.85)floorY=max(floorY,slp.y)

  for(const j of world.jellyPads){
    if(hypot(p.x-j.x,p.z-j.z)<j.r+radius*.4&&p.y>=j.topY-.55){
      if(j.topY>floorY){floorY=j.topY;landedJelly=j}
    }
  }

  const prevY=p.y
  p.y+=vy*dt
  if(p.y<=floorY){
    const impactVy=-vy
    p.y=floorY
    vy=0
    ground=true
    if(landedJelly&&(impactVy>2.5||keys.has('Space')||jumpBuffer>0)){
      vy=landedJelly.boost
      ground=false
      jumpBuffer=0
      world.triggerJellySquash(landedJelly,1.25)
      sound.jellyBoing()
      recordToy('jelly')
      burst(V(p.x,p.y+.25,p.z),12,4.5)
    }else if(landedJelly&&prevY>floorY+.05){
      world.triggerJellySquash(landedJelly,.6)
      sound.jellyBoing()
      recordToy('jelly')
    }
  }else{
    ground=false
  }

  // If player steps into unfrozen Milk River without boat -> gentle splash onto nearest safe shore!
  const inLiquidMilk=!world.riverFrozen&&
    p.x>world.milkRiver.minX+.3&&p.x<world.milkRiver.maxX-.3&&
    p.z>world.milkRiver.minZ+.3&&p.z<world.milkRiver.maxZ-.3&&
    p.y<.52
  if(inLiquidMilk){
    sound.splash()
    burst(p.clone().add(V(0,.3,0)),16,5)
    p.set(-9.4,.2,clamp(p.z,2.0,15.5))
    vx=vy=vz=0
    say('噗通！牛奶河滑溜溜的，坐上红色瓶盖小船（或用蓝冷阀冻住河面）过去吧~',3.2)
  }

  // Shadow & Toast Board transform
  shade.position.set(p.x,floorY+.035,p.z)
  shade.scale.setScalar(clamp(1-max(0,p.y-floorY)*.07,.35,1))

  toastBoard.visible=toastMode
  if(toastMode){
    toastBoard.position.set(p.x,p.y+.02,p.z)
    toastBoard.rotation.y=bear.root.rotation.y
    toastBoard.rotation.z=onSlope?-.32:0
  }

  // Rolling Ice Cream Scoop collision on Ski Slope (playful cream boing!)
  for(const sc of world.scoops){
    if(p.distanceTo(sc.node.position)<sc.r+.55&&dizzy<=0){
      dizzy=.7
      const pushZ=p.z>=sc.z?1:-1
      vz=pushZ*7.5;vy=5.6;ground=false
      sound.bonk()
      burst(p.clone().add(V(0,.8,0)),14,5.5)
      say('哇呀！被冰激凌球顶得沾了一身奶油~',2.0)
    }
  }

  // Boss Frost Wave ring dodge check
  if(worldInfo.waveRadius>0&&!state.bossDefeated&&dizzy<=0){
    const distFromBoss=hypot(p.x-world.arena.x,p.z-world.arena.z)
    if(abs(distFromBoss-worldInfo.waveRadius)<.7&&p.y<world.arena.y+.95){
      dizzy=.75
      const dir=V(p.x-world.arena.x,0,p.z-world.arena.z).normalize()
      vx=dir.x*9.5;vz=dir.z*9.5;vy=5.8;ground=false
      sound.bonk()
      say('好冷的霜浪！跳起来躲过去吧！',2.0)
    }
  }

  // Toast-Ski bash directly into softened Frost Seals!
  if(toastMode&&world.warmTimer>0){
    for(const s of world.seals){
      if(!s.broken&&p.distanceTo(s.pos)<2.1){
        vy=6.5
        breakSeal(s.id)
      }
    }
  }
  dizzy=max(0,dizzy-dt)

  // Skating Star-Rings check on Ice Rink!
  for(const r of world.skateRings){
    if(!r.lit&&hypot(p.x-r.x,p.z-r.z)<1.55&&p.y<2.2){
      r.lit=true
      sound.chime(world.skateRings.filter(k=>k.lit).length)
      burst(V(r.x,1.3,r.z),16,5.5)
      const litCount=world.skateRings.filter(k=>k.lit).length
      if(litCount>=3){
        recordToy('skate')
        sound.fanfare()
        say('冰块溜冰场 3 枚星环全部点亮！企企为你鼓掌~',3.4)
      }else{
        say('漂亮漂移！点亮溜冰星环 ('+litCount+'/3)',2.2)
      }
    }
  }

  // Animate Mengmeng
  const horizSpeed=hypot(vx,vz)
  let action=''
  if(shiverTime>0)action='hug'
  else if(bellPlaying&&near2d(7.2,18.8,4.0)&&horizSpeed<.3)action='wave'
  else if(idleTime>7.5)action='sit'
  bear.animate(time,dt,!toastMode&&horizSpeed>.25,!ground,dizzy>0,action,{speed:horizSpeed,idle:idleTime})
  if(shiverTime>0){
    bear.pivot.rotation.z=sin(time*46)*.14
  }else if(toastMode){
    bear.pivot.rotation.z=clamp(-inX*.22,-.24,.24)
    bear.pivot.position.y+=.14
  }else if(bellPlaying&&near2d(7.2,18.8,4.0)&&horizSpeed<.3){
    bear.pivot.rotation.z=sin(time*6.5)*.18
  }else{
    bear.pivot.rotation.z=0
  }

  updateCompanionsAndCollectibles(dt,worldInfo)
  checkInteractions()
}

function updateCompanionsAndCollectibles(dt,worldInfo){
  // Warm Cocoa Orb orbiting Mengmeng when carrying heat
  warmOrb.visible=warmCarry>0
  if(warmCarry>0){
    warmOrb.position.set(p.x+cos(time*3.2)*.9,p.y+1.45+sin(time*4)*.15,p.z+sin(time*3.2)*.9)
    warmHalo.scale.setScalar(1+.15*sin(time*6))
  }

  // Collect Frost Crystals
  for(const fc of world.frostCrystals){
    if(!fc.collected&&p.distanceTo(V(fc.x,fc.y,fc.z))<1.85){
      fc.collected=true
      if(!state.crystals.includes(fc.id)){
        state.crystals.push(fc.id)
        persist()
      }
      burst(V(fc.x,fc.y,fc.z),22,6.8)
      sound.chime(state.crystals.length)
      say('收集到「'+fc.label+'」！('+state.crystals.length+'/3)',3.0)
      updateHud()
    }
  }

  // Penguin animation (waddles cheerfully near plaza!)
  const pgNear=near2d(world.penguin.root.position.x,world.penguin.root.position.z,5.5)
  world.penguin.animate(time,false,pgNear||state.bossDefeated)

  // 小笨笨 animation (frozen shivering inside cube OR joyfully following Mengmeng!)
  if(!state.friendFreed){
    friend.root.position.set(world.frozenCenter.x,0,world.frozenCenter.z)
    friend.animate(time,dt,false,false,false,'hug')
    // Visual shrink of ice cube as meltPct rises
    const s=1-state.meltPct*.003
    world.frozenCube.scale.set(s,s,s)
  }else if(phase==='play'){
    const fp=friend.root.position
    const dist=fp.distanceTo(p)
    const shouldFollow=!inBoat&&dist>2.4&&dist<24&&abs(p.y-fp.y)<2.5
    if(shouldFollow){
      const target=p.clone().add(V(-sin(bear.root.rotation.y)*1.7,0,-cos(bear.root.rotation.y)*1.7))
      fp.lerp(target,1-Math.exp(-3.2*dt))
      friend.root.rotation.y=Math.atan2(p.x-fp.x,p.z-fp.z)
    }
    friend.animate(time,dt,shouldFollow,false,false,shouldFollow?'':'wave')
  }
}

// ===== Dynamic Camera State Machine =====
const camPos=V(0,7.5,25)
const camLook=V(0,2.5,14)

function updateCamera(dt){
  if(phase==='title'||phase==='intro'){
    const t=phase==='title'?0:(introTime+=dt)
    const a=smoothstep(t,0,4.2)
    const b=smoothstep(t,4.2,7.6)
    const from=V(11,9.5,24).lerp(V(-2.5,6.4,22),a)
    const look=V(-2,5.5,-8).lerp(V(0,1.6,18.5),a)
    const endPos=V(0,3.8,25.2)
    camera.position.copy(from.lerp(endPos,b))
    camera.lookAt(look)
    if(t>1.3&&t-dt<=1.3){
      say('牛奶瀑布、冰块溜冰场、冰激凌雪山……冰箱里竟藏着一座冰雪大陆！',3.2)
      sound.chime(1)
    }
    if(t>4.8&&t-dt<=4.8){
      say('「萌萌——我在东边吐司山谷冻成冰棍啦，快来救我呀！」',3.0)
    }
    if(t>=7.6)enterPlay()
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    const ang=endingTime*.42
    const center=V(world.arena.x,world.arena.y+2.2,world.arena.z+2.2)
    const desired=V(center.x+sin(ang)*9.5,center.y+3.2,center.z+cos(ang)*9.5)
    camera.position.lerp(desired,1-Math.exp(-3.4*dt))
    camera.lookAt(center)
    bear.animate(time,dt,false,sin(time*8)>.4,false,'wave')
    friend.animate(time+.4,dt,false,sin(time*8+1)>.4,false,'wave')
    world.penguin.animate(time,false,true)
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(scene,camera)
      rememberMoment('fridge-reunion','冰箱大陆的极光派对',canvas)
    }
    if(endingTime>4.4&&!dialog.open)showEndingModal()
    return
  }

  const onSki=currentZone==='ski'&&toastMode
  const inBoss=currentZone==='boss'

  // Dynamic FOV: thrilling wide view while Toast Skiing!
  const targetFov=onSki?66:inBoss?60:inBoat?58:55
  if(abs(camera.fov-targetFov)>.05){
    camera.fov=damp(camera.fov,targetFov,4,dt)
    camera.updateProjectionMatrix()
  }

  const targetDist=onSki?8.8:inBoss?9.2:inBoat?8.2:(camera.aspect<1?8.0:6.8)
  camDist=damp(camDist,targetDist,5,dt)

  const focus=p.clone().add(V(0,1.25,0))
  // Auto-frame behind Mengmeng going downhill during Toast Skiing if player isn't fighting it
  const effYaw=onSki?yaw:yaw
  const dir=V(sin(effYaw)*cos(pitch),sin(pitch),cos(effYaw)*cos(pitch))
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

// ===== Main Frame Loop =====
let prevNow=performance.now()
function frame(now){
  const dt=min(.05,(now-prevNow)/1000)
  prevNow=now
  if(!dialog.open){
    time+=dt
    if(time>noticeUntil)$('line').hidden=true
    const worldInfo=world.updateWorld(time,dt,bellPlaying,p)
    sound.tickCreamBell(dt,bellPlaying&&near2d(7.2,18.8,12))
    if(phase==='play')stepPhysics(dt,worldInfo)
    updateParticles(dt)
    updateCamera(dt)
    updateReticle()
    if(phase==='play')updateHud()
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
