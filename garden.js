import * as T from 'three'
import {ball,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBubu} from './bubu-actor.js'
import {buildGardenWorld} from './garden-world.js'
import {createGardenSound} from './garden-sound.js'
import {createStoryCore,createWayfinder,createJumpJuice,setupMysteryIntro} from './story-core.js'
import {createStoryBgm} from './story-bgm.js'
import {saveStoryProgress,isStoryStarted} from './world-save.js'
import {rememberMoment} from './memories.js'
import {upgradeScene} from './cinema.js'
import plushUrl from './plush.jpg'

const $=id=>document.getElementById(id)
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp,smoothstep}=T.MathUtils

// ===== Renderer & Camera =====
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const canvas=renderer.domElement
document.body.prepend(canvas)

const camera=new T.PerspectiveCamera(56,1,.08,190)
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

// ===== Audio & Shared Story Core =====
const sound=createGardenSound()
const bgm=createStoryBgm('balcony')
let pausedByUI=false
const story=createStoryCore({
  chapterId:'balcony',
  sound,
  onPauseChange(p){
    pausedByUI=p
    if(p){keys.clear();stickX=stickY=0}
  }
})

// ===== 3D Beijing 4:30 AM Balcony Miniature Forest World =====
const world=buildGardenWorld()
upgradeScene(renderer,world.scene,{exposure:.94,envIntensity:.14})
const guide=createWayfinder(world.scene)
const juice=createJumpJuice(world.scene)

// ===== Persistent Chapter 5 State =====
const SAVE_KEY='mengmeng.story.balcony.v1'
function loadState(){
  try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch{return {}}
}
const saved=loadState()
const st={
  watered:!!saved.watered,
  berryPicked:!!(saved.berryPicked||saved.crossedCreek),
  crossedCreek:!!saved.crossedCreek,
  vineRampDropped:!!saved.vineRampDropped,
  lanternsLit:Array.isArray(saved.lanternsLit)?saved.lanternsLit:[],
  buttons:Array.isArray(saved.buttons)?saved.buttons:[],
  photoPot:!!saved.photoPot,
  photoTrellis:!!saved.photoTrellis,
  raining:false,
  started:!!(saved.started||saved.completed),
  completed:!!saved.completed
}

function persist(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify({
    watered:st.watered,
    berryPicked:st.berryPicked,
    crossedCreek:st.crossedCreek,
    vineRampDropped:st.vineRampDropped,
    lanternsLit:st.lanternsLit,
    buttons:st.buttons,
    photoPot:st.photoPot,
    photoTrellis:st.photoTrellis,
    started:st.started,
    completed:st.completed
  }))}catch{}
  saveStoryProgress('balcony',{
    started:st.started,
    completed:st.completed,
    buttons:st.buttons,
    keepsakes:st.completed?['heart-rubbing']:[]
  })
}

const mysteryIntro=setupMysteryIntro({
  chapterId:'balcony',
  theme:'warm',
  realDocTitle:'北京清晨阳台 · 微型森林 · 布布回家记',
  mysteryDocTitle:'？？？ · 未知篇章',
  mysterySmall:'未知篇章 · 05 / 06',
  mysteryHeading:'？？？？',
  mysterySigil:'🌿',
  mysteryLead:'清晨四点半的微风拂过叶尖，一阵清脆的铜风铃声在迷雾里轻响……踏入之后，本章的真名才会显现。',
  mysteryHint:'开始游玩后，本章真名将缓缓显现',
  mysteryStartText:'✨ 踏入未知的第 05 章',
  revealEyebrow:'布布回家记 · 第五章',
  revealTitle:'阳台上的微型森林',
  revealSubtitle:'凌晨 4:30 · 北京清晨微风与阵雨',
  maskLinks:[
    {selector:'a[href="./airport.html"]',targetId:'airport',mysteryText:'回第 04 章'}
  ]
})

// Hydrate saved state cleanly
for(const id of st.buttons){
  const b=world.buttons.find(x=>x.id===id)
  if(b)b.collected=true
}
for(const lid of st.lanternsLit){
  const ln=world.lanterns.find(x=>x.id===lid)
  if(ln)ln.lit=true
}
if(st.vineRampDropped)world.unlockVineRamp()

// ===== FIRST TIME EVER: Playable 3D Mengmeng + 3D Bubu Side-by-Side Duo! =====
const mengActor=travelActor(world.scene,0)
const bubuActor=buildBubu(world.scene)

// Mengmeng Plush Ball (adorable brown bear ball with blue hoodie stripe + ears)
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

// Bubu's Exclusive Silky Dandelion Parachute Canopy (pops open overhead while gliding!)
const dandyChute=group(world.scene)
disc(dandyChute,0x69ba68,0,.45,0,.05,1.15)
const chuteDome=new T.Mesh(
  new T.SphereGeometry(1.12,18,12,0,PI*2,0,PI*.55),
  new T.MeshBasicMaterial({color:0xfffcf2,transparent:true,opacity:.88,side:T.DoubleSide})
)
chuteDome.position.y=1.0;dandyChute.add(chuteDome)
const chuteRim=new T.Mesh(
  new T.TorusGeometry(1.06,.07,8,24),
  new T.MeshBasicMaterial({color:0xffe28a,transparent:true,opacity:.92})
)
chuteRim.rotation.x=PI/2;chuteRim.position.y=1.0;dandyChute.add(chuteRim)
dandyChute.visible=false

// Ground shadows & Active-Bear Highlight Halo
const shadowMat=new T.MeshBasicMaterial({color:0x0b1024,transparent:true,opacity:.32,depthWrite:false})
const heroRingColors=[0x62cbff,0xff758f]
const activeRing=new T.Mesh(
  new T.RingGeometry(.62,.88,28),
  new T.MeshBasicMaterial({color:0x62cbff,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false})
)
activeRing.rotation.x=-PI/2
world.scene.add(activeRing)

const HERO_SPECS=[
  {id:0,name:'萌萌',actor:mengActor,start:V(1.4,0,19.2),height:1.90,radius:.52,speed:8.5,jump:12.6},
  {id:1,name:'布布',actor:bubuActor,start:V(-1.4,0,19.2),height:2.12,radius:.54,speed:8.4,jump:12.8}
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
    ballMode:false,
    gliding:false,
    wetness:0,
    shakeTimer:0,
    hugTimer:0,
    shade
  }
  sp.actor.root.position.copy(h.pos)
  sp.actor.root.rotation.y=h.rotY
  return h
})

let activeIdx=0
let followMode=true // Partner adorably follows active bear unless toggled to Stay (R)!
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

