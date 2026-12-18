import * as T from 'three'
import {ball,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBubu} from './bubu-actor.js'
import {buildAirportWorld,buildBunny} from './airport-world.js'
import {createAirportSound} from './airport-sound.js'
import {createStoryCore,createWayfinder,createJumpJuice,setupMysteryIntro} from './story-core.js'
import {createStoryBgm} from './story-bgm.js'
import {saveStoryProgress,isStoryStarted,getMuted,setMuted} from './world-save.js'
import {rememberMoment} from './memories.js'
import {upgradeScene} from './cinema.js'
import plushUrl from './plush.jpg'

const $=id=>document.getElementById(id)
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp,smoothstep}=T.MathUtils

// ===== Renderer & Long-Vista Camera (far = 950 for 640m T3 Concourse!) =====
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const canvas=renderer.domElement
document.body.prepend(canvas)

const BASE_FOV=56
const camera=new T.PerspectiveCamera(BASE_FOV,1,.1,950)
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

// ===== Audio & Shared Story Core =====
const sound=createAirportSound()
const bgm=createStoryBgm('airport')
let pausedByUI=false
const story=createStoryCore({
  chapterId:'airport',
  sound,
  onPauseChange(p){
    pausedByUI=p
    if(p){keys.clear();stickX=stickY=0}
  }
})

// ===== 340m 4-Zone Beijing Capital Airport T3 World =====
const world=buildAirportWorld()
upgradeScene(renderer,world.scene,{exposure:.95,envIntensity:.14})
const guide=createWayfinder(world.scene)
const juice=createJumpJuice(world.scene)

const TOWER_Y=16.12
const Z3_LANDING=V(0,2.2,-164.0)
const LAUNCH_RETURN=V(0,7.8,-142.0)

// ===== Persistent Chapter State (with seamless v1 -> 5-ring migration!) =====
const SAVE_KEY='mengmeng.story.airport.v1'
function loadState(){
  try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch{return {}}
}
const saved=loadState()
const radarCount=world.radarRings.length
const initPassed=Array.isArray(saved.radarPassed)?saved.radarPassed.filter(id=>id>=0&&id<radarCount):[]
const st={
  platePressed:false,
  boothPressed:!!saved.boothPressed,
  gateOpen:!!saved.gateOpen,
  radarPassed:saved.skybridgeOpen?world.radarRings.map(r=>r.id):initPassed,
  skybridgeOpen:!!saved.skybridgeOpen,
  bossIntroSeen:!!saved.bossIntroSeen,
  guardState:saved.bossDefeated?'done':'patrol', // 'patrol' | 'kneel' | 'tie' | 'done'
  guardHits:saved.bossDefeated?2:0,
  bossDefeated:!!saved.bossDefeated,
  buttons:Array.isArray(saved.buttons)?saved.buttons:[],
  photoBooth:!!saved.photoBooth,
  photoTower:!!saved.photoTower,
  started:!!(saved.started||saved.completed),
  completed:!!saved.completed
}

function persist(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify({
    boothPressed:st.boothPressed,
    gateOpen:st.gateOpen,
    radarPassed:st.radarPassed,
    skybridgeOpen:st.skybridgeOpen,
    bossIntroSeen:st.bossIntroSeen,
    bossDefeated:st.bossDefeated,
    buttons:st.buttons,
    photoBooth:st.photoBooth,
    photoTower:st.photoTower,
    started:st.started,
    completed:st.completed
  }))}catch{}
  saveStoryProgress('airport',{
    started:st.started,
    completed:st.completed,
    buttons:st.buttons,
    keepsakes:st.completed?['pek-tag']:[]
  })
}

const mysteryIntro=setupMysteryIntro({
  chapterId:'airport',
  theme:'warm',
  realDocTitle:'北京国际机场 T3 · 玩具行李塔 · 布布回家记',
  mysteryDocTitle:'？？？ · 未知篇章',
  mysterySmall:'未知篇章 · 04 / 06',
  mysteryHeading:'？？？？',
  mysterySigil:'✈️',
  mysteryLead:'凌晨的云层渐渐散开，远处传来清脆的广播提示音……直到你推开这扇门，它的名字才会浮现。',
  mysteryHint:'开始游玩后，本章真名将缓缓显现',
  mysteryStartText:'✨ 踏入未知的第 04 章',
  revealEyebrow:'布布回家记 · 第四章',
  revealTitle:'北京国际机场 T3 · 玩具行李塔',
  revealSubtitle:'SYD 悉尼 → PEK 北京已落地 · 340 米航站楼大远征',
  maskLinks:[
    {selector:'a[href="./storybook.html"]',targetId:'book',mysteryText:'回第 03 章'}
  ]
})

// Hydrate saved state cleanly
for(const id of st.buttons){
  const b=world.buttons.find(x=>x.id===id)
  if(b)b.collected=true
}
for(const rid of st.radarPassed){
  const r=world.radarRings.find(x=>x.id===rid)
  if(r)r.passed=true
}
if(st.skybridgeOpen)world.unlockSkybridge()

// ===== 3 Playable Asymmetric Heroes + 3D Bubu waiting at Tower Crown! =====
const mengActor=travelActor(world.scene,0)
const bunnyActor=buildBunny(world.scene)
const broActor=travelActor(world.scene,1)
const bubuActor=buildBubu(world.scene)
bubuActor.root.position.set(0,TOWER_Y+.14,-272.5)
bubuActor.root.rotation.y=0

// Mengmeng Plush Ball mesh (fits cleanly through the 14m X-Ray Tunnel!)
const plushTex=new T.TextureLoader().load(plushUrl)
plushTex.colorSpace=T.SRGBColorSpace
plushTex.wrapS=plushTex.wrapT=T.RepeatWrapping;plushTex.repeat.set(3,2)
const ballFur=new T.MeshStandardMaterial({color:0xb88360,map:plushTex,bumpMap:plushTex,bumpScale:.03})
const mengBall=group(world.scene)
ball(mengBall,ballFur,0,0,0,.46,.45,.46)
const hBand=new T.Mesh(new T.TorusGeometry(.42,.1,10,24),new T.MeshStandardMaterial({color:0x138ee5}))
hBand.rotation.x=PI/2;mengBall.add(hBand)
for(const s of [-1,1]){
  ball(mengBall,ballFur,s*.28,.34,0,.14,.14,.08)
  ball(mengBall,0x694131,s*.29,.35,.04,.07,.07,.04)
}
mengBall.visible=false

// Ground shadows & Active-Hero Highlight Halo
const shadowMat=new T.MeshBasicMaterial({color:0x060b1c,transparent:true,opacity:.32,depthWrite:false})
const heroRingColors=[0x62cbff,0xff94b8,0xffc96b]
const activeRing=new T.Mesh(
  new T.RingGeometry(.62,.88,28),
  new T.MeshBasicMaterial({color:0x62cbff,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false})
)
activeRing.rotation.x=-PI/2
world.scene.add(activeRing)

const HERO_SPECS=[
  {id:0,name:'萌萌',tag:'meng',actor:mengActor,start:V(0,0,26.0),height:1.90,radius:.52,speed:8.6,jump:12.4,doubleJump:0,maxJumps:1},
  {id:1,name:'小兔子跳跳',tag:'bunny',actor:bunnyActor,start:V(-2.8,0,27.0),height:1.78,radius:.48,speed:9.3,jump:15.2,doubleJump:14.2,maxJumps:2},
  {id:2,name:'熊哥哥',tag:'bro',actor:broActor,start:V(2.8,0,27.0),height:2.05,radius:.56,speed:7.8,jump:11.6,doubleJump:0,maxJumps:1}
]

const heroes=HERO_SPECS.map(sp=>{
  const shade=disc(world.scene,shadowMat,sp.start.x,.03,sp.start.z,.58,.02)
  shade.castShadow=false;shade.receiveShadow=false
  const h={
    ...sp,
    pos:sp.start.clone(),
    vel:V(),
    rotY:PI,
    ground:true,
    coyote:0,
    jumpBuf:0,
    jumpsLeft:sp.maxJumps,
    ballMode:false,
    carrying:null, // 'lobby' | 'boss' | null
    hugTimer:0,
    bagBumpCd:0,
    shade
  }
  sp.actor.root.position.copy(h.pos)
  sp.actor.root.rotation.y=h.rotY
  return h
})

// If resuming mid-chapter from a saved checkpoint, spawn conveniently at current stage!
if(st.skybridgeOpen&&!st.bossDefeated){
  heroes[0].pos.set(-1.6,2.15,-160.5)
  heroes[1].pos.set(0,2.15,-160.0)
  heroes[2].pos.set(1.6,2.15,-160.5)
}else if(st.gateOpen&&!st.skybridgeOpen){
  heroes[0].pos.set(-1.6,0,-84.0)
  heroes[1].pos.set(0,0,-83.5)
  heroes[2].pos.set(1.6,0,-84.0)
}
heroes.forEach(h=>{
  h.actor.root.position.copy(h.pos)
  h.shade.position.set(h.pos.x,h.pos.y+.03,h.pos.z)
})

let activeIdx=0
const activeHero=()=>heroes[activeIdx]

// Twin White Hoodie String Cords (Mengmeng exclusive!)
function makeCord(){
  const m=new T.Mesh(
    new T.CylinderGeometry(.045,.045,1,8),
    new T.MeshStandardMaterial({color:0xfffcf5,emissive:0xffe9b5,emissiveIntensity:.55,roughness:.3})
  )
  m.visible=false
  world.scene.add(m)
  return {
    mesh:m,
    set visible(v){m.visible=v},
    join(a,b){
      const d=a.distanceTo(b)
      if(d<.05){m.visible=false;return}
      m.visible=true
      m.position.copy(a).add(b).multiplyScalar(.5)
      m.scale.set(1,d,1)
      m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
    }
  }
}
const cords=[makeCord(),makeCord()]

