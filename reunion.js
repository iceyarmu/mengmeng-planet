import * as T from 'three'
import {disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBubu} from './bubu-actor.js'
import {buildBunny} from './airport-world.js'
import {buildReunionWorld} from './reunion-world.js'
import {createReunionSound} from './reunion-sound.js'
import {createStoryCore,createWayfinder,createJumpJuice,setupMysteryIntro,makePostcardTexture} from './story-core.js'
import {createStoryBgm} from './story-bgm.js'
import {saveStoryProgress,getMuted,setMuted} from './world-save.js'
import {rememberMoment} from './memories.js'
import {upgradeScene} from './cinema.js'

const $=id=>document.getElementById(id)
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp,smoothstep}=T.MathUtils

// ===== Renderer & Long-Vista Camera (far = 900 for Fairytale Home + 3D Beijing Sunrise Horizon!) =====
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const canvas=renderer.domElement
document.body.prepend(canvas)

const BASE_FOV=56
const camera=new T.PerspectiveCamera(BASE_FOV,1,.1,900)
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

// ===== Audio & Shared Story Core =====
const sound=createReunionSound()
const bgm=createStoryBgm('reunion')
let pausedByUI=false
const story=createStoryCore({
  chapterId:'reunion',
  sound,
  onPauseChange(p){
    pausedByUI=p
    if(p){keys.clear();stickX=stickY=0}
  }
})
$('endImgSydney').src=story.photos.sydney
$('endImgHome').src=story.photos.home

// Pre-render crisp postcard data URLs for the 9,000km Finale Journey Montage Film!
function postcardDataUrl(kind){
  const tex=makePostcardTexture(kind)
  return tex?.image?.toDataURL?tex.image.toDataURL('image/png'):story.photos.sydney
}
const MONTAGE_SLIDES=[
  {img:story.photos.sydney,dist:'0 km',pct:8, title:'第一站 · 悉尼深夜汽车后座',cap:'那晚车门紧锁，只有 FM 98.6 的温暖电波跨越九千公里亮了起来…'},
  {img:postcardDataUrl('harbour-sail'),dist:'340 km',pct:26,title:'第二站 · 340m 悉尼港灯塔大航海',cap:'红丝带号迎着 240° 霍恩比灯塔金光与北京暖风冲出百米海港大桥…'},
  {img:postcardDataUrl('boarding-pass'),dist:'4,500 km',pct:48,title:'第三站 · 跨越赤道 · 世界航海图绘本',cap:'跨过 0° 赤道线、告别南十字星，走过亲手画出的彩虹纸桥起飞飞向北京…'},
  {img:postcardDataUrl('airport-reunion'),dist:'8,950 km',pct:70,title:'第四站 · 北京首都国际机场 T3',cap:'凌晨三点的行李塔下，萌萌与布布终于第一次跨越两半球紧紧相拥…'},
  {img:postcardDataUrl('balcony-rainbow'),dist:'8,999 km',pct:88,title:'第五站 · 250m 清晨阳台微型森林',cap:'乘蜗牛、展蒲公英滑翔伞、躲过阵雨点亮三盏暖铜灯推开家门…'},
  {img:story.photos.home,dist:'9,000 km ✓',pct:100,title:'终点站 · 北京的家 · 清晨 06:00',cap:'九千公里归途圆满！布布终于安稳靠在熊哥哥和萌萌身旁回家了 ♥',glow:true}
]

// ===== Build Gorgeous Fairytale Beijing Home =====
const world=buildReunionWorld()
upgradeScene(renderer,world.scene,{exposure:.96,envIntensity:.16})
const guide=createWayfinder(world.scene)
const juice=createJumpJuice(world.scene)

// ===== Persistent Final Chapter State (100% Save-Compatible!) =====
const SAVE_KEY='mengmeng.story.reunion.v1'
function loadState(){
  try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch{return {}}
}
const saved=loadState()
const st={
  dawnKey1:!!saved.dawnKey1,
  dawnKey2:!!saved.dawnKey2,
  get keysFound(){return (this.dawnKey1?1:0)+(this.dawnKey2?1:0)},
  timeFrozen:false,
  shutterTimer:0,      // Runtime timer for East Vault fast-closing shutter!
  broHalfScale:false,  // Runtime indicator when Bear Brother steps on scale WITHOUT weight!
  finaleStage:0,       // 0=normal, 1=curtain beams, 2=welcome hug, 3=montage, 4=sofa dialogue
  allPedestalsLit:!!(saved.allPedestalsLit||saved.completed),
  buttons:Array.isArray(saved.buttons)?saved.buttons:[],
  photoEast:!!saved.photoEast,
  photoWest:!!saved.photoWest,
  started:!!(saved.started||saved.completed),
  completed:!!saved.completed
}

function persist(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify({
    dawnKey1:st.dawnKey1,
    dawnKey2:st.dawnKey2,
    allPedestalsLit:st.allPedestalsLit,
    buttons:st.buttons,
    photoEast:st.photoEast,
    photoWest:st.photoWest,
    started:st.started,
    completed:st.completed
  }))}catch{}
  saveStoryProgress('reunion',{
    started:st.started,
    completed:st.completed,
    buttons:st.buttons,
    keepsakes:st.completed?['home-photo']:[],
    bubuHome:st.completed
  })
}

const mysteryIntro=setupMysteryIntro({
  chapterId:'reunion',
  theme:'warm',
  realDocTitle:'凌晨五点的最后冒险 · 童话家宅大团圆 · 布布回家记',
  mysteryDocTitle:'？？？ · 最终未知篇章',
  mysterySmall:'未知篇章 · 06 / 06（终章）',
  mysteryHeading:'？？？？',
  mysterySigil:'🌅',
  mysteryLead:'距离天亮只剩下最后一个小时，温暖的微光正漫过窗沿……亲手开启这最终一章，揭晓九千公里归途的终点吧。',
  mysteryHint:'开始游玩后，终章真名将缓缓显现',
  mysteryStartText:'✨ 踏入未知的最终章',
  revealEyebrow:'布布回家记 · 最终章',
  revealTitle:'凌晨五点的最后冒险 · 大团圆',
  revealSubtitle:'05:00 → 06:00 AM · 温暖北京家宅',
  maskLinks:[
    {selector:'a[href="./garden.html"]',targetId:'balcony',mysteryText:'回第 05 章'}
  ]
})

for(const id of st.buttons){
  const b=world.buttons.find(x=>x.id===id)
  if(b)b.collected=true
}

// ===== ALL 4 PLAYABLE HEROES ENSEMBLE! =====
const mengActor=travelActor(world.scene,0)
const bubuActor=buildBubu(world.scene)
const bunnyActor=buildBunny(world.scene)
const broActor=travelActor(world.scene,1)

// Bubu's Silky Dandelion Gliding Parachute!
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

const shadowMat=new T.MeshBasicMaterial({color:0x0b081c,transparent:true,opacity:.32,depthWrite:false})
const heroRingColors=[0x58c2ff,0xff5978,0xff9cc2,0xffc24d]
const activeRing=new T.Mesh(
  new T.RingGeometry(.62,.88,28),
  new T.MeshBasicMaterial({color:0x58c2ff,side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false})
)
activeRing.rotation.x=-PI/2
world.scene.add(activeRing)

const HERO_SPECS=[
  {id:0,name:'萌萌',tag:'meng',actor:mengActor,start:V(-1.3,0,26.0),height:1.90,radius:.52,speed:9.2,jump:12.8,doubleJump:0,maxJumps:1},
  {id:1,name:'布布',tag:'bubu',actor:bubuActor,start:V( 1.3,0,26.0),height:2.12,radius:.54,speed:9.1,jump:13.0,doubleJump:0,maxJumps:1},
  {id:2,name:'小兔子跳跳',tag:'bunny',actor:bunnyActor,start:V(-3.8,0,27.0),height:1.78,radius:.48,speed:9.7,jump:15.4,doubleJump:14.4,maxJumps:2},
  {id:3,name:'熊哥哥',tag:'bro',actor:broActor,start:V( 3.8,0,27.0),height:2.05,radius:.56,speed:8.2,jump:11.8,doubleJump:0,maxJumps:1}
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
    gliding:false,
    inverted:false,
    carrying:false,
    hugTimer:0,
    shade
  }
  sp.actor.root.position.copy(h.pos)
  sp.actor.root.rotation.y=h.rotY
  return h
})

// Resume gracefully at North Stage if both Dawn Keys were already collected!
if(st.dawnKey1&&st.dawnKey2&&!st.completed){
  heroes[0].pos.set(-1.3,0,-69.5)
  heroes[1].pos.set( 1.3,0,-69.5)
  heroes[2].pos.set(-3.8,0,-68.5)
  heroes[3].pos.set( 3.8,0,-68.5)
  heroes.forEach(h=>{
    h.actor.root.position.copy(h.pos)
    h.shade.position.set(h.pos.x,.03,h.pos.z)
  })
}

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