// Sparkle / Water / Pollen Burst FX Pool
const fxPool=[]
const fxGeo=new T.SphereGeometry(.14,8,8)
const fxMats=[0xffe184,0x7af2ff,0x96f7b2,0xff8ba8,0xffffff].map(c=>new T.MeshBasicMaterial({color:c}))
function burst3D(pos,n=16,spd=5.5){
  for(let i=0;i<n;i++){
    const m=new T.Mesh(fxGeo,fxMats[i%fxMats.length])
    m.position.copy(pos)
    world.scene.add(m)
    const a=Math.random()*PI*2,up=2+Math.random()*spd
    fxPool.push({m,v:V(cos(a)*spd*.65,up,sin(a)*spd*.65),life:.55+Math.random()*.4})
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

// ===== Giant Garden Snail Ride State =====
const SNAIL_SOUTH=11.4
const SNAIL_NORTH=2.4
let snailSide=st.crossedCreek?'north':'south'
let snailZ=st.crossedCreek?SNAIL_NORTH:SNAIL_SOUTH
let snailRide=null // {fromZ, toZ, t, dur}
world.snail.root.position.set(-1.0,.1,snailZ)
world.snail.root.rotation.y=snailSide==='south'?PI*.66:PI*.34

// ===== Dynamic Weather Cycle (Clear Dawn Breeze <-> Warning <-> Sudden Morning Shower) =====
// Cycle: 0..18s clear, 18..21.5s warning, 21.5..31.5s morning shower -> loops!
let weatherTime=4.0
let lastWeatherPhase='clear'

// ===== Shared Gameplay State =====
let phase='title' // 'title' | 'play' | 'ending'
let time=0
let noticeUntil=0
let grapple=null // {hook, start, dur, origin, dest}
let actionFn=null
let camYaw=0
let camPitch=.15
let endingTime=0
let endingShotTaken=false

const keys=new Set()
let stickX=0,stickY=0

function say(text,dur=2.8){
  const el=$('line')
  el.textContent=text
  el.hidden=false
  noticeUntil=time+dur
}

// ===== Duo Switching & Follow/Stay Toggle =====
function refreshDuoBar(){
  document.querySelectorAll('.hero-btn').forEach(btn=>{
    btn.classList.toggle('active',Number(btn.dataset.hero)===activeIdx)
  })
  activeRing.material.color.setHex(heroRingColors[activeIdx])
  $('shiftBtn').classList.toggle('active',activeIdx===0&&heroes[0].ballMode)
  const fb=$('followBtn')
  fb.classList.toggle('stay',!followMode)
  fb.innerHTML=(followMode?'🤝 跟着我 ':'📍 留守原地 ')+'<kbd>R</kbd>'
}

function switchHero(idx,silent=false){
  if(idx===activeIdx||idx<0||idx>1)return
  if(snailRide||grapple)return
  heroes[activeIdx].vel.x=0
  heroes[activeIdx].vel.z=0
  heroes[activeIdx].gliding=false
  activeIdx=idx
  refreshDuoBar()
  if(!silent){
    sound.swap(idx)
    story.flashSwitch(
      '切换操控伙伴',
      idx===0?'🐻 萌萌 · 白帽绳荡钩（F）· 毛绒球钻管（Shift）':'🧸 布布 · 空中长按空格展开蒲公英滑翔伞！'
    )
  }
  updateHud()
}

function toggleFollow(){
  if(phase!=='play'||pausedByUI||snailRide)return
  followMode=!followMode
  refreshDuoBar()
  sound.swap(activeIdx)
  say(followMode?'伙伴模式：跟着我一起走！（随时同屏并肩冒险~）':'伙伴模式：原地留守！（适合分开探索不同高度哦~）',2.6)
}

document.querySelectorAll('.hero-btn').forEach(btn=>{
  btn.onclick=()=>{
    sound.unlock()
    if(phase==='play'&&!pausedByUI)switchHero(Number(btn.dataset.hero))
  }
})
$('followBtn').onclick=()=>{sound.unlock();toggleFollow()}

// ===== Shelter Detection (Giant Mushroom Canopies + Lit Lantern Sanctuaries + Snail Shell!) =====
function isSheltered(pos){
  if(snailRide)return true
  for(const sh of world.shelters){
    if(hypot(pos.x-sh.x,pos.z-sh.z)<=sh.r&&pos.y>=sh.y-.5&&pos.y<sh.topY){
      return true
    }
  }
  for(const ln of world.lanterns){
    if(ln.lit&&pos.distanceTo(ln.pos)<4.0)return true
  }
  return false
}

// ===== Dynamic Objective & Weather HUD =====
function getCurrentGoal(){
  const lit=st.lanternsLit.length
  if(!st.watered){
    return {
      zone:'🌿 第一区 · 陶土花盆谷与露珠溪',
      place:'唤醒慢吞吞蜗牛快递',
      goal:'用萌萌（按 1）靠近左侧绿色洒水壶按 F 甩白帽绳浇出晨露巨藤，唤醒小蜗牛载你们过溪！',
      nudge:'溪水太宽跳不过去，但溪边趴着一只喜欢晨露的大蜗牛；左边花盆上挂着一个带发光挂钩的绿色洒水壶。',
      full:'按 1 切萌萌走到西侧 (-11, 15) 绿色洒水壶附近抬头看 F 图标 → 按 F 甩白帽绳拉倾洒水壶 → 巨藤长出且蜗牛醒来 → 走到溪边蜗牛旁按 E 骑上蜗牛壳渡过露珠溪！'
    }
  }
  if(!st.berryPicked){
    return {
      zone:'🌿 第一区 · 晨露巨藤',
      place:'沿新长出的绿藤摘取【清晨露珠莓】！',
      goal:'巨藤长出啦！跳上花盆旁的翠绿藤叶摘下发光的【清晨露珠莓】，喂给溪边小蜗牛就能渡河！',
      nudge:'刚才浇水长出的大藤叶中间结出了一颗粉金色的发光露珠莓，跳上去摘给慢吞吞蜗牛吧！',
      full:'踩西侧种花盆跳上新长出的绿藤叶子（-4.2, 12.2）自动摘下清晨露珠莓 → 走到溪边巨大蜗牛旁按 E 骑上蜗牛渡河！'
    }
  }
  if(!st.crossedCreek){
    return {
      zone:'🌿 第一区 · 露珠溪渡口',
      place:'乘坐慢吞吞蜗牛过溪！',
      goal:'晨露唤醒了小蜗牛！走到溪边巨大蜗牛旁按 E 坐上它背上的苔藓鞍座渡过露珠溪！',
      nudge:'巨型花蜗牛就在中央溪边等你，它的螺旋大壳甚至能遮风挡雨哦！',
      full:'走到 (-1, 11.4) 巨大花蜗牛身边按 E 坐上去，它会自动载着萌萌和布布平稳渡过露珠溪！'
    }
  }
  if(lit<3){
    return {
      zone:'🌿 第二区 · 蒲公英风谷与清晨阵雨林冠',
      place:'躲避阵雨 · 点亮三盏阳台暖铜灯（'+lit+'/3）',
      goal:st.vineRampDropped
        ?'已放下东侧藤梯！分别点亮西侧蘑菇林冠、东侧风铃花架和顶层家门前的 3 盏暖铜灯！'
        :'踩东侧红蘑菇跳上大花盆，按 2 切布布空中长按空格展开蒲公英滑翔伞飞上东花架放藤梯并点灯！',
      nudge:'东侧有两道发光的上升气流，非常适合布布展开蒲公英滑翔；西侧有萌萌的 F 白帽绳挂钩和弹跳蘑菇；下阵雨时记得躲到大蘑菇伞下哦！',
      full:'① 西灯：用萌萌 F 荡上西侧蘑菇台（或踩蘑菇跳上）按 E 点亮；② 东灯：切 2 布布踩东红蘑菇上大花盆 → 跳起长按空格乘上升气流滑翔到东花架点灯并按 E 放藤梯；③ 顶灯：从东藤梯或西弹跳蘑菇登上顶层阳台点亮第 3 盏灯！'
    }
  }
  if(!st.completed){
    return {
      zone:'🌿 第三区 · 萌萌的家阳台推拉门前',
      place:'三盏暖灯全部点亮！拉开家门阳台锁！',
      goal:'登上顶层阳台，按 1 切萌萌对着发光的家门上方挂钩按 F 拉开推拉门锁，迎接清晨五点的彩虹！',
      nudge:'家门正上方亮起了耀眼的金色白帽绳挂钩，现在轮到萌萌拉开门锁啦！',
      full:'登上顶层阳台 (0, 10.6, -19.6)，按 1 切萌萌面向暖光玻璃推拉门，按 F 用白帽绳拉开门锁开启结局！'
    }
  }
  return {
    zone:'🌈 北京清晨 5:00 · 阳台推拉门已敞开！',
    place:'家就在眼前 · 自由探索微型森林',
    goal:'随时可以继续骑蜗牛、乘蒲公英滑翔、敲风铃收集全 6 颗纽扣与 2 张拍立得！',
    nudge:'别忘了西侧花盆排水暗道和西高台空心竹管（萌萌缩球 Shift），以及东侧两道风柱高空的纽扣（布布滑翔）！',
    full:'6 颗纽扣：① 西陶土排水洞（萌萌缩球）② 西大花盆泥土 ③ 东第一风柱空中（布布滑翔）④ 西空心竹管（萌萌缩球）⑤ 东第二风柱高空（布布滑翔）⑥ 顶层左侧花槽！'
  }
}

function updateHud(){
  const g=getCurrentGoal()
  $('zoneLabel').textContent=g.zone
  $('placeName').textContent=g.place
  $('goalText').textContent=g.goal
  $('lanternCount').textContent='🏮 '+st.lanternsLit.length+'/3'
  $('btnCount').textContent='🎀 '+st.buttons.length+'/6'

  const foot=document.querySelector('#hud footer')
  if(foot)foot.hidden=story.isTalking()

  const wp=$('weatherPill')
  if(phase!=='play'||!st.crossedCreek||st.completed){
    wp.hidden=true
    return
  }
  wp.hidden=false
  const cur=activeHero()
  const sheltered=isSheltered(cur.pos)
  if(st.raining){
    if(sheltered){
      wp.className='safe'
      wp.textContent='☂️ 清晨阵雨中 · 正在蘑菇伞 / 暖灯下安全避雨（毛绒保持干爽！）'
    }else if(cur.wetness>.75){
      wp.className='rain'
      wp.textContent='💧 毛绒淋湿变重啦！快躲进大蘑菇伞下或点亮的暖灯旁甩干！'
    }else{
      wp.className='rain'
      wp.textContent='⛈️ 突如其来的清晨阵雨！快躲到巨型红/橙蘑菇伞下面避雨！'
    }
  }else if(weatherTime>=18.0&&weatherTime<21.5){
    wp.className='warn'
    wp.textContent='🌩️ 乌云聚拢！清晨阵雨还有 '+Math.ceil(21.5-weatherTime)+' 秒落下，留意附近的巨型蘑菇伞！'
  }else{
    wp.className=''
    wp.textContent='🌤️ 凌晨 4:40 清晨微风 · 天空放晴，趁现在滑翔攀登吧！'
  }
}

// ===== Journal Button =====
$('journalBtn').onclick=()=>{
  const g=getCurrentGoal()
  const cps=[
    {label:'陶土花盆谷入口',go:()=>{
      if(snailRide)return
      heroes[0].pos.set(1.4,.2,19.0);heroes[1].pos.set(-1.4,.2,19.0)
      heroes.forEach(h=>h.vel.set(0,0,0))
    }}
  ]
  if(st.crossedCreek){
    cps.push({label:'溪北阳光花坛',go:()=>{
      if(snailRide)return
      heroes[0].pos.set(1.5,1.0,1.0);heroes[1].pos.set(-1.5,1.0,1.0)
      heroes.forEach(h=>h.vel.set(0,0,0))
    }})
  }
  if(st.vineRampDropped||st.lanternsLit.length>=2){
    cps.push({label:'顶层家门阳台',go:()=>{
      if(snailRide)return
      heroes[0].pos.set(1.4,10.8,-17.5);heroes[1].pos.set(-1.4,10.8,-17.5)
      heroes.forEach(h=>h.vel.set(0,0,0))
    }})
  }
  story.openJournal({
    title:'北京清晨阳台 · 微型森林',
    stageName:g.place,
    nudgeHint:g.nudge,
    fullHint:g.full,
    buttonsCount:st.buttons.length,
    buttonsTotal:6,
    hasSydneyPhoto:st.photoPot,
    hasBeijingPhoto:st.photoTrellis,
    sydneyLockText:'藏在阳台东南角栏杆旁的珍藏拍立得',
    beijingLockText:'藏在顶层家门右侧花槽里的珍藏合影',
    checkpoints:cps,
    onReset(){
      try{localStorage.removeItem(SAVE_KEY)}catch{}
      location.reload()
    }
  })
}

$('mute').onclick=()=>{
  sound.setMuted(!sound.muted)
  bgm.setMuted(sound.muted)
  $('mute').textContent=sound.muted?'🔇':'🔊'
}

function pingObjective(){
  if(phase!=='play'||pausedByUI)return
  const from=activeHero().pos
  let target=null,tip=''
  if(!st.watered){target=V(-11.2,4.4,14.8);tip='红丝带指向：西侧绿色洒水壶（切 1 萌萌按 F 浇水长巨藤！）'}
  else if(!st.berryPicked){target=V(-4.2,3.25,12.2);tip='红丝带指向：新长出绿藤上的发光【清晨露珠莓】！'}
  else if(!st.crossedCreek){target=V(-1.0,2.2,snailZ);tip='红丝带指向：溪边巨型花蜗牛（按 E 骑蜗牛渡溪！）'}
  else if(st.lanternsLit.length<3){
    const nextL=world.lanterns.find(l=>!l.lit)
    if(nextL){
      target=nextL.pos.clone().add(V(0,2.5,0))
      tip='红丝带指向：下一盏未点亮的阳台暖铜灯！（'+st.lanternsLit.length+'/3）'
    }
  }else if(!st.completed){
    target=V(0,14.2,-22.2);tip='红丝带指向：顶层阳台推拉门锁（切 1 萌萌按 F 拉开回家！）'
  }else{
    tip='家门已敞开！可以自由滑翔收集剩余纽扣，或前往第六章大团圆！'
  }
  if(target)guide.ping(from,target)
  sound.blip(560)
  if(tip)say('🎀 '+tip,2.8)
}
$('placeCard').style.cursor='pointer'
$('placeCard').title='点击或按 Q 放出红丝带寻路微光！'
$('placeCard').onclick=pingObjective

// ===== Mengmeng Exclusive White Hoodie Strings (F) =====
function findBestHook(){
  if(activeIdx!==0||snailRide)return null
  const p=heroes[0].pos
  let best=null,bestD=999
  for(const h of world.hooks){
    if(!h.active)continue
    const d=p.distanceTo(h.pos)
    if(d<=h.radius&&d<bestD){best=h;bestD=d}
  }
  return best
}

function fireHoodieStrings(){
  if(phase!=='play'||pausedByUI||snailRide||grapple)return
  if(activeIdx!==0){
    say('白帽绳是萌萌的专属能力！按 1 切到萌萌再按 F 吧！',2.4)
    return
  }
  const h=findBestHook()
  if(!h){
    sound.ribbon()
    say('附近没有可勾住的发光挂钩，靠近金色圆环再按 F 试试~',2.1)
    return
  }
  sound.ribbon()
  const m=heroes[0]
  m.ballMode=false
  m.rotY=Math.atan2(h.pos.x-m.pos.x,h.pos.z-m.pos.z)
  let dest=m.pos.clone()
  if(h.id==='west-swing')dest=V(-13.8,6.5,-11.2)
  grapple={hook:h,start:time,dur:h.kind==='swing'?.62:.55,origin:m.pos.clone(),dest}
}

function updateGrapple(){
  if(!grapple)return false
  const m=heroes[0]
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  cords[0].join(m.pos.clone().add(V(-.18,1.05,0)),grapple.hook.pos)
  cords[1].join(m.pos.clone().add(V(.18,1.05,0)),grapple.hook.pos)

  if(grapple.hook.kind==='swing'){
    m.pos.lerpVectors(grapple.origin,grapple.dest,smoothstep(t,0,1))
    m.pos.y+=sin(t*PI)*2.4
    m.vel.set(0,0,0)
  }

  if(t>=1){
    const hookId=grapple.hook.id
    grapple=null
    cords.forEach(c=>c.visible=false)
    if(hookId==='water-hook'&&!st.watered){
      st.watered=true
      persist()
      sound.waterSprout()
      burst3D(V(-9.2,2.4,14.8),28,7)
      burst3D(V(-4.2,3.2,12.2),24,5)
      story.watchReveal(V(-4.5,6.2,19.5),V(-6.2,2.8,13.2),1.65)
      story.celebrate('晨露巨藤破土生长 · 结出露珠莓！','跳上翠绿藤叶摘取发光【清晨露珠莓】喂给慢吞吞蜗牛吧！','🍓')
      updateHud()
    }else if(hookId==='door-latch'){
      triggerDawnFinale()
    }else{
      sound.discover()
      burst3D(m.pos.clone().add(V(0,.8,0)),12,4)
    }
  }
  return true
}

// ===== Snail Express Creek Ferry =====
function startSnailRide(){
  if(snailRide)return
  if(!st.watered){
    sound.blip(260)
    say('蜗牛还在打盹呢……先按 1 切萌萌用白帽绳（F）拉倾左侧绿色洒水壶浇出巨藤吧！',3.4)
    return
  }
  if(!st.berryPicked){
    sound.blip(300)
    say('小蜗牛嗅了嗅鼻子：好香呀！帮我从左边刚长出的绿藤叶子上摘那颗发光【清晨露珠莓】，我就载你们过溪！',3.6)
    return
  }
  const goingNorth=(snailSide==='south')
  snailRide={
    fromZ:snailZ,
    toZ:goingNorth?SNAIL_NORTH:SNAIL_SOUTH,
    t:0,
    dur:3.4
  }
  heroes.forEach(h=>{h.ballMode=false;h.gliding=false;h.vel.set(0,0,0)})
  sound.snailRide()
  say(goingNorth?'慢吞吞蜗牛快递出发！稳稳渡过露珠溪~':'蜗牛快递掉头送你们回陶土花盆谷~',2.8)
}

function stepSnail(dt){
  if(!snailRide)return
  snailRide.t=min(1,snailRide.t+dt/snailRide.dur)
  const k=smoothstep(snailRide.t,0,1)
  snailZ=snailRide.fromZ+(snailRide.toZ-snailRide.fromZ)*k
  const dirNorth=snailRide.toZ<snailRide.fromZ
  world.snail.root.position.set(-1.0,.1+sin(time*8)*.04,snailZ)
  world.snail.root.rotation.y=dirNorth?PI:0

  // Seat BOTH Mengmeng and Bubu adorably side-by-side on the Snail's mossy shell!
  heroes[0].pos.set(-1.35,2.92,snailZ-.25)
  heroes[1].pos.set(-.65,2.92,snailZ-.25)
  heroes.forEach((h,i)=>{
    h.rotY=dirNorth?PI:0
    h.actor.root.visible=true
    h.actor.root.position.copy(h.pos)
    h.actor.root.rotation.set(0,h.rotY,0)
    h.actor.animate(time,dt,false,false,false,i===1?'cheer':'wave')
    h.shade.position.set(h.pos.x,2.85,h.pos.z)
  })
  mengBall.visible=false
  activeRing.visible=false

  if(snailRide.t>=1){
    snailSide=dirNorth?'north':'south'
    snailRide=null
    const landZ=dirNorth?1.8:12.6
    const landY=dirNorth?.75:.1
    heroes[0].pos.set(.6,landY,landZ)
    heroes[1].pos.set(-2.2,landY,landZ)
    if(dirNorth&&!st.crossedCreek){
      st.crossedCreek=true
      persist()
      sound.discover()
      burst3D(V(-1.0,2.0,2.0),24,6)
      story.sayDialogue([
        {who:'bubu',place:'阳台微型森林 · 阳光花坛',text:'哇，站在阳光花坛上已经能看见家里的玻璃阳台门了！旁边还有两道暖风柱，让我试试展开蒲公英滑翔伞吧！'},
        {who:'meng',place:'阳台微型森林 · 阳光花坛',text:'小心天上的乌云——北京清晨常常会突然下阵雨！下雨时记得躲进大蘑菇伞下面，一起点亮三盏暖铜灯吧！'}
      ])
    }
    updateHud()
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

// ===== Dynamic Weather Tick =====
function stepWeather(dt){
  if(!st.crossedCreek||st.completed){
    st.raining=false
    return
  }
  weatherTime=(weatherTime+dt)%31.5
  const nowPhase=weatherTime>=21.5?'rain':weatherTime>=18.0?'warn':'clear'
  if(nowPhase!==lastWeatherPhase){
    lastWeatherPhase=nowPhase
    if(nowPhase==='warn'){
      sound.thunderRumble()
      say('🌩️ 远处闷雷响起！清晨阵雨即将落下，准备躲进大蘑菇伞下吧！',3.2)
    }else if(nowPhase==='rain'){
      sound.rainSplash()
    }else{
      say('🌤️ 阵雨停啦！清晨微风吹起，趁天晴快往上攀登吧！',2.6)
    }
  }
  st.raining=(nowPhase==='rain')
}

// ===== Context-Sensitive Interactions (E) =====
function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||pausedByUI||snailRide||grapple)return
  const offer=(label,fn)=>{$('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn}

  const h=activeHero()
  const p=h.pos
  const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r

  // 1) Ride Giant Garden Snail across Mossy Creek!
  if(abs(p.y-(snailSide==='south'?0:.72))<1.8&&near(-1.0,snailZ,3.4)){
    return offer(snailSide==='south'?'骑上慢吞吞蜗牛壳 → 渡过露珠溪！':'骑上慢吞吞蜗牛壳 → 返回花盆谷',startSnailRide)
  }

  // 2) Light the 3 Warm Copper Balcony Lanterns!
  for(const ln of world.lanterns){
    if(!ln.lit&&p.distanceTo(ln.pos)<3.0){
      return offer('点亮温暖铜灯（'+(st.lanternsLit.length+1)+'/3）',()=>{
        ln.lit=true
        if(!st.lanternsLit.includes(ln.id))st.lanternsLit.push(ln.id)
        persist()
        sound.lanternLight(st.lanternsLit.length-1)
        burst3D(ln.pos.clone().add(V(0,2.5,0)),28,7)
        if(st.lanternsLit.length>=3){
          story.watchReveal(V(0,15.5,-10.5),V(0,13.6,-22.2),1.75)
          story.celebrate('三盏阳台暖铜灯全部点亮！','家门推拉门上方挂钩亮起金光！按 1 切萌萌按 F 拉开门锁回家！','🏮')
        }else{
          story.celebrate('阳台暖铜灯已点亮！（'+st.lanternsLit.length+'/3）','暖灯光芒也能烘干淋湿的毛绒哦！去点亮下一盏吧！','🏮')
        }
        updateHud()
      })
    }
  }

  // 3) Drop Vine Ramp from East Trellis (so Mengmeng can walk straight up!)
  if(!st.vineRampDropped&&p.y>6.8&&near(10.6,-12.6,3.4)){
    return offer('放下绿藤阶梯 · 让萌萌也能轻松走上东花架！',()=>{
      st.vineRampDropped=true
      world.unlockVineRamp()
      persist()
      sound.waterSprout()
      burst3D(V(9.2,6.5,-11.5),22,6)
      story.watchReveal(V(2.5,8.5,-1.5),V(9.2,4.5,-8.0),1.65)
      story.celebrate('绿藤阶梯哗啦展开！','阳光花坛直通东侧风铃花架的捷径打开啦！','🌿')
      updateHud()
    })
  }

  // 4) Ring Hanging Beijing Copper Wind Chimes (East Trellis)!
  if(p.y>6.8&&near(14.2,-17.5,3.5)){
    return offer('轻轻拨动阳台铜风铃（听听家的声音~）',()=>{
      world.windChimes.swing=1.4
      sound.windChime()
      burst3D(V(14.2,11.2,-17.5),14,4)
      say('叮铃铃——风铃清脆的声音飘进屋里啦！布布说这是它最想念的北京清晨声音~',3.4)
    })
  }

  // 5) Launch Boost off Giant Dandelion Stem atop East Pot (14.5, 3.45, 2.5)!
  if(p.y>2.6&&near(14.5,2.5,2.8)){
    return offer(activeIdx===1?'布布抓起大蒲公英乘风起飞！！':'（切 2 布布可以抓起蒲公英滑翔过风谷！）',()=>{
      if(activeIdx!==1){
        say('布布的红丝带和蒲公英最合拍！按 2 切到布布，跳起长按空格就能滑翔飞越东侧风谷！',3.2)
        return
      }
      h.vel.y=15.0
      h.ground=false
      h.gliding=true
      sound.glideWhoosh()
      burst3D(V(14.5,5.5,2.5),18,5)
      say('长按空格保持蒲公英滑翔！往右前方青色上升气流柱飞过去就能升上高空！',3.2)
    })
  }

  // 6) Polaroid #1 at East Balcony Corner (19.2, 1.45, 15.5)
  if(!st.photoPot&&near(19.2,15.5,2.6)){
    return offer('拾起阳台东南角的珍藏拍立得',()=>{
      st.photoPot=true;persist();sound.discover()
      burst3D(V(19.2,1.5,15.5),22,6)
      story.celebrate('珍藏拍立得已收入手账！','悉尼夜车出发时的真实照片已贴进《布布回家手账》','📷')
    })
  }

  // 7) Polaroid #2 at Top Home Balcony Right Flowerbox (7.8, 11.55, -21.5)
  if(!st.photoTrellis&&p.y>9.8&&near(7.8,-21.5,2.6)){
    return offer('拾起家门花槽里的珍藏拍立得',()=>{
      st.photoTrellis=true;persist();sound.discover()
      burst3D(V(7.8,11.5,-21.5),22,6)
      story.celebrate('珍藏重逢合影已收入手账！','温暖的北京家重逢照已收入《布布回家手账》','📷')
    })
  }
}

// ===== Chapter 5 Dawn Rainbow Finale =====
function triggerDawnFinale(){
  if(st.completed)return
  st.completed=true
  st.raining=false
  persist()

  phase='ending'
  endingTime=0
  endingShotTaken=false
  $('hud').hidden=true
  $('reticle').hidden=true
  $('use').hidden=true
  dandyChute.visible=false

  // Place Mengmeng & Bubu side-by-side outside the warmly glowing open Balcony Door!
  heroes[0].pos.set(-1.35,10.68,-18.8);heroes[0].rotY=PI+.18;heroes[0].ballMode=false
  heroes[1].pos.set(1.35,10.68,-18.8);heroes[1].rotY=PI-.18;heroes[1].gliding=false
  heroes.forEach(h=>{
    h.actor.root.visible=true
    h.actor.root.position.copy(h.pos)
    h.actor.root.rotation.set(0,h.rotY,0)
    h.shade.position.set(h.pos.x,10.7,h.pos.z)
  })
  mengBall.visible=false
  activeRing.visible=false

  sound.dawnFinale()
  sound.windChime()
  burst3D(V(0,13.0,-21.2),40,8.5)

  story.sayDialogue([
    {who:'meng',place:'北京清晨 5:00 · 阳台推拉门前',text:'咔哒——门锁拉开啦！雨也停了，你看天边升起了清晨彩虹和金色牵牛花拱门！'},
    {who:'bubu',place:'北京清晨 5:00 · 阳台推拉门前',text:'门缝里飘出了家里熟悉的暖光和淡淡洗衣液香味……从悉尼的车后座出发到现在，我真的站在家门口了！'},
    {who:'meng',place:'北京清晨 5:00 · 阳台推拉门前',text:'墙上的时钟刚指向凌晨五点！离爸爸妈妈六点醒来还有最后一小时——我们快推开家门，和熊哥哥、小兔跳跳一起迎接最后的大团圆吧！'}
  ],showEndingCard)
}

function showEndingCard(){
  const body=
    '萌萌与布布第一次在 3D 世界里并肩合作——浇水唤醒蜗牛快递渡溪、展开蒲公英滑翔伞飞越风谷、在清晨阵雨中互相躲进蘑菇伞并点亮三盏暖铜灯，终于在凌晨 5:00 拉开了家里温暖的阳台推拉门！\n\n'+
    '🎀 红丝带纽扣收集：'+st.buttons.length+' / 6\n'+
    '📷 珍藏拍立得回忆：'+((st.photoPot?1:0)+(st.photoTrellis?1:0))+' / 2\n'+
    '🗺️ 回家航线：第 5 / 6 站完成（悉尼夜车 ✓ → 灯塔海路 ✓ → 绘本跨洋 ✓ → 北京机场 ✓ → 北京阳台 ✓ → 最终章：凌晨五点大团圆！）'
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
  addB(isStoryStarted('reunion')?'前往最终章 · 凌晨五点推开家门大团圆 🌅':'✨ 踏入未知的最终章 →',()=>location.href='./reunion.html',true)
  addB('继续在清晨阳台自由探索 / 滑翔收集',()=>{
    phase='play';$('hud').hidden=false;activeRing.visible=true;updateHud()
  })
  addB('打开 📖 布布回家手账',()=>{
    phase='play';$('hud').hidden=false;activeRing.visible=true;updateHud();$('journalBtn').click()
  })
  addB('回萌萌的家',()=>location.href='./index.html')
  $('endModal').showModal()
}

// ===== Duo Physics (Active Bear + Cute AI Companion + Bubu Dandelion Gliding + Rain Wetness!) =====
function stepHero(h,isActive,dt){
  const p=h.pos
  const ballOn=(h.id===0&&h.ballMode)
  const hHeight=ballOn?.92:h.height
  const rad=ballOn?.44:h.radius

  // 1) Wetness / Shelter & Cute Fur Shake
  const sheltered=isSheltered(p)
  if(st.raining&&!st.completed&&!sheltered){
    h.wetness=min(1,h.wetness+dt*.32)
  }else if(h.wetness>0){
    const wasWet=h.wetness>.55
    h.wetness=max(0,h.wetness-dt*(sheltered?1.1:.55))
    if(wasWet&&h.wetness<=.05){
      h.shakeTimer=.6
      if(isActive){
        sound.bloom()
        burst3D(p.clone().add(V(0,1.0,0)),12,3.5)
      }
    }
  }
  h.shakeTimer=max(0,h.shakeTimer-dt)
  const soaked=(h.wetness>.75)

  // 2) Horizontal movement (Player input OR Friendly Companion Follow AI!)
  let moveX=0,moveZ=0
  if(isActive&&phase==='play'&&!pausedByUI&&!snailRide&&!grapple){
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
  }else if(!isActive&&followMode&&phase==='play'&&!pausedByUI&&!snailRide){
    const leader=activeHero()
    const dx=leader.pos.x-p.x,dz=leader.pos.z-p.z,dy=leader.pos.y-p.y
    const dist=hypot(dx,dz)
    // Gentle safety warp only if leader climbed far ahead & grounded (so partner never gets lost!)
    if(dist>15.5&&leader.ground&&abs(dy)>2.2){
      p.set(leader.pos.x+(h.id===0?1.3:-1.3),leader.pos.y+.15,leader.pos.z+.6)
      h.vel.set(0,0,0)
      burst3D(p.clone().add(V(0,.8,0)),8,2.5)
    }else if(dist>2.5&&abs(dy)<2.6){
      // Avoid walking into the creek automatically
      const nextZ=p.z+(dz/dist)*1.2
      if(!(nextZ>4.4&&nextZ<11.6&&p.y<1.0)){
        moveX=(dx/dist)*.85
        moveZ=(dz/dist)*.85
        const targetRot=Math.atan2(moveX,moveZ)
        let diff=targetRot-h.rotY
        while(diff>PI)diff-=PI*2
        while(diff<-PI)diff+=PI*2
        h.rotY+=diff*min(1,dt*10)
      }
    }
  }

  const moveSpd=(ballOn?h.speed*1.22:h.gliding?h.speed*1.12:h.speed)*(soaked?.66:1)
  h.vel.x=damp(h.vel.x,moveX*moveSpd,h.ground?13:h.gliding?4.8:4.2,dt)
  h.vel.z=damp(h.vel.z,moveZ*moveSpd,h.ground?13:h.gliding?4.8:4.2,dt)

  // 3) Jump & Bubu's Signature Dandelion Parachute Gliding + Updraft Lift!
  if(h.ground){h.coyote=.14;h.gliding=false}else{h.coyote=max(0,h.coyote-dt)}
  h.jumpBuf=max(0,h.jumpBuf-dt)
  if(isActive&&h.jumpBuf>0&&h.coyote>0){
    h.vel.y=h.jump*(ballOn?.9:1)*(soaked?.78:1)
    h.ground=false;h.coyote=0;h.jumpBuf=0
    sound.jump(h.id===1)
    juice.jump(h.actor.root,p)
  }

  // Bubu holds Space in mid-air to open silky Dandelion Parachute!
  const holdGlide=(isActive&&h.id===1&&!h.ground&&keys.has('Space')&&h.vel.y<3.5)
  if(holdGlide&&!h.gliding){
    h.gliding=true
    sound.glideWhoosh()
  }else if(!keys.has('Space')||h.ground){
    h.gliding=false
  }

  // Check Rising Golden Dawn-Breeze Updraft Columns while gliding!
  let inUpdraft=false
  if(h.gliding){
    for(const u of world.updrafts){
      if(hypot(p.x-u.x,p.z-u.z)<u.r&&p.y>=u.minY-.8&&p.y<=u.maxY){
        inUpdraft=true
        h.vel.y=damp(h.vel.y,6.8,5.5,dt)
      }
    }
    if(!inUpdraft){
      h.vel.y=max(-2.6,h.vel.y-9.5*dt)
    }
  }else{
    h.vel.y=max(-32,h.vel.y-34*dt)
  }

  // 4) Horizontal Collisions with smooth step-up for vine ramps & leaves
  let nx=clamp(p.x+h.vel.x*dt,-24.6,24.6)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.15){
      if(nx+rad>b.min.x&&nx-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=1.18&&(b.tag==='vineRamp'||b.tag==='vineStep'||b.tag==='vineLeaf'||stepH<=.55)){
          p.y=b.max.y
        }else{
          if((b.tag==='potTunnel'||b.tag==='bambooPipe')&&isActive&&time>noticeUntil-1.2){
            say('这个管道太矮啦！按 1 切萌萌再按 Shift 缩成毛绒球滚进去！',2.8)
          }
          nx=p.x;h.vel.x=0
        }
      }
    }
  }
  p.x=nx

  let nz=clamp(p.z+h.vel.z*dt,-23.2,22.6)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.15){
      if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&nz+rad>b.min.z&&nz-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=1.18&&(b.tag==='vineRamp'||b.tag==='vineStep'||b.tag==='vineLeaf'||stepH<=.55)){
          p.y=b.max.y
        }else{
          if((b.tag==='potTunnel'||b.tag==='bambooPipe')&&isActive&&time>noticeUntil-1.2){
            say('这个管道太矮啦！按 1 切萌萌再按 Shift 缩成毛绒球滚进去！',2.8)
          }
          nz=p.z;h.vel.z=0
        }
      }
    }
  }
  p.z=nz

  // 5) Vertical Floor, Ceiling & Bouncy Mushrooms!
  let floorY=0,ceilY=99,hitMush=null
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
      if(b.max.y<=p.y+.52){
        if(b.max.y>floorY){
          floorY=b.max.y
          if(b.tag==='mushroom')hitMush=world.mushrooms.find(m=>hypot(m.pos.x-p.x,m.pos.z-p.z)<m.capR+.8)
        }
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
    p.y=floorY
    if(hitMush&&hitMush.bounce>0&&h.vel.y<-1.5){
      h.vel.y=hitMush.bounce*(soaked?.82:1)
      h.ground=false
      hitMush.capPivot.scale.set(1.24,.66,1.24)
      sound.mushroomBoing()
      burst3D(p.clone().add(V(0,.2,0)),12,4)
    }else{
      const impact=-h.vel.y
      const wasAir=!h.ground
      h.vel.y=0
      h.ground=true
      if(wasAir&&impact>5.0)juice.land(h.actor.root,p)
    }
  }else{
    h.ground=false
  }

  // Gentle Creek Splash Boundary (guides players cleanly to Snail Express instead of wading across!)
  if(p.z>4.4&&p.z<11.6&&p.y<.45){
    const backSouth=p.z>8.0
    p.z=backSouth?12.2:3.6
    p.y=backSouth?.2:.85
    h.vel.set(0,5.0,backSouth?4:-4)
    if(isActive){
      sound.rainSplash()
      burst3D(p.clone(),10,3.5)
      say(st.watered?'露珠溪太深啦！去溪边按 E 骑上慢吞吞蜗牛壳渡河吧！':'露珠溪水太凉啦！先用萌萌的白帽绳（F）拉洒水壶唤醒小蜗牛渡河！',3.0)
    }
  }

  // Pluck Golden Morning Dewberry off the sprouted vine leaves!
  if(isActive&&st.watered&&!st.berryPicked&&p.distanceTo(V(-4.2,3.25,12.2))<2.1){
    st.berryPicked=true
    persist()
    sound.discover()
    burst3D(V(-4.2,3.25,12.2),26,6)
    story.celebrate('摘到发光【清晨露珠莓】！','快去溪边把露珠莓喂给慢吞吞蜗牛，按 E 骑上蜗牛壳渡过露珠溪！','🍓')
    updateHud()
  }

  // Collect Red-Ribbon Buttons!
  if(isActive){
    for(const bt of world.buttons){
      if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<1.85){
        collectButton(bt)
      }
    }
  }

  // Visual Sync & Animations
  const spd=hypot(h.vel.x,h.vel.z)
  if(h.id===0){
    h.actor.root.visible=!ballOn
    mengBall.visible=ballOn
    if(ballOn){
      mengBall.position.set(p.x,p.y+.46,p.z)
      mengBall.rotation.y=h.rotY
      mengBall.rotation.x+=spd*dt*2.4
    }
  }else{
    dandyChute.visible=h.gliding
    if(h.gliding){
      dandyChute.position.set(p.x,p.y+2.15,p.z)
      dandyChute.rotation.set(sin(time*4)*.08,time*.9,cos(time*3.5)*.08)
    }
  }
  h.hugTimer=max(0,(h.hugTimer||0)-dt)
  h.actor.root.position.copy(p)
  const wiggle=h.shakeTimer>0?sin(time*42)*.24:0
  h.actor.root.rotation.set(0,h.rotY+wiggle,wiggle*.4)
  const act=h.gliding?'cheer':(h.hugTimer>0?'hug':h.shakeTimer>0?'wave':'')
  h.actor.animate(time,dt,spd>.25,!h.ground,false,act,{speed:spd,wind:st.raining?1.2:h.gliding?1.0:.25})
  h.shade.position.set(p.x,floorY+.03,p.z)
}