// Sparkle Burst FX Pool
const fxPool=[]
const fxGeo=new T.SphereGeometry(.15,8,8)
const fxMats=[0xffe184,0x7af2ff,0xff8ba8,0xffffff].map(c=>new T.MeshBasicMaterial({color:c}))
function burst3D(pos,n=16,spd=5.5){
  for(let i=0;i<n;i++){
    const m=new T.Mesh(fxGeo,fxMats[i%fxMats.length])
    m.position.copy(pos)
    world.scene.add(m)
    const a=Math.random()*PI*2,up=2+Math.random()*spd
    fxPool.push({m,v:V(cos(a)*spd*.65,up,sin(a)*spd*.65),life:.6+Math.random()*.4})
  }
}
function updateFx(dt){
  for(let i=fxPool.length-1;i>=0;i--){
    const p=fxPool[i]
    p.life-=dt
    p.v.y-=14*dt
    p.m.position.addScaledVector(p.v,dt)
    p.m.scale.setScalar(max(.01,p.life*1.4))
    if(p.life<=0){world.scene.remove(p.m);fxPool.splice(i,1)}
  }
}

// ===== Dynamic Crate & Boss Throw State =====
const lobbyCratePos=V(-16.5,0,17.0)
const bossCrateSpawnL=V(-8.5,TOWER_Y,-246.5)
const bossCrateSpawnR=V(8.5,TOWER_Y,-246.5)
const bossCratePos=bossCrateSpawnL.clone()
let thrownCrate=null
let kneelTimer=0
let waveHitCd=0
let guardYaw=0

// ===== Free-Flying 3D Paper Airplane State (272m T3 Canyon Airspace!) =====
const PLANE_HOME=world.PLANE_HOME.clone()
let inPlane=false
const planeState={
  pos:PLANE_HOME.clone(),
  yaw:PI, // pointing dead North down the 250m concourse!
  pitch:0,
  bank:0,
  speed:20.0,
  throttle:0,
  trailTimer:0
}

// ===== Shared Gameplay State =====
let phase='title' // 'title' | 'play' | 'ending'
let time=0
let noticeUntil=0
let grapple=null
let actionFn=null
let camYaw=0
let camPitch=.19
let endingTime=0
let endingShotTaken=false
let chuteTipSeen=false
let canyonTipSeen=false
let overlookTipSeen=false
let lastZoneId=''

const keys=new Set()
let stickX=0,stickY=0

function say(text,dur=3.0){
  const el=$('line')
  el.textContent=text
  el.hidden=false
  noticeUntil=time+dur
}

// ===== Squad Switching & Recall (True Stay-in-Place Co-op!) =====
function refreshSquadBar(){
  document.querySelectorAll('.hero-btn').forEach(btn=>{
    btn.classList.toggle('active',Number(btn.dataset.hero)===activeIdx)
  })
  activeRing.material.color.setHex(heroRingColors[activeIdx])
  $('shiftBtn').classList.toggle('active',activeIdx===0&&heroes[0].ballMode)
}

function switchHero(idx,silent=false){
  if(idx===activeIdx||idx<0||idx>2)return
  if(inPlane){
    say('先按 E 降落纸飞机，再切换其他伙伴吧！',2.4)
    return
  }
  if(grapple)return
  heroes[activeIdx].vel.x=0
  heroes[activeIdx].vel.z=0
  activeIdx=idx
  refreshSquadBar()
  // Snap shadow smoothly to newly focused hero
  world.shadowFollower.update(activeHero().pos,.016,false)
  if(!silent){
    sound.swap(idx)
    const h=activeHero()
    const roleTips=[
      '白帽绳荡钩（F）· 毛绒球钻 X 光长暗道（Shift）',
      '超高二段跳（连按空格）· 钻粉色通风口 / 拔守卫发条',
      '压下重型踏板 · 搬运/投掷重行李箱（E）'
    ]
    story.flashSwitch('切换操控伙伴（其余伙伴留守原地）',h.name+' · '+roleTips[idx])
  }
  updateHud()
}

function isInGlassBooth(pos){
  return pos.x<-13.4&&pos.x>-21.6&&pos.z<3.4&&pos.z>-4.6
}

function recallTeam(){
  if(phase!=='play'||pausedByUI||inPlane||grapple)return
  const cur=activeHero()
  if(!st.gateOpen&&isInGlassBooth(cur.pos)){
    say('玻璃控制室的门还没开，伙伴们进不来哦！先按按钮再切 1 萌萌去开总闸门吧！',3.2)
    return
  }
  let moved=0
  let keptOnPlate=false
  heroes.forEach((h,i)=>{
    if(i===activeIdx)return
    if(!st.gateOpen&&i===2&&hypot(h.pos.x+9.5,h.pos.z-9.5)<2.3){
      keptOnPlate=true
      return
    }
    if(!st.gateOpen&&isInGlassBooth(h.pos))return
    const side=i===0?-1.8:i===1?1.8:0
    const back=i===2?1.8:.9
    h.pos.set(
      clamp(cur.pos.x+side,-28,28),
      cur.pos.y+.1,
      clamp(cur.pos.z+back,-276,34)
    )
    h.vel.set(0,0,0)
    h.rotY=cur.rotY
    burst3D(h.pos.clone().add(V(0,.9,0)),8,3.2)
    moved++
  })
  if(moved>0){
    sound.swap(activeIdx)
    say(keptOnPlate?'伙伴已集合！（熊哥哥继续留在原地帮你踩住重型踏板~）':'三位接机小伙伴已集合到身边！',2.8)
  }else if(keptOnPlate){
    say('熊哥哥正在帮你压住重型踏板，先让小兔跳跳钻洞去按开关吧！',2.8)
  }else{
    say('伙伴们都在各自岗位上待命呢，按 1 / 2 / 3 随时切换！',2.4)
  }
}

document.querySelectorAll('.hero-btn').forEach(btn=>{
  btn.onclick=()=>{
    sound.unlock()
    if(phase==='play'&&!pausedByUI)switchHero(Number(btn.dataset.hero))
  }
})
$('recallBtn').onclick=()=>{sound.unlock();recallTeam()}

// ===== Dynamic Objective & Zone HUD =====
function getCurrentGoal(){
  const curZ=inPlane?planeState.pos.z:activeHero().pos.z
  const zoneTag=world.stream.currentZone?.label||'北京国际机场 T3'
  if(!st.gateOpen){
    if(!st.platePressed&&!st.boothPressed){
      return {
        zone:'✈️ '+zoneTag,
        place:'三英雄分工开启海关总闸（1/3）',
        goal:'按 3 切熊哥哥站上左侧金色重型踏板（或搬重箱压上去），打开粉色高空通风口！',
        nudge:'左侧金色重型踏板有一条发光电缆连着粉色通风口，萌萌和小兔太轻压不动哦。',
        full:'按 3 切熊哥哥走到 (-9.5, 9.5) 金色大踏板上站着别动（或把木箱抱上去）→ 电缆变绿、粉色通风口打开 → 按 2 切小兔跳跳二段跳上粉色高台按 E 钻进玻璃控制室！'
      }
    }
    if(!st.boothPressed){
      return {
        zone:'✈️ '+zoneTag,
        place:'三英雄分工开启海关总闸（2/3）',
        goal:'粉色通风口已打开！按 2 切小兔子跳跳，二段跳上左侧粉色高台按 E 钻进玻璃室按绿色开关！',
        nudge:'让熊哥哥继续踩着踏板别动，切到弹跳力最强的小兔子跳跳去左侧粉色高台。',
        full:'按 2 切小兔子跳跳 → 走到左侧粉色高台下二段跳上去 → 靠近粉色圆环按 E 钻进玻璃控制室 → 按下绿色按钮激活闸门上方挂钩！（角落还有一张拍立得！）'
      }
    }
    return {
      zone:'✈️ '+zoneTag,
      place:'三英雄分工开启海关总闸（3/3）',
      goal:'中央闸门上方挂钩已降下！按 1 切萌萌，靠近中央闸门按 F 用白帽绳荡上高台拉动总闸！',
      nudge:'小兔已经通电激活了闸门上方的金色发光挂钩，现在轮到萌萌用白帽绳登场了！',
      full:'按 1 切萌萌 → 走到中央红色大闸门前抬头看到 F 发光挂钩 → 按 F 荡上高空控制台 → 按 E 拉下金色总闸，开启通往极速传送滑道的大门！'
    }
  }
  if(!st.skybridgeOpen){
    const done=st.radarPassed.length
    if(curZ>-76&&!inPlane){
      return {
        zone:'✈️ '+zoneTag,
        place:'穿越 60 米极速行李传送滑道！',
        goal:'踏上中央发光高速传送带一路冲向北方的立体分拣峡谷，登上中央悬空纸飞机起飞甲板！',
        nudge:'双轨高速传送带会自动把你冲向北方！遇到彩色大箱子按空格跃过，也可以走两侧高架检修桥欣赏窗外的巨型星光客机。',
        full:'穿过海关闸门后踏上中央高速传送带直达第二区立体分拣峡谷 → 沿东侧楼梯（或用萌萌白帽绳直飞）登上中央纸飞机起飞甲板，按 E 起飞穿 5 个天空雷达环！'
      }
    }
    return {
      zone:'✈️ '+zoneTag,
      place:'驾驶 3D 纸飞机穿越 5 个大跨度天空雷达环（'+done+'/'+radarCount+'）',
      goal:'沿东侧阶梯（或萌萌 F 帽绳）登上中央悬空起飞甲板，按 E 起飞穿 5 个天空雷达环展开通天扶梯！',
      nudge:'第二区分拣峡谷西侧有 14 米 X 光暗道（萌萌缩球拿纽扣）与双连白帽绳高空横梁；正中央高台停着巨大的红白纸飞机！',
      full:'登上中央悬空起飞甲板按 E 起飞 → 在 250 米巨型航站楼空域自由飞行穿过 5 个天空雷达环（最后一只金环在塔台正前！）→ 全部点亮后通天扶梯自动展开，按 E 直接降落在第三区廊桥起点！'
    }
  }
  if(!st.bossDefeated){
    if(curZ>-232){
      return {
        zone:'✈️ '+zoneTag,
        place:'登上悬空通天磁浮扶梯 · 前往高空行李塔顶！',
        goal:'沿发光通天扶梯一路向上攀升至 16 米高空塔顶接布布！（中段观景台记得回头看看 200 米航站楼哦！）',
        nudge:'按 R 可以随时一键把三位伙伴集结到身边一起登塔！也可以在第三区停机坪随时重驾纸飞机兜风。',
        full:'从第三区停机坪踏上青金色发光通天扶梯 → 途经中央观景回望台 → 继续攀升至第四区高空行李分拣塔顶迎战发条守卫！'
      }
    }
    if(st.guardState==='patrol'){
      return {
        zone:'✈️ '+zoneTag,
        place:'接机终战 · 智胜发条行李守卫（已拔发条 '+st.guardHits+'/2）',
        goal:'按 3 切熊哥哥抱起塔顶黄色重行李箱（E）砸向守卫让它跪地，再切 2 小兔二段跳拔它背后发条！',
        nudge:'发条守卫护甲很硬，先让熊哥哥用黄色重行李箱砸弯它（红光扫描波按空格跳过去即可）。',
        full:'按 R 把三位伙伴全叫上塔顶 → 按 3 切熊哥哥抱起黄色重箱按 E 扔向守卫 → 守卫跪地后马上按 2 切小兔跳跳，二段跳到守卫背后按 E 拔黄金发条！（共两轮）'
      }
    }
    if(st.guardState==='kneel'){
      return {
        zone:'✈️ '+zoneTag,
        place:'趁现在！按 2 切小兔二段跳拔掉背后黄金发条！',
        goal:'守卫弯下腰啦（剩余 '+Math.ceil(kneelTimer)+' 秒）！按 2 切小兔跳跳，跳到守卫身后按 E 拔动黄金发条！',
        nudge:'发条守卫正单膝跪地，背后的黄金发条降到小兔跳跳二段跳能够到的高度了！',
        full:'马上按 2 切小兔子跳跳 → 冲到守卫背后连按空格二段跳 → 靠近发条按 E 拔动黄金发条！'
      }
    }
    return {
      zone:'✈️ '+zoneTag,
      place:'最后一步！按 1 切萌萌用白帽绳把守卫扎成蝴蝶结！',
      goal:'守卫的发条松脱正在原地乱挥手！按 1 切萌萌，按 F 甩出白帽绳把守卫手臂扎成蝴蝶结救出布布！',
      nudge:'现在守卫头顶亮起了白帽绳 F 锁定图标，切到萌萌完成华丽收尾吧！',
      full:'按 1 切萌萌 → 面向发条守卫 → 按 F 甩出白帽绳扎成蝴蝶结，打开玻璃柜迎接布布！'
    }
  }
  return {
    zone:'✈️ 北京首都国际机场 T3 · 接机成功！',
    place:'终于在 3D 世界里拥抱布布啦！',
    goal:'随时可以驾驶纸飞机纵穿 340 米航站楼，搜集全部 6 颗红丝带纽扣与 2 张拍立得！',
    nudge:'6 颗纽扣分布在到达大厅、分拣峡谷 X 光暗道、西侧高横梁、航站楼钢拱高空和行李塔顶后方！',
    full:'6 颗纽扣：① 第二区 X 光长暗道（萌萌缩球）② 第一区西高台（小兔跳）③ 第一区东免税柜（熊哥哥搬箱）④ 第二区西高横梁（萌萌二连荡）⑤ 钢拱高空（纸飞机）⑥ 塔顶后方左角！'
  }
}