// Sparkle & Confetti Celebration Pool
const fxPool=[]
const fxGeo=new T.SphereGeometry(.15,8,8)
const fxMats=[0xffe184,0x7af2ff,0xff7ea0,0xd89eff,0x7af4c8,0xffffff].map(c=>new T.MeshBasicMaterial({color:c}))
function burst3D(pos,n=18,spd=5.8){
  for(let i=0;i<n;i++){
    const m=new T.Mesh(fxGeo,fxMats[i%fxMats.length])
    m.position.copy(pos)
    world.scene.add(m)
    const a=Math.random()*PI*2,up=2.2+Math.random()*spd
    fxPool.push({m,v:V(cos(a)*spd*.72,up,sin(a)*spd*.72),life:.75+Math.random()*.55})
  }
}
function updateFx(dt){
  for(let i=fxPool.length-1;i>=0;i--){
    const p=fxPool[i]
    p.life-=dt
    p.v.y-=12.5*dt
    p.m.position.addScaledVector(p.v,dt)
    p.m.scale.setScalar(max(.01,p.life*1.35))
    if(p.life<=0){world.scene.remove(p.m);fxPool.splice(i,1)}
  }
}

// ===== Golden Pocket-Watch Time-Freeze Energy (0..1) =====
let watchEnergy=1.0
const WATCH_DRAIN=1/8.5  // 8.5 full seconds of Golden Time-Freeze!
const WATCH_REFILL=1/3.2

function toggleTimeFreeze(){
  if(phase!=='play'||pausedByUI)return
  if(!st.timeFrozen){
    if(watchEnergy<.15){
      say('金色怀表能量恢复中，稍等一秒再按 T 时停吧~',2.0)
      return
    }
    st.timeFrozen=true
    sound.timeFreeze(true)
    world.triggerFreezeWave(activeHero().pos)
    burst3D(activeHero().pos.clone().add(V(0,1.2,0)),16,5.2)
    $('freezeFx').classList.add('on')
    $('watchHud').classList.add('frozen')
    $('tBtn').classList.add('active')
  }else{
    st.timeFrozen=false
    sound.timeFreeze(false)
    $('freezeFx').classList.remove('on')
    $('watchHud').classList.remove('frozen')
    $('tBtn').classList.remove('active')
  }
  updateHud()
}
$('watchHud').onclick=()=>{sound.unlock();toggleTimeFreeze()}
$('tBtn').onclick=()=>{sound.unlock();toggleTimeFreeze()}

// ===== Ornate Golden Clock Weight Position (REQUIRED for Bear Brother's Heavy Scale!) =====
const weightPos=V(-3.8,0,-70.5)
let scaleTipCd=0

// ===== Shared State =====
let phase='title' // 'title' | 'play' | 'ending'
let time=0
let noticeUntil=0
let grapple=null
let actionFn=null
let camYaw=0
let camPitch=.18
let endingTime=0
let endingShotTaken=false
let finaleAct=0
let lastMontageIdx=-1
let finaleDialogueStarted=false
let nextFireworkAt=0
let pendulumHitCd=0
const CEIL_Y=13.0

const keys=new Set()
let stickX=0,stickY=0

function say(text,dur=2.8){
  const el=$('line')
  el.textContent=text
  el.hidden=false
  noticeUntil=time+dur
}

// ===== 4-Hero Switching & Smart Recall (Stay-in-Place!) =====
function refreshSquadBar(){
  document.querySelectorAll('.hero-btn').forEach(btn=>{
    btn.classList.toggle('active',Number(btn.dataset.hero)===activeIdx)
  })
  activeRing.material.color.setHex(heroRingColors[activeIdx])
}

function switchHero(idx,silent=false){
  if(idx===activeIdx||idx<0||idx>3)return
  if(grapple)return
  heroes[activeIdx].vel.x=0
  heroes[activeIdx].vel.z=0
  heroes[activeIdx].gliding=false
  activeIdx=idx
  refreshSquadBar()
  world.shadowFollower.update(activeHero().pos,.016,false)
  if(!silent){
    sound.swap(idx)
    const tips=[
      '白帽绳荡钩（F）· 拉开六点窗帘',
      '空中长按空格展开蒲公英滑翔伞',
      '超高二段跳（连按空格）',
      '搬运【金色大钟锤】压下重压金心台（E）'
    ]
    story.flashSwitch('切换四熊伙伴（其余伙伴留守原地）',heroes[idx].name+' · '+tips[idx])
  }
  updateHud()
}

function recallTeam(){
  if(phase!=='play'||pausedByUI||grapple)return
  const cur=activeHero()
  if(cur.inverted){
    say('你在倒转天花板上，伙伴们正在楼下待命呢！先踩青色垫子翻回地面再集合吧！',2.8)
    return
  }
  let moved=0
  heroes.forEach((h,i)=>{
    if(i===activeIdx)return
    if(h.inverted)return
    if(world.pedestals[i]?.lit)return
    const offs=[[-1.7,.9],[1.7,.9],[-1.3,1.8],[1.3,1.8]][i]
    h.pos.set(
      clamp(cur.pos.x+offs[0],-35,35),
      cur.pos.y+.1,
      clamp(cur.pos.z+offs[1],-92,33)
    )
    h.vel.set(0,0,0)
    h.rotY=cur.rotY
    burst3D(h.pos.clone().add(V(0,.9,0)),8,3.2)
    moved++
  })
  sound.swap(activeIdx)
  say(moved>0?'待命伙伴已集合到身边！（已站上心形台的伙伴继续坚守岗位~）':'所有伙伴都在心形台上坚守岗位啦！',2.8)
}

document.querySelectorAll('.hero-btn').forEach(btn=>{
  btn.onclick=()=>{
    sound.unlock()
    if(phase==='play'&&!pausedByUI)switchHero(Number(btn.dataset.hero))
  }
})
$('recallBtn').onclick=()=>{sound.unlock();recallTeam()}

// ===== Dynamic Zone Label, Objective & Clock HUD =====
function getCurrentZoneLabel(){
  const cur=activeHero()
  if(cur.inverted)return '🙃 西翼 · 倒转星光童话客厅'
  if(cur.pos.z<-64)return '🌅 北殿 · 06:00 北京日出大舞台'
  if(cur.pos.x>12&&cur.pos.z<18)return '🕰️ 东翼 · 黄金发条钟楼'
  if(cur.pos.x<-12&&cur.pos.z<18)return '🙃 西翼 · 倒转重力走廊'
  return '✨ 最终章 · 温暖童话家宅'
}

function getCurrentGoal(){
  const zLabel=getCurrentZoneLabel()
  if(!st.dawnKey1||!st.dawnKey2){
    const need1=!st.dawnKey1,need2=!st.dawnKey2
    return {
      zone:zLabel,
      place:'寻回两把清晨金钥（'+st.keysFound+'/2）',
      goal:need1&&need2
        ?'东翼必须按 T 怀表时停定住高速齿轮与 1.5s 瞬闭快门拿金钥 #1；西翼倒走天花板按 T 冻摆动吊灯拿金钥 #2！'
        :need1
          ?'已拿到西翼星辰金钥！再去东翼按 T 怀表时停过飞速齿轮＋踩按钮按 T 冻住瞬闭时钟快门拿金钥 #1！'
          :'已拿到东翼发条金钥！再去西翼踩紫垫倒走天花板，按 T 冻住摆动水晶吊灯荡过去拿金钥 #2！',
      nudge:'怀表时停（T）是通关利器！东翼三座高速齿轮、双摆钟以及音乐盒台上的 1.5 秒瞬闭快门都靠按 T 冻结通过；西翼第二座水晶吊灯也会摇摆，按 T 冻在正中间就能轻松荡过！',
      full:'① 东翼金钥：切 2 布布上黄铜升降梯 → 按 T 时停冻住高速三齿轮与双摆钟跑到中途台 → 乘金光气流滑上音乐盒高台 → 踩金色按钮后立刻按 T 冻住瞬闭快门，走进去拿金钥 #1！② 西翼金钥：切 1 萌萌踩紫垫倒走天花板 → 按 F 荡吊灯 #1 → 在摇摆吊灯 #2 前按 T 冻正再按 F 荡过去拿金钥 #2！'
    }
  }
  const litCount=world.pedestals.filter(p=>p.lit).length
  if(!st.allPedestalsLit){
    const missing=world.pedestals.filter(p=>!p.lit).map(p=>p.label).join('、')
    return {
      zone:zLabel,
      place:'四熊真·合奏点亮家庭心形台（'+litCount+'/4）',
      goal:'还差：'+missing+'！（4 熊哥哥必须搬【金色大钟锤】放上重压金心台！）',
      nudge:'北殿屏障已消散！注意：熊哥哥必须按 E 抱起舞台前方的【金色大钟锤】，搬到左前方【重压金心台】放下才能压到底！',
      full:'到北殿按 R 召齐伙伴：按 4 切熊哥哥按 E 搬起舞台前的【金色大钟锤】放到左前【重压金心台】压到底 → 3 小兔二段跳粉台 → 2 布布乘气流滑红台 → 1 萌萌按 F 荡蓝台！'
    }
  }
  if(!st.completed){
    return {
      zone:'🌅 05:58 AM · 就在这一刻！',
      place:'四座心形台齐明！拉开清晨六点金色丝绒大窗帘！',
      goal:'按 1 切萌萌面对北侧 42 米红丝绒窗帘按 F（或 E），开启盛大的 06:00 欢迎回家大结局影片！！',
      nudge:'巨型红丝绒窗帘正上方亮起了最耀眼的金色挂钩，切萌萌按 F 或 E 拉开它吧！',
      full:'按 1 切萌萌面对北侧红丝绒窗帘，按 F 或 E 甩出白帽绳拉开窗帘，迎来《布布回家记》06:00 AM 盛大团圆结局影片！'
    }
  }
  return {
    zone:'🌅 北京清晨 06:00 · 欢迎回家，布布！',
    place:'全 6 章完美通关 · 布布已永久入住「萌萌的家」！',
    goal:'可以随时在阳光童话客厅收集全 6 颗纽扣，或在手账/沙发旁重温 06:00 欢迎回家影片！',
    nudge:'别忘了东翼气流高空、西翼倒转地毯与水晶吊灯下方藏着的红丝带纽扣！',
    full:'集齐全部 6 颗纽扣与 2 张珍藏拍立得后，回「萌萌的家」就能和永久入住的布布自由抱抱啦！'
  }
}

