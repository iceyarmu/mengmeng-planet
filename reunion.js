import * as T from 'three'
import {disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBubu} from './bubu-actor.js'
import {buildBunny} from './airport-world.js'
import {buildReunionWorld} from './reunion-world.js'
import {createReunionSound} from './reunion-sound.js'
import {createStoryCore,createWayfinder,createJumpJuice,setupMysteryIntro} from './story-core.js'
import {createStoryBgm} from './story-bgm.js'
import {saveStoryProgress} from './world-save.js'
import {rememberMoment} from './memories.js'
import {upgradeScene} from './cinema.js'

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

const camera=new T.PerspectiveCamera(56,1,.08,195)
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

// ===== Build 3D 5:00 AM Dawn Foyer & Living Hall =====
const world=buildReunionWorld()
upgradeScene(renderer,world.scene,{exposure:.94,envIntensity:.14})
const guide=createWayfinder(world.scene)
const juice=createJumpJuice(world.scene)

// ===== Persistent Final Chapter State =====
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
  realDocTitle:'凌晨五点的最后冒险 · 推开北京家门大团圆 · 布布回家记',
  mysteryDocTitle:'？？？ · 最终未知篇章',
  mysterySmall:'未知篇章 · 06 / 06（终章）',
  mysteryHeading:'？？？？',
  mysterySigil:'🌅',
  mysteryLead:'距离天亮只剩下最后一个小时，微光正悄悄漫过窗沿……亲手开启这最终一章，揭晓归途的终点吧。',
  mysteryHint:'开始游玩后，终章真名将缓缓显现',
  mysteryStartText:'✨ 踏入未知的最终章',
  revealEyebrow:'布布回家记 · 最终章',
  revealTitle:'凌晨五点的最后冒险 · 大团圆',
  revealSubtitle:'05:00 → 06:00 AM',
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
  new T.SphereGeometry(1.1,18,12,0,PI*2,0,PI*.55),
  new T.MeshBasicMaterial({color:0xfffcf2,transparent:true,opacity:.88,side:T.DoubleSide})
)
chuteDome.position.y=1.0;dandyChute.add(chuteDome)
const chuteRim=new T.Mesh(
  new T.TorusGeometry(1.04,.07,8,24),
  new T.MeshBasicMaterial({color:0xffe28a,transparent:true,opacity:.92})
)
chuteRim.rotation.x=PI/2;chuteRim.position.y=1.0;dandyChute.add(chuteRim)
dandyChute.visible=false

// Ground shadows & Active-Hero Highlight Halo
const shadowMat=new T.MeshBasicMaterial({color:0x0b081c,transparent:true,opacity:.32,depthWrite:false})
const heroRingColors=[0x58c2ff,0xff5978,0xff9cc2,0xffc24d]
const activeRing=new T.Mesh(
  new T.RingGeometry(.62,.88,28),
  new T.MeshBasicMaterial({color:0x58c2ff,side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false})
)
activeRing.rotation.x=-PI/2
world.scene.add(activeRing)