function updateHud(){
  const g=getCurrentGoal()
  $('zoneLabel').textContent=g.zone
  $('placeName').textContent=g.place
  $('goalText').textContent=g.goal
  $('btnCount').textContent='🎀 '+st.buttons.length+'/6'

  const fh=$('flightHud')
  if(inPlane){
    fh.hidden=false
    const landHint=st.skybridgeOpen?'<kbd>E</kbd> 降落第三区廊桥':'<kbd>E</kbd> 返回起飞甲板'
    fh.innerHTML='✈️ <strong>T3 巨型中庭巡航</strong> · 雷达环 <strong>'+st.radarPassed.length+' / '+radarCount+'</strong> · <kbd>A/D</kbd> 转弯 <kbd>W</kbd> 加速 <kbd>空格</kbd> 拉升 <kbd>Shift</kbd> 俯冲 · '+landHint
    $('jumpBtn').textContent='爬升'
    $('shiftBtn').textContent='俯冲'
  }else{
    fh.hidden=true
    $('jumpBtn').textContent='跳'
    $('shiftBtn').textContent='毛绒球'
  }

  const bh=$('bossHud')
  const foot=document.querySelector('#hud footer')
  if(foot)foot.hidden=story.isTalking()
  const cur=activeHero()
  const onArena=!inPlane&&st.skybridgeOpen&&!st.bossDefeated&&cur.pos.y>14.5&&cur.pos.z<-233.5
  if(onArena){
    bh.hidden=false
    const phaseTxt=st.guardState==='patrol'
      ?'① <strong>熊哥哥（按 3）</strong>抱起黄色重箱（E）砸向守卫让它跪地！'
      :st.guardState==='kneel'
        ?'② <strong>小兔跳跳（按 2）</strong>二段跳到守卫背后按 E 拔黄金发条！（余 '+Math.ceil(kneelTimer)+'s）'
        :'③ <strong>萌萌（按 1）</strong>按 F 甩出白帽绳把守卫扎成蝴蝶结！'
    bh.innerHTML='🤖 发条行李守卫（发条 '+st.guardHits+'/2） · '+phaseTxt
  }else{
    bh.hidden=true
  }
}

// ===== Journal Button & Multi-Zone Checkpoints =====
$('journalBtn').onclick=()=>{
  const g=getCurrentGoal()
  const warp=(x,y,z,all=false)=>{
    if(inPlane)exitPlane(true)
    if(all){
      heroes[0].pos.set(x-1.8,y,z)
      heroes[1].pos.set(x,y,z+.6)
      heroes[2].pos.set(x+1.8,y,z)
      heroes.forEach(h=>h.vel.set(0,0,0))
    }else{
      const h=activeHero();h.pos.set(x,y,z);h.vel.set(0,0,0)
    }
    world.shadowFollower.update(activeHero().pos,.016,true)
    snapCameraToHero()
    updateHud()
  }
  const cps=[
    {label:'第一区 · 到达大厅入口',go:()=>warp(0,.2,26.0)}
  ]
  if(st.gateOpen){
    cps.push({label:'衔接段 · 极速传送滑道起点',go:()=>warp(0,.2,-15.0)})
    cps.push({label:'第二区 · 纸飞机悬空起飞甲板',go:()=>warp(0,7.8,-142.0)})
  }
  if(st.skybridgeOpen){
    cps.push({label:'第三区 · 200m 悬空观景廊桥',go:()=>warp(0,9.2,-202.0,true)})
    cps.push({label:'第四区 · 高空行李塔顶（带全队）',go:()=>warp(0,TOWER_Y+.2,-240.0,true)})
  }
  story.openJournal({
    title:'北京国际机场 T3 · 玩具行李塔',
    stageName:g.place,
    nudgeHint:g.nudge,
    fullHint:g.full,
    buttonsCount:st.buttons.length,
    buttonsTotal:6,
    hasSydneyPhoto:st.photoBooth,
    hasBeijingPhoto:st.photoTower,
    sydneyLockText:'藏在第一区玻璃控制室角落的珍藏拍立得',
    beijingLockText:'藏在第四区高空行李塔顶后方的珍藏合影',
    checkpoints:cps,
    onReset(){
      try{localStorage.removeItem(SAVE_KEY)}catch{}
      location.reload()
    }
  })
}

sound.setMuted(getMuted());bgm.setMuted(sound.muted);$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{
  sound.setMuted(!sound.muted)
  bgm.setMuted(sound.muted)
  setMuted(sound.muted)
  $('mute').textContent=sound.muted?'🔇':'🔊'
}

function pingObjective(){
  if(phase!=='play'||pausedByUI)return
  const from=inPlane?planeState.pos:activeHero().pos
  let target=null,tip=''
  if(!st.gateOpen){
    if(!st.platePressed&&!st.boothPressed){target=V(-9.5,.8,9.5);tip='红丝带指向：左侧金色重型踏板（按 3 切熊哥哥压住！）'}
    else if(!st.boothPressed){target=V(-17.5,4.8,5.6);tip='红丝带指向：高空粉色通风口（按 2 切小兔二段跳钻进玻璃室！）'}
    else{target=V(0,8.2,6.8);tip='红丝带指向：中央海关总闸上方挂钩（按 1 切萌萌按 F 荡上总闸！）'}
  }else if(!st.skybridgeOpen){
    if(inPlane){
      const nextRing=world.radarRings.find(r=>!r.passed)
      if(nextRing){target=nextRing.pos;tip='红丝带指向：下一个天空雷达环！'}
    }else if(from.z>-74){
      target=V(0,1.2,-78);tip='红丝带指向：沿着前方极速传送带冲向第二区分拣峡谷！'
    }else{
      target=V(0,8.6,-146.5);tip='红丝带指向：中央悬空纸飞机起飞甲板（按 E 起飞穿 5 个雷达环！）'
    }
  }else if(!st.bossDefeated){
    if(from.z>-232){
      target=V(0,16.5,-236);tip='红丝带指向：沿着悬空发光通天扶梯登上高空行李塔顶！'
    }else if(st.guardState==='patrol'){
      target=bossCratePos.clone().add(V(0,1.0,0));tip='红丝带指向：塔顶黄色重箱（按 3 切熊哥哥抱起砸守卫！）'
    }else if(st.guardState==='kneel'){
      target=V(0,TOWER_Y+2.3,-257.3);tip='红丝带指向：守卫背后的黄金发条（按 2 切小兔二段跳拔掉！）'
    }else{
      target=V(0,TOWER_Y+2.4,-256.5);tip='红丝带指向：发条守卫（按 1 切萌萌按 F 扎蝴蝶结救布布！）'
    }
  }else{
    tip='已成功接机布布！随时去第二区甲板或第三区停机坪开纸飞机纵穿 T3 航站楼~'
  }
  if(target)guide.ping(from,target)
  sound.blip(560)
  if(tip)say('🎀 '+tip,2.9)
}
$('placeCard').style.cursor='pointer'
$('placeCard').title='点击或按 Q 放出红丝带寻路微光！'
$('placeCard').onclick=pingObjective

// ===== Mengmeng Exclusive White Hoodie String Grapple =====
function findBestHook(){
  if(activeIdx!==0||inPlane)return null
  const p=heroes[0].pos
  const nearbyHooks=world.stream.getActiveHooks(p,24)
  let best=null,bestD=999
  for(const h of nearbyHooks){
    if(!h.active)continue
    const d=p.distanceTo(h.pos)
    if(d<=h.radius&&d<bestD){best=h;bestD=d}
  }
  return best
}

