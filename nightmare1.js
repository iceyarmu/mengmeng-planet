import * as T from 'three'
import {disc} from './art.js'
import {buildBubu} from './bubu-actor.js'
import {buildNightmareGarageWorld,createVolumetricBeamMat} from './nightmare1-world.js'
import {createNightmareSound} from './nightmare1-sound.js'
import {createStoryCore,createWayfinder,createJumpJuice,setupMysteryIntro} from './story-core.js'
import {saveStoryProgress,isStoryStarted,getMuted,setMuted} from './world-save.js'
import {rememberMoment} from './memories.js'

const $=id=>document.getElementById(id)
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp}=T.MathUtils

// ===== Renderer & Camera =====
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.08
const canvas=renderer.domElement
document.body.prepend(canvas)

const camera=new T.PerspectiveCamera(56,1,.08,150)
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.25))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

// ===== Audio, Voice-Over & Shared Story Core =====
const sound=createNightmareSound()
let pausedByUI=false
const story=createStoryCore({
  chapterId:'sydney',
  sound,
  onPauseChange(p){
    pausedByUI=p
    if(p){keys.clear();stickX=stickY=0}
  },
  onLine(line){
    sound.speak(line.text,line.who)
  }
})

function sayVoiced(lines,done){
  if(!lines?.length){done?.();return}
  story.sayDialogue(lines,()=>{
    sound.stopVoice()
    done?.()
  })
}

// ===== 3D Rainy Sydney Underground Garage World =====
const world=buildNightmareGarageWorld()
const guide=createWayfinder(world.scene)
const juice=createJumpJuice(world.scene)

// ===== Persistent Chapter State (with Safe Night-Lamp Fuse Banking!) =====
const SAVE_KEY='mengmeng.nightmare.garage.v1'
function loadState(){
  try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch{return {}}
}
const saved=loadState()
const st={
  // Fuses permanently banked at a Safe Night-Lamp (or saved previously)
  bankedFuses:Array.isArray(saved.bankedFuses)?saved.bankedFuses:(Array.isArray(saved.fuses)?saved.fuses:[]),
  // Currently held fuses (banked + unbanked carried right now)
  fuses:[],
  memories:Array.isArray(saved.memories)?saved.memories:[],
  shutterOpen:false,
  lastSafe:Number.isInteger(saved.lastSafe)?saved.lastSafe:0,
  started:!!(saved.started||saved.completed),
  completed:!!saved.completed
}
st.fuses=[...st.bankedFuses]

function persist(){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({
      bankedFuses:st.bankedFuses,
      fuses:st.bankedFuses,
      memories:st.memories,
      lastSafe:st.lastSafe,
      started:st.started,
      completed:st.completed
    }))
  }catch{}
  if(st.completed)saveStoryProgress('nightmare1',{completed:true,keepsakes:['garage-torch']})
}

const mysteryIntro=setupMysteryIntro({
  chapterId:'nightmare1',
  theme:'nightmare',
  realDocTitle:'悉尼长夜梦魇 · 01 雨夜地下车库 · 布布前传',
  mysteryDocTitle:'？？？ · 未知梦境',
  mysterySmall:'未知梦境 · 01 / 03',
  mysteryHeading:'？？？？',
  mysterySigil:'🌑',
  mysteryLead:'雨滴敲打着冰冷的黑暗……紧锁的门缝似乎在梦中悄悄松动了一寸。在踏入之前，无人知晓门外藏着怎样的夜。',
  mysteryHint:'开始游玩后，本章画面与真名才会显现',
  mysteryStartText:'🎬 闭上眼，坠入未知梦境',
  mysteryDirectText:'直接醒在黑暗中',
  revealEyebrow:'悉尼长夜梦魇 · 梦境第 1 层',
  revealTitle:'雨夜地下车库',
  revealSubtitle:'逃避 · 序幕 01',
  maskLinks:[
    {selector:'a[href="./sydney.html"]',targetId:'sydney',mysteryText:'跳过梦境 → 踏入另一段未知线索'}
  ]
})

function syncFuseProps(){
  for(const f of world.fuses)f.collected=st.fuses.includes(f.id)
}
syncFuseProps()
for(const id of st.memories){const m=world.memories.find(x=>x.id===id);if(m)m.collected=true}
world.safeLamps.forEach((l,i)=>{if(i<=st.lastSafe)l.reached=true})

// ===== Playable Tiny Brave 3D Bubu + Personal Warm Rim-Light & Flashlight Cone =====
const bubu=buildBubu(world.scene)
bubu.root.scale.setScalar(.86)
const bubuRim=new T.PointLight(0xffcf88,3.6,4.8,1.8)
bubuRim.position.set(0,1.6,.9)
bubu.root.add(bubuRim)
const shadowMat=new T.MeshBasicMaterial({color:0x020408,transparent:true,opacity:.48,depthWrite:false})
const bubuShade=disc(world.scene,shadowMat,0,.03,22.0,.52,.02)
bubuShade.castShadow=false

const torchLight=new T.SpotLight(0xffe19c,0,15,.44,.65,1.25)
const torchTarget=new T.Object3D()
world.scene.add(torchLight,torchTarget)
torchLight.target=torchTarget

const tConeGeo=new T.ConeGeometry(1.75,7.8,20,1,true)
tConeGeo.translate(0,-3.9,0)
tConeGeo.rotateX(-PI/2)
const torchCone=new T.Mesh(
  tConeGeo,
  createVolumetricBeamMat(0xffdf90,.38,7.8)
)
torchCone.visible=false
world.scene.add(torchCone)

// Thrown Tin Can Projectile + Sound Ripple
const thrownCanMesh=disc(world.scene,0xd63649,0,-5,0,.24,.56)
thrownCanMesh.visible=false
const soundRipple=new T.Mesh(
  new T.RingGeometry(.4,.72,28),
  new T.MeshBasicMaterial({color:0x96ecff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false})
)
soundRipple.rotation.x=-PI/2
world.scene.add(soundRipple)
let thrownCan=null,rippleAge=99

// Dramatic Red Rim Light used ONLY during the 3D Little Nightmares Grab Close-Up Cinematic!
const grabRimLight=new T.PointLight(0xff4260,0,12,1.2)
world.scene.add(grabRimLight)

// Dropped Torch Animation State during Little Nightmares Grab Cinematic!
const dropTorchVel=V()

// Sparkle / Dust Burst Pool
const fxPool=[]
const fxGeo=new T.SphereGeometry(.12,6,6)
const fxMats=[0xffe194,0x86e8ff,0xff7a96,0x2a3342].map(c=>new T.MeshBasicMaterial({color:c}))
function burst(pos,n=14,spd=4.5,dark=false){
  for(let i=0;i<n;i++){
    const m=new T.Mesh(fxGeo,dark?fxMats[3]:fxMats[i%3])
    m.position.copy(pos)
    world.scene.add(m)
    const a=Math.random()*PI*2,up=1.6+Math.random()*spd
    fxPool.push({m,v:V(cos(a)*spd*.6,up,sin(a)*spd*.6),life:.5+Math.random()*.35})
  }
}
function updateFx(dt){
  for(let i=fxPool.length-1;i>=0;i--){
    const p=fxPool[i]
    p.life-=dt;p.v.y-=12*dt
    p.m.position.addScaledVector(p.v,dt)
    p.m.scale.setScalar(max(.01,p.life*1.6))
    if(p.life<=0){world.scene.remove(p.m);fxPool.splice(i,1)}
  }
}

// ===== Player State =====
const startLamp=world.safeLamps[st.lastSafe]??world.safeLamps[0]
const hero={
  pos:startLamp.pos.clone().add(V(0,0,startLamp.id===2?1.6:-1.5)),
  vel:V(),
  rotY:PI,
  ground:true,
  coyote:0,
  jumpBuf:0,
  crouching:false,
  sprinting:false,
  stamina:1,
  exhausted:false,
  slideTimer:0,
  autoStandSlide:false,
  slideDir:V(0,0,-1),
  torchOn:false,
  cans:0,
  spotMeter:0, // Builds quickly when caught in Stalker searchlight!
  footAcc:0
}
bubu.root.position.copy(hero.pos)
bubu.root.rotation.y=hero.rotY