function updateHud(){
  const g=getCurrentGoal()
  $('zoneLabel').textContent=g.zone
  $('placeName').textContent=g.place
  $('goalText').textContent=g.goal
  $('btnCount').textContent='🎀 '+st.buttons.length+'/6'

  const timeTxt=st.completed?'06:00':(st.keysFound===0?'05:00':st.keysFound===1?'05:25':st.allPedestalsLit?'05:58':'05:45')
  $('clockPill').textContent=(st.completed?'🌅 ':'🕰️ ')+timeTxt
  $('watchFill').style.width=Math.round(watchEnergy*100)+'%'
  $('watchLabel').innerHTML=(st.timeFrozen?'⏸️ 时停冻结中 ':'🕰️ 怀表时停 ')+'<kbd>T</kbd>'

  const foot=document.querySelector('#hud footer')
  if(foot)foot.hidden=story.isTalking()
}

// ===== Journal Button & Checkpoints =====
$('journalBtn').onclick=()=>{
  const g=getCurrentGoal()
  const warp=(x,y,z)=>{
    const h=activeHero()
    h.inverted=false;h.gliding=false
    h.pos.set(x,y,z);h.vel.set(0,0,0)
    world.shadowFollower.update(h.pos,.016,true)
    snapCameraToHero()
    updateHud()
  }
  const cps=[
    {label:'南厅 · 温馨玄关入口',go:()=>warp(0,.2,26.0)},
    {label:'东翼 · 黄金发条钟楼',go:()=>warp(18.5,2.4,10.5)},
    {label:'西翼 · 倒转重力垫',go:()=>warp(-20.0,.4,15.5)}
  ]
  if(st.dawnKey1&&st.dawnKey2){
    cps.push({label:'北殿 · 06:00 四熊大舞台',go:()=>warp(0,.2,-70.0)})
  }
  if(st.completed){
    cps.push({label:'🎬 重看 06:00 欢迎回家结局影片',go:()=>triggerGrandReunion(true)})
  }
  story.openJournal({
    title:'凌晨五点的最后冒险 · 童话家宅大团圆',
    stageName:g.place,
    nudgeHint:g.nudge,
    fullHint:g.full,
    buttonsCount:st.buttons.length,
    buttonsTotal:6,
    hasSydneyPhoto:st.photoEast,
    hasBeijingPhoto:st.photoWest||st.completed,
    sydneyLockText:'藏在东翼音乐盒瞬闭快门金库里的珍藏拍立得',
    beijingLockText:'藏在西翼倒转星光阳台尽头（或 6:00 团圆解锁）',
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
  const from=activeHero().pos
  let target=null,tip=''
  if(!st.dawnKey1){
    target=V(24.5,12.8,-59.8)
    tip='红丝带指向：东翼发条钟楼尽头【时停发条金钥】（踩按钮后立刻按 T 冻住瞬闭快门！）'
  }else if(!st.dawnKey2){
    target=activeHero().inverted?V(-23.5,11.4,-59.5):V(-20.0,1.0,13.0)
    tip=activeHero().inverted?'红丝带指向：倒转天花板北端【星辰金钥】（吊灯 #2 摇摆时按 T 冻住！）':'红丝带指向：西翼紫色重力倒转垫（按 E 倒走天花板！）'
  }else if(!st.allPedestalsLit){
    if(!world.pedestals[3].lit&&!heroes[3].carrying){
      target=weightPos.clone().add(V(0,1.4,0))
      tip='红丝带指向：重型【金色大钟锤】！按 4 切熊哥哥按 E 搬去左前【重压金心台】压到底！'
    }else{
      const nextPed=world.pedestals.find(p=>!p.lit)
      if(nextPed){
        target=nextPed.pos.clone().add(V(0,1.4,0))
        tip='红丝带指向：还未点亮的【'+nextPed.label+'】！'
      }
    }
  }else if(!st.completed){
    target=V(0,8.8,-92.5)
    tip='红丝带指向：42 米金色丝绒大窗帘挂钩（按 1 切萌萌按 F / E 拉开！）'
  }else{
    tip='清晨 06:00 已完美大团圆！随时可在手账重温欢迎回家影片，或回「萌萌的家」找布布 ♥'
  }
  if(target)guide.ping(from,target)
  sound.blip(560)
  if(tip)say('🎀 '+tip,3.0)
}
$('placeCard').style.cursor='pointer'
$('placeCard').title='点击或按 Q 放出红丝带寻路微光！'
$('placeCard').onclick=pingObjective

// ===== Mengmeng Exclusive White Hoodie Strings (F) =====
function findBestHook(){
  if(activeIdx!==0)return null
  const p=heroes[0].pos
  const sunriseHook=world.hooks.find(h=>h.id==='sunrise-cord'&&h.active)
  if(sunriseHook&&!heroes[0].inverted&&p.distanceTo(sunriseHook.pos)<=sunriseHook.radius){
    return sunriseHook
  }
  const activeHooks=world.stream.getActiveHooks(p,36)
  let best=null,bestD=999
  for(const h of activeHooks){
    if(!h.active)continue
    const isCeil=(h.kind==='ceilSwing')
    if(isCeil&&!heroes[0].inverted)continue
    if(!isCeil&&heroes[0].inverted)continue
    if(h.id==='meng-stage-hook'&&p.y>4.6&&hypot(p.x,p.z+80.5)<3.2)continue
    const d=p.distanceTo(h.pos)
    if(d<=h.radius&&d<bestD){best=h;bestD=d}
  }
  return best
}

function fireHoodieStrings(){
  if(phase!=='play'||pausedByUI||grapple)return
  if(activeIdx!==0){
    say('白帽绳是萌萌专属！按 1 切到萌萌再按 F 吧！',2.4)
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
  m.rotY=Math.atan2(h.pos.x-m.pos.x,h.pos.z-m.pos.z)
  let dest=m.pos.clone()
  let invertArc=false
  if(h.id==='ceil-hook-1'){
    dest=m.pos.z>-12.5?V(-23.5,CEIL_Y,-18.0):V(-23.5,CEIL_Y,-7.2)
    invertArc=true
  }else if(h.id==='ceil-hook-2'){
    // Swinging chandelier #2! If not roughly centered & unfrozen, nudge player to use Time-Freeze T!
    if(!st.timeFrozen&&abs(h.pos.x+23.5)>2.4){
      say('水晶吊灯正在剧烈左右摇摆！按 T 怀表时停把它冻在正中间再按 F 荡过去！',3.2)
      return
    }
    dest=m.pos.z>-39.5?V(-23.5,CEIL_Y,-45.0):V(-23.5,CEIL_Y,-34.2)
    invertArc=true
  }else if(h.id==='meng-stage-hook'){
    dest=V(0,5.32,-80.5)
  }
  grapple={hook:h,start:time,dur:h.kind==='finale'?.85:.64,origin:m.pos.clone(),dest,invertArc}
}

function updateGrapple(){
  if(!grapple)return false
  const m=heroes[0]
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  const cordAnchor=m.pos.clone().add(V(0,m.inverted?-1.0:1.05,0))
  cords[0].join(cordAnchor.clone().add(V(-.18,0,0)),grapple.hook.pos)
  cords[1].join(cordAnchor.clone().add(V(.18,0,0)),grapple.hook.pos)

  if(grapple.hook.kind!=='finale'){
    m.pos.lerpVectors(grapple.origin,grapple.dest,smoothstep(t,0,1))
    m.pos.y+=(grapple.invertArc?-1:1)*sin(t*PI)*2.3
    m.vel.set(0,0,0)
  }

  if(t>=1){
    const hookId=grapple.hook.id
    grapple=null
    cords.forEach(c=>c.visible=false)
    if(hookId==='sunrise-cord'){
      triggerGrandReunion(false)
    }else{
      sound.discover()
      burst3D(m.pos.clone().add(V(0,m.inverted?-.8:.8,0)),14,4.2)
    }
  }
  return true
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

// ===== Pedestal Evaluation (STRICT BEAR BROTHER + GOLDEN CLOCK WEIGHT REQUIREMENT!) =====
function updatePedestals(dt){
  if(!st.dawnKey1||!st.dawnKey2)return
  scaleTipCd=max(0,scaleTipCd-dt)
  const prevAll=st.allPedestalsLit
  let litNow=0
  st.broHalfScale=false

  world.pedestals.forEach((ped,i)=>{
    const wasLit=ped.lit
    const h=heroes[i]
    let ok=false
    if(i===3){
      // STRICT REQUIREMENT: Golden Clock Weight MUST be delivered onto the Heavy Brass Counterweight Scale!
      const wPlaced=(!h.carrying)&&hypot(weightPos.x-ped.pos.x,weightPos.z-ped.pos.z)<2.35
      const broOn=(!h.inverted)&&hypot(h.pos.x-ped.pos.x,h.pos.z-ped.pos.z)<2.2&&abs(h.pos.y-ped.pos.y)<1.1
      if(broOn&&h.carrying){
        // Auto-place the Golden Clock Weight cleanly onto the center of the scale with a heroic slam!
        h.carrying=false
        weightPos.set(ped.pos.x,.18,ped.pos.z)
        world.clockWeight.position.copy(weightPos)
        ok=true
      }else if(wPlaced){
        ok=true
      }else if(broOn&&!wasLit&&!st.allPedestalsLit){
        // Visual & verbal feedback: scale sinks halfway and tells player Bear Brother needs the Golden Clock Weight!
        st.broHalfScale=true
        if(activeIdx===3&&scaleTipCd<=0){
          scaleTipCd=3.8
          sound.boing()
          say('⚖️ 熊哥哥一个人踩上去还差一点重量！去按 E 抱起舞台前方那尊【金色大钟锤】放上来压到底！',3.8)
        }
      }
    }else{
      ok=(!h.inverted)&&hypot(h.pos.x-ped.pos.x,h.pos.z-ped.pos.z)<2.2&&abs(h.pos.y-ped.pos.y)<1.15
    }
    ped.lit=ok||st.allPedestalsLit||st.completed
    if(ped.lit)litNow++
    if(ped.lit&&!wasLit&&!st.completed){
      if(i===3){
        sound.scaleClunk()
        weightPos.set(ped.pos.x,.18,ped.pos.z)
        world.clockWeight.position.copy(weightPos)
        burst3D(ped.pos.clone().add(V(0,1.4,0)),32,7.2)
        story.celebrate('哐当！金色大钟锤压底锁定！（'+litNow+'/4）','熊哥哥稳稳压住了重压金心台！快点亮其余心形台吧！','⚖️')
      }else{
        sound.pedestalLit(litNow-1)
        burst3D(ped.pos.clone().add(V(0,1.2,0)),24,6)
        story.celebrate(ped.label+' 点亮啦！（'+litNow+'/4）','继续让其余伙伴站上自己的心形台！','💛')
      }
      updateHud()
    }
  })

  if(litNow>=4||st.completed)st.allPedestalsLit=true
  if(st.allPedestalsLit&&!prevAll&&!st.completed){
    persist()
    sound.clockAdvance()
    burst3D(V(0,8.8,-92.5),36,8)
    story.watchReveal(V(0,10.5,-66.0),V(0,9.5,-94.0),1.85)
    story.celebrate('四座心形台齐明 · 05:58 AM！','按 1 切萌萌按 F（或按 E）拉开清晨六点金色丝绒大窗帘，开启盛大团圆结局！！','🌅')
    updateHud()
  }
}

// ===== Context-Sensitive Interactions (E) =====
function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||pausedByUI||grapple)return
  const offer=(label,fn)=>{$('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn}

  const h=activeHero()
  const p=h.pos
  const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r

  // 0) GRAND 6:00 AM SUNRISE CURTAIN PULL
  if(st.allPedestalsLit&&!st.completed&&!h.inverted&&p.z<-64.0){
    if(activeIdx===0){
      return offer('甩出白帽绳（F / E）拉开清晨六点大窗帘 · 迎接布布大团圆！！',fireHoodieStrings)
    }
    return offer('切到萌萌（1）拉开清晨 6:00 大窗帘！',()=>{
      switchHero(0)
      say('已切回萌萌！按 F 或 E 拉开金色丝绒大窗帘开启盛大团圆结局！！',2.8)
    })
  }

  // 0.5) Replay 06:00 AM Welcome Home Cinema beside the Family Sofa after completion!
  if(st.completed&&!h.inverted&&near(0,-87.0,5.2)){
    return offer('🎬 重温 06:00 欢迎回家大结局影片',()=>triggerGrandReunion(true))
  }

  // 1) West Gravity Pad on Floor (-20.0, 0, +13.0) -> Flip UPSIDE DOWN onto Cozy Starlight Ceiling!
  if(!h.inverted&&p.y<1.5&&near(-20.0,13.0,2.8)){
    return offer('踩上紫色重力垫 · 翻转走上倒转童话客厅！',()=>{
      h.inverted=true
      h.pos.set(-23.5,CEIL_Y,10.0)
      h.vel.set(0,0,0)
      h.rotY=PI
      sound.gravityFlip(true)
      burst3D(V(-23.5,CEIL_Y-1.0,10.0),22,5.5)
      say('翻转到倒转童话客厅啦！向前荡过吊灯 #1，遇到左右摇摆的吊灯 #2 时记得按 T 怀表时停冻住它！',4.0)
    })
  }

  // 2) Return Gravity Pads on South Ceiling (-23.5, 13.0, +12.0) OR North Balcony (-23.5, 13.0, -53.0)!
  if(h.inverted&&(near(-23.5,-53.0,3.2)||near(-23.5,12.0,2.8))){
    return offer('踩上青色还原垫 · 翻转回到正常地面！',()=>{
      const isNorth=p.z<-26
      h.inverted=false
      h.pos.set(-20.0,.35,isNorth?-53.0:15.5)
      h.vel.set(0,0,0)
      sound.gravityFlip(false)
      burst3D(h.pos.clone().add(V(0,1.0,0)),18,5)
    })
  }

  // 3) Golden Dawn Key #1 inside East Vault (24.5, 11.38, -59.8)
  if(!st.dawnKey1&&!h.inverted&&p.y>10.2&&near(24.5,-59.8,3.5)){
    return offer('拾起东翼金库【时停发条金钥】！',()=>{
      st.dawnKey1=true
      persist()
      sound.clockAdvance()
      burst3D(V(24.5,12.8,-59.8),32,7.5)
      if(st.dawnKey2){
        story.watchReveal(V(0,10.0,-48.0),V(0,6.0,-82.0),1.85)
        story.celebrate('两把清晨金钥集齐 · 北殿大舞台开启！','时间来到 05:45！快奔向北殿四座心形台集合四位伙伴吧！','🔑')
      }else{
        story.celebrate('找到【时停发条金钥】！（1/2）','大挂钟前进到 05:25！再去西翼踩紫色垫倒走天花板找第二把金钥！','🔑')
      }
      updateHud()
    })
  }

  // 4) Golden Dawn Key #2 on North Inverted Starlight Balcony (-23.5, 13.0, -59.5)
  if(!st.dawnKey2&&h.inverted&&near(-23.5,-59.5,3.8)){
    return offer('拾起倒转天花板【星辰金钥】！',()=>{
      st.dawnKey2=true
      persist()
      sound.clockAdvance()
      burst3D(V(-23.5,11.4,-59.5),32,7.5)
      if(st.dawnKey1){
        story.watchReveal(V(0,10.0,-48.0),V(0,6.0,-82.0),1.85)
        story.celebrate('两把清晨金钥集齐 · 北殿大舞台开启！','踩旁边青色还原垫返回地面，奔向北殿大舞台点亮四座心形台吧！','🔑')
      }else{
        story.celebrate('找到【倒转星辰金钥】！（1/2）','大挂钟前进到 05:25！踩青色垫返回地面，再去东翼黄金发条钟楼找金钥 #1！','🔑')
      }
      updateHud()
    })
  }

  // 5) Bear Brother carries & places Ornate Golden Clock Weight onto Heavy Brass Counterweight Scale!
  if(activeIdx===3&&h.carrying){
    return offer('放下金色大钟锤（压住左前【重压金心台】！）',()=>{
      h.carrying=false
      const ped=world.pedestals[3]
      if(hypot(p.x-ped.pos.x,p.z-ped.pos.z)<3.6){
        weightPos.set(ped.pos.x,.18,ped.pos.z)
      }else{
        weightPos.set(clamp(p.x+sin(h.rotY)*1.5,-34,34),0,clamp(p.z+cos(h.rotY)*1.5,-92,32))
      }
      world.clockWeight.position.copy(weightPos)
      sound.drop()
      burst3D(weightPos.clone().add(V(0,.8,0)),14,4.2)
    })
  }
  if(!h.carrying&&!h.inverted&&p.y<1.2&&near(weightPos.x,weightPos.z,2.8)&&!world.pedestals[3].lit){
    return offer(activeIdx===3?'抱起沉甸甸的【金色大钟锤】！':'（大钟锤太沉啦！按 4 切熊哥哥来搬！）',()=>{
      if(activeIdx!==3){
        say('这尊金色大钟锤只有大力士熊哥哥抱得动！按 4 切熊哥哥来搬到【重压金心台】上吧！',3.0)
        return
      }
      h.carrying=true
      sound.lift()
      say('抱起【金色大钟锤】啦！搬到左前方发光的「⚖️ 熊哥哥 · 重压金心台」压到底吧！',3.0)
    })
  }

  // 6) Polaroids
  if(!st.photoEast&&!h.inverted&&p.y>10.2&&near(28.5,-61.5,3.2)){
    return offer('拾起东翼金库里的珍藏拍立得',()=>{
      st.photoEast=true;persist();sound.discover()
      burst3D(V(28.5,12.3,-61.5),22,6)
      story.celebrate('收集到悉尼夜车珍藏拍立得！','旅程起点的真实照片已贴进《布布回家手账》','📷')
    })
  }
  if(!st.photoWest&&h.inverted&&near(-27.5,-61.0,3.4)){
    return offer('拾起倒转星光阳台尽头的珍藏合影',()=>{
      st.photoWest=true;persist();sound.discover()
      burst3D(V(-27.5,11.7,-61.0),22,6)
      story.celebrate('收集到珍藏回家合影！','温暖的重逢回忆已收入《布布回家手账》','📷')
    })
  }
}

// ===== 5-ACT GRAND 06:00 AM BEIJING SUNRISE WELCOME HOME CINEMA FINALE!! =====
function flashCameraShutter(){
  const fl=$('cinemaFlash')
  sound.cameraSnap()
  fl.classList.add('pop')
  requestAnimationFrame(()=>requestAnimationFrame(()=>fl.classList.remove('pop')))
}

function setCinemaCaption(eyebrow,title,sub){
  $('cinEyebrow').textContent=eyebrow
  $('cinTitle').textContent=title
  $('cinSub').textContent=sub
}

function showMontageSlide(idx){
  const s=MONTAGE_SLIDES[idx]
  if(!s)return
  const wrap=$('montageWrap'),card=$('mCard')
  wrap.classList.remove('show')
  setTimeout(()=>{
    $('mImg').src=s.img
    $('mTitle').textContent=s.title
    $('mCaption').textContent=s.cap
    $('mFill').style.width=s.pct+'%'
    $('mDist').textContent=s.dist+(s.pct>=100?' 北京 🇨🇳':' / 9,000km')
    card.classList.toggle('finale-glow',!!s.glow)
    wrap.classList.add('show')
    sound.montageChime(idx)
    if(s.glow){
      sound.firework()
      burst3D(V(0,6.0,-88.0),45,9.5)
    }
  },140)
}

function startSofaReunionDialogue(){
  if(finaleDialogueStarted)return
  finaleDialogueStarted=true
  st.finaleStage=4
  $('cinemaStage').classList.remove('on')
  $('cinemaStage').hidden=true
  $('montageWrap').classList.remove('show')

  // Seat ALL 4 Plush Bears warmly together on the Sunlit Beijing Family Sofa!
  heroes[1].pos.set(-.58,2.16,-90.5);heroes[1].rotY=0.08  // 布布 nestled right next to Bear Brother!
  heroes[3].pos.set(-2.15,2.16,-90.5);heroes[3].rotY=-.08 // 熊哥哥 right beside Bubu!
  heroes[0].pos.set( 1.28,2.16,-90.5);heroes[0].rotY=-.12 // 萌萌 right beside Bubu!
  heroes[2].pos.set( 2.75,2.16,-90.5);heroes[2].rotY=-.22 // 小兔子跳跳 beaming beside them!
  heroes.forEach(h=>{
    h.actor.root.position.copy(h.pos)
    h.actor.root.rotation.set(0,h.rotY,0)
    h.shade.visible=false
  })
  burst3D(V(0,4.5,-89.0),36,8)

  story.sayDialogue([
    {who:'radio',place:'北京的家 · 06:00 AM 日出大窗下',text:'当——当——当——清晨 06:00 整！42 米丝绒窗帘缓缓敞开，金色的北京朝阳洒满整座温暖的客厅，欢迎横幅和彩色气球升上了天窗！'},
    {who:'bubu',place:'北京的家 · 日出沙发上',text:'（深深靠进熊哥哥和萌萌中间，红丝带在金光里闪闪发亮）从悉尼那辆漆黑的车后座，到悉尼港、太平洋绘本、北京机场、清晨阳台……九千公里的路，我真的回家了！'},
    {who:'bro',place:'北京的家 · 日出沙发上',text:'欢迎回家，布布！桌上热可可和草莓蛋糕都准备好了——以后沙发最暖和的这一角永远留给你，再也不会把你落下了！'},
    {who:'meng',place:'北京的家 · 日出沙发上',text:'嘘——听！卧室里传来了爸爸妈妈起床的脚步声！快摆好最可爱的微笑——今天早上，萌萌的家多了一位永远的新家人啦！'},
    {who:'bunny',place:'北京的家 · 日出沙发上',text:'耶！三、二、一——咔嚓！这张 06:00 的全家团圆照，我们一定会永远永远珍藏的！♥'}
  ],()=>{
    flashCameraShutter()
    setTimeout(()=>{
      renderer.render(world.scene,camera)
      rememberMoment('reunion-home','凌晨六点 · 布布回到北京的家大团圆',canvas)
      $('cinemaBars').classList.remove('on')
      showGrandEndingCard()
    },550)
  })
}

$('cinNextBtn').onclick=()=>{
  if(phase!=='ending')return
  if(endingTime<3.6)endingTime=3.65
  else if(endingTime<9.0)endingTime=9.05
  else if(endingTime<21.6){
    const nextSlide=min(MONTAGE_SLIDES.length,Math.floor((endingTime-9.0)/2.1)+1)
    endingTime=9.0+nextSlide*2.1+.05
  }else startSofaReunionDialogue()
}
$('cinSkipBtn').onclick=()=>{
  if(phase!=='ending')return
  endingTime=22.5
  startSofaReunionDialogue()
}

function triggerGrandReunion(isReplay=false){
  if(phase==='ending')return
  if(!isReplay){
    st.completed=true
    persist()
  }
  st.timeFrozen=false
  st.finaleStage=1
  world.resetFinaleVisuals()
  $('freezeFx').classList.remove('on')
  $('watchHud').classList.remove('frozen')

  phase='ending'
  endingTime=0
  endingShotTaken=false
  finaleAct=0
  lastMontageIdx=-1
  finaleDialogueStarted=false
  nextFireworkAt=3.8

  // Snap cinema camera directly to the North Sunrise Stage so Act 1 opens immediately in dramatic close-up!
  camPos.set(0,11.2,-55.0)
  camLook.set(0,10.5,-94.0)
  camera.position.copy(camPos);camera.lookAt(camLook)

  $('hud').hidden=true
  $('reticle').hidden=true
  $('use').hidden=true
  dandyChute.visible=false
  activeRing.visible=false

  // Start Act 1 with all 4 heroes standing heroically on their 4 lit Heart Pedestals!
  heroes.forEach(h=>{h.inverted=false;h.gliding=false;h.carrying=false;h.shade.visible=false})
  heroes[0].pos.set(0,5.32,-80.5);heroes[0].rotY=PI
  heroes[1].pos.set(11.5,4.72,-78.0);heroes[1].rotY=PI+.4
  heroes[2].pos.set(-11.5,4.72,-78.0);heroes[2].rotY=PI-.4
  heroes[3].pos.set(-4.8,.25,-79.0);heroes[3].rotY=PI-.2
  heroes.forEach(h=>{
    h.actor.root.position.copy(h.pos)
    h.actor.root.rotation.set(0,h.rotY,0)
  })

  $('cinemaBars').classList.add('on')
  $('cinemaStage').hidden=false
  $('montageWrap').classList.remove('show')
  requestAnimationFrame(()=>$('cinemaStage').classList.add('on'))
  setCinemaCaption('北京清晨 · 06:00 AM','四熊同心 · 晨光大窗开启！','四道温暖心光汇聚大挂钟，北京的金色朝阳正漫进家门……')

  sound.sixOClockChime()
  burst3D(V(0,18.2,-94.0),42,10)
}

function showGrandEndingCard(){
  const body=
    '跨越 9,000 公里与南北半球，历经 6 个独一无二的奇妙章节——\n'+
    '从悉尼漆黑的车后座出发，听见跨海电波、扬帆 340m 悉尼港、跃入太平洋立体绘本、穿越 340m 首都机场 T3、翻越 250m 清晨阳台森林，终于在 06:00 的北京金色朝阳与欢迎欢呼声里安稳回家！\n\n'+
    '🏠 特别奖励已解锁：布布已永久入住「萌萌的家」！现在回去就能在客厅见到他并抱抱他！\n'+
    '🎀 本章红丝带纽扣：'+st.buttons.length+' / 6　·　🗺️ 全部 6 / 6 站圆满通关 ✓'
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
  addB('🏠 带着布布回到「萌萌的家」（永久入住！）',()=>location.href='./index.html',true)
  addB('🎬 重看 06:00 欢迎回家大结局影片',()=>{phase='play';triggerGrandReunion(true)})
  addB('继续在 06:00 阳光童话客厅自由玩耍',()=>{
    phase='play';st.finaleStage=0;$('hud').hidden=false;activeRing.visible=true
    heroes.forEach(h=>h.shade.visible=true)
    heroes[0].pos.set(-1.5,.55,-83.5);heroes[1].pos.set(1.5,.55,-83.5)
    heroes[2].pos.set(-3.8,.55,-83.0);heroes[3].pos.set(3.8,.55,-83.0)
    snapCameraToHero()
    updateHud()
  })
  addB('打开 📖 布布回家手账',()=>{
    phase='play';st.finaleStage=0;$('hud').hidden=false;activeRing.visible=true
    heroes.forEach(h=>h.shade.visible=true)
    updateHud();$('journalBtn').click()
  })
  $('endModal').showModal()
}

// ===== Physics Stepping (Zone-Streamed Collisions + True 3D Ceiling Gravity + Time-Shutter Trigger!) =====
function onInvertedCeilingDeck(x,z,rad){
  const inX=(x+rad>-30.0&&x-rad<-17.0)
  const onRoomA=(z+rad>-9.0&&z-rad<15.0)
  const onRoomB=(z+rad>-36.0&&z-rad<-16.0)
  const onRoomC=(z+rad>-64.0&&z-rad<-43.0)
  return inX&&(onRoomA||onRoomB||onRoomC)
}

function stepHero(h,isActive,dt){
  const p=h.pos
  const rad=h.radius

  let moveX=0,moveZ=0
  if(isActive&&phase==='play'&&!pausedByUI&&!grapple){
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

  const moveSpd=(h.gliding?h.speed*1.16:h.carrying?h.speed*.84:h.speed)
  h.vel.x=damp(h.vel.x,moveX*moveSpd,h.ground?13:4.6,dt)
  h.vel.z=damp(h.vel.z,moveZ*moveSpd,h.ground?13:4.6,dt)

  // ===== BRANCH A: TRUE 3D UPSIDE-DOWN CEILING GRAVITY! =====
  if(h.inverted){
    if(h.ground){h.coyote=.14;h.jumpsLeft=h.maxJumps}else{h.coyote=max(0,h.coyote-dt)}
    h.jumpBuf=max(0,h.jumpBuf-dt)
    if(isActive&&h.jumpBuf>0){
      if(h.coyote>0){
        h.vel.y=-h.jump
        h.ground=false;h.coyote=0;h.jumpBuf=0;h.jumpsLeft=max(0,h.maxJumps-1)
        sound.jump(h.tag)
      }else if(h.id===2&&h.jumpsLeft>0){
        h.vel.y=-h.doubleJump
        h.jumpBuf=0;h.jumpsLeft--
        sound.doubleJump()
        burst3D(p.clone().add(V(0,-.3,0)),10,3.5)
      }
    }
    h.vel.y=min(28,h.vel.y+34*dt)
    p.x=clamp(p.x+h.vel.x*dt,-29.6,-17.4)
    p.z=clamp(p.z+h.vel.z*dt,-63.5,14.5)
    p.y+=h.vel.y*dt

    if(onInvertedCeilingDeck(p.x,p.z,rad)&&p.y>=CEIL_Y&&h.vel.y>=0){
      p.y=CEIL_Y;h.vel.y=0;h.ground=true
    }else{
      h.ground=false
    }
    if(p.y>16.0){
      if(p.z<-38){
        p.set(-23.5,CEIL_Y,-33.0);h.vel.set(0,0,0)
        sound.gravityFlip(true)
        say('飘落回吊灯 #2 前方的倒转书房啦！记得按 T 怀表时停把摆动吊灯冻在中间再过去！',3.2)
      }else if(p.z<-11){
        p.set(-23.5,CEIL_Y,-6.5);h.vel.set(0,0,0)
        sound.gravityFlip(true)
        say('飘落回吊灯 #1 前方的倒转客厅啦！用萌萌按 F 荡过去或小兔二段跳吧！',2.8)
      }else{
        h.inverted=false
        p.set(-20.0,.5,13.0);h.vel.set(0,0,0)
        sound.gravityFlip(false)
      }
    }

    if(isActive){
      for(const bt of world.buttons){
        if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<2.2){
          collectButton(bt)
        }
      }
    }

    const spd=hypot(h.vel.x,h.vel.z)
    h.actor.root.position.copy(p)
    h.actor.root.rotation.set(0,h.rotY,PI,'YXZ')
    h.actor.animate(time,dt,spd>.25,!h.ground,false,'',{speed:spd})
    h.shade.position.set(p.x,CEIL_Y-.04,p.z)
    return
  }

  // ===== BRANCH B: NORMAL GRAVITY =====
  if(h.ground){h.coyote=.14;h.jumpsLeft=h.maxJumps;h.gliding=false}else{h.coyote=max(0,h.coyote-dt)}
  h.jumpBuf=max(0,h.jumpBuf-dt)
  if(isActive&&h.jumpBuf>0){
    if(h.coyote>0){
      h.vel.y=h.jump
      h.ground=false;h.coyote=0;h.jumpBuf=0
      h.jumpsLeft=max(0,h.maxJumps-1)
      sound.jump(h.tag)
      juice.jump(h.actor.root,p)
    }else if(h.id===2&&h.jumpsLeft>0){
      h.vel.y=h.doubleJump
      h.jumpBuf=0;h.jumpsLeft--
      sound.doubleJump()
      juice.jump(h.actor.root,p)
      burst3D(p.clone().add(V(0,.2,0)),10,3.5)
    }
  }

  const holdGlide=(isActive&&h.id===1&&!h.ground&&keys.has('Space')&&h.vel.y<3.8)
  if(holdGlide&&!h.gliding){
    h.gliding=true;sound.glideWhoosh()
  }else if(!keys.has('Space')||h.ground){
    h.gliding=false
  }

  let inUpdraft=false
  if(h.gliding){
    for(const u of world.updrafts){
      if(hypot(p.x-u.x,p.z-u.z)<u.r&&p.y>=u.minY-1.0&&p.y<=u.maxY){
        inUpdraft=true
        h.vel.y=damp(h.vel.y,7.2,5.5,dt)
      }
    }
    if(!inUpdraft)h.vel.y=max(-2.4,h.vel.y-9.0*dt)
  }else{
    h.vel.y=max(-32,h.vel.y-34*dt)
  }

  const localBoxes=world.stream.getActiveSolids(p,10)

  let nx=clamp(p.x+h.vel.x*dt,-35.6,35.6)
  for(const b of localBoxes){
    if(b.min.y>900)continue
    if(p.y+h.height>b.min.y+.05&&p.y<b.max.y-.18){
      if(nx+rad>b.min.x&&nx-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=.68)p.y=b.max.y
        else{nx=p.x;h.vel.x=0}
      }
    }
  }
  p.x=nx

  let nz=clamp(p.z+h.vel.z*dt,-94.0,34.2)
  for(const b of localBoxes){
    if(b.min.y>900)continue
    if(p.y+h.height>b.min.y+.05&&p.y<b.max.y-.18){
      if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&nz+rad>b.min.z&&nz-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=.68)p.y=b.max.y
        else{
          if(b.tag==='shutterGate'&&isActive&&time>noticeUntil-1.2){
            say('⏱️ 时钟快门关得太快啦！先踩金色按钮打开快门，立刻按 T 怀表时停把门冻开再走进去！',3.4)
          }
          nz=p.z;h.vel.z=0
        }
      }
    }
  }
  p.z=nz

  // Vertical floor check + automatic horizontal carry on sliding Clockwork Gears!
  let floorY=0,onTag=''
  for(const b of localBoxes){
    if(b.min.y>900)continue
    if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
      const tol=b.tag==='elevator1'?1.35:.68
      if(b.max.y<=p.y+tol&&b.max.y>floorY){
        floorY=b.max.y;onTag=b.tag
      }
    }
  }

  p.y+=h.vel.y*dt
  if(p.y<=floorY){
    const impact=-h.vel.y
    const wasAir=!h.ground
    p.y=floorY;h.vel.y=0;h.ground=true
    if(world.gearDeltas[onTag])p.x=clamp(p.x+world.gearDeltas[onTag],-35.6,35.6)
    if(wasAir&&impact>5.0)juice.land(h.actor.root,p)
  }else{
    h.ground=false
  }

  // REQUIRED TIME-FREEZE SHUTTER BUTTON on East Music-Box Gallery (24.5, 11.38, -51.0)!
  if(!st.dawnKey1&&p.y>10.5&&hypot(p.x-24.5,p.z+51.0)<1.7){
    if(st.shutterTimer<=.2){
      sound.shutterOpen()
      burst3D(V(24.5,12.2,-51.0),14,4.5)
      if(isActive&&!st.timeFrozen){
        say('⏱️ 瞬闭快门打开啦（只维持 1.4 秒）！立刻按 T 怀表时停把它冻开冲进去拿金钥！',3.4)
      }
    }
    st.shutterTimer=1.4
  }

  // Twin Fast Swinging Pendulum Hazards (100% harmless when Time-Frozen with T!)
  pendulumHitCd=max(0,pendulumHitCd-dt)
  if(isActive&&!st.timeFrozen&&pendulumHitCd<=0){
    for(const pb of world.pendulums){
      if(hypot(p.x-pb.wx,p.z-pb.z)<2.15&&abs((p.y+1.0)-pb.wy)<2.15){
        pendulumHitCd=1.2
        sound.boing()
        h.vel.set(p.x<pb.wx?-9:9,6.5,5)
        say('被飞速摆钟弹开啦！按 T 用金色怀表冻结齿轮与双摆钟再稳稳通过！',2.8)
        break
      }
    }
  }

  // Carry visual for Bear Brother
  if(h.id===3){
    if(h.carrying){
      world.clockWeight.position.set(p.x,p.y+2.28,p.z)
      world.clockWeight.rotation.y=h.rotY
    }else{
      world.clockWeight.position.copy(weightPos)
    }
  }

  // Collect Red-Ribbon Buttons
  if(isActive){
    for(const bt of world.buttons){
      if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<2.0){
        collectButton(bt)
      }
    }
  }

  const spd=hypot(h.vel.x,h.vel.z)
  if(h.id===1){
    dandyChute.visible=h.gliding
    if(h.gliding){
      dandyChute.position.set(p.x,p.y+2.15,p.z)
      dandyChute.rotation.set(sin(time*4)*.08,time*.9,cos(time*3.5)*.08)
    }
  }
  h.hugTimer=max(0,(h.hugTimer||0)-dt)
  h.actor.root.position.copy(p)
  h.actor.root.rotation.set(0,h.rotY,0)
  const act=h.carrying?'hug':(h.gliding?'cheer':h.hugTimer>0?(h.id===2?'wave':'hug'):'')
  h.actor.animate(time,dt,spd>.25,!h.ground,false,act,{speed:spd,wind:h.gliding?1.0:.15})
  h.shade.position.set(p.x,floorY+.03,p.z)
}