function fireHoodieStrings(){
  if(phase!=='play'||pausedByUI||inPlane||grapple)return
  if(activeIdx!==0){
    say('只有萌萌的蓝色卫衣有白帽绳！按 1 切到萌萌再按 F 吧！',2.6)
    return
  }
  const h=findBestHook()
  if(!h){
    sound.ribbon()
    say('附近没有可勾住的发光挂钩，靠近金色圆环再按 F 吧~',2.1)
    return
  }
  sound.ribbon()
  const m=heroes[0]
  m.ballMode=false
  m.rotY=Math.atan2(h.pos.x-m.pos.x,h.pos.z-m.pos.z)
  let dest=m.pos.clone()
  if(h.id==='customs-hook')dest=V(0,6.95,5.2)
  else if(h.id==='beam-hook-1')dest=V(-11.0,4.7,-118.0)
  else if(h.id==='beam-hook-2')dest=V(-18.5,7.7,-128.0)
  else if(h.id==='launch-hook')dest=V(0,7.8,-141.0)
  else if(h.id==='guard-tie')dest=V(0,TOWER_Y+.1,-249.5)
  grapple={hook:h,start:time,dur:h.id==='guard-tie'?.75:.56,origin:m.pos.clone(),dest}
}

function updateGrapple(){
  if(!grapple)return false
  const m=heroes[0]
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  cords[0].join(m.pos.clone().add(V(-.18,1.05,0)),grapple.hook.pos)
  cords[1].join(m.pos.clone().add(V(.18,1.05,0)),grapple.hook.pos)
  if(grapple.hook.id==='guard-tie'){
    world.guard.root.rotation.y+=.22
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      defeatGuardAndReunite()
    }
    return true
  }
  m.pos.lerpVectors(grapple.origin,grapple.dest,smoothstep(t,0,1))
  m.pos.y+=sin(t*PI)*2.5
  m.vel.set(0,0,0)
  if(t>=1){
    grapple=null
    cords.forEach(c=>c.visible=false)
    sound.discover()
    burst3D(m.pos.clone().add(V(0,.8,0)),12,4)
  }
  return true
}

// ===== Free-Flying 3D Paper Airplane (272m T3 Concourse Canyon!) =====
function enterPlane(fromZone3=false){
  inPlane=true
  if(fromZone3){
    planeState.pos.set(0,5.2,-160.0)
    planeState.yaw=PI
  }else{
    planeState.pos.copy(PLANE_HOME).add(V(0,.6,0))
    planeState.yaw=PI
  }
  planeState.pitch=.09
  planeState.bank=0
  planeState.speed=20.0
  planeState.throttle=0
  const h=activeHero()
  h.ballMode=false
  h.vel.set(0,0,0)
  sound.gateOpen()
  burst3D(planeState.pos,20,5.5)
  say(st.skybridgeOpen
    ?'起飞！尽情纵穿 300 米 T3 巨型航站楼收集高空彩蛋吧！按 E 随时降落！'
    :'起飞！纵穿 250 米巨型航站楼中庭，飞穿 5 个天空雷达环展开通天扶梯！',3.6)
  updateHud()
}

function exitPlane(forceLaunch=false){
  inPlane=false
  world.plane.position.copy(PLANE_HOME)
  world.plane.rotation.set(0,PI,0)
  const h=activeHero()
  // Zero backtracking! If skybridge is unlocked, land directly on Zone 3 Landing Pad!
  if(!forceLaunch&&st.skybridgeOpen){
    h.pos.copy(Z3_LANDING)
    h.rotY=PI
    say('稳稳降落在第三区通天廊桥停机坪！踏上发光扶梯（按 R 可一键集合伙伴）向塔顶出发！',3.4)
  }else{
    h.pos.copy(LAUNCH_RETURN)
    h.rotY=PI
  }
  h.vel.set(0,0,0)
  h.actor.root.rotation.set(0,h.rotY,0)
  sound.jump('meng')
  world.shadowFollower.update(h.pos,.016,true)
  snapCameraToHero()
  updateHud()
}