let phase='title' // 'title' | 'video' | 'play' | 'caught' | 'ending'
let time=0,noticeUntil=0,actionFn=null
let camYaw=0,camPitch=.15
let caughtTime=0,grabber=null,droppedUnbanked=0
let endingTime=0,endingShotTaken=false
let shakeAmp=0,anyChasing=false,anySuspicious=false,underCarLabel='',inRealCover=false
let sprintHoldTouch=false

const keys=new Set()
let stickX=0,stickY=0

function say(text,dur=3.0,voiceWho=null){
  const el=$('line')
  el.textContent=text
  el.hidden=false
  noticeUntil=time+dur
  if(voiceWho)sound.speak(text,voiceWho)
}

// ===== Geometry Helpers: Crawlable SUVs + True 2D Raycast Cover Occlusion =====
function getUnderCarZone(x,z){
  for(const cz of world.carZones){
    if(x>=cz.minX&&x<=cz.maxX&&z>=cz.minZ&&z<=cz.maxZ)return cz
  }
  return null
}

function ceilingBlockedAt(x,z){
  const rad=.44
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(x+rad>b.min.x&&x-rad<b.max.x&&z+rad>b.min.z&&z-rad<b.max.z){
      if(b.min.y>1.1&&b.min.y<1.95)return true
    }
  }
  return false
}

// Exact 2D Slab Ray-vs-AABB intersection to verify if cover physically blocks Stalker's searchlight!
function segmentHitsBox(x1,z1,x2,z2,box){
  const dx=x2-x1,dz=z2-z1
  let t0=0,t1=1
  const clip=(p,q)=>{
    if(abs(p)<1e-6)return q>=0
    const r=q/p
    if(p<0){if(r>t1)return false;if(r>t0)t0=r}
    else{if(r<t0)return false;if(r<t1)t1=r}
    return true
  }
  if(!clip(-dx,x1-box.minX))return false
  if(!clip(dx,box.maxX-x1))return false
  if(!clip(-dz,z1-box.minZ))return false
  if(!clip(dz,box.maxZ-z1))return false
  return t0<=t1
}

function hasLineOfSight(sx,sz,tx,tz,targetCrouched){
  const minH=targetCrouched?1.5:2.2
  for(const oc of world.occluders){
    if(oc.h<minH)continue
    if(segmentHitsBox(sx,sz,tx,tz,oc))return false
  }
  // Parked Giant SUVs physically block searchlight line-of-sight across opposite sides (matches visual shadow fan 100%!)
  for(const cz of world.carZones){
    if(segmentHitsBox(sx,sz,tx,tz,cz))return false
  }
  return true
}

function stalkerBlockedAt(x,z){
  const r=.72
  if(x<-18.2||x>18.2||z<-24.8||z>24.8)return true
  for(const cz of world.carZones){
    if(x+r>cz.minX&&x-r<cz.maxX&&z+r>cz.minZ&&z-r<cz.maxZ)return true
  }
  for(const b of world.solids){
    if(b.min.y>900||b.tag==='carChassis'||b.tag==='dust')continue
    if(b.max.y>1.4&&x+r>b.min.x&&x-r<b.max.x&&z+r>b.min.z&&z-r<b.max.z)return true
  }
  return false
}

function moveStalker(s,dx,dz,spd,dt){
  const dist=hypot(dx,dz)
  if(dist<.12)return false
  const vx=(dx/dist)*spd*dt,vz=(dz/dist)*spd*dt
  const p=s.root.position
  let moved=false
  if(!stalkerBlockedAt(p.x+vx,p.z)){p.x+=vx;moved=true}
  if(!stalkerBlockedAt(p.x,p.z+vz)){p.z+=vz;moved=true}
  // If straight line blocked by a crate/car during chase, steer sideways smoothly around cover!
  if(!moved){
    const perpX=(-dz/dist)*spd*dt,perpZ=(dx/dist)*spd*dt
    if(!stalkerBlockedAt(p.x+perpX,p.z+perpZ)){p.x+=perpX;p.z+=perpZ;moved=true}
    else if(!stalkerBlockedAt(p.x-perpX,p.z-perpZ)){p.x-=perpX;p.z-=perpZ;moved=true}
  }
  return moved
}

// ===== Dynamic Objective & Stealth HUD (Dirty-checked — zero 60Hz DOM thrashing!) =====
const hudCache={}
function setHudText(id,val){if(hudCache[id]!==val){hudCache[id]=val;$(id).textContent=val}}
function updateHud(){
  const unbanked=st.fuses.filter(id=>!st.bankedFuses.includes(id)).length
  setHudText('fusePill','⚡ '+st.fuses.length+'/2'+(unbanked?' (未存灯!)':''))
  setHudText('canPill','🥫 '+hero.cans)
  setHudText('memPill','✨ '+st.memories.length+'/4')

  if(!st.shutterOpen){
    if(st.fuses.length<2){
      setHudText('placeName','潜行寻回 2 枚车库配电保险丝（'+st.fuses.length+'/2）')
      setHudText('goalText',unbanked
        ?'⚠️ 带着未存保险丝！先回暖黄安全夜灯存好，或冲去拿另一枚！'
        :'用 C 蹲伏/钻停放汽车底盘躲探照灯，Shift 冲刺逃生，F 手电驱散黑绒尘怪！')
    }else{
      setHudText('placeName','保险丝已集齐！去最北侧配电箱拉开铁门！')
      setHudText('goalText','潜行至最北面红色 EXIT 旁的配电箱（-6, -25）按 E 通电开启 5.5 秒绝命逃生！')
    }
  }else{
    const pct=Math.min(100,Math.round(world.shutterProgress*100))
    setHudText('placeName','🚨 铁卷门开启中（'+pct+'%）——巨影正冲过来！！')
    setHudText('goalText',world.shutterProgress>=.44
      ?'门缝够钻了！立刻 Shift 冲刺 + 按 C 滑铲钻出北面铁卷门！！'
      :'警报惊动了所有探照灯巨影！躲在箱子后撑住，等门升起一半就滑铲钻出去！')
  }

  const sp=$('stealthPill')
  const sb=$('staminaBar')
  if(phase!=='play'){sp.hidden=true;sb.hidden=true;hudCache.stamVis=false;return}
  if(sp.hidden)sp.hidden=false
  const showBar=!(hero.stamina>.99&&!hero.sprinting)
  if(hudCache.stamVis!==showBar){hudCache.stamVis=showBar;sb.hidden=!showBar}
  if(showBar){
    const pct=Math.round(hero.stamina*100)
    const bg=hero.exhausted?'#ff5268':hero.stamina<.3?'#ffa94d':'linear-gradient(90deg,#ffbe5c,#7af0c8)'
    if(hudCache.stamPct!==pct){hudCache.stamPct=pct;sb.querySelector('i').style.width=pct+'%'}
    if(hudCache.stamBg!==bg){hudCache.stamBg=bg;sb.querySelector('i').style.background=bg}
  }

  let nextCls='',nextText=''
  if(anyChasing){
    nextCls='danger'
    nextText='🚨 探照灯巨影正在全速追捕你！Shift 冲刺 + 按 C 滑铲钻进汽车底盘甩掉他！！'
  }else if(anySuspicious){
    nextCls='warn'
    nextText='👀 巨影听到了动静或瞥见了影子！立刻静止蹲伏或躲到掩体另一侧！'
  }else if(underCarLabel){
    nextCls='hidden-safe'
    nextText='🫣 '+underCarLabel
  }else if(inRealCover&&hero.crouching){
    nextCls='hidden-safe'
    nextText='🫣 掩体阴影遮挡中 · 探照灯视线已被挡住'
  }else if(hero.torchOn){
    nextCls='warn'
    nextText='🔦 暖光手电已开启 · 探照灯发现距离大幅增加，照完黑绒尘怪快关灯！'
  }else if(hero.crouching){
    nextText='🐾 静音蹲伏中 · 贴紧箱子/轮胎背面或钻入汽车底盘即可完全隐蔽'
  }else{
    nextText='🌑 脚步平稳 · 按 C 蹲伏/钻车底，按住 Shift 冲刺逃命，按 Q 放红丝带'
  }
  if(hudCache.spCls!==nextCls){hudCache.spCls=nextCls;sp.className=nextCls}
  setHudText('stealthPill',nextText)
}