// ===== Camera =====
const camPos=V(0,7.5,28)
const camLook=V(0,3.0,12)

function updateCamera(dt){
  if(phase==='title'){
    camera.position.set(sin(time*.22)*10.5,10.5,25.5)
    camera.lookAt(0,5.4,-4.5)
    heroes[0].actor.animate(time,dt,false,false,false,'wave')
    heroes[1].actor.animate(time,dt,false,false,false,'cheer')
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    heroes[0].actor.animate(time,dt,false,sin(time*7)>.5,false,'wave')
    heroes[1].actor.animate(time,dt,false,sin(time*7+1)>.4,false,'cheer')

    const ang=sin(endingTime*.35)*.28
    const desired=V(sin(ang)*5.8,13.6,-11.2)
    const look=V(0,12.4,-20.5)
    camPos.lerp(desired,1-Math.exp(-3.2*dt))
    camLook.lerp(look,1-Math.exp(-3.8*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(world.scene,camera)
      rememberMoment('garden-dawn','北京清晨 5:00 · 阳台微型森林与家门彩虹',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  if(snailRide){
    const desired=V(6.5,5.2,snailZ+6.5)
    const look=V(-1.0,2.5,snailZ)
    camPos.lerp(desired,1-Math.exp(-5*dt))
    camLook.lerp(look,1-Math.exp(-6*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    return
  }

  const h=activeHero()
  const dist=h.gliding?12.2:10.8
  const focus=h.pos.clone().add(V(0,2.45,0))
  const dir=V(sin(camYaw)*cos(camPitch),sin(camPitch),cos(camYaw)*cos(camPitch)).normalize()
  const desired=focus.clone().addScaledVector(dir,dist)
  desired.x=clamp(desired.x,-24.6,24.6)
  desired.z=clamp(desired.z,-22.8,24.8)
  desired.y=clamp(desired.y,1.4,24.5)
  camPos.lerp(desired,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos)
  camera.lookAt(camLook)
}

function updateReticle(){
  const el=$('reticle')
  const h=findBestHook()
  if(!h||phase!=='play'||pausedByUI||snailRide){el.hidden=true;return}
  const proj=h.pos.clone().project(camera)
  if(proj.z>1){el.hidden=true;return}
  el.hidden=false
  el.style.left=clamp((proj.x*.5+.5)*innerWidth,75,innerWidth-75)+'px'
  el.style.top=clamp((-proj.y*.5+.5)*innerHeight,75,innerHeight-90)+'px'
  $('reticleLabel').textContent='F · '+h.label
}

// ===== Input Handling =====
function toggleBall(){
  if(phase!=='play'||pausedByUI||snailRide)return
  if(activeIdx!==0){
    say('只有萌萌能缩成毛绒球钻进窄管子！按 1 切萌萌再按 Shift 吧！',2.5)
    return
  }
  const m=heroes[0]
  if(m.ballMode){
    const inPot=(abs(m.pos.x+20.5)<2.4&&abs(m.pos.z-14.0)<2.0&&m.pos.y<1.2)
    const inBam=(abs(m.pos.x+17.6)<1.9&&abs(m.pos.z+15.5)<2.4&&m.pos.y>6.0&&m.pos.y<7.6)
    if(inPot||inBam){
      say('管子里太矮啦，滚出去再站起来吧！',2.0)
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
  if(code==='Tab'){switchHero(1-activeIdx);return}
  if(code==='KeyR'){toggleFollow();return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='KeyQ'){pingObjective();return}
  if(code==='KeyH'&&!snailRide){
    const cur=activeHero(),other=heroes[1-activeIdx]
    cur.hugTimer=1.8
    burst3D(cur.pos.clone().add(V(0,1.5,0)),18,4.8)
    sound.discover()
    if(cur.pos.distanceTo(other.pos)<4.2){
      other.hugTimer=1.8
      cur.rotY=Math.atan2(other.pos.x-cur.pos.x,other.pos.z-cur.pos.z)
      other.rotY=cur.rotY+PI
      say(activeIdx===0?'萌萌紧紧抱住布布：你的红丝带还香香的，马上就到家啦 ♥':'布布开心地蹭了蹭萌萌：这是我们第一次并肩冒险，好幸福 ♥',3.0)
    }else{
      say(cur.name+'挥着小爪子呼喊伙伴：喂——快跟上呀，家就在上面！✨',2.5)
    }
    return
  }
  if(code==='ShiftLeft'||code==='ShiftRight'){toggleBall();return}
  if(code==='Space'&&!snailRide){activeHero().jumpBuf=.16}
}

addEventListener('keydown',e=>{
  if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  if(!keys.has(e.code)){keys.add(e.code);handleKey(e.code)}
})
addEventListener('keyup',e=>keys.delete(e.code))

// Camera orbit drag
let dragging=false,lastX=0,lastY=0
canvas.onpointerdown=e=>{
  if(phase!=='play'||pausedByUI||snailRide)return
  dragging=true;lastX=e.clientX;lastY=e.clientY
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(!dragging)return
  camYaw-=(e.clientX-lastX)*.006
  camPitch=clamp(camPitch+(e.clientY-lastY)*.005,.08,1.05)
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
  keys.add('Space')
  if(!snailRide)activeHero().jumpBuf=.16
}
$('jumpBtn').onpointerup=()=>{keys.delete('Space')}
$('fBtn').onclick=()=>{sound.unlock();fireHoodieStrings()}
$('shiftBtn').onclick=()=>{sound.unlock();toggleBall()}
$('use').onclick=()=>{sound.unlock();actionFn?.()}

// ===== Start Chapter 5 =====
$('start').onclick=()=>{
  sound.unlock()
  sound.windChime()
  st.started=true
  persist()
  mysteryIntro.reveal(true)
  $('intro').hidden=true
  $('hud').hidden=false
  phase='play'
  refreshDuoBar()
  updateHud()
  if(!st.watered&&!st.completed){
    story.sayDialogue([
      {who:'bubu',place:'北京清晨 4:30 · 家楼下阳台微型森林',text:'叮铃铃……是家里阳台的铜风铃！熊哥哥和小兔跳跳已经绕去楼道门缝放风了，我们俩只要翻过这片阳台微型森林就能进家！'},
      {who:'meng',place:'北京清晨 4:30 · 陶土花盆谷',text:'这是我们第一次在 3D 世界里并肩冒险呢！前面露珠溪挡住了路，我先用白帽绳（F）拉倾绿色洒水壶浇出巨藤、摘颗露珠莓喂给慢吞吞蜗牛载我们过河吧！'},
      {who:'bubu',place:'北京清晨 4:30 · 陶土花盆谷',text:'好耶！按 1/2 切换我们俩，靠近时按 H 还能随时抱抱打气！过了溪看到蒲公英和风柱，切到我长按空格滑翔哦！'}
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
    bgm.setMood(st.completed?'dawn':st.raining?'rain':'clear')
  }
  guide.update(dt)
  juice.step(heroes.map(h=>h.actor.root),dt)
  if(time>noticeUntil)$('line').hidden=true

  stepWeather(dt)
  world.update(time,dt,st)

  if(phase==='play'){
    if(snailRide){
      stepSnail(dt)
    }else{
      const grappling=updateGrapple()
      heroes.forEach((h,i)=>{
        if(grappling&&i===0)return
        stepHero(h,i===activeIdx,dt)
      })
      const cur=activeHero()
      activeRing.visible=true
      activeRing.position.set(cur.pos.x,cur.pos.y+.05,cur.pos.z)
      activeRing.scale.setScalar(1+.06*sin(time*5))
    }
    checkInteractions()
    updateHud()
  }

  updateFx(dt)
  updateCamera(dt)
  updateReticle()
  renderer.render(world.scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