function stepPlane(dt){
  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const steer=clamp(stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft'),-1,1)
  const throttle=clamp(-stickY+ax('KeyW','KeyS')+ax('ArrowUp','ArrowDown'),-1,1)
  const climb=Number(keys.has('Space'))-Number(keys.has('ShiftLeft')||keys.has('ShiftRight'))

  planeState.throttle=damp(planeState.throttle,throttle,5,dt)
  planeState.yaw-=steer*1.85*dt
  planeState.bank=damp(planeState.bank,steer*.62,7,dt)
  planeState.pitch=damp(planeState.pitch,climb*.44,6,dt)
  planeState.speed=damp(planeState.speed,21.0+throttle*8.5,4.5,dt)

  const fwdX=sin(planeState.yaw)
  const fwdZ=cos(planeState.yaw)
  planeState.pos.x=clamp(planeState.pos.x+fwdX*planeState.speed*dt,-28.0,28.0)
  planeState.pos.z=clamp(planeState.pos.z+fwdZ*planeState.speed*dt,-264.0,16.0)
  planeState.pos.y=clamp(planeState.pos.y+(climb*10.5+sin(time*2.2)*.3)*dt,4.2,32.0)

  // Gentle auto-bank away from terminal glass walls so flying stays effortless!
  if(planeState.pos.x<-25.5&&fwdX<0)planeState.yaw-=1.1*dt
  if(planeState.pos.x>25.5&&fwdX>0)planeState.yaw+=1.1*dt
  if(planeState.pos.z<-258.0&&fwdZ<0)planeState.yaw+=1.4*dt
  if(planeState.pos.z>12.0&&fwdZ>0)planeState.yaw-=1.4*dt

  world.plane.position.copy(planeState.pos)
  world.plane.rotation.set(-planeState.pitch,planeState.yaw,-planeState.bank,'YXZ')

  const h=activeHero()
  h.pos.copy(planeState.pos).add(V(0,.24,0))
  h.actor.root.position.copy(h.pos)
  h.actor.root.rotation.set(-planeState.pitch*.5,planeState.yaw,-planeState.bank*.5,'YXZ')
  h.actor.animate(time,dt,false,true,false,'wave')
  h.shade.position.set(h.pos.x,.05,h.pos.z)
  activeRing.visible=false

  // Sparkle contrail
  planeState.trailTimer+=dt
  if(planeState.trailTimer>.07){
    planeState.trailTimer=0
    burst3D(planeState.pos.clone().add(V(-fwdX*1.9,-.1,-fwdZ*1.9)),1,1.3)
  }

  // Check 5 Grand Sky Radar Rings!
  for(const r of world.radarRings){
    if(!r.passed&&planeState.pos.distanceTo(r.pos)<4.6){
      r.passed=true
      if(!st.radarPassed.includes(r.id))st.radarPassed.push(r.id)
      sound.radarRing(st.radarPassed.length-1)
      burst3D(r.pos,28,7.5)
      if(st.radarPassed.length>=radarCount&&!st.skybridgeOpen){
        st.skybridgeOpen=true
        world.unlockSkybridge()
        persist()
        sound.discover()
        story.watchReveal(V(16,16,-178),V(0,9.5,-206),2.0)
        story.celebrate('5 座天空雷达全部点亮 · 悬空通天扶梯已展开！','按 E 直接降落第三区停机坪，踏上通天廊桥迎接布布吧！','✈️')
      }else{
        persist()
        story.celebrate('穿越天空雷达环！('+st.radarPassed.length+'/'+radarCount+')','继续飞穿前方青金色雷达环！','📡')
      }
      updateHud()
    }
  }

  // Mid-air T3 Ceiling Arch Button #4!
  const skyBtn=world.buttons.find(b=>b.id===4)
  if(skyBtn&&!skyBtn.collected&&planeState.pos.distanceTo(V(skyBtn.x,skyBtn.y,skyBtn.z))<3.8){
    collectButton(skyBtn)
  }
}

// ===== Button Collection =====
function collectButton(bt){
  if(bt.collected)return
  bt.collected=true
  if(!st.buttons.includes(bt.id))st.buttons.push(bt.id)
  persist()
  sound.discover()
  burst3D(V(bt.x,bt.y,bt.z),22,6)
  story.celebrate('找到红丝带纽扣！('+st.buttons.length+'/6)',bt.label,'🎀')
  updateHud()
}

// ===== Boss Logic (3-Stage True Co-op at 16m High Tower Crown!) =====
function triggerBossIntro(){
  if(st.bossIntroSeen||st.bossDefeated)return
  st.bossIntroSeen=true
  persist()
  sound.airportChime()
  story.sayDialogue([
    {who:'bubu',place:'高空玻璃展示柜里',text:'萌萌！跳跳！熊哥哥！！我从窗口一路看着你们穿过整座 300 米航站楼飞过来啦！！我跨越九千公里终于见到你们了！'},
    {who:'guard',place:'高空行李分拣塔顶',text:'哔哔——检测到无主毛绒行李！未经三段团队认证，禁止私自领走贵宾毛绒熊！'},
    {who:'bro',place:'行李分拣塔顶',text:'交给我们分工合作！我先抱起黄色重行李箱砸它膝盖让它弯腰，跳跳趁机二段跳拔掉它背后那把大黄金发条！'},
    {who:'meng',place:'行李分拣塔顶',text:'等发条掉了，最后就交给我的白帽绳给它扎一个大蝴蝶结！按 R 可以随时把大家一键叫上塔顶！'}
  ])
}

function stepBoss(dt){
  if(st.bossDefeated||phase!=='play'||pausedByUI)return
  const cur=activeHero()
  const gPos=world.guard.root.position

  if(!st.bossIntroSeen&&st.skybridgeOpen&&cur.pos.y>15.2&&cur.pos.z<-236.5){
    triggerBossIntro()
  }

  world.guard.keyPivot.visible=(st.guardState!=='tie'&&!st.bossDefeated)

  if(st.guardState==='patrol'&&cur.pos.y>14.5&&cur.pos.z<-233.5){
    const wantYaw=Math.atan2(cur.pos.x-gPos.x,cur.pos.z-gPos.z)
    let diff=wantYaw-guardYaw
    while(diff>PI)diff-=PI*2
    while(diff<-PI)diff+=PI*2
    guardYaw+=diff*min(1,dt*2.4)
    world.guard.root.rotation.y=guardYaw
  }else if(st.guardState==='tie'){
    world.guard.root.rotation.y+=dt*5.5
  }

  if(st.guardState==='kneel'){
    kneelTimer-=dt
    if(kneelTimer<=0){
      st.guardState='patrol'
      sound.boing()
      say('发条守卫站起来啦！再让熊哥哥（按 3）扔重箱砸弯它吧！',2.8)
      updateHud()
    }
  }

  waveHitCd=max(0,waveHitCd-dt)
  if(st.guardState==='patrol'&&world.waveR>1.6&&waveHitCd<=0&&cur.pos.y>15.2&&cur.pos.y<17.2&&cur.pos.z<-234.0){
    const d=hypot(cur.pos.x-gPos.x,cur.pos.z-gPos.z)
    if(abs(d-world.waveR)<1.0){
      waveHitCd=1.2
      sound.boing()
      const ang=Math.atan2(cur.pos.z-gPos.z,cur.pos.x-gPos.x)
      cur.vel.x=cos(ang)*10
      cur.vel.z=sin(ang)*10
      cur.vel.y=6.8
      say('被安检扫描波弹开啦！按空格跳过去就能躲开！',2.2)
    }
  }

  if(thrownCrate){
    thrownCrate.age+=dt
    thrownCrate.vel.y-=26*dt
    thrownCrate.pos.addScaledVector(thrownCrate.vel,dt)
    world.bossCrate.position.copy(thrownCrate.pos)
    world.bossCrate.rotation.x+=dt*6

    const hitDist=hypot(thrownCrate.pos.x-gPos.x,thrownCrate.pos.z-gPos.z)
    if(hitDist<2.9&&thrownCrate.pos.y>=TOWER_Y-.3&&thrownCrate.pos.y<=TOWER_Y+5.0&&st.guardState==='patrol'){
      thrownCrate=null
      world.bossCrate.rotation.set(0,0,0)
      bossCratePos.copy(st.guardHits%2===0?bossCrateSpawnR:bossCrateSpawnL)
      world.bossCrate.position.copy(bossCratePos)
      st.guardState='kneel'
      kneelTimer=15.0
      sound.guardKneel()
      burst3D(gPos.clone().add(V(0,2.2,0)),28,7)
      story.celebrate('发条守卫被砸弯腰啦！','快按 2 切小兔子跳跳，二段跳到它背后按 E 拔黄金发条！','⚡')
      updateHud()
    }else if(thrownCrate.pos.y<=TOWER_Y||thrownCrate.age>2.4){
      thrownCrate=null
      world.bossCrate.rotation.set(0,0,0)
      bossCratePos.copy(st.guardHits%2===0?bossCrateSpawnL:bossCrateSpawnR)
      world.bossCrate.position.copy(bossCratePos)
      say('差一点点！重新抱起黄色行李箱面向守卫扔过去吧！',2.2)
    }
  }
}

function defeatGuardAndReunite(){
  if(st.bossDefeated)return
  st.bossDefeated=true
  st.guardState='done'
  st.completed=true
  persist()

  phase='ending'
  endingTime=0
  endingShotTaken=false
  $('hud').hidden=true
  $('reticle').hidden=true
  $('use').hidden=true

  // Position all 4 plush heroes on the 16m Panoramic Tower Crown!
  bubuActor.root.position.set(0,TOWER_Y+.04,-268.2)
  bubuActor.root.rotation.y=0
  heroes[0].pos.set(-1.8,TOWER_Y+.04,-266.2);heroes[0].rotY=PI-.45;heroes[0].ballMode=false
  heroes[1].pos.set(0,TOWER_Y+.04,-265.5);heroes[1].rotY=PI
  heroes[2].pos.set(1.9,TOWER_Y+.04,-266.2);heroes[2].rotY=PI+.45
  world.guard.root.position.set(7.5,TOWER_Y,-268.0)
  world.guard.root.rotation.y=-.7

  heroes.forEach(h=>{
    h.actor.root.visible=true
    h.actor.root.position.copy(h.pos)
    h.actor.root.rotation.y=h.rotY
    h.shade.position.set(h.pos.x,TOWER_Y+.05,h.pos.z)
  })
  mengBall.visible=false
  activeRing.visible=false

  sound.finaleChord()
  burst3D(V(0,TOWER_Y+2.0,-267.5),42,8.5)

  story.sayDialogue([
    {who:'guard',place:'发条行李守卫 · 绿灯核验通过',text:'哔哔——三段团队认证完美通过！白帽绳蝴蝶结非常漂亮！贵宾毛绒熊「布布」，欢迎回到北京！'},
    {who:'bubu',place:'北京首都国际机场 T3 · 高空塔顶',text:'萌萌！熊哥哥！小兔跳跳！我终于不是隔着收音机、灯塔或绘本看到你们了……我真的回到北京了！'},
    {who:'meng',place:'北京首都国际机场 T3 · 高空塔顶',text:'（紧紧抱住布布）你的红丝带蝴蝶结和心形耳牌都还在！这一路九千公里辛苦啦！'},
    {who:'bunny',place:'北京首都国际机场 T3 · 高空塔顶',text:'太好啦！天边已经开始泛白了，我和熊哥哥先偷偷绕回小区楼道门缝帮大家放风——'},
    {who:'bro',place:'北京首都国际机场 T3 · 高空塔顶',text:'身手最轻巧的萌萌带着布布从咱们家阳台的微型森林翻回卧室，我们在客厅门后等你们汇合，最后一段冲刺出发！'}
  ],showEndingCard)
}

function showEndingCard(){
  const body=
    '你们跨越了 340 米灯火通明的北京首都国际机场 T3 航站楼——分工打开海关总闸、冲过 60 米极速行李滑道、驾着 3D 纸飞机穿梭在巨型穹顶下点亮 5 座天空雷达、沿着通天廊桥登顶智胜发条守卫，终于与跨越 9,000 公里归来的布布实现了第一次 3D 重逢！\n\n'+
    '🎀 红丝带纽扣收集：'+st.buttons.length+' / 6\n'+
    '📷 珍藏拍立得回忆：'+((st.photoBooth?1:0)+(st.photoTower?1:0))+' / 2\n'+
    '🗺️ 回家航线：第 4 / 6 站完成（悉尼夜车 ✓ → 灯塔海路 ✓ → 绘本跨洋 ✓ → 北京机场 T3 重逢 ✓ → 下一站：北京清晨阳台）'
  $('endBody').textContent=body
  const btns=$('endBtns')
  btns.replaceChildren()
  const addB=(label,fn,gold)=>{
    const b=document.createElement('button')
    b.textContent=label
    if(gold)b.className='gold'
    b.onclick=()=>{$('endModal').close();fn()}
    btns.append(b)
  }
  addB(isStoryStarted('balcony')?'前往第五章 · 北京清晨阳台微型森林 🌿':'✨ 踏入未知的第 05 章 →',()=>location.href='./garden.html',true)
  addB('继续在 T3 航站楼自由飞纸飞机 / 收集',()=>{
    phase='play';$('hud').hidden=false;activeRing.visible=true;updateHud()
  })
  addB('打开 📖 布布回家手账',()=>{
    phase='play';$('hud').hidden=false;activeRing.visible=true;updateHud();$('journalBtn').click()
  })
  addB('回萌萌的家',()=>location.href='./index.html')
  $('endModal').showModal()
}

// ===== Context-Sensitive Interactions (E) =====
function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||pausedByUI||grapple)return
  const offer=(label,fn)=>{$('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn}

  if(inPlane){
    return offer(st.skybridgeOpen?'降落在第三区通天廊桥停机坪':'安全返回纸飞机起飞甲板',()=>exitPlane(false))
  }

  const h=activeHero()
  const p=h.pos
  const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r

  // 1) Boss Phase 2 — Bunny Double-Jump Yank Wind-Up Key!
  if(!st.bossDefeated&&st.guardState==='kneel'&&p.y>15.2&&near(0,-256.5,5.4)){
    if(activeIdx!==1){
      return offer('（需要小兔子跳跳来拔背后发条！）',()=>{
        say('发条在高处！快按 2 切小兔子跳跳，二段跳上来按 E 拔动黄金发条！',2.8)
      })
    }
    if(p.y<17.1){
      return offer('二段跳起拔动背后黄金发条！',()=>{
        h.vel.y=h.jump;h.ground=false;h.jumpsLeft=1;sound.jump('bunny')
        say('跳起来再按一次 E 就能一把拔松黄金发条啦！',2.0)
      })
    }
    return offer('一把拔动发条守卫的黄金发条！！',()=>{
      st.guardHits++
      sound.keyYank()
      burst3D(V(0,TOWER_Y+2.3,-257.3),28,7)
      h.vel.y=9.5
      if(st.guardHits>=2){
        st.guardState='tie'
        story.celebrate('黄金发条拔掉啦！！','守卫手臂失控乱转！快按 1 切萌萌按 F 用白帽绳把它扎成蝴蝶结！','🎀')
      }else{
        st.guardState='patrol'
        story.celebrate('黄金发条松了一半！（1/2）','再来一轮：切 3 熊哥哥扔箱砸弯守卫 → 小兔再拔一次发条！','⚙️')
      }
      updateHud()
    })
  }

  // 2) Bear Brother Carrying Lobby Crate or Boss Crate
  if(activeIdx===2&&h.carrying==='lobby'){
    return offer('放下重行李箱（可压踏板或垫脚上免税柜）',()=>{
      h.carrying=null
      lobbyCratePos.set(
        clamp(p.x+sin(h.rotY)*1.55,-28,28),
        0,
        clamp(p.z+cos(h.rotY)*1.55,5.0,32)
      )
      world.lobbyCrate.position.copy(lobbyCratePos)
      sound.throwBox()
      burst3D(lobbyCratePos.clone().add(V(0,.6,0)),10,3.5)
    })
  }
  if(activeIdx===2&&h.carrying==='boss'){
    return offer('向发条守卫投掷重行李箱！！',()=>{
      h.carrying=null
      const gPos=world.guard.root.position
      const toG=V(gPos.x-p.x,0,gPos.z-p.z)
      const dist=max(2,toG.length())
      toG.normalize()
      const flightT=clamp(dist/15.5,.42,.85)
      thrownCrate={
        pos:p.clone().add(V(0,2.2,0)),
        vel:V(toG.x*(dist/flightT),(.6+.5*26*flightT*flightT)/flightT,toG.z*(dist/flightT)),
        kind:'boss',
        age:0
      }
      sound.throwBox()
    })
  }

  // 3) Pick up Lobby Heavy Crate (Zone 1)
  if(!h.carrying&&p.y<1.2&&near(lobbyCratePos.x,lobbyCratePos.z,2.5)){
    return offer(activeIdx===2?'搬起大厅重行李箱':'（重行李箱太重了，需要熊哥哥来搬！）',()=>{
      if(activeIdx!==2){
        say('这个重行李箱太沉啦！按 3 切熊哥哥来搬，可以压踏板或搬到东侧免税柜旁垫脚！',3.0)
        return
      }
      h.carrying='lobby'
      sound.lift()
      say('抱起大厅重箱啦！可放到金色踏板上压住，或搬去东侧免税玩具柜旁垫脚拿纽扣！',3.2)
    })
  }

  // 4) Pick up Yellow Boss Crate (Zone 4 Tower Crown)
  if(!st.bossDefeated&&!thrownCrate&&!h.carrying&&p.y>15.0&&near(bossCratePos.x,bossCratePos.z,2.6)){
    return offer(activeIdx===2?'举起黄色重行李箱（准备砸守卫！）':'（黄色重行李箱需要熊哥哥来举！）',()=>{
      if(activeIdx!==2){
        say('黄色重箱只有大力士熊哥哥举得动！按 3 切熊哥哥来扔箱砸晕发条守卫吧！',2.8)
        return
      }
      h.carrying='boss'
      sound.lift()
      say('举起黄色重箱啦！再按 E 就能把它狠狠抛向发条守卫！',2.6)
    })
  }

  // 5) Pink Bunny Ventilation Duct Entry (-17.5, 3.88, 6.2) & Exit (Booth z > 0.5)
  if(p.y>3.2&&near(-17.5,5.6,2.7)){
    return offer(st.platePressed?'小兔跳跳钻进粉色通风管道 → 玻璃控制室':'（粉色通风口铁门锁着！需熊哥哥踩踏板打开）',()=>{
      if(!st.platePressed){
        say('通风口铁门关着呢！按 3 切熊哥哥站到金色重型踏板上（或放重箱压住）再切回小兔！',3.2)
        return
      }
      if(activeIdx!==1){
        say('只有身手灵巧的小兔子跳跳钻得进粉色通风口！按 2 切小兔跳跳吧！',2.6)
        return
      }
      h.pos.set(-17.5,.62,1.6)
      h.vel.set(0,0,0)
      h.rotY=PI
      sound.jump('bunny')
      burst3D(h.pos.clone().add(V(0,.8,0)),14,4)
      say('钻进玻璃控制室啦！去按前面那个发光绿色按钮，激活萌萌的白帽绳挂钩吧！',3.2)
    })
  }
  if(isInGlassBooth(p)&&p.z>0.6&&near(-17.5,2.2,2.4)){
    return offer('从粉色通风管道钻回到达大厅',()=>{
      if(activeIdx!==1){say('只有小兔跳跳能钻通风管道哦！',2.2);return}
      h.pos.set(-17.5,3.95,6.2)
      h.vel.set(0,0,0)
      h.rotY=0
      sound.jump('bunny')
    })
  }

  // 6) Control Booth Green Button (-17.5, 0.75, -2.5)
  if(!st.boothPressed&&isInGlassBooth(p)&&near(-17.5,-2.5,2.5)){
    return offer('按下控制室绿色按钮 · 激活海关总闸挂钩！',()=>{
      st.boothPressed=true
      persist()
      sound.plateClick()
      burst3D(V(-17.5,1.2,-2.5),24,6)
      burst3D(V(0,8.2,6.8),24,6)
      story.celebrate('海关上方挂钩已通电降下！','按 1 切萌萌，靠近中央大闸门按 F 用白帽绳荡上总闸台！','🔗')
      updateHud()
    })
  }

  // 7) Customs Master Lever on High Deck (0, 6.88, 5.1)
  if(!st.gateOpen&&p.y>6.2&&near(0,4.9,2.8)){
    return offer('拉下海关总闸 · 开启 60 米极速行李滑道！',()=>{
      st.gateOpen=true
      persist()
      sound.gateOpen()
      sound.airportChime()
      burst3D(V(0,7.5,4.4),28,6)
      story.watchReveal(V(0,7.5,16.0),V(0,4.2,-24.0),1.85)
      story.celebrate('海关总闸开启 · 通往极速行李滑道！','踏上前方发光双轨高速传送带，一路冲入第二区分拣峡谷吧！','🚪')
      updateHud()
    })
  }

  // 7B) Playful Airport Electronic Luggage Scale (11.5, 0, 22.0)
  if(p.y<1.2&&near(11.5,22.0,2.3)){
    return offer('站上行李电子秤称称毛绒体重！',()=>{
      sound.plateClick()
      burst3D(V(11.5,1.2,22.0),14,4)
      const msgs=[
        '⚖️ 电子秤滴了一声：360g · 蓝卫衣毛绒萌萌（符合随身登机标准！）',
        '⚖️ 电子秤滴了一声：240g · 弹跳力超标的小兔子跳跳（小心被风吹跑！）',
        '⚖️ 电子秤滴了一声：680g · 沉稳大力士熊哥哥（重型踏板金牌认证！）'
      ]
      say(msgs[activeIdx],3.4)
    })
  }

  // 8) Free-Flying 3D Paper Airplane on Zone 2 Grand Launch Deck (0, 7.7, -146.5) OR Zone 3 Landing Pad!
  if(p.y>6.8&&near(0,-146.5,4.5)){
    return offer(st.skybridgeOpen?'坐上 3D 纸飞机再飞越 300 米 T3 航站楼！':'坐上 3D 纸飞机弹射起飞 · 点亮 5 座天空雷达环！',()=>enterPlane(false))
  }
  if(st.skybridgeOpen&&p.y>1.5&&p.y<4.0&&near(0,-162.0,4.2)){
    return offer('从第三区停机坪再起飞 3D 纸飞机兜风！',()=>enterPlane(true))
  }

  // 9) Polaroid #1 in Glass Control Booth (-19.8, 1.4, -3.2)
  if(!st.photoBooth&&near(-19.8,-3.2,2.5)){
    return offer('拾起控制室里的珍藏拍立得',()=>{
      st.photoBooth=true;persist();sound.discover()
      burst3D(V(-19.8,1.4,-3.2),22,6)
      story.celebrate('收集到北京 T3 珍藏明信片！','已贴进《布布回家手账》','📷')
    })
  }

  // 10) Polaroid #2 at Back-Right of High Baggage Tower (+12.5, 17.15, -273.5)
  if(!st.photoTower&&p.y>15.2&&near(12.5,-273.5,2.8)){
    return offer('拾起行李塔顶的珍藏拍立得',()=>{
      st.photoTower=true;persist();sound.discover()
      burst3D(V(12.5,17.15,-273.5),22,6)
      story.celebrate('收集到塔顶重逢珍藏明信片！','已收入《布布回家手账》','📷')
    })
  }
}

// ===== Physics & Per-Hero Stepping (Zone-Streamed Local Collision!) =====
function stepHero(h,isActive,dt){
  const p=h.pos
  const ballOn=(h.id===0&&h.ballMode)
  const hHeight=ballOn?.92:h.height
  const rad=ballOn?.44:h.radius

  // 1) Horizontal input
  let moveX=0,moveZ=0
  if(isActive&&phase==='play'&&!pausedByUI&&!inPlane&&!grapple){
    const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
    const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
    const inY=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')
    const mag=hypot(inX,inY)
    if(mag>.1){
      const nx=inX/max(1,mag),ny=inY/max(1,mag)
      const fx=-sin(camYaw),fz=-cos(camYaw)
      const rx=cos(camYaw),rz=-sin(camYaw)
      moveX=rx*nx-fx*ny
      moveZ=rz*nx-fz*ny
      const targetRot=Math.atan2(moveX,moveZ)
      let diff=targetRot-h.rotY
      while(diff>PI)diff-=PI*2
      while(diff<-PI)diff+=PI*2
      h.rotY+=diff*min(1,dt*14)
    }
  }

  const moveSpd=(ballOn?h.speed*1.24:h.carrying?h.speed*.82:h.speed)
  h.vel.x=damp(h.vel.x,moveX*moveSpd,h.ground?13:4.5,dt)
  h.vel.z=damp(h.vel.z,moveZ*moveSpd,h.ground?13:4.5,dt)

  // 2) Active Zone Conveyors & Powered Escalator Push!
  let convX=0,convZ=0
  const nearConveyors=world.stream.getActiveConveyors(p,4)
  for(const c of nearConveyors){
    if(p.x>=c.minX&&p.x<=c.maxX&&p.z>=c.minZ&&p.z<=c.maxZ){
      if(c.activeYRange){
        if(st.skybridgeOpen&&p.y>=c.activeYRange[0]-.35&&p.y<=c.activeYRange[1]+.35){
          convX+=c.vx;convZ+=c.vz
        }
      }else if(abs(p.y-c.y)<.28){
        convX+=c.vx;convZ+=c.vz
      }
    }
  }

  // 3) Playful Bouncy Suitcases on Chute A Express Belts!
  h.bagBumpCd=max(0,(h.bagBumpCd||0)-dt)
  if(isActive&&p.z<-18&&p.z>-78&&p.y<2.2&&h.bagBumpCd<=0){
    for(const item of world.chuteBags){
      const bp=item.mesh.position
      if(hypot(p.x-bp.x,p.z-bp.z)<1.55&&p.y<bp.y+.8){
        h.bagBumpCd=.55
        h.vel.y=10.8
        h.ground=false
        sound.boing()
        burst3D(p.clone().add(V(0,.5,0)),8,3.2)
        break
      }
    }
  }

  // 4) Gravity & Jump (including Bunny's Exclusive Super Double Jump!)
  if(h.ground){h.coyote=.14;h.jumpsLeft=h.maxJumps}else{h.coyote=max(0,h.coyote-dt)}
  h.jumpBuf=max(0,h.jumpBuf-dt)
  if(isActive&&h.jumpBuf>0){
    if(h.coyote>0){
      h.vel.y=h.jump*(ballOn?.9:1)
      h.ground=false;h.coyote=0;h.jumpBuf=0
      h.jumpsLeft=max(0,h.maxJumps-1)
      sound.jump(h.tag)
      juice.jump(h.actor.root,p)
    }else if(h.id===1&&h.jumpsLeft>0){
      h.vel.y=h.doubleJump
      h.jumpBuf=0
      h.jumpsLeft--
      sound.doubleJump()
      juice.jump(h.actor.root,p)
      burst3D(p.clone().add(V(0,.2,0)),10,3.5)
    }
  }
  h.vel.y=max(-34,h.vel.y-34*dt)

  // 5) Zone-Streamed Local Collision (ONLY boxes in current & border zones!)
  const localBoxes=world.stream.getActiveSolids(p,7)
  const crateHeldByBro=(heroes[2].carrying==='lobby')
  const useLobbyCrate=!crateHeldByBro&&abs(p.z-lobbyCratePos.z)<6
  let crateBox=null
  if(useLobbyCrate){
    crateBox=new T.Box3(
      V(lobbyCratePos.x-.84,0,lobbyCratePos.z-.84),
      V(lobbyCratePos.x+.84,1.52,lobbyCratePos.z+.84)
    )
  }
  const checkBoxes=crateBox?[...localBoxes,crateBox]:localBoxes

  // X collision with smooth step-up
  let nx=clamp(p.x+(h.vel.x+convX)*dt,-29.2,29.2)
  for(const b of checkBoxes){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.15){
      if(nx+rad>b.min.x&&nx-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=1.06&&(b.tag==='skybridge'||b.tag==='eastStair'||b.tag==='belt1'||stepH<=.55)){
          p.y=b.max.y
        }else{
          if(b.tag==='xrayTunnel'&&isActive&&time>noticeUntil-1.2){
            say('X 光安检机暗道太矮啦！按 1 切萌萌再按 Shift 缩成毛绒球滚进去！',2.8)
          }
          nx=p.x
          h.vel.x=0
        }
      }
    }
  }
  p.x=nx

  // Z collision with smooth step-up
  let nz=clamp(p.z+(h.vel.z+convZ)*dt,-277.0,34.5)
  for(const b of checkBoxes){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.15){
      if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&nz+rad>b.min.z&&nz-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=1.06&&(b.tag==='skybridge'||b.tag==='eastStair'||b.tag==='belt1'||stepH<=.55)){
          p.y=b.max.y
        }else{
          if(b.tag==='xrayTunnel'&&isActive&&time>noticeUntil-1.2){
            say('X 光安检机暗道太矮啦！按 1 切萌萌再按 Shift 缩成毛绒球滚进去！',2.8)
          }
          nz=p.z
          h.vel.z=0
        }
      }
    }
  }
  p.z=nz

  // Vertical floor & ceiling check (with real Sorting Abyss below Zone 3!)
  let floorY=(p.z<-155.8&&p.z>-234.2)?-11.5:0
  let ceilY=99
  for(const b of checkBoxes){
    if(b.min.y>900)continue
    if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
      if(b.max.y<=p.y+.52){
        if(b.max.y>floorY)floorY=b.max.y
      }else if(b.min.y>=p.y+hHeight-.35){
        if(b.min.y<ceilY)ceilY=b.min.y
      }
    }
  }

  p.y+=h.vel.y*dt
  if(p.y+hHeight>ceilY){
    p.y=ceilY-hHeight
    if(h.vel.y>0)h.vel.y=0
  }
  if(p.y<=floorY){
    const impact=-h.vel.y
    const wasAir=!h.ground
    p.y=floorY
    h.vel.y=0
    h.ground=true
    if(wasAir&&impact>5.0)juice.land(h.actor.root,p)
  }else{
    h.ground=false
  }

  // Safe Abyss Rescue if a hero slips off the Skybridge!
  if(p.y<-2.2){
    if(p.z<-202&&st.skybridgeOpen)p.set(0,9.3,-202.0)
    else p.copy(Z3_LANDING)
    h.vel.set(0,0,0)
    h.ground=true
    sound.boing()
    burst3D(p.clone().add(V(0,.8,0)),12,3.5)
    if(isActive)say('哎呀踩空啦！安全气垫把你送回了廊桥平台~',2.2)
  }

  // Carry visuals for Bear Brother
  if(h.id===2){
    if(h.carrying==='lobby'){
      world.lobbyCrate.position.set(p.x,p.y+2.25,p.z)
      world.lobbyCrate.rotation.y=h.rotY
    }else{
      world.lobbyCrate.position.copy(lobbyCratePos)
    }
    if(h.carrying==='boss'){
      world.bossCrate.position.set(p.x,p.y+2.25,p.z)
      world.bossCrate.rotation.y=h.rotY
    }else if(!thrownCrate){
      world.bossCrate.position.copy(bossCratePos)
    }
  }

  // Collect Red-Ribbon Buttons
  if(isActive){
    for(const bt of world.buttons){
      if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<1.7){
        collectButton(bt)
      }
    }
  }

  // Contextual Scenic Milestones along the 340m Concourse!
  if(isActive&&phase==='play'){
    if(!chuteTipSeen&&p.z<-20&&p.z>-74){
      chuteTipSeen=true
      say('⚡ 冲进 60 米极速行李滑道！向左望落地窗外停着巨型星光客机，踩上蓝色箭头加速飞驰！',4.0)
    }else if(!canyonTipSeen&&p.z<-80&&p.z>-152){
      canyonTipSeen=true
      say('✈️ 抵达第二区 · 立体分拣峡谷！沿东侧阶梯（或萌萌 F 帽绳）登上中央悬空纸飞机起飞甲板！',4.0)
    }else if(!overlookTipSeen&&st.skybridgeOpen&&p.z<-197&&p.z>-208&&p.y>8.4){
      overlookTipSeen=true
      sound.airportChime()
      say('🔭 站在 9 米高空观景廊桥啦！拖动画面回头看看你们刚刚跨越的 200 米 T3 航站楼吧！',4.6)
    }
  }

  // Mesh sync & Animations
  const spd=hypot(h.vel.x,h.vel.z)
  if(h.id===0){
    h.actor.root.visible=!ballOn
    mengBall.visible=ballOn
    if(ballOn){
      mengBall.position.set(p.x,p.y+.46,p.z)
      mengBall.rotation.y=h.rotY
      mengBall.rotation.x+=spd*dt*2.4
    }
  }
  h.hugTimer=max(0,(h.hugTimer||0)-dt)
  h.actor.root.position.copy(p)
  h.actor.root.rotation.set(0,h.rotY,0)
  const act=h.carrying?'hug':(h.hugTimer>0?(h.id===1?'wave':'hug'):'')
  h.actor.animate(time,dt,spd>.25,!h.ground,false,act,{speed:spd})
  h.shade.position.set(p.x,max(-11,floorY)+.03,p.z)
}