// ===== Q-Key Red-Ribbon Wayfinder =====
function pingObjective(){
  if(phase!=='play'||pausedByUI)return
  let target=null,tip=''
  if(st.fuses.length<2){
    const nextF=world.fuses.find(f=>!f.collected)
    if(nextF){
      target=nextF.pos.clone()
      tip='红丝带微光指向：车库深处角落的发光黄色保险丝！（可用 F 手电照散挡路绒尘怪）'
    }
  }else if(!st.shutterOpen){
    target=V(-6.2,2.4,-25.4)
    tip='红丝带微光指向：最北面出口左侧的闪烁配电箱（按 E 通电拉铁卷门！）'
  }else{
    target=V(0,1.4,-26.4)
    tip='红丝带微光指向：正在升起的生锈海港铁卷门！升到一半就能按 C 滑铲钻出去！'
  }
  if(target)guide.ping(hero.pos,target)
  sound.blip(520)
  if(tip)say('🎀 '+tip,2.8)
}
$('placeCard').onclick=pingObjective

// ===== Sound Alert Helper =====
function alertStalkersBySound(soundPos,radius=26,dur=8.0,all=false){
  let alerted=false
  const list=all?world.stalkers:world.stalkers
    .map(s=>({s,d:hypot(s.root.position.x-soundPos.x,s.root.position.z-soundPos.z)}))
    .filter(x=>x.d<radius)
    .sort((a,b)=>a.d-b.d)
    .slice(0,1)
    .map(x=>x.s)

  for(const s of list){
    if(s.state==='chase')continue
    s.state='suspicious'
    s.targetPos=soundPos.clone()
    s.stateTimer=dur
    alerted=true
  }
  if(alerted)sound.stalkerAlert()
}

// ===== True Little-Nightmares 4-State Stalker AI (Vision Cone + Raycast Cover + Chase + Grab!) =====
function stepStalkers(dt){
  const carZone=getUnderCarZone(hero.pos.x,hero.pos.z)
  const underCar=!!carZone&&hero.crouching
  underCarLabel=underCar?carZone.label:''
  // Standing calmly right beside a Warm Safe Night-Lamp gives sanctuary when not actively being chased!
  const nearSafeLamp=world.safeLamps.some(sl=>hypot(hero.pos.x-sl.pos.x,hero.pos.z-sl.pos.z)<2.3)

  let maxTension=0
  let chasingNow=false
  let suspiciousNow=false
  let occludedFromAll=true
  let closestChaser=null

  for(const s of world.stalkers){
    const pos=s.root.position
    const dxB=hero.pos.x-pos.x,dzB=hero.pos.z-pos.z
    const distB=hypot(dxB,dzB)
    const angToB=Math.atan2(dxB,dzB)

    // True raycast line-of-sight check!
    const safeByLamp=nearSafeLamp&&s.state!=='chase'
    const los=!underCar&&!safeByLamp&&hasLineOfSight(pos.x,pos.z,hero.pos.x,hero.pos.z,hero.crouching)
    if(los)occludedFromAll=false

    // Actual sweeping lantern yaw (sweeps side-to-side during patrol/search!)
    const sweep=(s.state==='patrol'||s.state==='search')?sin(time*1.55+s.sweepPhase)*.46:0
    const lookYaw=s.yaw+sweep
    let angDiff=angToB-lookYaw
    while(angDiff>PI)angDiff-=PI*2
    while(angDiff<-PI)angDiff+=PI*2

    // Vision cone geometry (torch ON makes Bubu far more visible!)
    const coneLen=hero.torchOn?18.5:14.8
    const halfAngle=hero.torchOn?.48:.38
    const inCone=los&&distB<coneLen&&abs(angDiff)<halfAngle
    // Close physical bump detection (cannot walk right into his legs!)
    const tooClose=los&&distB<(hero.crouching?2.6:3.6)

    // Footstep hearing detection (sprinting makes noise within 9.5m!)
    const movingSpd=hypot(hero.vel.x,hero.vel.z)
    const heardSprint=hero.sprinting&&movingSpd>7.2&&distB<9.8
    const heardJog=!hero.crouching&&movingSpd>4.5&&distB<4.6&&los

    // Tension / proximity heartbeat
    if(distB<18){
      const prox=clamp((18-distB)/14,0,1)
      maxTension=max(maxTension,underCar?prox*.58:prox)
    }

    // State Transitions!
    if(inCone||tooClose){
      const rate=distB<7.5?4.8:(hero.torchOn?3.2:2.1)
      hero.spotMeter=min(1,hero.spotMeter+dt*rate)
      if(s.state!=='chase'&&(hero.spotMeter>=.35||distB<6.5||tooClose)){
        s.state='chase'
        s.targetPos=hero.pos.clone()
        s.lostSightTimer=0
        sound.chaseStinger()
        shakeAmp=max(shakeAmp,.34)
        say('🚨 探照灯巨影锁定你了！按住 Shift 全速冲刺，按 C 滑铲钻进停放汽车底盘！！',2.6)
      }else if(s.state==='chase'){
        s.targetPos=hero.pos.clone()
        s.lostSightTimer=0
      }else{
        s.state='suspicious'
        s.targetPos=hero.pos.clone()
        s.stateTimer=3.5
      }
    }else if(s.state==='chase'){
      // Keep tracking briefly if sprinting loud, else tick down lost-sight timer!
      if(heardSprint&&!underCar){
        s.targetPos=hero.pos.clone()
        s.lostSightTimer=max(0,s.lostSightTimer-dt*.5)
      }else{
        s.lostSightTimer+=dt*(underCar?1.25:1.0)
      }
      if(s.lostSightTimer>=3.2){
        s.state='search'
        s.stateTimer=3.0
        say('🫣 暂时甩开巨影的视线了……屏住呼吸别乱动！',2.2)
      }
    }else if(heardSprint||heardJog){
      if(s.state==='patrol')sound.stalkerAlert()
      s.state='suspicious'
      s.targetPos=hero.pos.clone()
      s.stateTimer=4.5
    }

    // State Movement & Animation!
    let spd=st.shutterOpen?s.baseSpeed*1.25:s.baseSpeed
    let moved=false
    if(s.state==='chase'){
      chasingNow=true
      maxTension=1
      spd=6.85 // Faster than normal walk (6.2), slower than Shift Sprint (9.4)!
      const goal=s.targetPos??hero.pos
      const gx=goal.x-pos.x,gz=goal.z-pos.z
      const wantYaw=Math.atan2(gx,gz)
      let diff=wantYaw-s.yaw
      while(diff>PI)diff-=PI*2
      while(diff<-PI)diff+=PI*2
      s.yaw+=diff*min(1,dt*7.5)
      moved=moveStalker(s,gx,gz,spd,dt)
      if(!closestChaser||distB<closestChaser.d)closestChaser={s,d:distB}

      // Check GRAB CAPTURE!! (Catch up within 2.35m while not safely under an SUV!)
      if(!underCar&&distB<2.35&&los){
        triggerGrabCapture(s)
        return
      }
    }else if(s.state==='suspicious'){
      suspiciousNow=true
      s.stateTimer-=dt
      spd=s.baseSpeed*1.18
      const goal=s.targetPos??s.waypoints[s.wpIdx]
      const gx=goal.x-pos.x,gz=goal.z-pos.z
      const gd=hypot(gx,gz)
      if(gd>1.2){
        const wantYaw=Math.atan2(gx,gz)
        let diff=wantYaw-s.yaw
        while(diff>PI)diff-=PI*2
        while(diff<-PI)diff+=PI*2
        s.yaw+=diff*min(1,dt*5.5)
        moved=moveStalker(s,gx,gz,spd,dt)
      }else{
        s.yaw+=sin(time*3.2+s.sweepPhase)*dt*1.9
      }
      if(s.stateTimer<=0){s.state='patrol';s.targetPos=null}
    }else if(s.state==='search'){
      suspiciousNow=true
      s.stateTimer-=dt
      s.yaw+=sin(time*3.6+s.sweepPhase)*dt*2.2
      if(s.stateTimer<=0){s.state='patrol';s.targetPos=null}
    }else{
      const wp=s.waypoints[s.wpIdx]
      const gx=wp.x-pos.x,gz=wp.z-pos.z
      const gd=hypot(gx,gz)
      if(gd>.8){
        const wantYaw=Math.atan2(gx,gz)
        let diff=wantYaw-s.yaw
        while(diff>PI)diff-=PI*2
        while(diff<-PI)diff+=PI*2
        s.yaw+=diff*min(1,dt*4.5)
        moved=moveStalker(s,gx,gz,spd,dt)
      }else{
        s.wpIdx=(s.wpIdx+1)%s.waypoints.length
      }
    }

    // Visual Orientation, Reaching Arms & Heavy Echoing Concrete Footsteps!
    s.root.rotation.y=s.yaw+sweep
    const stepRate=s.state==='chase'?9.5:4.6
    if(moved){
      s.stepPhase+=dt*stepRate
      const sign=sin(s.stepPhase)>=0?1:-1
      if(sign!==s.lastStepSign){
        s.lastStepSign=sign
        const stepVol=clamp((18-distB)/18,0,1)*(s.state==='chase'?.12:.055)
        sound.stalkerStep(stepVol)
        if(s.state==='chase'&&distB<11)shakeAmp=max(shakeAmp,.07)
      }
    }
    const stride=moved?sin(s.stepPhase):0
    s.leftLeg.rotation.x=stride*(s.state==='chase'?.65:.38)
    s.rightLeg.rotation.x=-stride*(s.state==='chase'?.65:.38)
    s.torso.position.y=moved?abs(stride)*(s.state==='chase'?.22:.11):0
    s.torso.rotation.x=damp(s.torso.rotation.x,s.state==='chase'?.24:0,8,dt)

    // Left grasping arm reaches forward menacingly when chasing!
    s.leftArm.rotation.x=damp(s.leftArm.rotation.x,s.state==='chase'?(-1.18+sin(time*10)*.22):(-stride*.25),8,dt)
    s.lampArm.rotation.x=damp(s.lampArm.rotation.x,s.state==='chase'?(-.32+sin(time*8)*.1):(.06+sin(time*2.6)*.08),8,dt)

    // Update Real-Time Shadow-Casting Floor Beam Fan (physically clipped by crates, pillars & cars!)
    s.updateBeamFan(world.occluders,world.carZones,s.yaw+sweep,14.8,.38)

    // Searchlight & Eye Colors by State (ShaderMaterial uniforms!)
    if(s.state==='chase'){
      s.coneMat.uniforms.uColor.value.setHex(0xff3d5c)
      s.poolMat.uniforms.uColor.value.setHex(0xff2c4d)
      s.spot.color.setHex(0xff526e)
      s.eyeMat.color.setHex(0xff425c)
      s.coneMat.uniforms.uOpacity.value=.48
      s.poolMat.uniforms.uOpacity.value=.46
    }else if(s.state==='suspicious'||s.state==='search'){
      s.coneMat.uniforms.uColor.value.setHex(0xffe178)
      s.poolMat.uniforms.uColor.value.setHex(0xffd25a)
      s.spot.color.setHex(0xffe48a)
      s.eyeMat.color.setHex(0xffe178)
      s.coneMat.uniforms.uOpacity.value=.40
      s.poolMat.uniforms.uOpacity.value=.38
    }else{
      s.coneMat.uniforms.uColor.value.setHex(0xc8f4ff)
      s.poolMat.uniforms.uColor.value.setHex(0x9ceeff)
      s.spot.color.setHex(0xc2f0ff)
      s.eyeMat.color.setHex(0x86e8ff)
      s.coneMat.uniforms.uOpacity.value=.34
      s.poolMat.uniforms.uOpacity.value=.34
    }
  }

  if(!chasingNow)hero.spotMeter=max(0,hero.spotMeter-dt*1.2)
  anyChasing=chasingNow
  anySuspicious=suspiciousNow
  inRealCover=occludedFromAll

  sound.setChasing(chasingNow)
  sound.setTension(maxTension)
  sound.tickHeartbeat(dt)

  const dangerOp=chasingNow?(.48+.24*abs(sin(time*8))):clamp(hero.spotMeter*.75+max(0,maxTension-.6)*.4,0,.6)
  $('dangerFx').style.opacity=String(dangerOp)
  $('hideFx').style.opacity=(underCar||(inRealCover&&hero.crouching))?'0.82':'0'
}

