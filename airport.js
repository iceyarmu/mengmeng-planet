import * as T from 'three'
import {ball,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBubu} from './bubu-actor.js'
import {buildAirportWorld,buildBunny} from './airport-world.js'
import {createAirportSound} from './airport-sound.js'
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

const camera=new T.PerspectiveCamera(56,1,.08,180)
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

// ===== 3D Beijing Capital Airport World =====
const world=buildAirportWorld()
upgradeScene(renderer,world.scene,{exposure:.94,envIntensity:.14})
const guide=createWayfinder(world.scene)
const juice=createJumpJuice(world.scene)

// ===== Persistent Chapter State =====
const SAVE_KEY='mengmeng.story.airport.v1'
function loadState(){
  try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch{return {}}
}
const saved=loadState()
const st={
  platePressed:false,
  boothPressed:!!saved.boothPressed,
  gateOpen:!!saved.gateOpen,
  radarPassed:Array.isArray(saved.radarPassed)?saved.radarPassed:[],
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
  realDocTitle:'北京国际机场 · 玩具行李塔 · 布布回家记',
  mysteryDocTitle:'？？？ · 未知篇章',
  mysterySmall:'未知篇章 · 04 / 06',
  mysteryHeading:'？？？？',
  mysterySigil:'✈️',
  mysteryLead:'凌晨的云层渐渐散开，远处传来清脆的广播提示音……直到你推开这扇门，它的名字才会浮现。',
  mysteryHint:'开始游玩后，本章真名将缓缓显现',
  mysteryStartText:'✨ 踏入未知的第 04 章',
  revealEyebrow:'布布回家记 · 第四章',
  revealTitle:'北京国际机场 · 玩具行李塔',
  revealSubtitle:'SYD 悉尼 → PEK 北京已落地',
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

// ===== 3 Playable Asymmetric Heroes + 3D Bubu waiting in Showcase! =====
const mengActor=travelActor(world.scene,0)
const bunnyActor=buildBunny(world.scene)
const broActor=travelActor(world.scene,1)
const bubuActor=buildBubu(world.scene)
bubuActor.root.position.set(0,9.48,-22.6)
bubuActor.root.rotation.y=0

// Mengmeng Plush Ball mesh (adorable fluffy bear ball with blue hoodie band + ears — fits cleanly under X-Ray Tunnel!)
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
  {id:0,name:'萌萌',tag:'meng',actor:mengActor,start:V(0,0,20.0),height:1.90,radius:.52,speed:8.4,jump:12.4,doubleJump:0,maxJumps:1},
  {id:1,name:'小兔子跳跳',tag:'bunny',actor:bunnyActor,start:V(-2.8,0,20.8),height:1.78,radius:.48,speed:9.1,jump:15.2,doubleJump:14.2,maxJumps:2},
  {id:2,name:'熊哥哥',tag:'bro',actor:broActor,start:V(2.8,0,20.8),height:2.05,radius:.56,speed:7.5,jump:11.6,doubleJump:0,maxJumps:1}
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
    shade
  }
  sp.actor.root.position.copy(h.pos)
  sp.actor.root.rotation.y=h.rotY
  return h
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
const lobbyCratePos=V(-14.5,0,14.0)
const bossCrateSpawnL=V(-6.5,9.34,-14.0)
const bossCrateSpawnR=V(6.5,9.34,-14.0)
const bossCratePos=bossCrateSpawnL.clone()
let thrownCrate=null // {pos, vel, kind:'boss'|'lobby', age}
let kneelTimer=0
let waveHitCd=0
let guardYaw=0

// ===== Free-Flying 3D Paper Airplane State =====
const PLANE_HOME=V(18.2,5.25,-3.5)
let inPlane=false
const planeState={
  pos:PLANE_HOME.clone(),
  yaw:PI*.72, // pointing inward NW over the airport hall
  pitch:0,
  bank:0,
  speed:13.5,
  trailTimer:0
}

// ===== Shared Gameplay State =====
let phase='title' // 'title' | 'play' | 'ending'
let time=0
let noticeUntil=0
let grapple=null // {hook, start, dur, origin, dest}
let actionFn=null
let camYaw=0
let camPitch=.20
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
  // Leave previous hero parked right where they stand!
  heroes[activeIdx].vel.x=0
  heroes[activeIdx].vel.z=0
  activeIdx=idx
  refreshSquadBar()
  if(!silent){
    sound.swap(idx)
    const h=activeHero()
    const roleTips=[
      '白帽绳荡钩（F）· 毛绒球钻安检暗道（Shift）',
      '超高二段跳（连按空格）· 钻粉色通风口 / 拔守卫发条',
      '压下重型踏板 · 搬运/投掷重行李箱（E）'
    ]
    story.flashSwitch('切换操控伙伴（其余伙伴留守原地）',h.name+' · '+roleTips[idx])
  }
  updateHud()
}