function updateCoopPlate(){
  const bro=heroes[2]
  const broOn=hypot(bro.pos.x+9.5,bro.pos.z-9.5)<2.15&&bro.pos.y<1.1
  const crateOn=(bro.carrying!=='lobby')&&hypot(lobbyCratePos.x+9.5,lobbyCratePos.z-9.5)<2.25
  const was=st.platePressed
  st.platePressed=broOn||crateOn
  if(st.platePressed&&!was){
    sound.plateClick()
    burst3D(V(-17.5,5.1,4.3),20,5)
    story.watchReveal(V(-12.0,6.8,14.0),V(-17.5,5.4,4.3),1.55)
    story.celebrate('重型踏板压下 · 粉色通风口打开！','留住熊哥哥别动，按 2 切小兔跳跳二段跳上左侧高台钻进玻璃室！','🐰')
    updateHud()
  }
  if(!st.platePressed&&!st.gateOpen&&activeIdx!==2){
    const cur=activeHero()
    if(hypot(cur.pos.x+9.5,cur.pos.z-9.5)<1.85&&cur.pos.y<1.0&&time>noticeUntil-1.2){
      say('这块重型踏板太沉啦，你压不动！按 3 切熊哥哥来踩住（或搬重行李箱压上来）！',3.0)
    }
  }

  world.boothBtn.position.y=st.boothPressed?.58:.75
  const cHook=world.hooks.find(h=>h.id==='customs-hook')
  if(cHook)cHook.active=(st.boothPressed&&!st.gateOpen)
}