// ===== Dramatic Little-Nightmares 3D Grab-Capture Cinematic + Meaningful Checkpoint Consequence! =====
function triggerGrabCapture(stalker){
  if(phase!=='play')return
  phase='caught'
  caughtTime=0
  grabber=stalker
  anyChasing=false
  sound.setChasing(false)
  sound.setTension(0)
  sound.grabImpact()
  shakeAmp=.68
  hero.torchOn=false
  torchCone.visible=false
  torchLight.intensity=0

  // Position Stalker dramatically towering right in front of Bubu!
  const toBubu=V(hero.pos.x-stalker.root.position.x,0,hero.pos.z-stalker.root.position.z)
  if(toBubu.length()<.01)toBubu.set(0,0,1)
  toBubu.normalize()
  stalker.root.position.set(hero.pos.x-toBubu.x*1.75,0,hero.pos.z-toBubu.z*1.75)
  stalker.yaw=Math.atan2(toBubu.x,toBubu.z)
  stalker.root.rotation.y=stalker.yaw
  hero.rotY=Math.atan2(-toBubu.x,-toBubu.z)
  bubu.root.rotation.y=hero.rotY

  // Pop Bubu's flashlight flying onto the wet concrete floor & illuminate dramatic close-up!
  world.droppedTorch.visible=true
  world.droppedTorch.position.copy(hero.pos).add(V(0,1.0,0))
  dropTorchVel.set(-toBubu.z*3.6,3.4,toBubu.x*3.6)
  grabRimLight.position.set(hero.pos.x-toBubu.x*.8,3.6,hero.pos.z-toBubu.z*.8)
  grabRimLight.intensity=34

  // Compute meaningful checkpoint penalty: any fuse not banked at a Safe Night-Lamp slips back into the dark!
  const unbanked=st.fuses.filter(id=>!st.bankedFuses.includes(id))
  droppedUnbanked=unbanked.length
  const shutterWasRunning=st.shutterOpen

  $('caughtTitle').textContent='漆黑的巨手从头顶抓住了布布……'
  if(shutterWasRunning){
    $('caughtSub').textContent='逃生失败！生锈铁卷门轰然重新落下——回到北侧安全夜灯再冲一次！'
  }else if(droppedUnbanked>0){
    $('caughtSub').textContent='身上 '+droppedUnbanked+' 枚尚未存回安全夜灯的保险丝滑落回暗处了！拿到保险丝后记得先碰暖黄夜灯存档！'
  }else{
    $('caughtSub').textContent='梦魇惊醒，退回最近的安全小夜灯旁……（试着用 C 滑铲钻车底或扔易拉罐甩掉巨影！）'
  }
}