const HERO_SPECS=[
  {id:0,name:'萌萌',tag:'meng',actor:mengActor,start:V(-1.1,0,16.4),height:1.90,radius:.52,speed:8.6,jump:12.6,doubleJump:0,maxJumps:1},
  {id:1,name:'布布',tag:'bubu',actor:bubuActor,start:V(1.1,0,16.4),height:2.12,radius:.54,speed:8.5,jump:12.8,doubleJump:0,maxJumps:1},
  {id:2,name:'小兔子跳跳',tag:'bunny',actor:bunnyActor,start:V(-3.4,0,17.2),height:1.78,radius:.48,speed:9.1,jump:15.2,doubleJump:14.2,maxJumps:2},
  {id:3,name:'熊哥哥',tag:'bro',actor:broActor,start:V(3.4,0,17.2),height:2.05,radius:.56,speed:7.6,jump:11.6,doubleJump:0,maxJumps:1}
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
    inverted:false, // True 3D Upside-Down Ceiling Gravity!
    carrying:false, // Bear Brother carries Golden Clock Weight!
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
const fxGeo=new T.SphereGeometry(.14,8,8)
const fxMats=[0xffe184,0x7af2ff,0xff8ba8,0xd49eff,0xffffff].map(c=>new T.MeshBasicMaterial({color:c}))
function burst3D(pos,n=18,spd=5.8){
  for(let i=0;i<n;i++){
    const m=new T.Mesh(fxGeo,fxMats[i%fxMats.length])
    m.position.copy(pos)
    world.scene.add(m)
    const a=Math.random()*PI*2,up=2+Math.random()*spd
    fxPool.push({m,v:V(cos(a)*spd*.65,up,sin(a)*spd*.65),life:.6+Math.random()*.45})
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

// ===== Golden Pocket-Watch Time-Freeze Energy (0..1) =====
let watchEnergy=1.0
const WATCH_DRAIN=1/6.5  // 6.5 full seconds of Time-Freeze!
const WATCH_REFILL=1/4.2

function toggleTimeFreeze(){
  if(phase!=='play'||pausedByUI)return
  if(!st.timeFrozen){
    if(watchEnergy<.18){
      say('金色怀表能量恢复中，稍等一秒再按 T 时停吧~',2.0)
      return
    }
    st.timeFrozen=true
    sound.timeFreeze(true)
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

// ===== Clock Weight Position (for Bear Brother!) =====
const weightPos=V(-3.5,0,-9.8)

// ===== Shared State =====
let phase='title' // 'title' | 'play' | 'ending'
let time=0
let noticeUntil=0
let grapple=null // {hook, start, dur, origin, dest, invertArc}
let actionFn=null
let camYaw=0
let camPitch=.18
let endingTime=0
let endingShotTaken=false
let pendulumHitCd=0
const CEIL_Y=12.6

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
  if(!silent){
    sound.swap(idx)
    const tips=[
      '白帽绳荡钩（F）· 拉开六点窗帘',
      '空中长按空格展开蒲公英滑翔伞',
      '超高二段跳（连按空格）',
      '搬运重型金色钟锤压住金心台（E）'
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
    if(h.inverted)return // Leave ceiling explorer undisturbed
    if(world.pedestals[i]?.lit)return // Keep heroes holding lit Heart Pedestals in place!
    const offs=[[-1.7,.9],[1.7,.9],[-1.2,1.8],[1.2,1.8]][i]
    h.pos.set(
      clamp(cur.pos.x+offs[0],-25,25),
      cur.pos.y+.1,
      clamp(cur.pos.z+offs[1],-23,23)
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

// ===== Dynamic Objective & Clock HUD =====
function getCurrentGoal(){
  if(!st.dawnKey1||!st.dawnKey2){
    const need1=!st.dawnKey1,need2=!st.dawnKey2
    return {
      zone:'✨ 最终章 · 凌晨五点北京客厅',
      place:'寻回两把清晨金钥（'+st.keysFound+'/2）',
      goal:need1&&need2
        ?'东翼按 T 怀表时停过飞转齿轮+布布滑翔找金钥 #1；西翼踩紫色垫倒走天花板找金钥 #2！'
        :need1
          ?'已拿到西翼倒转星辰金钥！再去东翼按 T 时停过齿轮，切 2 布布乘气流滑翔拿金钥 #1！'
          :'已拿到东翼时停发条金钥！再去西翼踩紫色重力垫倒走天花板，用萌萌帽绳或小兔二段跳拿金钥 #2！',
      nudge:'东侧有上下升降电梯、旋转齿轮和上升气流（适合 T 时停 + 2 布布滑翔）；西侧有紫色重力倒转垫（按 E 倒走天花板！）。',
      full:'① 东翼金钥：切 2 布布站上东侧黄色升降梯，升到高处按 T 时停冻结齿轮与钟摆 → 跑过齿轮跳进金光气流长按空格滑翔上音乐盒高台按 E！② 西翼金钥：切 1 萌萌（或 3 小兔）站西侧紫色垫按 E 倒走天花板 → 按 F 荡过水晶吊灯（或小兔二段跳）按 E 拿到星辰金钥！'
    }
  }
  const litCount=world.pedestals.filter(p=>p.lit).length
  if(!st.allPedestalsLit){
    const missing=world.pedestals.filter(p=>!p.lit).map(p=>p.label).join('、')
    return {
      zone:'✨ 北侧晨光大舞台 · 05:55 AM',
      place:'四熊同心点亮家庭心形台（'+litCount+'/4）',
      goal:'还差：'+missing+'！（1 萌萌 F 荡蓝台 · 2 布布气流滑红台 · 3 小兔二段跳粉台 · 4 熊哥哥搬金锤压金台）',
      nudge:'北侧屏障已消散！四位伙伴各自用专属技能登上对应颜色的心形台并原地留守。',
      full:'按 4 切熊哥哥搬金锤放上左前金心台 → 按 3 切小兔二段跳上左侧高粉台 → 按 2 切布布借中央气流滑翔上右侧高红台 → 按 1 切萌萌按 F 荡上中央高蓝台！'
    }
  }
  if(!st.completed){
    return {
      zone:'🌅 05:58 AM · 就在这一刻！',
      place:'四座心形台全部点亮！拉开六点晨光窗帘！',
      goal:'按 1 切萌萌站在蓝心台上，面向巨大红丝绒窗帘按 F 甩出白帽绳，迎接清晨 6:00 北京金光与大团圆！',
      nudge:'红丝绒大窗帘上方亮起了最耀眼的金色挂钩，切萌萌按 F 拉开它吧！',
      full:'按 1 切萌萌面对北侧大窗帘，按 F 甩出白帽绳拉开窗帘，迎来《布布回家记》最终 6:00 AM 大团圆！'
    }
  }
  return {
    zone:'🌅 北京清晨 06:00 · 布布回家大团圆！',
    place:'全 6 章完美通关 · 布布已永久入住「萌萌的家」！',
    goal:'可以自由在阳光客厅里玩怀表时停、倒转天花板收集全 6 颗纽扣，或回「萌萌的家」看新住户布布！',
    nudge:'别忘了东侧高空风柱、西侧倒转天花板地毯与水晶吊灯下方藏着的红丝带纽扣！',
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
  $('watchLabel').innerHTML=(st.timeFrozen?'⏸️ 时停生效中 ':'🕰️ 怀表时停 ')+'<kbd>T</kbd>'

  const foot=document.querySelector('#hud footer')
  if(foot)foot.hidden=story.isTalking()
}

// ===== Journal Button =====
$('journalBtn').onclick=()=>{
  const g=getCurrentGoal()
  const cps=[
    {label:'客厅中央入口',go:()=>{
      const h=activeHero();h.inverted=false;h.pos.set(0,.2,16.0);h.vel.set(0,0,0)
    }},
    {label:'东翼时钟齿轮口',go:()=>{
      const h=activeHero();h.inverted=false;h.pos.set(11.5,2.3,7.0);h.vel.set(0,0,0)
    }},
    {label:'西翼重力倒转垫',go:()=>{
      const h=activeHero();h.inverted=false;h.pos.set(-15.5,.5,10.5);h.vel.set(0,0,0)
    }}
  ]
  if(st.dawnKey1&&st.dawnKey2){
    cps.push({label:'北侧四熊大舞台',go:()=>{
      const h=activeHero();h.inverted=false;h.pos.set(0,.2,-9.5);h.vel.set(0,0,0)
    }})
  }
  story.openJournal({
    title:'凌晨五点的最后冒险 · 大团圆',
    stageName:g.place,
    nudgeHint:g.nudge,
    fullHint:g.full,
    buttonsCount:st.buttons.length,
    buttonsTotal:6,
    hasSydneyPhoto:st.photoEast,
    hasBeijingPhoto:st.photoWest||st.completed,
    sydneyLockText:'藏在东翼高空音乐盒画廊里的珍藏拍立得',
    beijingLockText:'藏在西翼倒转天花板尽头（或 6:00 团圆解锁）',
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
  if(!st.dawnKey1){
    target=V(20.5,10.8,-17.5)
    tip='红丝带指向：东翼高台【时停发条金钥】（按 T 时停过齿轮 + 布布滑翔！）'
  }else if(!st.dawnKey2){
    target=activeHero().inverted?V(-18.0,11.0,-16.5):V(-15.5,1.0,8.5)
    tip=activeHero().inverted?'红丝带指向：天花板北侧【倒转星辰金钥】！':'红丝带指向：西侧紫色重力倒转垫（按 E 倒走天花板！）'
  }else if(!st.allPedestalsLit){
    const nextPed=world.pedestals.find(p=>!p.lit)
    if(nextPed){
      target=nextPed.pos.clone().add(V(0,1.2,0))
      tip='红丝带指向：还未点亮的【'+nextPed.label+'】！'
    }
  }else if(!st.completed){
    target=V(0,7.4,-22.6)
    tip='红丝带指向：清晨六点红丝绒大窗帘挂钩（按 1 切萌萌按 F / E 拉开！）'
  }else{
    tip='清晨 06:00 已完美大团圆！布布已永久入住「萌萌的家」啦 ♥'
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
  if(activeIdx!==0)return null
  const p=heroes[0].pos
  // Always prioritize the Grand 6:00 AM Sunrise Curtain Cord once all 4 pedestals are lit!
  const sunriseHook=world.hooks.find(h=>h.id==='sunrise-cord'&&h.active)
  if(sunriseHook&&!heroes[0].inverted&&p.distanceTo(sunriseHook.pos)<=sunriseHook.radius){
    return sunriseHook
  }
  let best=null,bestD=999
  for(const h of world.hooks){
    if(!h.active)continue
    if(h.id==='ceil-hook'&&!heroes[0].inverted)continue
    if(h.id!=='ceil-hook'&&heroes[0].inverted)continue
    if(h.id==='meng-stage-hook'&&p.y>4.5&&hypot(p.x,p.z+15.2)<3.0)continue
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
  if(h.id==='ceil-hook'){
    dest=m.pos.z>-5.4?V(-18.0,CEIL_Y,-10.2):V(-18.0,CEIL_Y,-1.0)
    invertArc=true
  }else if(h.id==='meng-stage-hook'){
    dest=V(0,5.32,-15.2)
  }
  grapple={hook:h,start:time,dur:h.kind==='finale'?.78:.62,origin:m.pos.clone(),dest,invertArc}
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
    m.pos.y+=(grapple.invertArc?-1:1)*sin(t*PI)*2.2
    m.vel.set(0,0,0)
  }

  if(t>=1){
    const hookId=grapple.hook.id
    grapple=null
    cords.forEach(c=>c.visible=false)
    if(hookId==='sunrise-cord'){
      triggerGrandReunion()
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

// ===== Pedestal Evaluation (4-Hero True Stay-in-Place Ensemble!) =====
function updatePedestals(){
  if(!st.dawnKey1||!st.dawnKey2)return
  const prevAll=st.allPedestalsLit
  let litNow=0
  world.pedestals.forEach((ped,i)=>{
    const wasLit=ped.lit
    const h=heroes[i]
    let ok=false
    if(i===3){
      // Bear Brother OR Golden Clock Weight resting on Amber Pedestal!
      const wOn=(!h.carrying)&&hypot(weightPos.x-ped.pos.x,weightPos.z-ped.pos.z)<2.2
      const broOn=(!h.inverted)&&hypot(h.pos.x-ped.pos.x,h.pos.z-ped.pos.z)<2.0&&abs(h.pos.y-ped.pos.y)<1.0
      ok=wOn||broOn
    }else{
      ok=(!h.inverted)&&hypot(h.pos.x-ped.pos.x,h.pos.z-ped.pos.z)<2.0&&abs(h.pos.y-ped.pos.y)<1.1
    }
    ped.lit=ok||st.allPedestalsLit||st.completed
    if(ped.lit)litNow++
    if(ped.lit&&!wasLit&&!st.completed){
      sound.pedestalLit(litNow-1)
      burst3D(ped.pos.clone().add(V(0,1.2,0)),24,6)
      story.celebrate(ped.label+' 点亮啦！（'+litNow+'/4）','继续让其余伙伴站上自己的心形台！','💛')
      updateHud()
    }
  })
  if(litNow>=4||st.completed)st.allPedestalsLit=true
  if(st.allPedestalsLit&&!prevAll&&!st.completed){
    persist()
    sound.clockAdvance()
    burst3D(V(0,7.4,-22.6),30,7)
    story.watchReveal(V(0,7.2,-9.5),V(0,7.4,-22.6),1.75)
    story.celebrate('四座心形台齐明 · 05:58 AM！','四台已锁定！按 1 切萌萌按 F（或按 E）拉开清晨六点红丝绒大窗帘！！','🌅')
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

  // 0) GRAND 6:00 AM SUNRISE CURTAIN PULL (also triggerable cleanly with E or clicking button when all 4 pedestals lit!)
  if(st.allPedestalsLit&&!st.completed&&!h.inverted&&p.z<-6.0){
    if(activeIdx===0){
      return offer('甩出白帽绳（F / E）拉开清晨 6:00 金色窗帘！！',fireHoodieStrings)
    }
    return offer('切到萌萌（1）拉开清晨 6:00 金色窗帘！',()=>{
      switchHero(0)
      say('已切回萌萌！按 F 或 E 拉开红丝绒窗帘迎接清晨六点大团圆！！',2.8)
    })
  }

  // 1) West Gravity Pad on Floor (-15.5, 0, 8.5) -> Flip UPSIDE DOWN onto Ceiling!
  if(!h.inverted&&p.y<1.5&&near(-15.5,8.5,2.6)){
    return offer('踩上紫色重力垫 · 翻转走到倒转天花板！',()=>{
      h.inverted=true
      h.pos.set(-18.0,CEIL_Y,7.5)
      h.vel.set(0,0,0)
      h.rotY=PI
      sound.gravityFlip(true)
      burst3D(V(-18.0,CEIL_Y-1.0,7.5),22,5.5)
      say('翻转到天花板上啦！头朝下往前走，用萌萌帽绳（F）荡过水晶吊灯或小兔二段跳找金钥 #2！',3.6)
    })
  }

  // 2) Return Gravity Pad on North Inverted Ceiling (-18.0, 12.6, -11.2) OR South Ceiling (-18.0, 12.6, 8.5)!
  if(h.inverted&&(near(-18.0,-11.2,2.8)||near(-18.0,8.5,2.6))){
    return offer('踩上青色还原垫 · 翻转回到正常地面！',()=>{
      const targetZ=p.z<0?-11.2:8.5
      h.inverted=false
      h.pos.set(-15.5,.3,targetZ)
      h.vel.set(0,0,0)
      sound.gravityFlip(false)
      burst3D(h.pos.clone().add(V(0,1.0,0)),18,5)
    })
  }

  // 3) Golden Dawn Key #1 on East High Music-Box Gallery (20.5, 9.38, -17.5)
  if(!st.dawnKey1&&!h.inverted&&p.y>8.4&&near(20.5,-17.5,3.2)){
    return offer('拾起东翼【时停发条金钥】！',()=>{
      st.dawnKey1=true
      persist()
      sound.clockAdvance()
      burst3D(V(20.5,10.8,-17.5),30,7)
      if(st.dawnKey2){
        story.watchReveal(V(0,6.8,3.2),V(0,4.5,-13.5),1.75)
        story.celebrate('两把清晨金钥集齐 · 北侧大舞台开启！','时间来到 05:45！快去北侧四座心形台集合四位伙伴吧！','🔑')
      }else{
        story.celebrate('找到【时停发条金钥】！（1/2）','大挂钟前进到 05:25！再去西翼踩紫色垫倒走天花板找第二把金钥！','🔑')
      }
      updateHud()
    })
  }

  // 4) Golden Dawn Key #2 on North Inverted Ceiling (-18.0, 12.6, -16.5)
  if(!st.dawnKey2&&h.inverted&&near(-18.0,-16.5,3.4)){
    return offer('拾起倒转天花板【星辰金钥】！',()=>{
      st.dawnKey2=true
      persist()
      sound.clockAdvance()
      burst3D(V(-18.0,11.0,-16.5),30,7)
      if(st.dawnKey1){
        story.watchReveal(V(0,6.8,3.2),V(0,4.5,-13.5),1.75)
        story.celebrate('两把清晨金钥集齐 · 北侧大舞台开启！','踩旁边青色还原垫回到地面，去北侧大舞台点亮四座心形台吧！','🔑')
      }else{
        story.celebrate('找到【倒转星辰金钥】！（1/2）','大挂钟前进到 05:25！踩青色垫返回地面，再去东翼时停齿轮厅找金钥 #1！','🔑')
      }
      updateHud()
    })
  }

  // 5) Bear Brother carries & places Golden Clock Weight onto Amber Pedestal!
  if(activeIdx===3&&h.carrying){
    return offer('放下金色钟锤（可压住熊哥哥金心台！）',()=>{
      h.carrying=false
      weightPos.set(
        clamp(p.x+sin(h.rotY)*1.5,-24,24),
        0,
        clamp(p.z+cos(h.rotY)*1.5,-22,22)
      )
      world.clockWeight.position.copy(weightPos)
      sound.drop()
      burst3D(weightPos.clone().add(V(0,.7,0)),12,3.8)
    })
  }
  if(!h.carrying&&!h.inverted&&p.y<1.2&&near(weightPos.x,weightPos.z,2.5)){
    return offer(activeIdx===3?'搬起金色大钟锤':'（大钟锤太沉了，按 4 切熊哥哥来搬！）',()=>{
      if(activeIdx!==3){
        say('金色钟锤只有大力士熊哥哥搬得动！按 4 切熊哥哥搬到金心台上压住吧！',2.8)
        return
      }
      h.carrying=true
      sound.lift()
      say('抱起金色钟锤啦！搬到左前方发光的「熊哥哥 · 金心台」按 E 放下吧！',2.8)
    })
  }

  // 6) Polaroids
  if(!st.photoEast&&!h.inverted&&p.y>8.4&&near(23.2,-19.2,2.8)){
    return offer('拾起东翼音乐盒高台的珍藏拍立得',()=>{
      st.photoEast=true;persist();sound.discover()
      burst3D(V(23.2,10.3,-19.2),22,6)
      story.celebrate('收集到悉尼夜车珍藏拍立得！','旅程起点的真实照片已贴进《布布回家手账》','📷')
    })
  }
  if(!st.photoWest&&h.inverted&&near(-21.8,-17.8,3.2)){
    return offer('拾起倒转天花板尽头的珍藏合影',()=>{
      st.photoWest=true;persist();sound.discover()
      burst3D(V(-21.8,11.2,-17.8),22,6)
      story.celebrate('收集到珍藏回家合影！','温暖的重逢回忆已收入《布布回家手账》','📷')
    })
  }
}

// ===== GRAND 6:00 AM BEIJING SUNRISE REUNION FINALE!! =====
function triggerGrandReunion(){
  if(st.completed)return
  st.completed=true
  st.timeFrozen=false
  $('freezeFx').classList.remove('on')
  $('watchHud').classList.remove('frozen')
  persist()

  phase='ending'
  endingTime=0
  endingShotTaken=false
  $('hud').hidden=true
  $('reticle').hidden=true
  $('use').hidden=true
  dandyChute.visible=false

  // Seat ALL 4 Plush Bears warmly on & beside the iconic Beijing Family Sofa beneath the 6:00 AM Sunrise!
  // Echoing REAL PHOTO #2 (bubu-home.jpg): Bubu nestled warmly right next to Bear Brother!!
  heroes.forEach(h=>{h.inverted=false;h.gliding=false;h.carrying=false})
  heroes[1].pos.set(-.55,1.62,-20.9);heroes[1].rotY=0.08  // 布布 sitting right next to Bear Brother!
  heroes[3].pos.set(-2.05,1.62,-20.9);heroes[3].rotY=-.08 // 熊哥哥 right beside Bubu!
  heroes[0].pos.set(1.25,1.62,-20.9);heroes[0].rotY=-.12  // 萌萌 right beside Bubu!
  heroes[2].pos.set(2.65,1.62,-20.9);heroes[2].rotY=-.22  // 小兔子跳跳 cheering beside them!

  heroes.forEach(h=>{
    h.actor.root.position.copy(h.pos)
    h.actor.root.rotation.set(0,h.rotY,0)
    h.shade.visible=false
  })
  activeRing.visible=false

  sound.sixOClockChime()
  burst3D(V(0,4.5,-20.8),46,9)

  story.sayDialogue([
    {who:'radio',place:'北京的家 · 墙上的大挂钟',text:'当——当——当——清晨 06:00 整！红丝绒窗帘缓缓拉开，金色的北京晨光洒满了整个客厅！'},
    {who:'bubu',place:'北京的家 · 客厅沙发上',text:'（深深靠进熊哥哥和萌萌中间，微微抬头笑了起来）从悉尼那辆漆黑的后座，到悉尼港、太平洋绘本、北京机场、清晨阳台……九千公里的路，我终于回到家了！'},
    {who:'bro',place:'北京的家 · 客厅沙发上',text:'欢迎回家，布布！以后沙发最暖和的这一角永远留给你，再也不会把你落下了！'},
    {who:'meng',place:'北京的家 · 客厅沙发上',text:'嘘——听！卧室里传来了爸爸妈妈起床的脚步声！快摆好最可爱的微笑——今天早上，萌萌的家多了一位永远的新家人啦！'},
    {who:'bunny',place:'北京的家 · 客厅沙发上',text:'耶！咔嚓——这张 06:00 的全家团圆照，我们一定会永远珍藏的！♥'}
  ],showGrandEndingCard)
}

function showGrandEndingCard(){
  const body=
    '跨越 9,000 公里与南北半球，历经 6 个独一无二的奇妙章节——\n'+
    '从悉尼漆黑的车后座出发，听见跨海电波、扬帆悉尼港、跃入太平洋绘本、在 T3 机场重逢、翻越清晨阳台微型森林，终于在 06:00 的北京金色晨光里推开了家门！\n\n'+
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
  addB('继续在清晨阳光客厅自由玩耍',()=>{
    phase='play';$('hud').hidden=false;activeRing.visible=true
    heroes.forEach(h=>h.shade.visible=true)
    updateHud()
  })
  addB('打开 📖 布布回家手账',()=>{
    phase='play';$('hud').hidden=false;activeRing.visible=true
    heroes.forEach(h=>h.shade.visible=true)
    updateHud();$('journalBtn').click()
  })
  $('endModal').showModal()
}

// ===== Physics Stepping (Normal + True 3D Upside-Down Ceiling Gravity + Time-Freeze Gears + Bubu Glide!) =====
function onInvertedCeilingDeck(x,z,rad){
  const inX=(x+rad>-23.5&&x-rad<-12.5)
  const onSouth=(z+rad>-2.5&&z-rad<11.5)
  const onNorth=(z+rad>-19.3&&z-rad<-8.3)
  return inX&&(onSouth||onNorth)
}

function stepHero(h,isActive,dt){
  const p=h.pos
  const rad=h.radius

  // 1) Horizontal input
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

  const moveSpd=(h.gliding?h.speed*1.12:h.carrying?h.speed*.84:h.speed)
  h.vel.x=damp(h.vel.x,moveX*moveSpd,h.ground?13:4.5,dt)
  h.vel.z=damp(h.vel.z,moveZ*moveSpd,h.ground?13:4.5,dt)

  // ===== BRANCH A: TRUE 3D UPSIDE-DOWN CEILING GRAVITY! =====
  if(h.inverted){
    if(h.ground){h.coyote=.14;h.jumpsLeft=h.maxJumps}else{h.coyote=max(0,h.coyote-dt)}
    h.jumpBuf=max(0,h.jumpBuf-dt)
    if(isActive&&h.jumpBuf>0){
      if(h.coyote>0){
        h.vel.y=-h.jump // Jump DOWNWARD away from ceiling!
        h.ground=false;h.coyote=0;h.jumpBuf=0;h.jumpsLeft=max(0,h.maxJumps-1)
        sound.jump(h.tag)
      }else if(h.id===2&&h.jumpsLeft>0){
        h.vel.y=-h.doubleJump
        h.jumpBuf=0;h.jumpsLeft--
        sound.doubleJump()
        burst3D(p.clone().add(V(0,-.3,0)),10,3.5)
      }
    }
    h.vel.y=min(28,h.vel.y+34*dt) // Gravity pulls UPWARD toward ceiling!
    p.x=clamp(p.x+h.vel.x*dt,-23.2,-12.8)
    p.z=clamp(p.z+h.vel.z*dt,-19.0,11.2)
    p.y+=h.vel.y*dt

    if(onInvertedCeilingDeck(p.x,p.z,rad)&&p.y>=CEIL_Y&&h.vel.y>=0){
      p.y=CEIL_Y;h.vel.y=0;h.ground=true
    }else{
      h.ground=false
    }
    // Gentle safety return if hero falls off the ceiling gap!
    if(p.y>15.2){
      h.inverted=false
      p.set(-15.5,.5,8.5);h.vel.set(0,0,0)
      sound.gravityFlip(false)
      say('从天花板缝隙飘落回紫色重力垫啦！试试用萌萌 F 荡吊灯或小兔二段跳过去！',2.8)
    }

    // Collect inverted buttons!
    if(isActive){
      for(const bt of world.buttons){
        if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<2.1){
          collectButton(bt)
        }
      }
    }

    const spd=hypot(h.vel.x,h.vel.z)
    h.actor.root.position.copy(p)
    h.actor.root.rotation.set(0,h.rotY,PI,'YXZ') // Truly UPSIDE DOWN feet touching ceiling!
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

  // Bubu holds Space in mid-air to glide with silky Dandelion Parachute!
  const holdGlide=(isActive&&h.id===1&&!h.ground&&keys.has('Space')&&h.vel.y<3.5)
  if(holdGlide&&!h.gliding){
    h.gliding=true;sound.glideWhoosh()
  }else if(!keys.has('Space')||h.ground){
    h.gliding=false
  }

  let inUpdraft=false
  if(h.gliding){
    for(const u of world.updrafts){
      if(hypot(p.x-u.x,p.z-u.z)<u.r&&p.y>=u.minY-.8&&p.y<=u.maxY){
        inUpdraft=true
        h.vel.y=damp(h.vel.y,6.8,5.5,dt)
      }
    }
    if(!inUpdraft)h.vel.y=max(-2.6,h.vel.y-9.5*dt)
  }else{
    h.vel.y=max(-32,h.vel.y-34*dt)
  }

  // Horizontal collisions
  let nx=clamp(p.x+h.vel.x*dt,-26.6,26.6)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+h.height>b.min.y+.05&&p.y<b.max.y-.18){
      if(nx+rad>b.min.x&&nx-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=.62)p.y=b.max.y
        else{nx=p.x;h.vel.x=0}
      }
    }
  }
  p.x=nx

  let nz=clamp(p.z+h.vel.z*dt,-24.4,24.4)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+h.height>b.min.y+.05&&p.y<b.max.y-.18){
      if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&nz+rad>b.min.z&&nz-rad<b.max.z){
        const stepH=b.max.y-p.y
        if(stepH>0&&stepH<=.62)p.y=b.max.y
        else{nz=p.z;h.vel.z=0}
      }
    }
  }
  p.z=nz

  // Vertical floor check (smoothly rides moving vertical elevator & gears without ever clipping!)
  let floorY=0
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
      const tol=b.tag==='elevator1'?1.15:.65
      if(b.max.y<=p.y+tol&&b.max.y>floorY)floorY=b.max.y
    }
  }

  p.y+=h.vel.y*dt
  if(p.y<=floorY){
    const impact=-h.vel.y
    const wasAir=!h.ground
    p.y=floorY;h.vel.y=0;h.ground=true
    if(wasAir&&impact>5.0)juice.land(h.actor.root,p)
  }else{
    h.ground=false
  }

  // Swinging Pendulum Hazard (harmless when Time-Frozen with T!)
  pendulumHitCd=max(0,pendulumHitCd-dt)
  if(isActive&&!st.timeFrozen&&pendulumHitCd<=0){
    const pb=world.pendulumPos
    if(hypot(p.x-pb.x,p.z-pb.z)<1.95&&abs((p.y+1.0)-pb.y)<1.95){
      pendulumHitCd=1.2
      sound.boing()
      h.vel.set(p.x<pb.x?-9:9,6.5,5)
      say('被巨型摆钟弹开啦！按 T 用金色怀表暂停时间再从容通过吧！',2.6)
    }
  }

  // Carry visual for Bear Brother
  if(h.id===3){
    if(h.carrying){
      world.clockWeight.position.set(p.x,p.y+2.25,p.z)
      world.clockWeight.rotation.y=h.rotY
    }else{
      world.clockWeight.position.copy(weightPos)
    }
  }

  // Collect Red-Ribbon Buttons
  if(isActive){
    for(const bt of world.buttons){
      if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<1.85){
        collectButton(bt)
      }
    }
  }

  // Mesh sync & animations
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

// ===== Camera =====
const camPos=V(0,7.5,27)
const camLook=V(0,3.2,8)

function updateCamera(dt){
  if(phase==='title'){
    camera.position.set(sin(time*.22)*11,10.5,25.5)
    camera.lookAt(0,5.5,-6)
    heroes.forEach((h,i)=>h.actor.animate(time,dt,false,false,false,i===1?'cheer':i===0?'wave':''))
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    // All 4 plush heroes sitting warmly on the Beijing Sofa basking in 6:00 AM sunrise!
    heroes[1].actor.animate(time,dt,false,false,false,'sit')
    heroes[3].actor.animate(time,dt,false,false,false,'sit')
    heroes[0].actor.animate(time,dt,false,false,false,endingTime<2?'wave':'sit')
    heroes[2].actor.animate(time,dt,false,sin(time*6)>.6,false,'wave')

    const ang=sin(endingTime*.32)*.26
    const desired=V(sin(ang)*5.5,4.2,-13.0)
    const look=V(0,2.5,-21.2)
    camPos.lerp(desired,1-Math.exp(-3.0*dt))
    camLook.lerp(look,1-Math.exp(-3.5*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    if(endingTime>2.0&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(world.scene,camera)
      rememberMoment('reunion-home','凌晨六点 · 布布回到北京的家大团圆',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  const h=activeHero()
  if(h.inverted){
    // Dramatic yet 100% intuitive low-angle camera looking up at the upside-down ceiling walkway!
    const focus=h.pos.clone().add(V(0,-1.4,0))
    const dir=V(sin(camYaw),-.34,cos(camYaw)).normalize()
    const desired=focus.clone().addScaledVector(dir,10.2)
    desired.x=clamp(desired.x,-26.2,-6.0)
    desired.z=clamp(desired.z,-23.5,23.5)
    desired.y=clamp(desired.y,4.0,11.2)
    camPos.lerp(desired,1-Math.exp(-8*dt))
    camLook.lerp(focus,1-Math.exp(-10*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    return
  }

  const dist=h.gliding?12.2:10.8
  const focus=h.pos.clone().add(V(0,2.15,0))
  const dir=V(sin(camYaw)*cos(camPitch),sin(camPitch),cos(camYaw)*cos(camPitch)).normalize()
  const desired=focus.clone().addScaledVector(dir,dist)
  desired.x=clamp(desired.x,-26.4,26.4)
  desired.z=clamp(desired.z,-24.2,24.8)
  desired.y=clamp(desired.y,1.4,24.5)
  camPos.lerp(desired,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos)
  camera.lookAt(camLook)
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
      say(cur.name+'头朝下在天花板上俏皮地挥挥爪子：哈哈，好神奇的倒转客厅！✨',2.5)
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
          ?'萌萌和布布紧紧拥抱：跨越九千公里，终于一起站在北京客厅里啦 ♥'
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

// Camera orbit drag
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
  activeHero().jumpBuf=.16
}
$('jumpBtn').onpointerup=()=>{keys.delete('Space')}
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
  refreshSquadBar()
  updateHud()
  if(!st.dawnKey1&&!st.dawnKey2&&!st.completed){
    story.sayDialogue([
      {who:'bro',place:'北京的家 · 凌晨 05:00 客厅',text:'布布！萌萌！你们终于从阳台安全翻进来啦！我和跳跳一直在门口帮你们放风呢！'},
      {who:'bunny',place:'北京的家 · 凌晨 05:00 客厅',text:'离爸爸妈妈六点起床只剩最后一小时了！可大挂钟里的清晨魔法把客厅变成了奇幻空间——东边齿轮在疯转，西边客厅居然倒挂在了天花板上！'},
      {who:'meng',place:'北京的家 · 凌晨 05:00 客厅',text:'别怕！我带上了金色怀表——按 T 就能暂时定住飞转的时钟和电梯！我们兵分两路拿回东、西两把金钥，再四个人齐心点亮北边的心形台，拉开 06:00 的金色窗帘吧！'},
      {who:'bubu',place:'北京的家 · 凌晨 05:00 客厅',text:'九千公里的最后一步！大家一起上，回家大团圆！'}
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
    bgm.setMood(st.completed?'sunrise':st.timeFrozen?'freeze':'default')
  }
  guide.update(dt)
  juice.step(heroes.map(h=>h.actor.root),dt)
  if(time>noticeUntil)$('line').hidden=true

  // Golden Pocket-Watch Energy Drain / Refill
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
    }
  }

  world.update(time,dt,st)

  if(phase==='play'){
    const grappling=updateGrapple()
    heroes.forEach((h,i)=>{
      if(grappling&&i===0)return
      stepHero(h,i===activeIdx,dt)
    })
    const cur=activeHero()
    activeRing.visible=true
    activeRing.position.set(cur.pos.x,cur.inverted?cur.pos.y-.06:cur.pos.y+.05,cur.pos.z)
    activeRing.scale.setScalar(1+.06*sin(time*5))
    updatePedestals()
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