// ===== Camera (Dynamic FOV + 340m Grand Panorama!) =====
const camPos=V(0,8.5,35)
const camLook=V(0,4.5,0)

function snapCameraToHero(){
  const h=activeHero()
  const focus=h.pos.clone().add(V(0,2.15,0))
  const dir=V(sin(camYaw)*cos(camPitch),sin(camPitch),cos(camYaw)*cos(camPitch)).normalize()
  camPos.copy(focus).addScaledVector(dir,11.4)
  camPos.x=clamp(camPos.x,-29.2,29.2)
  camPos.z=clamp(camPos.z,-282.0,36.5)
  camPos.y=clamp(camPos.y,1.4,34.5)
  camLook.copy(focus)
  camera.position.copy(camPos)
  camera.lookAt(camLook)
}

function setFov(targetFov,dt){
  const next=damp(camera.fov,targetFov,5,dt)
  if(abs(next-camera.fov)>.03){
    camera.fov=next
    camera.updateProjectionMatrix()
  }
}

function updateCamera(dt){
  if(phase==='title'){
    // Majestic sweeping title shot looking down the 340m illuminated Beijing T3 Concourse!
    camera.position.set(sin(time*.2)*14,13.5,34.5)
    camera.lookAt(0,9.0,-140.0)
    heroes.forEach((h,i)=>h.actor.animate(time,dt,false,false,false,i===0?'wave':''))
    bubuActor.animate(time,dt,false,false,false,'wave')
    return
  }

  if(phase==='ending'){
    setFov(BASE_FOV,dt)
    endingTime+=dt
    bubuActor.animate(time,dt,false,false,false,endingTime<1.5?'cheer':'hug')
    heroes[0].actor.animate(time,dt,false,sin(time*7)>.5,false,'hug')
    heroes[1].actor.animate(time,dt,false,sin(time*8+1)>.4,false,'wave')
    heroes[2].actor.animate(time,dt,false,false,false,'wave')

    const ang=sin(endingTime*.32)*.48
    const desired=V(sin(ang)*8.5,TOWER_Y+3.4,-256.8)
    const look=V(0,TOWER_Y+1.6,-267.8)
    camPos.lerp(desired,1-Math.exp(-3.5*dt))
    camLook.lerp(look,1-Math.exp(-4*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(world.scene,camera)
      rememberMoment('airport-reunion','北京国际机场 T3 · 与布布首次3D重逢',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  if(inPlane){
    setFov(63+max(0,planeState.throttle)*5.5,dt)
    const backX=-sin(planeState.yaw)*9.8
    const backZ=-cos(planeState.yaw)*9.8
    const desired=V(
      clamp(planeState.pos.x+backX,-29.2,29.2),
      clamp(planeState.pos.y+3.5,4.8,34.8),
      clamp(planeState.pos.z+backZ,-274.0,28.0)
    )
    const look=planeState.pos.clone().add(V(sin(planeState.yaw)*12,-planeState.pitch*3,cos(planeState.yaw)*12))
    camPos.lerp(desired,1-Math.exp(-6.5*dt))
    camLook.lerp(look,1-Math.exp(-8.5*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    return
  }

  setFov(BASE_FOV,dt)
  const h=activeHero()
  const dist=11.4
  const focus=h.pos.clone().add(V(0,2.15,0))
  const dir=V(sin(camYaw)*cos(camPitch),sin(camPitch),cos(camYaw)*cos(camPitch)).normalize()
  const desired=focus.clone().addScaledVector(dir,dist)
  desired.x=clamp(desired.x,-29.2,29.2)
  desired.z=clamp(desired.z,-282.0,36.5)
  desired.y=clamp(desired.y,1.4,34.5)
  camPos.lerp(desired,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos)
  camera.lookAt(camLook)
}

function updateReticle(){
  const el=$('reticle')
  const h=findBestHook()
  if(!h||phase!=='play'||pausedByUI||inPlane){el.hidden=true;return}
  const proj=h.pos.clone().project(camera)
  if(proj.z>1){el.hidden=true;return}
  el.hidden=false
  el.style.left=clamp((proj.x*.5+.5)*innerWidth,75,innerWidth-75)+'px'
  el.style.top=clamp((-proj.y*.5+.5)*innerHeight,75,innerHeight-90)+'px'
  $('reticleLabel').textContent='F · '+h.label
}

// ===== Input Handling =====
function toggleBall(){
  if(phase!=='play'||pausedByUI||inPlane)return
  if(activeIdx!==0){
    say('只有萌萌能缩成蓝卫衣毛绒球！按 1 切到萌萌再按 Shift 吧！',2.6)
    return
  }
  const m=heroes[0]
  if(m.ballMode){
    if(abs(m.pos.x+13.5)<3.2&&m.pos.z<-95.6&&m.pos.z>-110.4&&m.pos.y<1.25){
      say('X 光安检机暗道里太矮，滚出去再站起来吧！',2.0)
      return
    }
  }
  m.ballMode=!m.ballMode
  sound.ball(m.ballMode)
  $('shiftBtn').classList.toggle('active',m.ballMode)
}

function handleKey(code){
  sound.unlock()
  if(story.isTalking()){
    if(code==='Space'||code==='Enter'||code==='KeyE')story.advanceDialogue()
    return
  }
  if(phase!=='play'||pausedByUI)return
  if(code==='Digit1'){switchHero(0);return}
  if(code==='Digit2'){switchHero(1);return}
  if(code==='Digit3'){switchHero(2);return}
  if(code==='Tab'){switchHero((activeIdx+1)%3);return}
  if(code==='KeyR'){recallTeam();return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='KeyQ'){pingObjective();return}
  if(code==='KeyJ'){$('journalBtn').click();return}
  if(code==='KeyH'&&!inPlane){
    const cur=activeHero()
    const pal=heroes.find((o,i)=>i!==activeIdx&&o.pos.distanceTo(cur.pos)<4.2)
    cur.hugTimer=1.6
    burst3D(cur.pos.clone().add(V(0,1.5,0)),16,4.5)
    sound.discover()
    if(pal){
      pal.hugTimer=1.6
      cur.rotY=Math.atan2(pal.pos.x-cur.pos.x,pal.pos.z-cur.pos.z)
      pal.rotY=cur.rotY+PI
      say(cur.name+'和'+pal.name+'互相击掌拥抱：接机小队默契满分！♥',2.6)
    }else{
      say(cur.name+'原地开心地挥挥爪子打气：布布我们来接你啦！✨',2.3)
    }
    return
  }
  if((code==='ShiftLeft'||code==='ShiftRight')&&!inPlane){toggleBall();return}
  if(code==='Space'&&!inPlane){activeHero().jumpBuf=.16}
}

addEventListener('keydown',e=>{
  if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  if(!keys.has(e.code)){keys.add(e.code);handleKey(e.code)}
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();stickX=stickY=0})

// Camera orbit drag
let dragging=false,lastX=0,lastY=0
canvas.onpointerdown=e=>{
  if(phase!=='play'||pausedByUI||inPlane)return
  dragging=true;lastX=e.clientX;lastY=e.clientY
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(!dragging)return
  camYaw-=(e.clientX-lastX)*.006
  camPitch=clamp(camPitch+(e.clientY-lastY)*.005,.04,1.05)
  lastX=e.clientX;lastY=e.clientY
}
canvas.onpointerup=()=>{dragging=false}
canvas.onpointercancel=()=>{dragging=false}

// Touch joystick & mobile buttons
const pad=$('pad'),knob=pad.querySelector('i')
let padId=null
pad.onpointerdown=e=>{sound.unlock();padId=e.pointerId;pad.setPointerCapture(e.pointerId)}
pad.onpointermove=e=>{
  if(e.pointerId!==padId)return
  const r=pad.getBoundingClientRect()
  const dx=(e.clientX-(r.left+r.width/2))/(r.width/2)
  const dy=(e.clientY-(r.top+r.height/2))/(r.height/2)
  const l=hypot(dx,dy),s=l>1?1/l:1
  stickX=dx*s;stickY=dy*s
  knob.style.transform=`translate(${stickX*28}px,${stickY*28}px)`
}
pad.onpointerup=pad.onpointercancel=()=>{padId=null;stickX=stickY=0;knob.style.transform=''}
$('jumpBtn').onpointerdown=e=>{
  e.preventDefault();sound.unlock()
  $('jumpBtn').setPointerCapture?.(e.pointerId)
  if(inPlane)keys.add('Space')
  else activeHero().jumpBuf=.16
}
$('jumpBtn').onpointerup=$('jumpBtn').onpointercancel=()=>{keys.delete('Space')}
$('fBtn').onclick=()=>{sound.unlock();fireHoodieStrings()}
$('shiftBtn').onpointerdown=e=>{
  e.preventDefault();sound.unlock()
  $('shiftBtn').setPointerCapture?.(e.pointerId)
  if(inPlane)keys.add('ShiftLeft')
  else toggleBall()
}
$('shiftBtn').onpointerup=$('shiftBtn').onpointercancel=()=>{keys.delete('ShiftLeft')}
$('use').onclick=()=>{sound.unlock();actionFn?.()}

// ===== Start Chapter =====
$('start').onclick=()=>{
  sound.unlock()
  sound.airportChime()
  st.started=true
  persist()
  mysteryIntro.reveal(true)
  $('intro').hidden=true
  $('hud').hidden=false
  phase='play'
  world.shadowFollower.update(activeHero().pos,.016,true)
  snapCameraToHero()
  refreshSquadBar()
  updateHud()
  if(!st.gateOpen&&!st.completed){
    story.sayDialogue([
      {who:'radio',place:'北京首都国际机场 T3 · 广播',text:'叮咚——从悉尼起飞的「星光折纸航班」已落地！贵宾毛绒行李「布布」已送往 300 米外的高空行李分拣塔顶展示柜！'},
      {who:'meng',place:'北京机场 T3 · 到达大厅',text:'哇——抬头看！这座 T3 航站楼好宏伟，尽头那座发光高塔就是布布等我们的地方！先齐心协力打开前面的海关总闸吧！'},
      {who:'bro',place:'北京机场 T3 · 到达大厅',text:'我力气大！按 3 切到我，踩住左边发光的金色重型踏板——或者搬起木箱压上去，就能把粉色高空通风口打开！'},
      {who:'bunny',place:'北京机场 T3 · 到达大厅',text:'等通风口一开，按 2 切到我！我二段跳钻进玻璃控制室按开关，最后萌萌用白帽绳（F）荡上总闸开门，一起冲过极速滑道！'}
    ])
  }
}

// ===== Main Loop =====
let prev=performance.now()
function frame(now){
  const dt=min(.05,(now-prev)/1000)
  prev=now
  time+=dt
  if(phase==='play'||phase==='ending'){
    bgm.start()
    const cur=activeHero()
    bgm.setMood(phase==='ending'?'sunrise':inPlane?'flight':(st.skybridgeOpen&&!st.bossDefeated&&cur.pos.z<-232)?'boss':'hall')
  }
  guide.update(dt)
  juice.step(heroes.map(h=>h.actor.root),dt)

  const focusPos=inPlane?planeState.pos:(phase==='title'?V(0,0,26):activeHero().pos)
  world.update(time,dt,st,focusPos,inPlane||phase==='title')

  // Refresh HUD automatically when crossing into a new Zone!
  const zid=world.stream.currentZone?.id||''
  if(zid&&zid!==lastZoneId&&phase==='play'){
    lastZoneId=zid
    updateHud()
  }

  if(phase==='play'&&!pausedByUI){
    if(inPlane){
      stepPlane(dt)
    }else if(!updateGrapple()){
      heroes.forEach((h,i)=>stepHero(h,i===activeIdx,dt))
      activeRing.visible=true
      activeRing.position.set(activeHero().pos.x,activeHero().pos.y+.06,activeHero().pos.z)
      activeRing.rotation.z=time*1.6
    }
    updateCoopPlate()
    stepBoss(dt)
    checkInteractions()
    if(!st.bossDefeated)bubuActor.animate(time,dt,false,false,false,'wave')
  }else if(phase==='ending'){
    world.bossCrate.position.copy(bossCratePos)
  }

  updateFx(dt)
  updateCamera(dt)
  updateReticle()
  if(time>noticeUntil&&!$('line').hidden)$('line').hidden=true

  renderer.render(world.scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