function stepCaughtCinematic(dt){
  caughtTime+=dt
  // Animate tumbling dropped flashlight bouncing on wet floor!
  if(world.droppedTorch.visible){
    dropTorchVel.y-=18*dt
    world.droppedTorch.position.addScaledVector(dropTorchVel,dt)
    world.droppedTorch.rotation.x+=dt*9
    world.droppedTorch.rotation.z+=dt*6
    if(world.droppedTorch.position.y<.12){
      world.droppedTorch.position.y=.12
      dropTorchVel.y=abs(dropTorchVel.y)*.38
      dropTorchVel.x*=.78;dropTorchVel.z*=.78
    }
  }

  // Towering Stalker bends forward and plunges BOTH elongated shadow hands straight at tiny Bubu!
  if(grabber){
    const p=clamp(caughtTime/1.15,0,1)
    grabber.torso.rotation.x=p*.58
    grabber.leftArm.rotation.x=-1.45-p*.55
    grabber.leftArm.rotation.z=p*.42
    grabber.lampArm.rotation.x=-1.15-p*.5
    grabber.lampArm.rotation.z=-p*.35
    grabber.eyeMat.color.setHex(0xff2c48)
  }
  bubu.animate(time,dt,false,false,true,'')

  // At 1.45s: sudden pitch-black impact cut right as the shadow hands engulf Bubu!
  if(caughtTime>=1.45&&$('caughtFx').style.opacity!=='1'){
    $('caughtFx').style.opacity='1'
    grabRimLight.intensity=0
    sound.caughtGasp()
    sound.speak(droppedUnbanked>0
      ?'啊……被那双黑手抓住了！还没存回夜灯的保险丝弄丢了……'
      :'呼……好险，那双巨手差点抓走红丝带……得藏进车底才行！','bubu')
  }

  // At 2.85s: wake up at last Safe Night-Lamp with un-banked fuses returned & stalkers reset!
  if(caughtTime>=2.85){
    $('caughtFx').style.opacity='0'
    grabRimLight.intensity=0
    world.droppedTorch.visible=false
    if(grabber){
      grabber.torso.rotation.x=0
      grabber.leftArm.rotation.set(0,0,0)
      grabber.lampArm.rotation.set(0,0,0)
      grabber.eyeMat.color.setHex(0x86e8ff)
      grabber=null
    }
    // Replenish distraction tin cans if player ran out before getting caught
    if(hero.cans===0){for(const c of world.cans)c.picked=false}
    // Roll back unbanked fuses & incomplete shutter escape!
    st.fuses=[...st.bankedFuses]
    syncFuseProps()
    if(st.shutterOpen&&!st.completed){
      st.shutterOpen=false
      world.resetShutter()
    }
    // Reset stalkers smoothly back to home patrol lanes so player never gets spawn-camped
    for(const s of world.stalkers){
      s.state='patrol';s.targetPos=null;s.lostSightTimer=0;s.wpIdx=0
      s.root.position.copy(s.homePos)
    }
    phase='play'
    respawnAtSafeLamp(true)
    updateHud()
  }
}

function respawnAtSafeLamp(silent=false){
  const lamp=world.safeLamps[st.lastSafe]??world.safeLamps[0]
  hero.pos.copy(lamp.pos).add(V(0,.05,lamp.id===2?1.6:-1.5))
  hero.vel.set(0,0,0)
  hero.spotMeter=0
  hero.stamina=1
  hero.exhausted=false
  hero.crouching=false
  crouchToggled=false
  hero.slideTimer=0
  hero.autoStandSlide=false
  hero.torchOn=false
  anyChasing=false
  sound.setChasing(false)
  if(!silent){
    sound.safeLamp()
    say('🕯️ 回到暖黄安全小夜灯旁，深呼吸整理一下红蝴蝶结……',2.8,'bubu')
  }
}

// ===== Flashlight Beam Melts Shadow Dustlings =====
function updateFlashlight(dt){
  const on=hero.torchOn&&phase==='play'
  torchCone.visible=on
  torchLight.intensity=on?40:0
  $('torchBtn').classList.toggle('active',hero.torchOn)
  if(!on)return

  const fx=sin(hero.rotY),fz=cos(hero.rotY)
  const origin=hero.pos.clone().add(V(fx*.45,hero.crouching?.72:1.1,fz*.45))
  torchLight.position.copy(origin)
  torchTarget.position.set(origin.x+fx*8,origin.y-.35,origin.z+fz*8)
  torchCone.position.copy(origin)
  torchCone.rotation.set(.05,hero.rotY,0,'YXZ')

  for(const d of world.dustlings){
    if(d.banished)continue
    const toD=V(d.pos.x-origin.x,0,d.pos.z-origin.z)
    const dist=toD.length()
    if(dist<8.8){
      toD.normalize()
      const dot=toD.x*fx+toD.z*fz
      if(dot>.76){
        d.hp=max(0,d.hp-dt*1.25)
        if(Math.random()<.35)burst(d.pos.clone().add(V(0,.5,0)),2,2.4,true)
        if(d.hp<=0){
          d.banished=true
          sound.dustVanish()
          burst(d.pos.clone().add(V(0,.6,0)),20,5,true)
          say('🔦 暖光照散了小黑绒尘怪！快关掉手电免得引来探照灯巨影！',2.8,'bubu')
        }
      }
    }
  }
}

// ===== Thrown Tin Can Physics =====
function updateThrownCan(dt){
  if(thrownCan){
    thrownCan.vel.y-=24*dt
    thrownCan.pos.addScaledVector(thrownCan.vel,dt)
    thrownCanMesh.position.copy(thrownCan.pos)
    thrownCanMesh.rotation.x+=dt*10
    if(thrownCan.pos.y<=.28){
      const land=thrownCan.pos.clone();land.y=.12
      thrownCan=null
      thrownCanMesh.visible=false
      sound.canClatter()
      soundRipple.position.set(land.x,.08,land.z)
      rippleAge=0
      alertStalkersBySound(land,28,8.5,false)
      say('🥫 哐啷——易拉罐滚响了！附近的探照灯巨影正转身过去查看，快趁机穿过去！',3.0)
    }
  }
  if(rippleAge<1.4){
    rippleAge+=dt
    soundRipple.scale.setScalar(.8+rippleAge*7.5)
    soundRipple.material.opacity=max(0,.85*(1-rippleAge/1.4))
  }else{
    soundRipple.material.opacity=0
  }
}