// ===== 5-Act Real-Time 3D Choreography & Cinema Camera! =====
const camPos=V(0,11.0,34)
const camLook=V(0,6.5,-24)

function snapCameraToHero(){
  const h=activeHero()
  const focus=h.pos.clone().add(V(0,2.2,0))
  const dir=V(sin(camYaw)*cos(camPitch),sin(camPitch),cos(camYaw)*cos(camPitch)).normalize()
  camPos.copy(focus).addScaledVector(dir,11.0)
  camPos.x=clamp(camPos.x,-35.5,35.5)
  camPos.z=clamp(camPos.z,-93.5,34.8)
  camPos.y=clamp(camPos.y,1.4,24.0)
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

function updateFinaleCinema(dt){
  endingTime+=dt

  // Periodic Festive Golden & Pink Celebration Fireworks throughout Acts 2–4!
  if(endingTime>=nextFireworkAt&&endingTime<26){
    nextFireworkAt=endingTime+1.45
    const fx=(Math.random()-.5)*22,fy=6.5+Math.random()*7.5,fz=-84-Math.random()*8
    burst3D(V(fx,fy,fz),26,8.0)
    sound.firework()
  }

  // ACT 1 (0 -> 3.6s): 4 Hero Light-Beams Converge on Clock -> 42m Velvet Curtains Sweep Open!
  if(endingTime<3.6){
    st.finaleStage=1
    setFov(60,dt)
    heroes.forEach((h,i)=>h.actor.animate(time,dt,false,false,false,i===1?'cheer':'wave'))
    const k=smoothstep(endingTime/3.6,0,1)
    const desired=V(sin(k*.4)*9.0,10.5+k*3.2,-64.0-k*6.0)
    const look=V(0,12.5-k*2.0,-94.0)
    camPos.lerp(desired,1-Math.exp(-3.5*dt))
    camLook.lerp(look,1-Math.exp(-4.0*dt))
    camera.position.copy(camPos);camera.lookAt(camLook)
    return
  }

  // ACT 2 (3.6 -> 9.0s): Towers Glide Away -> Sunbeams Flood Room + Welcome Banner Unfurls + 4 Bears Run Together & Group Hug!
  if(endingTime<9.0){
    if(finaleAct<2){
      finaleAct=2
      st.finaleStage=2
      setCinemaCaption('🎉 欢迎回家 · WELCOME HOME','欢迎回家，布布！！ ♥','四位小伙伴奔向彼此，在清晨六点的北京金光里紧紧拥抱！')
      // Place Bubu in the center of the golden sunbeam & have Mengmeng, Bunny, Bear Bro rush in!
      heroes[1].pos.set(0,0,-81.6);heroes[1].rotY=0
      heroes[0].pos.set(-7.5,0,-76.5)
      heroes[3].pos.set( 7.5,0,-76.5)
      heroes[2].pos.set(-6.5,0,-82.0)
      sound.firework()
      burst3D(V(0,5.2,-82.0),46,9.5)
    }
    const t2=clamp((endingTime-3.6)/2.5,0,1)
    const targets=[V(-1.4,0,-81.0),V(0,0,-81.8),V(2.6,0,-81.2),V(1.4,0,-81.0)]
    const starts=[V(-7.5,0,-76.5),V(0,0,-81.6),V(-6.5,0,-82.0),V(7.5,0,-76.5)]
    heroes.forEach((h,i)=>{
      h.pos.lerpVectors(starts[i],targets[i],smoothstep(t2,0,1))
      const running=(i!==1&&t2<.95)
      if(running){
        h.rotY=Math.atan2(targets[i].x-starts[i].x,targets[i].z-starts[i].z)
      }else{
        h.rotY=i===1?0:(i===0?.45:i===3?-.45:-.3)
      }
      const jumpHop=(!running&&sin(time*7+i*1.1)>.45)
      h.actor.root.position.set(h.pos.x,h.pos.y+(jumpHop?.38:0),h.pos.z)
      h.actor.root.rotation.set(0,h.rotY,0)
      h.actor.animate(time,dt,running,jumpHop,false,running?'':(i===2?'wave':'hug'),{speed:running?8:0})
    })
    setFov(58,dt)
    const ang=sin((endingTime-3.6)*.45)*.45
    const desired=V(sin(ang)*9.5,4.2,-71.8)
    const look=V(0,3.8,-86.0)
    camPos.lerp(desired,1-Math.exp(-3.4*dt))
    camLook.lerp(look,1-Math.exp(-3.8*dt))
    camera.position.copy(camPos);camera.lookAt(camLook)
    return
  }

  // ACT 3 (9.0 -> 21.6s): 9,000 km 6-Chapter Polaroid Memory Montage Film + Romantic Orbit!
  if(endingTime<21.6){
    if(finaleAct<3){
      finaleAct=3
      st.finaleStage=3
      setCinemaCaption('🎞️ 9,000 公里归途纪念影片','从悉尼到北京 · 一步一步回到你身旁','六段奇幻旅程，每一程都闪着红丝带的光芒')
    }
    const idx=min(MONTAGE_SLIDES.length-1,Math.floor((endingTime-9.0)/2.1))
    if(idx!==lastMontageIdx){
      lastMontageIdx=idx
      showMontageSlide(idx)
    }
    // Keep the 4 plush heroes celebrating joyfully in the sunlit background!
    heroes.forEach((h,i)=>{
      const hop=sin(time*5.5+i*1.3)>.55
      h.actor.root.position.y=h.pos.y+(hop?.28:0)
      h.actor.animate(time,dt,false,hop,false,i===1?'cheer':'wave')
    })
    setFov(56,dt)
    const orb=(endingTime-9.0)*.22
    const desired=V(sin(orb)*15.0,8.2,-72.0+cos(orb)*4.0)
    const look=V(0,6.2,-88.0)
    camPos.lerp(desired,1-Math.exp(-2.6*dt))
    camLook.lerp(look,1-Math.exp(-3.0*dt))
    camera.position.copy(camPos);camera.lookAt(camLook)
    return
  }

  // ACT 4 (21.6s+): Warm Family Sofa Portrait + Heartfelt Final Dialogue + Camera Shutter Flash!
  startSofaReunionDialogue()
  setFov(50,dt)
  heroes[1].actor.animate(time,dt,false,false,false,'sit')
  heroes[3].actor.animate(time,dt,false,false,false,'sit')
  heroes[0].actor.animate(time,dt,false,false,false,sin(time*2)>0?'wave':'sit')
  heroes[2].actor.animate(time,dt,false,sin(time*6)>.6,false,'wave')
  const ang=sin(endingTime*.28)*.22
  const desired=V(sin(ang)*4.4,3.8,-80.2)
  const look=V(0,3.1,-90.5)
  camPos.lerp(desired,1-Math.exp(-3.2*dt))
  camLook.lerp(look,1-Math.exp(-3.6*dt))
  camera.position.copy(camPos);camera.lookAt(camLook)
}

function updateCamera(dt){
  if(phase==='title'){
    // Warm sweeping fairytale shot down the sunlit-cream Beijing home toward the 42m Sunrise Window!
    setFov(58,dt)
    camera.position.set(sin(time*.22)*11,11.5,32.5)
    camera.lookAt(0,7.5,-45.0)
    heroes.forEach((h,i)=>h.actor.animate(time,dt,false,false,false,i===1?'cheer':i===0?'wave':''))
    return
  }
  if(phase==='ending'){
    updateFinaleCinema(dt)
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  const h=activeHero()
  if(h.inverted){
    setFov(58,dt)
    const focus=h.pos.clone().add(V(0,-1.4,0))
    const dir=V(sin(camYaw),-.34,cos(camYaw)).normalize()
    const desired=focus.clone().addScaledVector(dir,10.6)
    desired.x=clamp(desired.x,-35.5,-7.5)
    desired.z=clamp(desired.z,-68.0,20.0)
    desired.y=clamp(desired.y,3.8,11.6)
    camPos.lerp(desired,1-Math.exp(-8*dt))
    camLook.lerp(focus,1-Math.exp(-10*dt))
    camera.position.copy(camPos);camera.lookAt(camLook)
    return
  }

  setFov(h.gliding?62:BASE_FOV,dt)
  const dist=h.gliding?12.4:11.0
  const focus=h.pos.clone().add(V(0,2.2,0))
  const dir=V(sin(camYaw)*cos(camPitch),sin(camPitch),cos(camYaw)*cos(camPitch)).normalize()
  const desired=focus.clone().addScaledVector(dir,dist)
  desired.x=clamp(desired.x,-35.5,35.5)
  desired.z=clamp(desired.z,-93.5,34.8)
  desired.y=clamp(desired.y,1.4,24.0)
  camPos.lerp(desired,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos);camera.lookAt(camLook)
}

function updateReticle(){
  const el=$('reticle')
  const h=findBestHook()
  if(!h||phase!=='play'||pausedByUI){el.hidden=true;return}
  const proj=h.pos.clone().project(camera)
  if(proj.z>1){el.hidden=true;return}
  el.hidden=false
  el.style.left=clamp((proj.x*.5+.5)*innerWidth,75,innerWidth-75)+'px'
  el.style.top=clamp((-proj.y*.5+.5)*innerHeight,75,innerHeight-90)+'px'
  $('reticleLabel').textContent='F · '+h.label
}

// ===== Input Handling =====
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
  if(code==='Digit4'){switchHero(3);return}
  if(code==='Tab'){switchHero((activeIdx+1)%4);return}
  if(code==='KeyT'){toggleTimeFreeze();return}
  if(code==='KeyR'){recallTeam();return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='KeyQ'){pingObjective();return}
  if(code==='KeyH'){
    const cur=activeHero()
    if(cur.inverted){
      burst3D(cur.pos.clone().add(V(0,-1.2,0)),14,4)
      sound.blip(480)
      say(cur.name+'头朝下在倒转童话客厅里俏皮地挥挥爪子：哈哈，好神奇的倒转房间！✨',2.6)
      return
    }
    const pal=heroes.find((o,i)=>i!==activeIdx&&!o.inverted&&o.pos.distanceTo(cur.pos)<4.4)
    cur.hugTimer=1.8
    burst3D(cur.pos.clone().add(V(0,1.5,0)),18,4.8)
    sound.discover()
    if(pal){
      pal.hugTimer=1.8
      cur.rotY=Math.atan2(pal.pos.x-cur.pos.x,pal.pos.z-cur.pos.z)
      pal.rotY=cur.rotY+PI
      const ids=[cur.id,pal.id].sort().join('-')
      const line=ids==='1-3'
        ?'布布靠在熊哥哥怀里笑眯眯蹭了蹭——就像即将拍下的清晨团圆合影一样 ♥'
        :ids==='0-1'
          ?'萌萌和布布紧紧拥抱：跨越九千公里，终于一起站在北京家里啦 ♥'
          :cur.name+'和'+pal.name+'开心击掌抱抱：06:00 之前我们一定来得及！✨'
      say(line,3.0)
    }else{
      say(cur.name+'挥着小爪子给大家打气：全员冲呀，迎接清晨六点大团圆！✨',2.4)
    }
    return
  }
  if(code==='Space'){activeHero().jumpBuf=.16}
}

addEventListener('keydown',e=>{
  if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  if(!keys.has(e.code)){keys.add(e.code);handleKey(e.code)}
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();stickX=stickY=0})

let dragging=false,lastX=0,lastY=0
canvas.onpointerdown=e=>{
  if(phase!=='play'||pausedByUI)return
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
  keys.add('Space')
  activeHero().jumpBuf=.16
}
$('jumpBtn').onpointerup=$('jumpBtn').onpointercancel=()=>{keys.delete('Space')}
$('fBtn').onclick=()=>{sound.unlock();fireHoodieStrings()}
$('use').onclick=()=>{sound.unlock();actionFn?.()}

// ===== Start Final Chapter =====
$('start').onclick=()=>{
  sound.unlock()
  sound.clockAdvance()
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
  if(!st.dawnKey1&&!st.dawnKey2&&!st.completed){
    story.sayDialogue([
      {who:'bro',place:'北京的家 · 凌晨 05:00 童话客厅',text:'布布！萌萌！你们终于从阳台安全翻进来啦！我和跳跳连热可可和欢迎蛋糕都摆在日出窗前的茶几上了！'},
      {who:'bunny',place:'北京的家 · 凌晨 05:00 童话客厅',text:'离爸爸妈妈六点起床只剩最后一小时啦！东翼黄金发条钟楼的齿轮和 1.5 秒瞬闭快门转得飞快，西翼客厅还整排倒挂在了天花板上！'},
      {who:'meng',place:'北京的家 · 凌晨 05:00 童话客厅',text:'看我的金色怀表！按 T 就能暂停时间——冻住高速齿轮、双摆钟、摇摆吊灯，还有踩按钮后 1.4 秒就关上的金库快门！'},
      {who:'bubu',place:'北京的家 · 凌晨 05:00 童话客厅',text:'拿回东、西两把金钥后，四个人一起点亮北殿心形台（熊哥哥记得搬上金色大钟锤压底哦），拉开 06:00 的日出大窗帘回家大团圆！'}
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
    bgm.setMood(phase==='ending'||st.completed?'sunrise':st.timeFrozen?'freeze':'default')
  }
  guide.update(dt)
  juice.step(heroes.map(h=>h.actor.root),dt)
  if(time>noticeUntil)$('line').hidden=true

  // Golden Pocket-Watch Energy & East Vault Fast-Closing Shutter Countdown!
  if(phase==='play'&&!pausedByUI){
    if(st.timeFrozen){
      watchEnergy=max(0,watchEnergy-WATCH_DRAIN*dt)
      if(watchEnergy<=0){
        st.timeFrozen=false
        sound.timeFreeze(false)
        $('freezeFx').classList.remove('on')
        $('watchHud').classList.remove('frozen')
        $('tBtn').classList.remove('active')
        say('怀表能量用完啦，稍等片刻就会自动充满！',2.0)
      }
    }else{
      watchEnergy=min(1,watchEnergy+WATCH_REFILL*dt)
      if(st.shutterTimer>0)st.shutterTimer=max(0,st.shutterTimer-dt)
    }
  }

  const focusPos=phase==='title'?V(0,2,22):phase==='ending'?V(0,5,-84):activeHero().pos
  world.update(time,pausedByUI?0:dt,st,focusPos)

  if(phase==='play'&&!pausedByUI){
    const grappling=updateGrapple()
    heroes.forEach((h,i)=>{
      if(grappling&&i===0)return
      stepHero(h,i===activeIdx,dt)
    })
    const cur=activeHero()
    activeRing.visible=true
    activeRing.position.set(cur.pos.x,cur.inverted?cur.pos.y-.06:cur.pos.y+.05,cur.pos.z)
    activeRing.scale.setScalar(1+.06*sin(time*5))
    updatePedestals(dt)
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