function isInGlassBooth(pos){
  return pos.x<-11.5&&pos.x>-18.2&&pos.z<4.4&&pos.z>-3.2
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
    if(!st.gateOpen&&i===2&&hypot(h.pos.x+8.2,h.pos.z-8.2)<2.2){
      keptOnPlate=true
      return // Keep Bear Brother holding the heavy plate until Customs Gate opens!
    }
    if(!st.gateOpen&&isInGlassBooth(h.pos))return // Don't pull Bunny out of locked booth accidentally
    const side=i===0?-1.8:i===1?1.8:0
    const back=i===2?1.8:.9
    h.pos.set(
      clamp(cur.pos.x+side,-25,25),
      cur.pos.y+.1,
      clamp(cur.pos.z+back,-24,25)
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
  if(!st.gateOpen){
    if(!st.platePressed&&!st.boothPressed){
      return {
        zone:'✈️ 第一区 · 到达大厅与海关联动闸门',
        place:'三英雄分工开启海关闸门（1/3）',
        goal:'按 3 切熊哥哥站上左侧金色重型踏板（或搬重箱压上去），打开粉色高空通风口！',
        nudge:'左侧金色重型踏板有一条发光电缆连着高空的粉色兔耳通风口，萌萌和小兔太轻压不动哦。',
        full:'按 3 切熊哥哥走到 (-8, 8) 金色大踏板上站着别动（或把旁边木箱抱上去压住）→ 电缆变绿、高空粉色通风口滑开 → 按 2 切小兔子跳跳二段跳上粉色高台按 E 钻进玻璃控制室！'
      }
    }
    if(!st.boothPressed){
      return {
        zone:'✈️ 第一区 · 到达大厅与玻璃控制室',
        place:'三英雄分工开启海关闸门（2/3）',
        goal:'粉色通风口已打开！按 2 切小兔子跳跳，二段跳上左侧粉色高台按 E 钻进玻璃室按绿色开关！',
        nudge:'让熊哥哥继续踩着踏板别动，切到弹跳力最强的小兔子跳跳去左侧粉色高台。',
        full:'按 2 切小兔子跳跳 → 走到左侧粉色高台下连按两次空格二段跳上去 → 靠近粉色圆环按 E 钻进玻璃控制室 → 走到绿色大按钮前按 E 激活闸门上方挂钩！（室角落还藏着一张拍立得！）'
      }
    }
    return {
      zone:'✈️ 第一区 · 海关总闸门控制台',
      place:'三英雄分工开启海关闸门（3/3）',
      goal:'中央闸门上方挂钩已降下！按 1 切萌萌，靠近中央闸门按 F 用白帽绳荡上高台拉动总闸！',
      nudge:'小兔已经通电激活了闸门上方的金色发光挂钩，现在轮到拥有白帽绳的萌萌登场了！',
      full:'按 1 切萌萌 → 走到中央红色大闸门前抬头看到 F 发光挂钩 → 按 F 用白帽绳荡上高空控制台 → 按 E 拉下金色总闸打开海关大门和玻璃室！'
    }
  }
  if(!st.skybridgeOpen){
    const done=st.radarPassed.length
    return {
      zone:'✈️ 第二区 · 分拣大厅与纸飞机起飞台',
      place:'驾驶 3D 纸飞机点亮 4 个天空雷达环（'+done+'/4）',
      goal:'沿右侧楼梯登上东侧起飞台，按 E 坐上大纸飞机穿过空中 4 个青色雷达环展开通天扶梯！',
      nudge:'穿过海关大门后，右侧（东侧）有楼梯通往停着巨大红白纸飞机的起飞台；左侧 X 光暗道和高空横梁也藏着纽扣。',
      full:'走上东侧楼梯来到纸飞机起飞台按 E 起飞 → 用 A/D 转弯、空格爬升、Shift 俯冲穿过 4 个青色天空雷达环（大厅高空还有 1 颗彩蛋纽扣！）→ 全部穿过后中央通天扶梯自动展开！'
    }
  }
  if(!st.bossDefeated){
    if(st.guardState==='patrol'){
      return {
        zone:'✈️ 第三区 · 高空行李分拣塔顶',
        place:'接机终战 · 智胜发条行李守卫（已拔发条 '+st.guardHits+'/2）',
        goal:'按 3 切熊哥哥抱起塔顶黄色重行李箱（E）砸向守卫让它跪地，再切 2 小兔二段跳拔它背后发条！',
        nudge:'发条守卫护甲很硬，但背后露出一个巨大的旋转黄金发条！先让熊哥哥用重行李箱把它砸弯腰（跳过红光扫描波）。',
        full:'登上中央通天扶梯（按 R 可一键集合三位伙伴）→ 按 3 切熊哥哥走到黄色行李箱旁按 E 抱起，朝守卫再按 E 投掷砸晕它 → 守卫跪地后马上按 2 切小兔跳跳，二段跳到它身后按 E 拔动发条！（共两轮）'
      }
    }
    if(st.guardState==='kneel'){
      return {
        zone:'✈️ 第三区 · 守卫跪地破防中！',
        place:'趁现在！按 2 切小兔二段跳拔掉背后黄金发条！',
        goal:'守卫弯下腰啦（剩余 '+Math.ceil(kneelTimer)+' 秒）！按 2 切小兔跳跳，跳到守卫身后按 E 拔动黄金发条！',
        nudge:'发条守卫正单膝跪地，背后的黄金发条降到小兔跳跳二段跳能够到的高度了！',
        full:'马上按 2 切小兔子跳跳 → 冲到守卫背后连按空格二段跳 → 靠近发条按 E 拔动黄金发条！'
      }
    }
    return {
      zone:'✈️ 第三区 · 最后一步！',
      place:'发条掉啦！按 1 切萌萌用白帽绳把守卫扎成蝴蝶结！',
      goal:'守卫的发条松脱正在原地乱挥手！按 1 切萌萌，按 F 甩出白帽绳把守卫手臂扎成蝴蝶结救出布布！',
      nudge:'现在守卫头顶亮起了白帽绳 F 锁定图标，切到萌萌完成华丽收尾吧！',
      full:'按 1 切萌萌 → 面向正在转圈的发条守卫 → 按 F 甩出白帽绳扎成蝴蝶结，打开玻璃柜迎接布布！'
    }
  }
  return {
    zone:'✈️ 北京首都国际机场 T3 · 接机成功！',
    place:'终于在 3D 世界里拥抱布布啦！',
    goal:'可以继续用三位伙伴和纸飞机自由探索搜集全部 6 颗红丝带纽扣与 2 张拍立得！',
    nudge:'别忘了 X 光安检暗道（萌萌 Shift 缩球）、西侧高登机牌（小兔跳）、东侧免税柜（熊哥哥搬箱垫脚）和纸飞机高空纽扣！',
    full:'6 颗纽扣位置：① X 光暗道（萌萌缩球）② 西侧高台（小兔二段跳）③ 东侧免税柜（熊哥哥搬大厅木箱垫脚）④ 北西高横梁（萌萌 F 帽绳）⑤ 纸飞机高空 ⑥ 塔顶后方左角！'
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
    fh.innerHTML='✈️ <strong>纸飞机巡航中</strong> · 雷达环 <strong>'+st.radarPassed.length+' / 4</strong>　·　<kbd>A/D</kbd> 转弯　<kbd>空格</kbd> 拉升　<kbd>Shift</kbd> 俯冲　<kbd>W</kbd> 加速　<kbd>E</kbd> 返回起飞台'
  }else{
    fh.hidden=true
  }

  const bh=$('bossHud')
  const foot=document.querySelector('#hud footer')
  if(foot)foot.hidden=story.isTalking()
  const cur=activeHero()
  const onArena=!inPlane&&st.skybridgeOpen&&!st.bossDefeated&&cur.pos.y>8.2&&cur.pos.z<-10.2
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

// ===== Journal Button =====
$('journalBtn').onclick=()=>{
  const g=getCurrentGoal()
  const cps=[
    {label:'到达大厅入口',go:()=>{
      if(inPlane)exitPlane()
      const h=activeHero();h.pos.set(0,.2,20.0);h.vel.set(0,0,0)
    }}
  ]
  if(st.gateOpen){
    cps.push({label:'分拣大厅 / 纸飞机起飞台',go:()=>{
      if(inPlane)exitPlane()
      const h=activeHero();h.pos.set(17.5,4.8,-2.0);h.vel.set(0,0,0)
    }})
  }
  if(st.skybridgeOpen){
    cps.push({label:'高空行李分拣塔顶（带全队）',go:()=>{
      if(inPlane)exitPlane()
      heroes[0].pos.set(-1.8,9.5,-12.5)
      heroes[1].pos.set(0,9.5,-12.0)
      heroes[2].pos.set(1.8,9.5,-12.5)
      heroes.forEach(h=>h.vel.set(0,0,0))
    }})
  }
  story.openJournal({
    title:'北京国际机场 · 玩具行李塔',
    stageName:g.place,
    nudgeHint:g.nudge,
    fullHint:g.full,
    buttonsCount:st.buttons.length,
    buttonsTotal:6,
    hasSydneyPhoto:st.photoBooth,
    hasBeijingPhoto:st.photoTower,
    sydneyLockText:'藏在玻璃控制室角落的珍藏拍立得',
    beijingLockText:'藏在高空行李塔顶后方的珍藏合影',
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
  const from=inPlane?planeState.pos:activeHero().pos
  let target=null,tip=''
  if(!st.gateOpen){
    if(!st.platePressed&&!st.boothPressed){target=V(-8.2,.8,8.2);tip='红丝带指向：左侧金色重型踏板（按 3 切熊哥哥压住！）'}
    else if(!st.boothPressed){target=V(-14.8,4.8,6.2);tip='红丝带指向：高空粉色通风口（按 2 切小兔二段跳钻进玻璃室！）'}
    else{target=V(0,8.0,7.2);tip='红丝带指向：中央海关大闸门上方挂钩（按 1 切萌萌按 F 荡上总闸！）'}
  }else if(!st.skybridgeOpen){
    if(inPlane){
      const nextRing=world.radarRings.find(r=>!r.passed)
      if(nextRing){target=nextRing.pos;tip='红丝带指向：下一个青色天空雷达环！'}
    }else{
      target=V(18.2,5.5,-3.5);tip='红丝带指向：东侧纸飞机起飞台（按 E 起飞穿 4 个雷达环！）'
    }
  }else if(!st.bossDefeated){
    if(st.guardState==='patrol'){target=bossCratePos.clone().add(V(0,1.0,0));tip='红丝带指向：塔顶黄色重箱（按 3 切熊哥哥抱起砸守卫！）'}
    else if(st.guardState==='kneel'){target=V(0,11.6,-17.8);tip='红丝带指向：守卫背后的黄金发条（按 2 切小兔二段跳拔掉！）'}
    else{target=V(0,11.6,-17.2);tip='红丝带指向：发条守卫（按 1 切萌萌按 F 扎蝴蝶结救布布！）'}
  }else{
    tip='已成功接机布布！可以自由开纸飞机或探索隐藏红丝带纽扣~'
  }
  if(target)guide.ping(from,target)
  sound.blip(560)
  if(tip)say('🎀 '+tip,2.8)
}
$('placeCard').style.cursor='pointer'
$('placeCard').title='点击或按 Q 放出红丝带寻路微光！'
$('placeCard').onclick=pingObjective

// ===== Mengmeng Exclusive White Hoodie String Grapple =====
function findBestHook(){
  if(activeIdx!==0||inPlane)return null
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
  if(h.id==='customs-hook')dest=V(0,6.95,5.9)
  else if(h.id==='beam-hook')dest=V(-13.5,7.15,-9.5)
  else if(h.id==='guard-tie')dest=V(0,9.4,-13.6)
  grapple={hook:h,start:time,dur:h.id==='guard-tie'?.75:.58,origin:m.pos.clone(),dest}
}

function updateGrapple(){
  if(!grapple)return false
  const m=heroes[0]
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  cords[0].join(m.pos.clone().add(V(-.18,1.05,0)),grapple.hook.pos)
  cords[1].join(m.pos.clone().add(V(.18,1.05,0)),grapple.hook.pos)
  if(grapple.hook.id==='guard-tie'){
    // Orbiting celebratory wrap around Guard!
    const ang=t*PI*2
    world.guard.root.rotation.y+=.22
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      defeatGuardAndReunite()
    }
    return true
  }
  m.pos.lerpVectors(grapple.origin,grapple.dest,smoothstep(t,0,1))
  m.pos.y+=sin(t*PI)*2.4
  m.vel.set(0,0,0)
  if(t>=1){
    grapple=null
    cords.forEach(c=>c.visible=false)
    sound.discover()
    burst3D(m.pos.clone().add(V(0,.8,0)),12,4)
  }
  return true
}

// ===== Free-Flying 3D Paper Airplane =====
function enterPlane(){
  inPlane=true
  planeState.pos.copy(PLANE_HOME).add(V(0,.4,0))
  planeState.yaw=PI*.78
  planeState.pitch=.08
  planeState.bank=0
  planeState.speed=13.5
  const h=activeHero()
  h.ballMode=false
  h.vel.set(0,0,0)
  sound.gateOpen()
  burst3D(planeState.pos,18,5)
  say('起飞！穿越空中 4 个青色雷达环展开通天扶梯！按 E 随时安全返回起飞台！',3.4)
  updateHud()
}

function exitPlane(){
  inPlane=false
  world.plane.position.copy(PLANE_HOME)
  world.plane.rotation.set(0,0,0)
  const h=activeHero()
  h.pos.set(17.2,4.72,-1.6)
  h.vel.set(0,0,0)
  h.rotY=PI
  sound.jump('meng')
  updateHud()
}

function stepPlane(dt){
  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const steer=clamp(stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft'),-1,1)
  const throttle=clamp(-stickY+ax('KeyW','KeyS')+ax('ArrowUp','ArrowDown'),-1,1)
  const climb=Number(keys.has('Space'))-Number(keys.has('ShiftLeft')||keys.has('ShiftRight'))

  planeState.yaw-=steer*1.95*dt
  planeState.bank=damp(planeState.bank,steer*.58,7,dt)
  planeState.pitch=damp(planeState.pitch,climb*.42,6,dt)
  planeState.speed=damp(planeState.speed,13.5+throttle*4.2,5,dt)

  const fwdX=sin(planeState.yaw)
  const fwdZ=cos(planeState.yaw)
  planeState.pos.x=clamp(planeState.pos.x+fwdX*planeState.speed*dt,-24.2,24.2)
  planeState.pos.z=clamp(planeState.pos.z+fwdZ*planeState.speed*dt,-10.2,23.5)
  planeState.pos.y=clamp(planeState.pos.y+(climb*8.6+sin(time*2.2)*.35)*dt,3.6,18.8)

  // Soft auto-turn away from terminal walls so flying feels effortless!
  if(planeState.pos.x<-23.2&&fwdX<0)planeState.yaw-=.9*dt
  if(planeState.pos.x>23.2&&fwdX>0)planeState.yaw+=.9*dt
  if(planeState.pos.z<-9.5&&fwdZ<0)planeState.yaw+=1.2*dt
  if(planeState.pos.z>22.5&&fwdZ>0)planeState.yaw-=1.2*dt

  world.plane.position.copy(planeState.pos)
  world.plane.rotation.set(-planeState.pitch,planeState.yaw,-planeState.bank,'YXZ')

  // Seat active hero visibly atop the paper airplane!
  const h=activeHero()
  h.pos.copy(planeState.pos).add(V(0,.22,0))
  h.actor.root.position.copy(h.pos)
  h.actor.root.rotation.set(-planeState.pitch*.5,planeState.yaw,-planeState.bank*.5,'YXZ')
  h.actor.animate(time,dt,false,true,false,'wave')
  h.shade.position.set(h.pos.x,.05,h.pos.z)
  activeRing.visible=false

  // Sparkle contrail
  planeState.trailTimer+=dt
  if(planeState.trailTimer>.09){
    planeState.trailTimer=0
    burst3D(planeState.pos.clone().add(V(-fwdX*1.5,-.1,-fwdZ*1.5)),1,1.2)
  }

  // Check 4 Sky Radar Rings!
  for(const r of world.radarRings){
    if(!r.passed&&planeState.pos.distanceTo(r.pos)<3.9){
      r.passed=true
      if(!st.radarPassed.includes(r.id))st.radarPassed.push(r.id)
      sound.radarRing(st.radarPassed.length-1)
      burst3D(r.pos,24,7)
      if(st.radarPassed.length>=world.radarRings.length&&!st.skybridgeOpen){
        st.skybridgeOpen=true
        world.unlockSkybridge()
        persist()
        sound.discover()
        story.watchReveal(V(8.5,8.5,2.5),V(0,5.2,-6.5),1.7)
        story.celebrate('天空雷达全部点亮 · 通天扶梯已展开！','按 E 返回起飞台，带齐伙伴登上高空行李塔接布布吧！','✈️')
      }else{
        persist()
        story.celebrate('穿越天空雷达环！('+st.radarPassed.length+'/4)','继续飞穿剩下的青色雷达环！','📡')
      }
      updateHud()
    }
  }

  // Mid-air sky button #4!
  const skyBtn=world.buttons.find(b=>b.id===4)
  if(skyBtn&&!skyBtn.collected&&planeState.pos.distanceTo(V(skyBtn.x,skyBtn.y,skyBtn.z))<3.2){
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

// ===== Boss Logic (3-Stage True Co-op!) =====
function triggerBossIntro(){
  if(st.bossIntroSeen||st.bossDefeated)return
  st.bossIntroSeen=true
  persist()
  sound.airportChime()
  story.sayDialogue([
    {who:'bubu',place:'玻璃展示柜里',text:'萌萌！跳跳！熊哥哥！！你们真的来北京机场接我啦！！我跨越九千公里终于见到你们了！'},
    {who:'guard',place:'高空行李分拣塔',text:'哔哔——检测到无主毛绒行李！未经三段认证，禁止私自领走贵宾毛绒熊！'},
    {who:'bro',place:'行李分拣塔顶',text:'交给我们分工合作！我先抱起黄色重行李箱砸它膝盖让它弯腰，跳跳趁机二段跳拔掉它背后那把大黄金发条！'},
    {who:'meng',place:'行李分拣塔顶',text:'等发条掉了，最后就交给我的白帽绳给它扎一个大蝴蝶结！按 R 可以随时把大家叫上塔顶！'}
  ])
}

function stepBoss(dt){
  if(st.bossDefeated||phase!=='play'||pausedByUI)return
  const cur=activeHero()
  const gPos=world.guard.root.position

  // Trigger brief Boss intro once player climbs onto Tower Arena
  if(!st.bossIntroSeen&&st.skybridgeOpen&&cur.pos.y>8.8&&cur.pos.z<-10.8){
    triggerBossIntro()
  }

  // Hide wind-up key once popped off in Phase 3
  world.guard.keyPivot.visible=(st.guardState!=='tie'&&!st.bossDefeated)

  // Guard smoothly turns to face active hero while patrolling
  if(st.guardState==='patrol'&&cur.pos.y>8.0&&cur.pos.z<-10.0){
    const wantYaw=Math.atan2(cur.pos.x-gPos.x,cur.pos.z-gPos.z)
    let diff=wantYaw-guardYaw
    while(diff>PI)diff-=PI*2
    while(diff<-PI)diff+=PI*2
    guardYaw+=diff*min(1,dt*2.4)
    world.guard.root.rotation.y=guardYaw
  }else if(st.guardState==='tie'){
    world.guard.root.rotation.y+=dt*5.5
  }

  // Kneel countdown window (generous 15s for comfortable switching!)
  if(st.guardState==='kneel'){
    kneelTimer-=dt
    if(kneelTimer<=0){
      st.guardState='patrol'
      sound.boing()
      say('发条守卫站起来啦！再让熊哥哥（按 3）扔重箱砸弯它吧！',2.8)
      updateHud()
    }
  }

  // Security scanner expanding wave ring hit check
  waveHitCd=max(0,waveHitCd-dt)
  if(st.guardState==='patrol'&&world.waveR>1.6&&waveHitCd<=0&&cur.pos.y>8.5&&cur.pos.y<10.25&&cur.pos.z<-10.5){
    const d=hypot(cur.pos.x-gPos.x,cur.pos.z-gPos.z)
    if(abs(d-world.waveR)<.95){
      waveHitCd=1.2
      sound.boing()
      const ang=Math.atan2(cur.pos.z-gPos.z,cur.pos.x-gPos.x)
      cur.vel.x=cos(ang)*10
      cur.vel.z=sin(ang)*10
      cur.vel.y=6.5
      say('被安检扫描波弹开啦！按空格跳过去就能躲开！',2.2)
    }
  }

  // Thrown Boss Crate projectile physics!
  if(thrownCrate){
    thrownCrate.age+=dt
    thrownCrate.vel.y-=26*dt
    thrownCrate.pos.addScaledVector(thrownCrate.vel,dt)
    world.bossCrate.position.copy(thrownCrate.pos)
    world.bossCrate.rotation.x+=dt*6

    const hitDist=hypot(thrownCrate.pos.x-gPos.x,thrownCrate.pos.z-gPos.z)
    if(hitDist<2.7&&thrownCrate.pos.y>=9.0&&thrownCrate.pos.y<=14.2&&st.guardState==='patrol'){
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
    }else if(thrownCrate.pos.y<=9.34||thrownCrate.age>2.4){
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

  // Position all 4 plush heroes in a heartwarming Beijing Airport semicircle!
  bubuActor.root.position.set(0,9.36,-19.8)
  bubuActor.root.rotation.y=0
  heroes[0].pos.set(-1.7,9.36,-18.1);heroes[0].rotY=PI-.45;heroes[0].ballMode=false
  heroes[1].pos.set(0,9.36,-17.5);heroes[1].rotY=PI
  heroes[2].pos.set(1.8,9.36,-18.1);heroes[2].rotY=PI+.45
  world.guard.root.position.set(6.2,9.34,-19.8)
  world.guard.root.rotation.y=-.7

  heroes.forEach(h=>{
    h.actor.root.visible=true
    h.actor.root.position.copy(h.pos)
    h.actor.root.rotation.y=h.rotY
    h.shade.position.set(h.pos.x,9.38,h.pos.z)
  })
  mengBall.visible=false
  activeRing.visible=false

  sound.finaleChord()
  burst3D(V(0,11.2,-19.4),36,8)

  story.sayDialogue([
    {who:'guard',place:'发条行李守卫 · 绿灯核验通过',text:'哔哔——三段团队认证完美通过！白帽绳蝴蝶结非常漂亮！贵宾毛绒熊「布布」，欢迎回到北京！'},
    {who:'bubu',place:'北京首都国际机场 T3 · 塔顶',text:'萌萌！熊哥哥！小兔跳跳！我终于不是隔着收音机、灯塔或绘本看到你们了……我真的回到北京了！'},
    {who:'meng',place:'北京首都国际机场 T3 · 塔顶',text:'（紧紧抱住布布）你的红丝带蝴蝶结和心形耳牌都还在！这一路九千公里辛苦啦！'},
    {who:'bunny',place:'北京首都国际机场 T3 · 塔顶',text:'太好啦！现在已经凌晨四点多，我和熊哥哥先偷偷绕回小区楼道门缝帮大家放风（以防爸爸妈妈早起！）——'},
    {who:'bro',place:'北京首都国际机场 T3 · 塔顶',text:'身手最轻巧的萌萌带着布布从咱们家阳台的微型森林翻回卧室，我们在客厅门后等你们汇合，最后一段冲刺出发！'}
  ],showEndingCard)
}

function showEndingCard(){
  const body=
    '在萌萌、小兔子跳跳和熊哥哥的默契分工合作下，大家一起打开了海关联动闸门、飞穿了四个天空雷达环、合力制服了发条行李守卫，终于在北京国际机场与跨越 9,000 公里归来的布布实现了第一次 3D 重逢！\n\n'+
    '🎀 红丝带纽扣收集：'+st.buttons.length+' / 6\n'+
    '📷 珍藏拍立得回忆：'+((st.photoBooth?1:0)+(st.photoTower?1:0))+' / 2\n'+
    '🗺️ 回家航线：第 4 / 6 站完成（悉尼夜车 ✓ → 灯塔海路 ✓ → 绘本跨洋 ✓ → 北京机场重逢 ✓ → 下一站：北京清晨阳台）'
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
  addB('继续在机场自由探索 / 开纸飞机收集',()=>{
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
    return offer('安全降落回纸飞机起飞台',exitPlane)
  }

  const h=activeHero()
  const p=h.pos
  const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r

  // 1) Boss Phase 2 — Bunny Double-Jump Yank Wind-Up Key! (Highest priority when Guard is kneeling!)
  if(!st.bossDefeated&&st.guardState==='kneel'&&p.y>8.8&&near(0,-17.2,5.0)){
    if(activeIdx!==1){
      return offer('（需要小兔子跳跳来拔背后发条！）',()=>{
        say('发条在高处！快按 2 切小兔子跳跳，二段跳上来按 E 拔动黄金发条！',2.8)
      })
    }
    if(p.y<10.2){
      return offer('二段跳起拔动背后黄金发条！',()=>{
        h.vel.y=h.jump;h.ground=false;h.jumpsLeft=1;sound.jump('bunny')
        say('跳起来再按一次 E 就能一把拔松黄金发条啦！',2.0)
      })
    }
    return offer('一把拔动发条守卫的黄金发条！！',()=>{
      st.guardHits++
      sound.keyYank()
      burst3D(V(0,11.6,-18.0),28,7)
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

  // 2) Bear Brother Carrying Lobby Crate or Boss Crate -> Drop / Throw!
  if(activeIdx===2&&h.carrying==='lobby'){
    return offer('放下重行李箱（可压踏板或垫脚上免税柜）',()=>{
      h.carrying=null
      lobbyCratePos.set(
        clamp(p.x+sin(h.rotY)*1.55,-25,25),
        0,
        clamp(p.z+cos(h.rotY)*1.55,5.8,25)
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
      const flightT=clamp(dist/14.5,.42,.85)
      thrownCrate={
        pos:p.clone().add(V(0,2.2,0)),
        vel:V(toG.x*(dist/flightT),(.6+.5*26*flightT*flightT)/flightT,toG.z*(dist/flightT)),
        kind:'boss',
        age:0
      }
      sound.throwBox()
    })
  }

  // 3) Pick up Lobby Heavy Crate (Arrival Hall — Bear Brother exclusive!)
  if(!h.carrying&&p.y<1.2&&near(lobbyCratePos.x,lobbyCratePos.z,2.4)){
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

  // 4) Pick up Yellow Boss Crate on Tower Arena (Bear Brother exclusive!)
  if(!st.bossDefeated&&!thrownCrate&&!h.carrying&&p.y>8.8&&near(bossCratePos.x,bossCratePos.z,2.5)){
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

  // 5) Pink Bunny Ventilation Duct Entry (from Vent Ledge (-14.8, 3.88, 6.8)) & Exit (from Booth (-14.8, 0.55, 2.5))
  if(p.y>3.2&&near(-14.8,6.2,2.6)){
    return offer(st.platePressed?'小兔跳跳钻进粉色通风管道 → 玻璃控制室':'（粉色通风口铁门锁着！需熊哥哥踩踏板打开）',()=>{
      if(!st.platePressed){
        say('通风口铁门关着呢！按 3 切熊哥哥站到金色重型踏板上（或放重箱压住）再切回小兔！',3.2)
        return
      }
      if(activeIdx!==1){
        say('只有身手灵巧的小兔子跳跳钻得进粉色通风口！按 2 切小兔跳跳吧！',2.6)
        return
      }
      h.pos.set(-14.8,.62,2.0)
      h.vel.set(0,0,0)
      h.rotY=PI
      sound.jump('bunny')
      burst3D(h.pos.clone().add(V(0,.8,0)),14,4)
      say('钻进玻璃控制室啦！去按前面那个发光绿色按钮，激活萌萌的白帽绳挂钩吧！',3.2)
    })
  }
  if(isInGlassBooth(p)&&p.z>1.2&&near(-14.8,2.6,2.2)){
    return offer('从粉色通风管道钻回到达大厅',()=>{
      if(activeIdx!==1){say('只有小兔跳跳能钻通风管道哦！',2.2);return}
      h.pos.set(-14.8,3.95,6.9)
      h.vel.set(0,0,0)
      h.rotY=0
      sound.jump('bunny')
    })
  }

  // 6) Control Booth Green Button (-14.8, 0.75, -1.2)
  if(!st.boothPressed&&isInGlassBooth(p)&&near(-14.8,-1.2,2.4)){
    return offer('按下控制室绿色按钮 · 激活海关总闸挂钩！',()=>{
      st.boothPressed=true
      persist()
      sound.plateClick()
      burst3D(V(-14.8,1.2,-1.2),24,6)
      burst3D(V(0,8.2,7.2),24,6)
      story.celebrate('海关上方挂钩已通电降下！','按 1 切萌萌，靠近中央大闸门按 F 用白帽绳荡上总闸台！','🔗')
      updateHud()
    })
  }

  // 7) Customs Master Lever on High Deck (0, 6.88, 5.8)
  if(!st.gateOpen&&p.y>6.2&&near(0,5.6,2.6)){
    return offer('拉下海关总闸 · 开启 T3 航站楼分拣大厅！',()=>{
      st.gateOpen=true
      persist()
      sound.gateOpen()
      sound.airportChime()
      burst3D(V(0,7.5,5.2),26,6)
      story.watchReveal(V(0,6.5,14.5),V(0,4.5,4.5),1.65)
      story.celebrate('海关大闸门与玻璃控制室全面开启！','三位伙伴配合完美！接下来去右侧起飞台驾驶 3D 纸飞机吧！','🚪')
      updateHud()
    })
  }

  // 7B) Playful Airport Electronic Luggage Scale (8.5, 0, 17.5)!
  if(p.y<1.2&&near(8.5,17.5,2.2)){
    return offer('站上行李电子秤称称毛绒体重！',()=>{
      sound.plateClick()
      burst3D(V(8.5,1.2,17.5),14,4)
      const msgs=[
        '⚖️ 电子秤滴了一声：360g · 蓝卫衣毛绒萌萌（符合随身登机标准！）',
        '⚖️ 电子秤滴了一声：240g · 弹跳力超标的小兔子跳跳（小心被风吹跑！）',
        '⚖️ 电子秤滴了一声：680g · 沉稳大力士熊哥哥（重型踏板金牌认证！）'
      ]
      say(msgs[activeIdx],3.4)
    })
  }

  // 8) Free-Flying 3D Paper Airplane on East Launch Deck (18.2, 4.65, -3.5)
  if(p.y>4.0&&near(18.2,-3.5,3.8)){
    return offer(st.skybridgeOpen?'再坐上 3D 纸飞机翱翔大厅（可摘高空彩蛋纽扣！）':'坐上 3D 纸飞机起飞 · 点亮 4 个天空雷达环！',enterPlane)
  }

  // 9) Polaroid #1 in Glass Control Booth (-16.8, 1.4, -1.8)
  if(!st.photoBooth&&near(-16.8,-1.8,2.4)){
    return offer('拾起控制室里的珍藏拍立得',()=>{
      st.photoBooth=true;persist();sound.discover()
      burst3D(V(-16.8,1.4,-1.8),22,6)
      story.celebrate('收集到悉尼夜车珍藏拍立得！','布布出发那晚的真实照片已贴进《布布回家手账》','📷')
    })
  }

  // 10) Polaroid #2 behind Baggage Sorting Tower (9.2, 10.3, -22.8)
  if(!st.photoTower&&p.y>8.8&&near(9.2,-22.8,2.6)){
    return offer('拾起行李塔顶的珍藏拍立得',()=>{
      st.photoTower=true;persist();sound.discover()
      burst3D(V(9.2,10.3,-22.8),22,6)
      story.celebrate('收集到北京家重逢约定拍立得！','布布笑容满面的真实照片已收入《布布回家手账》','📷')
    })
  }
}

// ===== Physics & Per-Hero Stepping =====
function stepHero(h,isActive,dt){
  const p=h.pos
  const ballOn=(h.id===0&&h.ballMode)
  const hHeight=ballOn?.92:h.height
  const rad=ballOn?.44:h.radius

  // 1) Horizontal input (ONLY for active hero; idle heroes stay planted in place!)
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

  const moveSpd=(ballOn?h.speed*1.22:h.carrying?h.speed*.82:h.speed)
  h.vel.x=damp(h.vel.x,moveX*moveSpd,h.ground?13:4.5,dt)
  h.vel.z=damp(h.vel.z,moveZ*moveSpd,h.ground?13:4.5,dt)

  // Moving rubber conveyor belt push!
  let convX=0,convZ=0
  for(const c of world.conveyors){
    if(p.x>=c.minX&&p.x<=c.maxX&&p.z>=c.minZ&&p.z<=c.maxZ&&abs(p.y-c.y)<.25){
      convX+=c.vx;convZ+=c.vz
    }
  }

  // Gravity & Jump (including Bunny's Exclusive Super Double Jump!)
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
      // Bunny's Signature Mid-Air Super Double Jump!
      h.vel.y=h.doubleJump
      h.jumpBuf=0
      h.jumpsLeft--
      sound.doubleJump()
      juice.jump(h.actor.root,p)
      burst3D(p.clone().add(V(0,.2,0)),10,3.5)
    }
  }
  h.vel.y=max(-32,h.vel.y-34*dt)

  // Build active solid list (static world solids + dynamic lobbyCrate when resting on floor)
  const crateHeldByBro=(heroes[2].carrying==='lobby')
  const crateBox=crateHeldByBro?null:new T.Box3(
    V(lobbyCratePos.x-.84,0,lobbyCratePos.z-.84),
    V(lobbyCratePos.x+.84,1.52,lobbyCratePos.z+.84)
  )

  const checkBoxes=crateBox?[...world.solids,crateBox]:world.solids

  // X collision with smooth step-up for stairs/skybridge (up to 1.0m)
  let nx=clamp(p.x+(h.vel.x+convX)*dt,-26.6,26.6)
  for(const b of checkBoxes){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.15){
      if(nx+rad>b.min.x&&nx-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=1.02&&(b.tag==='skybridge'||b.tag==='eastStair'||b.tag==='belt1'||stepH<=.55)){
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
  let nz=clamp(p.z+(h.vel.z+convZ)*dt,-25.4,25.6)
  for(const b of checkBoxes){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.15){
      if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&nz+rad>b.min.z&&nz-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=1.02&&(b.tag==='skybridge'||b.tag==='eastStair'||b.tag==='belt1'||stepH<=.55)){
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

  // Vertical floor & ceiling check
  let floorY=0
  let ceilY=99
  for(const b of checkBoxes){
    if(b.min.y>900)continue
    if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
      if(b.max.y<=p.y+.48){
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

  // Collect Red-Ribbon Buttons!
  if(isActive){
    for(const bt of world.buttons){
      if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<1.65){
        collectButton(bt)
      }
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
  h.shade.position.set(p.x,floorY+.03,p.z)
}

function updateCoopPlate(){
  const bro=heroes[2]
  const broOn=hypot(bro.pos.x+8.2,bro.pos.z-8.2)<2.05&&bro.pos.y<1.1
  const crateOn=(bro.carrying!=='lobby')&&hypot(lobbyCratePos.x+8.2,lobbyCratePos.z-8.2)<2.15
  const was=st.platePressed
  st.platePressed=broOn||crateOn
  if(st.platePressed&&!was){
    sound.plateClick()
    burst3D(V(-14.8,5.1,5.1),20,5)
    story.watchReveal(V(-10.5,6.8,12.8),V(-14.8,5.4,5.1),1.55)
    story.celebrate('重型踏板压下 · 粉色通风口打开！','留住熊哥哥别动，按 2 切小兔跳跳二段跳上左侧高台钻进玻璃室！','🐰')
    updateHud()
  }
  // Gentle hint if light heroes (Mengmeng/Bunny) step on plate alone
  if(!st.platePressed&&!st.gateOpen&&activeIdx!==2){
    const cur=activeHero()
    if(hypot(cur.pos.x+8.2,cur.pos.z-8.2)<1.7&&cur.pos.y<1.0&&time>noticeUntil-1.2){
      say('这块重型踏板太沉啦，你压不动！按 3 切熊哥哥来踩住（或搬重行李箱压上来）！',3.0)
    }
  }

  // Update Booth Button sink & Mengmeng's Customs Hook availability!
  world.boothBtn.position.y=st.boothPressed?.58:.75
  const cHook=world.hooks.find(h=>h.id==='customs-hook')
  if(cHook)cHook.active=(st.boothPressed&&!st.gateOpen)
}

// ===== Camera =====
const camPos=V(0,7.5,29)
const camLook=V(0,2.5,14)

function updateCamera(dt){
  if(phase==='title'){
    camera.position.set(sin(time*.22)*11,11.2,26.5)
    camera.lookAt(0,5.2,-2.5)
    heroes.forEach((h,i)=>h.actor.animate(time,dt,false,false,false,i===0?'wave':''))
    bubuActor.animate(time,dt,false,false,false,'wave')
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    bubuActor.animate(time,dt,false,false,false,endingTime<1.5?'cheer':'hug')
    heroes[0].actor.animate(time,dt,false,sin(time*7)>.5,false,'hug')
    heroes[1].actor.animate(time,dt,false,sin(time*8+1)>.4,false,'wave')
    heroes[2].actor.animate(time,dt,false,false,false,'wave')

    const ang=sin(endingTime*.35)*.32
    const desired=V(sin(ang)*6.2,12.1,-11.8)
    const look=V(0,10.9,-19.4)
    camPos.lerp(desired,1-Math.exp(-3.5*dt))
    camLook.lerp(look,1-Math.exp(-4*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(world.scene,camera)
      rememberMoment('airport-reunion','北京国际机场 · 与布布首次3D重逢',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  if(inPlane){
    const backX=-sin(planeState.yaw)*8.2
    const backZ=-cos(planeState.yaw)*8.2
    const desired=V(
      clamp(planeState.pos.x+backX,-26.5,26.5),
      clamp(planeState.pos.y+3.2,4.5,22.5),
      clamp(planeState.pos.z+backZ,-24.0,26.2)
    )
    const look=planeState.pos.clone().add(V(sin(planeState.yaw)*6,-planeState.pitch*2,cos(planeState.yaw)*6))
    camPos.lerp(desired,1-Math.exp(-7*dt))
    camLook.lerp(look,1-Math.exp(-9*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    return
  }

  const h=activeHero()
  const dist=10.8
  const focus=h.pos.clone().add(V(0,2.05,0))
  const dir=V(sin(camYaw)*cos(camPitch),sin(camPitch),cos(camYaw)*cos(camPitch)).normalize()
  const desired=focus.clone().addScaledVector(dir,dist)
  desired.x=clamp(desired.x,-26.2,26.2)
  desired.z=clamp(desired.z,-25.5,26.2)
  desired.y=clamp(desired.y,1.4,24.5)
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
    // Prevent uncurling inside low X-Ray scanner tunnel!
    if(abs(m.pos.x+6.5)<2.9&&abs(m.pos.z+3.5)<2.2&&m.pos.y<1.2){
      say('安检机暗道里太矮，滚出去再站起来吧！',2.0)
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
  if(inPlane)keys.add('Space')
  else activeHero().jumpBuf=.16
}
$('jumpBtn').onpointerup=()=>{keys.delete('Space')}
$('fBtn').onclick=()=>{sound.unlock();fireHoodieStrings()}
$('shiftBtn').onclick=()=>{sound.unlock();toggleBall()}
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
  refreshSquadBar()
  updateHud()
  if(!st.gateOpen&&!st.completed){
    story.sayDialogue([
      {who:'radio',place:'北京首都国际机场 T3 · 广播',text:'叮咚——从悉尼起飞的「星光折纸航班」已落地！贵宾毛绒行李「布布」已送往高空分拣塔顶部展示柜。'},
      {who:'meng',place:'北京机场 T3 · 到达大厅',text:'看上面那块到达牌！布布真的落地北京啦！前面海关大闸门关着，我们三个人一起分工合作打开它吧！'},
      {who:'bro',place:'北京机场 T3 · 到达大厅',text:'我力气大！按 3 切到我，去踩住左边发光的金色重型踏板——或者搬起木箱压上去，就能把粉色通风口打开！'},
      {who:'bunny',place:'北京机场 T3 · 到达大厅',text:'等通风口一开，按 2 切到我！我二段跳钻进玻璃控制室按开关，最后萌萌用白帽绳（F）荡上总闸开门！'}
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
    bgm.setMood(phase==='ending'?'sunrise':inPlane?'flight':(st.skybridgeOpen&&!st.bossDefeated&&activeHero().pos.y>8.0)?'boss':'hall')
  }
  guide.update(dt)
  juice.step(heroes.map(h=>h.actor.root),dt)
  if(time>noticeUntil)$('line').hidden=true

  world.update(time,dt,st)

  if(phase==='play'){
    if(inPlane){
      stepPlane(dt)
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
      updateCoopPlate()
      stepBoss(dt)
    }
    bubuActor.animate(time,dt,false,false,false,'wave')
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