// ===== Interactions (E) =====
function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||pausedByUI)return
  const offer=(label,fn)=>{$('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn}
  const p=hero.pos
  const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r

  // 1) Plug 2 Fuses into Breaker (-6.2, -25.4) -> Triggers 5.5s High-Stakes Shutter Escape Chase!!
  if(!st.shutterOpen&&near(-6.2,-25.4,3.2)){
    if(st.fuses.length>=2){
      return offer('插上 2 枚保险丝 · 启动铁卷门逃生！！',()=>{
        // Bank fuses immediately upon plugging!
        st.bankedFuses=[...st.fuses]
        st.shutterOpen=true
        persist()
        sound.fusePlug()
        sound.shutterOpen()
        shakeAmp=.42
        burst(V(-6.2,2.4,-25.2),26,6)
        // Wake BOTH Stalkers toward the exit for a thrilling Little Nightmares final dash!
        for(const s of world.stalkers){
          s.state='suspicious'
          s.targetPos=V(0,0,-16.5)
          s.stateTimer=9.0
        }
        say('🚨 轰隆隆——铁卷门正在缓缓升起（5 秒）！巨响惊动了所有黑影，躲好等门升到一半立刻按 C 滑铲钻出去！！',4.2,'bubu')
        updateHud()
      })
    }
    return offer('查看配电箱（还差 '+(2-st.fuses.length)+' 枚发光保险丝）',()=>{
      say('配电箱缺 2 枚黄色保险丝，分别藏在西北角和东北角！按 Q 放红丝带寻路！',3.2,'bubu')
    })
  }

  // 2) Red Alarm Car (13.6, -7.5) -> Draws Stalker #2 far East!
  if(near(13.6,-7.5,5.0)){
    return offer('拍响红车防盗警报 · 引开中廊探照灯巨影！',()=>{
      sound.carAlarm()
      world.triggerAlarmVisual()
      soundRipple.position.set(13.6,.08,-7.5);rippleAge=0
      alertStalkersBySound(V(10.5,0,-7.5),32,9.5,false)
      say('🚨 哔哔哔——红车警报大响！中廊探照灯巨影被引到东边来了，快藏进车底或去拿西侧保险丝！',3.4)
    })
  }

  // 3) Pick up Tin Can
  for(const c of world.cans){
    if(!c.picked&&near(c.pos.x,c.pos.z,2.2)){
      return offer('捡起空易拉罐（按 E 扔向远处引开巨影）',()=>{
        c.picked=true
        hero.cans++
        sound.blip(620)
        say('捡到 1 个空易拉罐！朝想引开巨影的方向按 E 扔出去吧！',2.6)
        updateHud()
      })
    }
  }

  // 4) Throw Tin Can
  if(hero.cans>0&&!thrownCan){
    return offer('朝前方扔出空易拉罐（声东击西 · 剩余 '+hero.cans+'）',()=>{
      hero.cans--
      const fx=sin(hero.rotY),fz=cos(hero.rotY)
      thrownCan={pos:p.clone().add(V(fx*.6,1.2,fz*.6)),vel:V(fx*11.5,5.2,fz*11.5)}
      thrownCanMesh.visible=true
      sound.jump()
      updateHud()
    })
  }
}

// ===== Chapter 1 Escape Finale =====
function triggerEscapeFinale(){
  if(phase==='ending')return
  st.bankedFuses=[...st.fuses]
  st.completed=true
  persist()
  phase='ending'
  endingTime=0
  endingShotTaken=false
  anyChasing=false
  sound.setChasing(false)
  sound.setTension(0)
  $('hud').hidden=true
  $('dangerFx').style.opacity='0'
  $('hideFx').style.opacity='0'
  hero.torchOn=true

  sound.escapeChord()
  burst(V(0,2.0,-26.5),30,6.5)

  sayVoiced([
    {who:'bubu',place:'梦境第 1 层 · 车库铁卷门外',text:'呼、呼……终于滑铲钻出梦里的车库铁卷门了！快看看，门外面是不是北京的街道——'},
    {who:'bubu',place:'迷雾中的悉尼海湾码头 · 愣住',text:'咦……不对！外面根本不是北京的家！海雾尽头那张咧着大嘴笑的游乐场大门……是白天坐车路过悉尼港时，我在车窗外瞥见过一眼的月亮公园？！'},
    {who:'radio',place:'梦境深处 · 走音八音盒低语',text:'（冰冷的八音盒声随海雾飘来）……被忘在异乡的玩具，最后都会走到这里来……'}
  ],showEndingCard)
}

function showEndingCard(){
  const nm2Known=isStoryStarted('nightmare2')
  const sydneyKnown=isStoryStarted('sydney')
  const tc=$('teaserCaption')
  if(tc)tc.textContent=nm2Known?'NEXT · 前传第二章：雾夜月亮公园 · 遗忘玩具屋':'NEXT · 下一层未知梦境 · ？？？'
  const body=
    '【梦境第 1 层 · 逃避 完成】\n'+
    '缩在悉尼黑车后座睡着的布布，满心以为逃出梦中的地下车库就能回到北京的家；可拉开铁卷门才惊觉，外面并不是北京，而是海雾深处一片被梦境扭曲的陌生之地……\n\n'+
    '✨ 温暖北京记忆回声收集：'+st.memories.length+' / 4\n'+
    (nm2Known?'🌫️ 梦境正把布布拖进更深的第 2 层（下一站：雾夜月亮公园 · 遗忘玩具屋）':'🌫️ 梦境正把布布拖进更深的第 2 层……唯有踏入其中，才能看清它的真名。')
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
  addB(nm2Known?'🎪 继续前传第二章 · 雾夜月亮公园（2.5D 立体）→':'🌑 踏入下一层未知梦境 →',()=>location.href='./nightmare2.html',true)
  addB('重新挑战 / 集齐 4 个记忆回声',()=>{
    st.shutterOpen=false;world.resetShutter()
    phase='play';$('hud').hidden=false;respawnAtSafeLamp(true);updateHud()
  })
  addB(sydneyKnown?'跳至正篇第一章 · 悉尼夜车 (FM 98.6)':'跳至另一段未知线索 →',()=>location.href='./sydney.html')
  addB('回萌萌的家',()=>location.href='./index.html')
  $('endModal').showModal()
}

// ===== Player Movement, Sprint, Dive-Slide & Undercarriage Crawl Physics =====
function stepPlayer(dt){
  const p=hero.pos

  // Hold Ctrl OR toggle C for Crouch (stays crouched automatically while underneath an SUV!)
  const ctrlHeld=keys.has('ControlLeft')||keys.has('ControlRight')
  if(ctrlHeld&&!hero.crouching)enterCrouchOrSlide()
  if(hero.autoStandSlide&&hero.slideTimer<=0&&!ceilingBlockedAt(p.x,p.z)){
    hero.autoStandSlide=false;crouchToggled=false;hero.crouching=false;$('crouchBtn').classList.remove('active')
  }
  if(!ctrlHeld&&!crouchToggled&&hero.crouching&&hero.slideTimer<=0&&!ceilingBlockedAt(p.x,p.z)){
    hero.crouching=false
    $('crouchBtn').classList.remove('active')
  }

  const hHeight=hero.crouching?1.12:1.85
  const rad=.44

  let moveX=0,moveZ=0
  if(phase==='play'&&!pausedByUI){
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
      if(hero.slideTimer<=0){
        const targetRot=Math.atan2(moveX,moveZ)
        let diff=targetRot-hero.rotY
        while(diff>PI)diff-=PI*2
        while(diff<-PI)diff+=PI*2
        hero.rotY+=diff*min(1,dt*15)
      }
    }
  }

  const wantsSprint=(keys.has('ShiftLeft')||keys.has('ShiftRight')||sprintHoldTouch)&&!hero.crouching&&hero.slideTimer<=0&&hypot(moveX,moveZ)>.15
  if(wantsSprint&&!hero.exhausted&&hero.stamina>0){
    hero.sprinting=true
    hero.stamina=max(0,hero.stamina-dt*.29)
    if(hero.stamina<=0){hero.exhausted=true;hero.sprinting=false}
  }else{
    hero.sprinting=false
    hero.stamina=min(1,hero.stamina+dt*(hero.exhausted?.28:.38))
    if(hero.exhausted&&hero.stamina>.32)hero.exhausted=false
  }
  $('sprintBtn').classList.toggle('active',hero.sprinting)

  if(hero.slideTimer>0){
    hero.slideTimer=max(0,hero.slideTimer-dt)
    const slideSpd=5.8+hero.slideTimer*14.5
    hero.vel.x=hero.slideDir.x*slideSpd
    hero.vel.z=hero.slideDir.z*slideSpd
    if(Math.random()<.45)burst(p.clone().add(V(0,.15,0)),1,1.6,false)
  }else{
    const spdLimit=hero.crouching?4.15:(hero.sprinting?9.4:6.2)
    hero.vel.x=damp(hero.vel.x,moveX*spdLimit,hero.ground?14:5.5,dt)
    hero.vel.z=damp(hero.vel.z,moveZ*spdLimit,hero.ground?14:5.5,dt)
  }

  // Footstep sound cadence (silent while crouching!)
  const hSpd=hypot(hero.vel.x,hero.vel.z)
  if(hero.ground&&!hero.crouching&&hSpd>1.5){
    hero.footAcc+=dt*(hero.sprinting?4.6:2.8)
    if(hero.footAcc>=1){
      hero.footAcc=0
      sound.footstep(hero.sprinting)
    }
  }

  // Jump (blocked if low car chassis right overhead!)
  if(hero.ground)hero.coyote=.14;else hero.coyote=max(0,hero.coyote-dt)
  hero.jumpBuf=max(0,hero.jumpBuf-dt)
  if(hero.jumpBuf>0&&hero.coyote>0&&!ceilingBlockedAt(p.x,p.z)){
    hero.vel.y=hero.crouching?7.8:10.4
    hero.ground=false;hero.coyote=0;hero.jumpBuf=0
    sound.jump()
    juice.jump(bubu.pivot,p)
  }
  hero.vel.y=max(-28,hero.vel.y-32*dt)

  // Horizontal Collisions (tightened walls ±18.6)
  let nx=clamp(p.x+hero.vel.x*dt,-18.5,18.5)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.12){
      if(nx+rad>b.min.x&&nx-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
        nx=p.x;hero.vel.x=0
      }
    }
  }
  p.x=nx

  let nz=clamp(p.z+hero.vel.z*dt,st.shutterOpen?-28.0:-25.4,25.2)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.12){
      if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&nz+rad>b.min.z&&nz-rad<b.max.z){
        nz=p.z;hero.vel.z=0
      }
    }
  }
  p.z=nz

  let floorY=0
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
      if(b.max.y<=p.y+.45&&b.max.y>floorY)floorY=b.max.y
    }
  }
  p.y+=hero.vel.y*dt
  if(p.y<=floorY){
    const impact=-hero.vel.y,wasAir=!hero.ground
    p.y=floorY;hero.vel.y=0;hero.ground=true
    if(wasAir&&impact>4.5)juice.land(bubu.pivot,p)
  }else{
    hero.ground=false
  }

  // Safe Night-Lamps: Activate Checkpoint + Bank any Un-banked Fuses safely!
  for(const sl of world.safeLamps){
    if(p.distanceTo(sl.pos)<2.7){
      hero.spotMeter=max(0,hero.spotMeter-dt*4)
      const hadUnbanked=st.fuses.some(id=>!st.bankedFuses.includes(id))
      if(!sl.reached||hadUnbanked){
        const newlyReached=!sl.reached
        sl.reached=true
        st.lastSafe=max(st.lastSafe,sl.id)
        if(hadUnbanked)st.bankedFuses=[...st.fuses]
        persist()
        sound.safeLamp()
        burst(sl.pos.clone().add(V(0,1.0,0)),18,4.5)
        if(hadUnbanked){
          story.celebrate('🕯️ 保险丝已稳妥存回安全夜灯！','即使再被巨影抓到，这枚保险丝也不会丢失啦！','⚡')
          say('🕯️ 呼——把发光保险丝稳稳存回安全夜灯了！心跳慢慢平复下来了……',3.0,'bubu')
        }else if(newlyReached){
          const lines=[
            '暖黄小夜灯让我安心了一点……',
            '🕯️ 点亮中段安全夜灯（存档点）！记住：拿到保险丝带回夜灯才算存稳哦！',
            '🕯️ 北侧出口安全夜灯已点亮！前方就是红色 EXIT 铁卷门和配电箱！'
          ]
          say(lines[sl.id],3.2,'bubu')
        }
      }
    }
  }

  // Collect Fuses (unbanked until touching a Safe Night-Lamp or plugging into Breaker!)
  for(const f of world.fuses){
    if(!f.collected&&p.distanceTo(f.pos)<1.95){
      f.collected=true
      if(!st.fuses.includes(f.id))st.fuses.push(f.id)
      sound.fusePlug()
      burst(f.pos,24,5.5)
      story.celebrate('拿到车库配电保险丝！（'+st.fuses.length+'/2）',
        st.fuses.length>=2?'两枚集齐！先回北侧夜灯存档，再去配电箱拉开铁门！':'⚠️ 记得先带回最近的暖黄安全夜灯存好，被抓会滑落哦！','⚡')
      sound.speak(st.fuses.length>=2
        ?'太好了，两枚保险丝都到手了，快去北边配电箱拉铁门！'
        :'拿到一枚保险丝了！得小心带回暖黄夜灯存稳！','bubu')
      updateHud()
    }
  }

  // Collect Warm Beijing Memory Echoes
  for(const m of world.memories){
    if(!m.collected&&p.distanceTo(m.pos)<1.9){
      m.collected=true
      if(!st.memories.includes(m.id))st.memories.push(m.id)
      persist()
      sound.memoryEcho()
      burst(m.pos,22,5)
      story.celebrate('收集到温暖记忆回声（'+st.memories.length+'/4）',m.line,'✨')
      say(m.line,4.2,m.speaker)
      updateHud()
    }
  }

  // Escape under the half-open/open Exit Shutter!
  if(st.shutterOpen&&p.z<-26.5&&abs(p.x)<4.4){
    triggerEscapeFinale()
    return
  }

  // Visual Sync, Crouch Squash & Sprint Forward Lean!
  bubu.root.position.copy(p)
  bubu.root.rotation.y=hero.rotY
  const targetSy=hero.slideTimer>0?.56:(hero.crouching?.64:.86)
  bubu.root.scale.y=damp(bubu.root.scale.y,targetSy,14,dt)
  bubu.root.scale.x=bubu.root.scale.z=.86
  bubu.pivot.rotation.x=damp(bubu.pivot.rotation.x,hero.slideTimer>0?.32:(hero.sprinting?.18:0),10,dt)
  bubu.animate(time,dt,hSpd>.25,!hero.ground,false,hero.crouching?'sit':'',{speed:hSpd,wind:hero.sprinting?.6:.25})
  bubuShade.position.set(p.x,floorY+.03,p.z)
}

// ===== Camera (Dynamic FOV + Adrenaline Shake + Dramatic Grab Close-Up!) =====
const camPos=V(0,6.5,28)
const camLook=V(0,2.0,16)
function updateCamera(dt){
  shakeAmp=max(0,shakeAmp-dt*1.35)
  const sx=(Math.random()-.5)*shakeAmp
  const sy=(Math.random()-.5)*shakeAmp*.75

  if(phase==='title'||phase==='video'){
    camera.fov=damp(camera.fov,54,5,dt);camera.updateProjectionMatrix()
    camera.position.set(sin(time*.22)*6.2,5.0,22.8)
    camera.lookAt(0,2.4,8.0)
    bubu.animate(time,dt,false,false,false,'sit')
    return
  }
  if(phase==='caught'&&grabber){
    // Dramatic low-angle Little Nightmares Grab Close-Up looking UP at looming shadow hands!
    camera.fov=damp(camera.fov,64,9,dt);camera.updateProjectionMatrix()
    const gPos=grabber.root.position
    const sideX=-(gPos.z-hero.pos.z),sideZ=(gPos.x-hero.pos.x)
    const sl=max(.01,hypot(sideX,sideZ))
    const targetCam=V(
      hero.pos.x+(sideX/sl)*2.8-(gPos.x-hero.pos.x)*.65,
      1.35,
      hero.pos.z+(sideZ/sl)*2.8-(gPos.z-hero.pos.z)*.65
    )
    camera.position.lerp(targetCam,1-Math.exp(-12*dt))
    camera.position.x+=sx*1.3;camera.position.y+=sy*1.3
    camera.lookAt(
      (hero.pos.x+gPos.x)*.5,
      2.35+clamp(caughtTime,0,1)*.6,
      (hero.pos.z+gPos.z)*.5
    )
    return
  }
  if(phase==='ending'){
    endingTime+=dt
    camera.fov=damp(camera.fov,54,5,dt);camera.updateProjectionMatrix()
    camera.position.lerp(V(3.0,3.2,-20.5),1-Math.exp(-3*dt))
    camera.lookAt(0,2.2,-27.2)
    bubu.root.position.set(0,0,-26.8)
    bubu.root.rotation.y=PI
    bubu.animate(time,dt,false,false,false,'wave')
    if(endingTime>1.5&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(world.scene,camera)
      rememberMoment('nightmare-garage','悉尼长夜梦魇 · 逃出雨夜地下车库',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  // Dynamic FOV & tight stealth framing!
  const wantFov=anyChasing?63:(hero.crouching?51:(hero.sprinting?60:56))
  if(abs(camera.fov-wantFov)>.03){
    camera.fov=damp(camera.fov,wantFov,6,dt)
    camera.updateProjectionMatrix()
  }

  const p=hero.pos
  const dist=hero.crouching?7.2:(anyChasing?10.4:9.4)
  const focus=p.clone().add(V(0,hero.crouching?1.25:2.05,0))
  const dir=V(sin(camYaw)*cos(camPitch),sin(camPitch),cos(camYaw)*cos(camPitch)).normalize()
  const desired=focus.clone().addScaledVector(dir,dist)
  desired.x=clamp(desired.x,-18.0,18.0)
  desired.z=clamp(desired.z,-24.8,25.0)
  desired.y=clamp(desired.y,hero.crouching?.95:1.35,10.5)
  camPos.lerp(desired,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos)
  camera.position.x+=sx;camera.position.y+=sy
  camera.lookAt(camLook)
}

// ===== Controls & Buttons =====
let crouchToggled=false
function enterCrouchOrSlide(){
  if(phase!=='play'||pausedByUI)return
  const hSpd=hypot(hero.vel.x,hero.vel.z)
  // Pressing Crouch while Sprinting triggers a crisp Little Nightmares DIVE-SLIDE!
  if(hero.sprinting&&hSpd>4.8&&hero.ground){
    hero.crouching=true
    hero.slideTimer=.42
    hero.autoStandSlide=true
    hero.slideDir.set(sin(hero.rotY),0,cos(hero.rotY)).normalize()
    sound.slideWhoosh()
    shakeAmp=max(shakeAmp,.09)
  }else{
    hero.crouching=true
    hero.autoStandSlide=false
    sound.crouch(true)
  }
  $('crouchBtn').classList.add('active')
}

function toggleCrouch(){
  if(phase!=='play'||pausedByUI)return
  if(!hero.crouching){
    crouchToggled=true
    enterCrouchOrSlide()
  }else{
    if(ceilingBlockedAt(hero.pos.x,hero.pos.z)){
      say('车底盘就在头顶，先爬出汽车底下才能站起来哦！',1.8)
      return
    }
    crouchToggled=false
    hero.crouching=false
    hero.slideTimer=0
    sound.crouch(false)
    $('crouchBtn').classList.remove('active')
  }
  updateHud()
}

function toggleTorch(){
  if(phase!=='play'||pausedByUI)return
  hero.torchOn=!hero.torchOn
  sound.flashlight(hero.torchOn)
  updateHud()
}

function handleKey(code){
  sound.unlock()
  if(phase==='video'){
    if(code==='Escape'||code==='Space')finishIntroVideo()
    return
  }
  if(story.isTalking()){
    if(code==='Space'||code==='Enter'||code==='KeyE')story.advanceDialogue()
    return
  }
  if(phase!=='play'||pausedByUI)return
  if(code==='KeyC'){toggleCrouch();return}
  if(code==='KeyF'){toggleTorch();return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyQ'){pingObjective();return}
  if(code==='Space'){hero.jumpBuf=.16}
}

addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  if(!keys.has(e.code)){keys.add(e.code);handleKey(e.code)}
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();stickX=stickY=0;sprintHoldTouch=false})

let dragging=false,lastX=0,lastY=0
canvas.onpointerdown=e=>{
  if(phase!=='play'||pausedByUI)return
  dragging=true;lastX=e.clientX;lastY=e.clientY
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(!dragging)return
  camYaw-=(e.clientX-lastX)*.006
  camPitch=clamp(camPitch+(e.clientY-lastY)*.005,.06,.85)
  lastX=e.clientX;lastY=e.clientY
}
canvas.onpointerup=canvas.onpointercancel=()=>{dragging=false}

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
$('sprintBtn').onpointerdown=e=>{e.preventDefault();sound.unlock();$('sprintBtn').setPointerCapture?.(e.pointerId);sprintHoldTouch=true}
$('sprintBtn').onpointerup=$('sprintBtn').onpointercancel=()=>{sprintHoldTouch=false}
$('jumpBtn').onpointerdown=e=>{e.preventDefault();sound.unlock();hero.jumpBuf=.16}
$('crouchBtn').onclick=()=>{sound.unlock();toggleCrouch()}
$('torchBtn').onclick=()=>{sound.unlock();toggleTorch()}
$('use').onclick=()=>{sound.unlock();actionFn?.()}
$('resetPos').onclick=()=>{sound.unlock();respawnAtSafeLamp()}
sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{
  sound.setMuted(!sound.muted)
  setMuted(sound.muted)
  $('mute').textContent=sound.muted?'🔇':'🔊'
}
$('voiceBtn').onclick=()=>{
  sound.setVoiceEnabled(!sound.voiceEnabled)
  $('voiceBtn').textContent=sound.voiceEnabled?'🗣️ 语音开':'🔇 语音关'
}

// ===== Start Flow: ComfyUI MiniMax H3 Opening Video -> Playable 3D Garage =====
const cinema=$('cinemaOverlay')
const video=$('cinemaVideo')

function enterPlayableGarage(){
  cinema.hidden=true
  try{video.pause()}catch{}
  st.started=true
  persist()
  mysteryIntro.reveal(true)
  $('intro').hidden=true
  $('hud').hidden=false
  phase='play'
  sound.startBgm()
  updateHud()
  if(st.bankedFuses.length===0&&!st.completed){
    sayVoiced([
      {who:'bubu',place:'梦境第 1 层 · 扭曲的地下车库',text:'咦……现实里锁死我的黑车车门，怎么在梦里悄悄松开了？外面的地下车库变得好大好黑，车轮胎比我还高……'},
      {who:'bubu',place:'安全小夜灯旁',text:'只要躲开前面巡逻的探照灯黑影、找齐 2 枚保险丝拉开北面铁门逃出车库，外面一定就是北京的家吧！按 C 蹲伏钻车底，按住 Shift 冲刺逃跑！'}
    ])
  }
}

function finishIntroVideo(){
  if(phase!=='video')return
  enterPlayableGarage()
}
$('skipVideo').onclick=finishIntroVideo
video.onended=finishIntroVideo
video.onerror=()=>{if(phase==='video')enterPlayableGarage()}

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  phase='video'
  cinema.hidden=false
  if(video.readyState>0)video.currentTime=0
  const pr=video.play()
  if(pr&&typeof pr.catch==='function')pr.catch(()=>enterPlayableGarage())
}
$('startDirect').onclick=()=>{
  sound.unlock()
  enterPlayableGarage()
}

// ===== Main Loop =====
let prev=performance.now()
function frame(now){
  const dt=min(.05,(now-prev)/1000)
  prev=now
  if(phase==='video'){
    requestAnimationFrame(frame)
    return
  }
  const simDt=(phase==='play'&&pausedByUI)?0:dt
  time+=simDt
  if(time>noticeUntil)$('line').hidden=true

  world.update(time,simDt,st,()=>sound.thunder(),()=>sound.shutterGrind())
  if(phase==='title'){
    for(const s of world.stalkers){
      const sw=sin(time*1.3+s.sweepPhase)*.46
      s.root.rotation.y=s.yaw+sw
      s.updateBeamFan(world.occluders,world.carZones,s.yaw+sw,14.8,.38)
    }
  }

  if(phase==='caught'){
    stepCaughtCinematic(dt)
  }else if(phase==='play'&&!pausedByUI){
    stepPlayer(dt)
    stepStalkers(dt)
    updateFlashlight(dt)
    updateThrownCan(dt)
    checkInteractions()
    updateHud()
  }

  guide.update(dt)
  juice.step([bubu.pivot],dt)
  updateFx(dt)
  updateCamera(dt)
  renderer.render(world.scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
