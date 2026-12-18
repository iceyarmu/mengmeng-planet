import * as T from 'three'
import {disc,ball as O} from './art.js'
import {buildBubu} from './bubu-actor.js'
import {buildCarAbyssWorld} from './nightmare3-world.js'
import {createAbyssSound} from './nightmare3-sound.js'
import {createStoryCore,createJumpJuice,setupMysteryIntro} from './story-core.js'
import {saveStoryProgress,isStoryStarted,getMuted,setMuted} from './world-save.js'
import {rememberMoment} from './memories.js'

const $=id=>document.getElementById(id)
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp}=T.MathUtils

// ===== Renderer with ACES Filmic High-Contrast Little-Nightmares Tone Mapping =====
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.08
const canvas=renderer.domElement
document.body.prepend(canvas)

const camera=new T.PerspectiveCamera(44,1,.12,170)
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.25))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

// ===== Audio, Voice & Shared Story Core =====
const sound=createAbyssSound()
let pausedByUI=false
const story=createStoryCore({
  chapterId:'sydney',
  sound,
  onPauseChange(p){
    pausedByUI=p
    if(p){keys.clear();stickX=stickY=0}
  },
  onLine(line){sound.speak(line.text,line.who)}
})
function sayVoiced(lines,done){
  if(!lines?.length){done?.();return}
  story.sayDialogue(lines,()=>{sound.stopVoice();done?.()})
}

// ===== Build 2.5D 5-Room Surreal Twisted Car Abyss World =====
const world=buildCarAbyssWorld()
const juice=createJumpJuice(world.scene)

// ===== Persistent Progress (Atomic Room Checkpoints 1..5!) =====
const SAVE_KEY='mengmeng.nightmare.abyss.v1'
function loadSave(){try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch{return {}}}
const saved=loadSave()

const ROOM_INFO=[
  null,
  {id:1,sub:'ROOM 1 / 5',title:'扭曲后座峡谷 · 第一道 98.6 微光',goal:'爬上绿箱与灰毯，按 F 发射 98.6 电波凝结金色声波桥跨越深渊',spawn:V(2.2,0,0)},
  {id:2,sub:'ROOM 2 / 5',title:'中控电缆隧道 · 静电藤蔓',goal:'按 F 震碎静电藤蔓与震晕静电影，爬铜电池上二层拉动点火闸',spawn:V(30.2,0,0)},
  {id:3,sub:'ROOM 3 / 5',title:'巨型仪表盘钟楼 · 双线圈调频',goal:'躲过红光后视镜摆锤，按 F 显化声波台阶上顶层，按 E 锁紧两枚调频线圈',spawn:V(57.8,1.15,0)},
  {id:4,sub:'ROOM 4 / 5',title:'暴雨挡风玻璃深渊 · 巨型雨刷',goal:'在青色风口槽按 C 蹲伏躲过巨型雨刷，按 F 凝结中段裂口声波桥冲刺！',spawn:V(87.6,3.6,0)},
  {id:5,sub:'ROOM 5 / 5',title:'破晓的 98.6 · 击碎孤独梦魇',goal:'Shift 全速冲刺！跳磁带、按 F 碎静电墙击退巨影、C 滑铲钻方向盘直奔 98.6！',spawn:V(115.5,0,0)}
]

const st={
  room:clamp(Number.isInteger(saved.room)?saved.room:1,1,5),
  started:!!(saved.started||saved.completed||saved.room>1),
  completed:!!saved.completed,
  vent2Unlocked:false,
  coilA:false,
  coilB:false,
  chaseStarted:false,
  dawnBroken:false
}

function persist(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify({room:st.room,started:st.started,completed:st.completed}))}catch{}
  if(st.completed)saveStoryProgress('nightmare3',{completed:true,keepsakes:['dawn-crystal-986']})
}

const mysteryIntro=setupMysteryIntro({
  chapterId:'nightmare3',
  theme:'nightmare',
  realDocTitle:'悉尼长夜梦魇 · 03 午夜车厢深渊 · 破晓的 98.6',
  mysteryDocTitle:'？？？ · 未知梦境',
  mysterySmall:'未知梦境 · 03 / 03',
  mysteryHeading:'？？？？',
  mysterySigil:'🌑',
  mysteryLead:'黑暗正将最后的微光吞没，却有一道遥远而温柔的频率穿透夜色微微震动……踏入之后，一切终将揭晓。',
  mysteryHint:'开始游玩后，本章画面与真名才会显现',
  mysteryStartText:'🎬 闭上眼，坠入最终梦境',
  mysteryDirectText:'直接直面深渊',
  revealEyebrow:'悉尼长夜梦魇 · 梦境终章',
  revealTitle:'午夜车厢深渊 · 破晓的 98.6',
  revealSubtitle:'破梦惊醒 · 序幕 03',
  maskLinks:[
    {selector:'a[href="./nightmare2.html"]',targetId:'nightmare2',mysteryText:'回上一段未知梦境'}
  ]
})

if(st.room>2)st.vent2Unlocked=true
if(st.room>3){st.coilA=true;st.coilB=true}

// ===== Playable Tiny Brave 3D Bubu + Glowing 98.6 Crystal & Personal Rim-Light =====
const bubu=buildBubu(world.scene)
bubu.root.scale.setScalar(.84)
const bubuRim=new T.PointLight(0xffd28a,4.6,5.2,1.7)
bubuRim.position.set(0,1.65,.95)
bubu.root.add(bubuRim)
// Tiny glowing FM 98.6 golden crystal diamond hovering gracefully near Bubu's paw!
const crystalOrb=new T.Mesh(
  new T.OctahedronGeometry(.13,0),
  new T.MeshBasicMaterial({color:0xffe68a})
)
crystalOrb.position.set(.48,1.08,.36)
bubu.root.add(crystalOrb)
const crystalGlow=new T.Sprite(new T.SpriteMaterial({
  map:world.tex.glow,color:0xffdf78,transparent:true,opacity:.62,depthWrite:false,blending:T.AdditiveBlending
}))
crystalGlow.scale.set(.85,.85,1)
crystalOrb.add(crystalGlow)

const bubuShade=disc(world.scene,new T.MeshBasicMaterial({color:0x020408,transparent:true,opacity:.55,depthWrite:false}),0,.03,0,.52,.02)
bubuShade.castShadow=false

const grabRimLight=new T.PointLight(0xff3d5c,0,14,1.2)
world.scene.add(grabRimLight)

// Sparkle / Static Shatter Burst Pool
const fxPool=[]
const fxGeo=new T.SphereGeometry(.12,6,6)
const fxMats=[0xffe184,0x78f0e4,0xff6b82,0xffffff].map(c=>new T.MeshBasicMaterial({color:c}))
function burst(pos,n=16,spd=5.0){
  for(let i=0;i<n;i++){
    const m=new T.Mesh(fxGeo,fxMats[i%4])
    m.position.copy(pos)
    world.scene.add(m)
    const a=Math.random()*PI*2,up=1.6+Math.random()*spd
    fxPool.push({m,v:V(cos(a)*spd*.65,up,sin(a)*spd*.65),life:.52+Math.random()*.36})
  }
}
function updateFx(dt){
  for(let i=fxPool.length-1;i>=0;i--){
    const p=fxPool[i]
    p.life-=dt;p.v.y-=11*dt
    p.m.position.addScaledVector(p.v,dt)
    p.m.scale.setScalar(max(.01,p.life*1.6))
    if(p.life<=0){world.scene.remove(p.m);fxPool.splice(i,1)}
  }
}

// ===== Player State =====
const hero={
  pos:ROOM_INFO[st.room].spawn.clone(),
  vel:V(),
  rotY:PI/2,
  ground:true,
  coyote:0,
  jumpBuf:0,
  crouching:false,
  sprinting:false,
  stamina:1,
  exhausted:false,
  slideTimer:0,
  autoStandSlide:false,
  slideDir:V(1,0,0),
  pulseCd:0, // 0 = ready! (2.1s cooldown)
  pulseAnim:99,
  pulseOrigin:V(),
  footAcc:0
}
bubu.root.position.copy(hero.pos)
bubu.root.rotation.y=hero.rotY

let phase='title' // 'title' | 'video' | 'play' | 'caught' | 'ending'
let time=0,noticeUntil=0,actionFn=null,bannerTimer=null
let caughtTime=0,grabber=null,caughtReason='wraith'
let endingTime=0,endingStage=0,endingShotTaken=false,endingBurst2=false,titanBurstPos=V(133,0,0)
let shakeAmp=0,crouchToggled=false,sprintHoldTouch=false

const keys=new Set()
let stickX=0,stickY=0

function say(text,dur=3.0,voiceWho=null){
  const el=$('line')
  el.textContent=text
  el.hidden=false
  noticeUntil=time+dur
  if(voiceWho)sound.speak(text,voiceWho)
}

function showRoomBanner(roomId){
  const info=ROOM_INFO[roomId]
  if(!info)return
  $('rbSub').textContent=info.sub
  $('rbTitle').textContent=info.title
  const b=$('roomBanner')
  b.classList.add('show')
  clearTimeout(bannerTimer)
  bannerTimer=setTimeout(()=>b.classList.remove('show'),3000)
}

function roomAtX(x){
  if(x<28.2)return 1
  if(x<56.0)return 2
  if(x<86.0)return 3
  if(x<114.0)return 4
  return 5
}

function checkRoomProgress(){
  const r=roomAtX(hero.pos.x)
  sound.setZone(r)
  if(r>st.room){
    st.room=r
    persist()
    sound.checkpointChime()
    showRoomBanner(r)
    const lines={
      2:'钻进中控电缆隧道了……暗处有滋滋作响的静电藤蔓和黑影！用 F 电波脉冲震碎它们！',
      3:'哇……好巨大的发光时速表！躲开红光摆锤，用电波铺路爬上顶层锁紧两枚 98.6 调频线圈！',
      4:'外面是暴雨倾盆的前挡风玻璃！巨大的雨刷扫过来了——蹲进青色风口槽躲避，再用电波跨过裂口！',
      5:'最前方就是 98.6 广播核心的光芒！全速冲过去击碎这场漫长的梦魇！！'
    }
    if(lines[r])say(lines[r],3.6,'bubu')
  }
}

// ===== SIGNATURE MECHANIC: Fire Expanding FM 98.6 Golden Radio Resonance Pulse (F / Left-Click)! =====
function fireRadioPulse(){
  if(phase!=='play'||pausedByUI||hero.pulseCd>0)return
  hero.pulseCd=1.75
  hero.pulseAnim=0
  hero.pulseOrigin.copy(hero.pos).add(V(0,1.0,0))
  sound.radioPulse()
  shakeAmp=max(shakeAmp,.16)
  burst(hero.pulseOrigin,18,5.2)

  // 1) Solidify Echo-Bridge Soundwave Platforms within 13.5m for 7.5s!
  let bridgesLit=0
  for(const eb of world.echoBridges){
    if(hypot(eb.pos.x-hero.pos.x,eb.pos.z-hero.pos.z)<13.5){
      eb.timer=7.5
      bridgesLit++
    }
  }
  // 2) Shatter Static Shadow Vine Walls within 10.5m!
  let wallsBroken=0
  for(const sw of world.staticWalls){
    if(!sw.shattered&&hypot(sw.pos.x-hero.pos.x,sw.pos.z-hero.pos.z)<10.5&&abs(sw.pos.y-hero.pos.y)<3.8){
      sw.shattered=true
      sw.collider.min.set(999,999,999);sw.collider.max.set(999,999,999)
      sound.staticShatter()
      burst(sw.pos,28,6.5)
      wallsBroken++
    }
  }
  // 3) Stun & Knock Back Static Wraiths within 10.5m for 3.6s!
  let stunned=0
  for(const w of world.wraiths){
    if(w.active&&hypot(w.root.position.x-hero.pos.x,w.root.position.z-hero.pos.z)<10.5){
      w.stunTimer=3.6
      const pushDir=w.root.position.x>=hero.pos.x?1:-1
      w.root.position.x=clamp(w.root.position.x+pushDir*2.8,w.minX,w.maxX)
      sound.staticShatter()
      burst(w.root.position.clone().add(V(0,1.6,0)),22,5.5)
      stunned++
    }
  }
  // 4) Stagger the Colossal Shadow of Loneliness Titan in Room 5!
  if(world.titan.active&&!world.titan.shattered&&hypot(world.titan.root.position.x-hero.pos.x,world.titan.root.position.z-hero.pos.z)<11.5){
    world.titan.stunTimer=2.2
    world.titan.root.position.x-=2.6
    sound.staticShatter()
    shakeAmp=.35
    burst(world.titan.root.position.clone().add(V(0,3.0,0)),30,6.5)
    say('📻 98.6 金色声波击退了孤独巨影！趁现在全速冲向广播核心！！',2.6)
    return
  }

  if(wallsBroken>0)say('📻 98.6 声波震碎了挡路的静电藤蔓！',2.0)
  else if(stunned>0)say('⚡ 金色电波把静电影震晕了 3.5 秒！快冲过去！',2.2)
  else if(bridgesLit>0)say('✨ 98.6 声波桥凝结实体了（持续 7.5 秒），快跃过去！',2.4)
}

function updatePulseVisual(dt){
  if(hero.pulseCd>0)hero.pulseCd=max(0,hero.pulseCd-dt)
  crystalOrb.rotation.y=time*2.8
  crystalOrb.scale.setScalar(hero.pulseCd<=0?(1.05+sin(time*8)*.14):.65)

  if(hero.pulseAnim<1.1){
    hero.pulseAnim+=dt*1.9
    const p=clamp(hero.pulseAnim,0,1)
    const r=.8+p*12.5
    world.pulseRing.position.set(hero.pulseOrigin.x,hero.pulseOrigin.y-.6,hero.pulseOrigin.z)
    world.pulseRing.scale.setScalar(r)
    world.pulseRing.material.opacity=(1-p)*.88
    world.pulseDome.position.copy(hero.pulseOrigin)
    world.pulseDome.scale.setScalar(r*.88)
    world.pulseDome.material.opacity=(1-p)*.32
  }else{
    world.pulseRing.material.opacity=0
    world.pulseDome.material.opacity=0
  }
}

// ===== HUD (Dirty-checked — zero 60Hz DOM thrashing!) =====
const hudCache={}
function updateHud(){
  const info=ROOM_INFO[roomAtX(hero.pos.x)]??ROOM_INFO[1]
  if(hudCache.room!==info.id){
    hudCache.room=info.id
    $('roomPill').textContent='🚪 房间 '+info.id+'/5'
    $('placeName').textContent=info.title
    $('goalText').textContent=info.goal
  }

  const sp=$('stealthPill')
  const bars=$('bars')
  if(phase!=='play'){sp.hidden=true;bars.hidden=true;return}
  if(sp.hidden)sp.hidden=false
  if(bars.hidden)bars.hidden=false

  const pPct=Math.round(clamp(1-hero.pulseCd/1.75,0,1)*100)
  if(hudCache.pPct!==pPct){hudCache.pPct=pPct;$('pulseBar').querySelector('i').style.width=pPct+'%'}
  const sPct=Math.round(hero.stamina*100)
  if(hudCache.sPct!==sPct){hudCache.sPct=sPct;$('staminaBar').querySelector('i').style.width=sPct+'%'}
  const sBg=hero.exhausted?'#ff5268':hero.stamina<.3?'#ffa94d':'linear-gradient(90deg,#ffbe5c,#7af0c8)'
  if(hudCache.sBg!==sBg){hudCache.sBg=sBg;$('staminaBar').querySelector('i').style.background=sBg}
  const pReady=hero.pulseCd<=0
  if(hudCache.pReady!==pReady){hudCache.pReady=pReady;$('pulseBtn').classList.toggle('active',pReady)}

  let nextCls='',nextText=''
  if(st.chaseStarted){
    nextCls='danger'
    nextText='🚨 孤独巨影正在背后狂追！！Shift 冲刺 + 空格跳磁带 + F 碎墙 + C 滑铲奔向 98.6！！'
  }else if(roomAtX(hero.pos.x)===4){
    nextCls=hero.crouching?'pulse-ready':''
    nextText=hero.crouching?'🫣 蹲伏在风口槽内 · 巨型雨刷将从头顶掠过！':'⚡ 暴雨挡风玻璃！按 C 蹲伏躲雨刷，按 F 凝结中段声波桥！'
  }else if(pReady){
    nextCls='pulse-ready'
    nextText='📻 98.6 电波脉冲已充能 · 按 F 或左键释放金色声波环（显桥/碎藤/震晕怪）'
  }else{
    nextText='⏳ 98.6 电波充能中……'
  }
  if(hudCache.cls!==nextCls){hudCache.cls=nextCls;sp.className=nextCls}
  if(hudCache.text!==nextText){hudCache.text=nextText;sp.textContent=nextText}
}

// ===== Hazards: Wraiths, Rearview Mirror Pendulum, Giant Wipers & Colossal Loneliness Titan! =====
function stepHazards(dt){
  const p=hero.pos
  let maxTension=st.chaseStarted?1:0

  // Activate Room 2 Wraith when approaching x > 34.8; Room 3 Wraith when stepping onto Upper Deck!
  if(p.x>34.8&&p.x<55.5)world.wraiths[0].active=true
  if(p.x>73.0&&p.y>3.0&&p.x<85.5)world.wraiths[1].active=true

  // Activate Room 5 Colossal Shadow of Loneliness Titan!
  if(!st.chaseStarted&&p.x>117.2&&!st.dawnBroken){
    st.chaseStarted=true
    world.titan.active=true
    world.titan.root.visible=true
    world.titan.root.position.set(p.x-7.2,0,0)
    sound.titanRoar()
    sound.setChasing(true)
    shakeAmp=.48
    say('⚡ 孤独巨影现身了——它在耳边低语「三天了，不会有人来的」！我才不信！全速冲向最右端真实的 98.6 核心，打破噩梦！！',4.2,'bubu')
  }

  // 1) Update Static Wraiths
  for(const w of world.wraiths){
    if(!w.active)continue
    const wp=w.root.position
    w.aura.rotation.y+=dt*4;w.aura.rotation.x+=dt*3
    if(w.stunTimer>0){
      w.stunTimer=max(0,w.stunTimer-dt)
      w.eyeMat.color.setHex(0xffe484)
      w.body.rotation.z=sin(time*28)*.18
      continue
    }
    w.eyeMat.color.setHex(0xff4c65)
    w.body.rotation.z=0
    const dx=p.x-wp.x,dz=p.z-wp.z
    const dist=hypot(dx,dz)
    if(dist<14)maxTension=max(maxTension,clamp((14-dist)/11,0,1))
    if(abs(p.y-wp.y)<1.8&&dist>.3){
      w.yaw=Math.atan2(dx,dz)
      w.root.rotation.y=w.yaw
      // Keep Room 2 Wraith behind Static Wall #0 until it is shattered so it never clips through solid vines!
      const effMinX=(w===world.wraiths[0]&&!world.staticWalls[0].shattered)?38.6:w.minX
      wp.x=clamp(wp.x+(dx/dist)*w.speed*dt,effMinX,w.maxX)
      wp.z=clamp(wp.z+(dz/dist)*w.speed*dt,-3.5,3.5)
      w.leftArm.rotation.x=-1.2+sin(time*9)*.35
      w.rightArm.rotation.x=-1.2-sin(time*9)*.35
      if(dist<1.38){
        triggerGrabCapture(w,'wraith')
        return
      }
    }
  }

  // 2) Room 3 Giant Swinging Rearview Mirror Pendulum (`x ≈ 64.6`, danger zone when mirror swings low!)
  if(roomAtX(p.x)===3&&p.y<2.1){
    const mp=world.getMirrorWorldPos()
    const dM=hypot(p.x-mp.x,p.z-mp.z)
    if(dM<4.2)maxTension=max(maxTension,.65)
    if(dM<1.35&&abs(p.y+1.0-mp.y)<1.15){
      triggerGrabCapture(null,'mirror')
      return
    }
  }

  // 3) Room 4 Colossal Sweeping Windshield Wipers! (Crouch `C` under the 1.35m blade to stay safe!)
  if(roomAtX(p.x)===4&&p.y<.6){
    for(const w of world.wipers){
      // Blade sweeps from pivot (w.x, -4.0) with angle w.angle along +Z (length 6.8m)!
      const bx=sin(w.angle),bz=cos(w.angle)
      const rx=p.x-w.x,rz=p.z-(-4.0)
      const along=rx*bx+rz*bz
      if(along>.3&&along<6.9){
        const perp=abs(rx*bz-rz*bx)
        if(perp<2.2)maxTension=max(maxTension,.72)
        // Standing tall (h=1.82) gets swept by the 1.35m-high blade; Crouching (h=1.08) ducks cleanly underneath!
        if(perp<.62&&!hero.crouching){
          triggerGrabCapture(null,'wiper')
          return
        }
      }
    }
  }

  // 4) Room 5 Colossal Shadow of Loneliness Titan!
  const tt=world.titan
  if(tt.active&&!tt.shattered){
    tt.aura.rotation.y+=dt*3.5;tt.aura.rotation.z+=dt*2.2
    if(tt.stunTimer>0){
      tt.stunTimer=max(0,tt.stunTimer-dt)
      tt.torso.rotation.x=-.25
      tt.eyeMat.color.setHex(0xffe484)
    }else{
      tt.eyeMat.color.setHex(0xff3858)
      const spd=6.95
      const dx=p.x-tt.root.position.x,dz=p.z-tt.root.position.z
      const dist=hypot(dx,dz)
      tt.root.rotation.y=Math.atan2(dx,dz)
      tt.root.position.x+=spd*dt
      tt.root.position.z=damp(tt.root.position.z,p.z,3,dt)
      tt.torso.rotation.x=.22
      tt.torso.position.y=abs(sin(time*8))*.28
      tt.leftArm.rotation.x=-1.35+sin(time*9)*.3
      tt.rightArm.rotation.x=-1.35-sin(time*9)*.3
      if(dist<10)shakeAmp=max(shakeAmp,.08)
      if(dist<2.15){
        triggerGrabCapture(tt,'titan')
        return
      }
    }
  }

  sound.setTension(maxTension)
  sound.tickHeartbeat(dt)
  $('dangerFx').style.opacity=String(clamp((st.chaseStarted?.55:0)+max(0,maxTension-.45)*.7,0,.8))
}

// ===== 3D Grab / Failure Cutscene + ATOMIC ROOM RESET =====
function triggerGrabCapture(enemy,reason='wraith'){
  if(phase!=='play')return
  phase='caught'
  caughtTime=0
  grabber=enemy
  caughtReason=reason
  sound.setChasing(false)
  sound.setTension(0)
  sound.grabImpact()
  shakeAmp=.68

  if(reason==='fall'){
    $('caughtTitle').textContent='布布坠入了漆黑无底的车厢脚坑深渊……'
    $('caughtSub').textContent='当前房间已重置——跳过去前记得按 F 发射 98.6 电波刷新声波桥！'
    caughtTime=1.0
    return
  }
  if(reason==='wiper'){
    $('caughtTitle').textContent='轰——巨型雨刷把站着的布布扫飞了！'
    $('caughtSub').textContent='房间 4 已重置——看到红边雨刷扫来时，立刻按 C 蹲伏进青色风口槽！'
    caughtTime=.85
    return
  }
  if(reason==='mirror'){
    $('caughtTitle').textContent='猩红后视镜摆锤击中了布布……'
    $('caughtSub').textContent='房间 3 已重置——看准摆锤荡向高处的瞬间冲过去！'
    caughtTime=.85
    return
  }

  if(enemy){
    grabRimLight.position.set(hero.pos.x,hero.pos.y+2.6,hero.pos.z+1.5)
    grabRimLight.intensity=38
  }
  if(reason==='titan'){
    $('caughtTitle').textContent='巨大的孤独黑影伸手捂住了 98.6 晶体……'
    $('caughtSub').textContent='最终追逐重置！Shift 冲刺、跳磁带、按 F 碎墙兼震退巨影、C 滑铲直奔核心！'
  }else{
    $('caughtTitle').textContent='滋滋作响的静电影缠住了布布……'
    $('caughtSub').textContent='房间 '+st.room+' 已原子化重置——趁静电影靠近前按 F 发射 98.6 电波将其震晕！'
  }
}

function stepCaughtCinematic(dt){
  caughtTime+=dt
  bubu.animate(time,dt,false,false,true,'')
  if(caughtTime>=1.2&&$('caughtFx').style.opacity!=='1'){
    $('caughtFx').style.opacity='1'
    grabRimLight.intensity=0
    sound.speak(caughtReason==='wiper'
      ?'哎呀，雨刷太低了！得按 C 蹲在风口槽里躲过去！'
      :'别怕布布，按 F 用 98.6 电波把暗影震开再冲一次！','bubu')
  }
  if(caughtTime>=2.45){
    $('caughtFx').style.opacity='0'
    grabRimLight.intensity=0
    grabber=null
    atomicResetCurrentRoom(true)
    phase='play'
  }
}

function atomicResetCurrentRoom(silent=false){
  const r=st.room
  world.resetRoomMechanics(r,st)
  hero.pos.copy(ROOM_INFO[r].spawn)
  hero.vel.set(0,0,0)
  hero.rotY=PI/2
  hero.crouching=false;crouchToggled=false;hero.slideTimer=0;hero.autoStandSlide=false
  hero.stamina=1;hero.exhausted=false;hero.pulseCd=0
  sound.setChasing(false)
  if(!silent){sound.checkpointChime();say('↻ 当前房间已原子化重置，重新出发！',2.2)}
  snapCamera()
  updateHud()
}

// ===== Room Interactions (E) =====
function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||pausedByUI)return
  const offer=(label,fn)=>{$('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn}
  const p=hero.pos
  const near=(x,y,z,r)=>hypot(p.x-x,p.z-z)<r&&abs(p.y-y)<2.0

  // Room 2: Ignition Fuse Lever (`52.2, 2.16, -1.6`)
  if(!st.vent2Unlocked&&near(52.2,2.16,-1.6,2.6)){
    return offer('拉下中控点火保险闸 · 开启空调风口！',()=>{
      st.vent2Unlocked=true
      sound.leverPull();shakeAmp=.22
      burst(V(52.2,2.8,-1.6),22,5)
      say('⚡ 轰隆——仪表盘空调风口打开了！穿过去就能看到巨大的时速表钟楼！',3.2,'bubu')
    })
  }

  // Room 3: Tuning Coil A (`98`) at (`75.2, 3.55, -1.8`)
  if(!st.coilA&&near(75.2,3.55,-1.8,2.5)){
    return offer('锁定调频线圈 [ 98 ]！',()=>{
      st.coilA=true
      sound.coilLock();shakeAmp=.18
      burst(V(75.2,4.6,-1.8),24,5.5)
      say(st.coilB?'📻 FM 98.6 双线圈锁定成功！除雾闸门打开了！':'📻 锁定了 [ 98 ]！快去右边锁紧第二枚线圈 [ .6 ]！',3.0,'bubu')
    })
  }

  // Room 3: Tuning Coil B (`.6`) at (`81.4, 3.55, -1.8`)
  if(!st.coilB&&near(81.4,3.55,-1.8,2.5)){
    return offer('锁定调频线圈 [ .6 ]！',()=>{
      st.coilB=true
      sound.coilLock();shakeAmp=.22
      burst(V(81.4,4.6,-1.8),24,5.5)
      say(st.coilA?'📻 FM 98.6 双线圈全锁紧！前挡风除雾闸门升起来了！':'📻 锁定了 [ .6 ]！别忘了回去锁紧左边的 [ 98 ]！',3.0,'bubu')
    })
  }
}

// ===== EMOTIONAL CLIMAX: MULTI-STAGE 3D TITAN SHATTER -> 3-ACT 36s SEAMLESS AWAKENING MOVIE!! =====
const FINALE_ACTS=[
  {
    src:'./nightmare3-finale-1.mp4',
    poster:'./nightmare3-cover.jpg',
    place:'第一幕 · 破晓碎影',
    cues:[
      [0,'「破晓吧！FM 98.6——！」金色声波化作破晓之光，直击漆黑的孤独巨影！'],
      [4.2,'孤独巨影在耀眼光芒中彻底碎裂，化作漫天温暖的金色萤火虫与晨曦丝带！'],
      [8.4,'缠绕车厢的铁链与暴风雨烟消云散，第一缕金红朝阳照亮了整个车厢……']
    ]
  },
  {
    src:'./nightmare3-finale-2.mp4',
    poster:'./nightmare3-finale-sleep.jpg',
    place:'第二幕 · 缓缓苏醒',
    cues:[
      [0,'漫天梦境萤火虫温柔散落，回到了寂静的悉尼黑车后座……'],
      [3.8,'清晨的阳光轻轻落到脸颊上，布布动了动耳朵，揉揉眼睛缓缓睁开眼……'],
      [7.8,'「呼……刚才的车库、月亮公园和深渊……全是我独自熬过三夜的梦吗？」']
    ]
  },
  {
    src:'./nightmare3-finale-3.mp4',
    poster:'./nightmare3-ending.jpg',
    place:'第三幕 · 真实电波 FM 98.6',
    cues:[
      [0,'就在这一刻，现实中前排收音机亮起暖金色「98.6」，泛起一阵清晰电波！'],
      [3.4,'【北京·萌萌】：「滋滋……布布！听得到吗？我是北京的萌萌！我们马上来接你回家！」'],
      [7.8,'【悉尼·布布】：「不是梦！萌萌，我听见你了！我再也不怕黑了，这就回家！」']
    ]
  }
]

const fcOverlay=$('finaleCinema')
const fcVids=[$('fcVidA'),$('fcVidB')]
const fcActBtns=[...document.querySelectorAll('#fcActs .fc-act')]
let fcActive=false,fcIdx=0,fcSlot=0,fcMuted=false

function syncFcActUi(progress=0){
  fcActBtns.forEach((btn,i)=>{
    btn.classList.toggle('active',i===fcIdx)
    btn.classList.toggle('done',i<fcIdx)
    const bar=btn.querySelector('i')
    if(bar)bar.style.width=i<fcIdx?'100%':(i===fcIdx?(clamp(progress,0,1)*100).toFixed(1)+'%':'0%')
  })
}

function updateFcSubtitle(t){
  const act=FINALE_ACTS[fcIdx]
  if(!act)return
  $('fcSubPlace').textContent=act.place
  let text=act.cues[0][1]
  for(const [at,line] of act.cues){if(t>=at)text=line}
  $('fcSubText').textContent=text
}

function preloadFcNext(nextIdx){
  const nextAct=FINALE_ACTS[nextIdx]
  if(!nextAct)return
  const standby=fcVids[1-fcSlot]
  standby.onended=null;standby.ontimeupdate=null;standby.onerror=null
  if(standby.dataset.src!==nextAct.src){
    standby.dataset.src=nextAct.src
    standby.src=nextAct.src
    standby.poster=nextAct.poster
    standby.load()
  }
}

function playFinaleAct(idx,useStandby=false){
  if(!fcActive)return
  if(idx>=FINALE_ACTS.length){closeFinaleMovie(true);return}
  fcIdx=idx
  if(useStandby)fcSlot=1-fcSlot
  const cur=fcVids[fcSlot],prev=fcVids[1-fcSlot]
  const act=FINALE_ACTS[idx]
  $('fcNextBtn').textContent=idx<FINALE_ACTS.length-1?'下一幕 ⏭':'看完结局 ✓'

  prev.pause()
  prev.classList.remove('live')
  prev.onended=null;prev.ontimeupdate=null;prev.onerror=null

  if(cur.dataset.src!==act.src){
    cur.dataset.src=act.src
    cur.src=act.src
    cur.poster=act.poster
    cur.load()
  }
  cur.currentTime=0
  cur.muted=fcMuted
  cur.classList.add('live')
  syncFcActUi(0)
  updateFcSubtitle(0)

  cur.ontimeupdate=()=>{
    if(!fcActive||fcVids[fcSlot]!==cur)return
    if(cur.duration)syncFcActUi(cur.currentTime/cur.duration)
    updateFcSubtitle(cur.currentTime)
  }
  cur.onended=()=>{
    if(!fcActive||fcVids[fcSlot]!==cur)return
    syncFcActUi(1)
    if(idx+1<FINALE_ACTS.length)playFinaleAct(idx+1,true)
    else closeFinaleMovie(true)
  }
  cur.onerror=()=>{
    if(!fcActive||fcVids[fcSlot]!==cur)return
    if(idx+1<FINALE_ACTS.length)playFinaleAct(idx+1,false)
    else closeFinaleMovie(true)
  }

  $('fcUnmute').hidden=true
  const p=cur.play()
  if(p&&typeof p.catch==='function'){
    p.catch(()=>{
      fcMuted=true
      cur.muted=true
      $('fcMuteBtn').textContent='🔇 已静音'
      $('fcUnmute').hidden=false
      cur.play().catch(()=>{})
    })
  }
  preloadFcNext(idx+1)
}

function startFinaleMovie(startIdx=0){
  fcActive=true
  endingStage=2
  $('climaxBanner').classList.remove('show')
  sound.stopVoice()
  sound.setBgmPaused(true)
  fcMuted=sound.muted
  $('fcMuteBtn').textContent=fcMuted?'🔇 已静音':'🔊 原声开'
  fcOverlay.hidden=false
  requestAnimationFrame(()=>fcOverlay.classList.add('show'))
  playFinaleAct(startIdx,false)
}

function closeFinaleMovie(openCard=true){
  if(!fcActive)return
  fcActive=false
  endingStage=3
  fcOverlay.classList.remove('show')
  for(const v of fcVids){
    v.pause()
    v.classList.remove('live')
    v.onended=null;v.ontimeupdate=null;v.onerror=null
  }
  setTimeout(()=>{if(!fcActive)fcOverlay.hidden=true},380)
  sound.setBgmPaused(false)
  if(openCard)showEndingCard()
}

$('fcMuteBtn').onclick=()=>{
  fcMuted=!fcMuted
  fcVids[fcSlot].muted=fcMuted
  $('fcMuteBtn').textContent=fcMuted?'🔇 已静音':'🔊 原声开'
  if(!fcMuted)$('fcUnmute').hidden=true
}
$('fcUnmute').onclick=()=>{
  fcMuted=false
  fcVids[fcSlot].muted=false
  $('fcMuteBtn').textContent='🔊 原声开'
  $('fcUnmute').hidden=true
  fcVids[fcSlot].play().catch(()=>{})
}
$('fcNextBtn').onclick=()=>{
  if(fcIdx+1<FINALE_ACTS.length)playFinaleAct(fcIdx+1,true)
  else closeFinaleMovie(true)
}
$('fcSkipBtn').onclick=()=>closeFinaleMovie(true)
fcActBtns.forEach(btn=>{
  btn.onclick=()=>{
    const target=Number(btn.dataset.act)
    if(Number.isInteger(target)&&fcActive&&target!==fcIdx)playFinaleAct(target,true)
  }
})

function triggerDawnClimax(){
  if(phase==='ending')return
  st.dawnBroken=true
  st.completed=true
  persist()
  phase='ending'
  endingTime=0
  endingStage=0
  endingShotTaken=false
  endingBurst2=false
  hero.crouching=false;crouchToggled=false;hero.slideTimer=0;hero.autoStandSlide=false
  bubu.root.position.copy(hero.pos)
  bubu.root.scale.setScalar(.84)
  bubu.pivot.rotation.x=0
  bubuRim.intensity=10.5
  bubuRim.color.setHex(0xffe296)
  sound.setChasing(false)
  sound.setTension(0)
  sound.setDawn(true)
  sound.dawnBreak()
  $('hud').hidden=true
  $('dangerFx').style.opacity='0'

  // Stage 0 (0.00s - 0.24s): Dramatic White-Gold Hit-Stop & Titan Overload Flash!
  titanBurstPos=world.titan.active?world.titan.root.position.clone():V(132.5,0,0)
  if(world.titan.active){
    world.titan.eyeMat.color.setHex(0xffffff)
    world.titan.torso.rotation.x=-.35
    world.titan.aura.scale.setScalar(1.65)
  }
  const df=$('dawnFlash')
  df.style.opacity='.96'
  setTimeout(()=>{df.style.opacity='0'},780)
  $('climaxBanner').textContent='✨ FM 98.6 破晓核心引爆 · 孤独巨影正在碎裂！！'
  $('climaxBanner').classList.add('show')
  shakeAmp=.88
  burst(V(138.2,2.4,0),65,10.0)
}

function stepEndingClimax(dt){
  endingTime+=dt
  // Stage 0 -> 1 at 0.24s: MASSIVE 56-SHARD 3D TITAN SHATTER EXPLOSION!!
  if(endingStage===0&&endingTime>=.24){
    endingStage=1
    if(world.titan.active){
      world.titan.shattered=true
      world.titan.root.visible=false
      world.titan.aura.scale.setScalar(1)
    }
    world.shatterTitan(titanBurstPos)
    sound.titanShatterBoom()
    burst(titanBurstPos.clone().add(V(0,3.2,0)),75,11.5)
    shakeAmp=.96
  }
  // Secondary shockwave sparkle burst as Ring #2 & #3 sweep through the car abyss!
  if(endingStage===1&&!endingBurst2&&endingTime>=.82){
    endingBurst2=true
    burst(V(138.2,3.4,0),52,8.5)
    shakeAmp=max(shakeAmp,.34)
  }
  if(endingStage===1&&endingTime>=1.75){
    $('climaxBanner').textContent='🌅 三层梦魇彻底崩塌 · 漫天萤火虫正带布布慢慢醒来……'
  }
  // Smooth golden white-out dissolve into our 3-Act 36-Second Awakening Movie!
  if(endingStage===1&&endingTime>=4.15){
    const df=$('dawnFlash')
    df.style.opacity='.88'
    setTimeout(()=>{df.style.opacity='0'},720)
    startFinaleMovie(0)
  }
}

function showEndingCard(){
  const body=
    '【前传三部曲大结局 · 三层梦魇彻底惊醒！】\n'+
    '01 雨夜车库（梦里逃避） → 02 月亮公园（直面被遗忘之惧、逃回留有家人气味的黑车） → 03 车厢深渊（现实 98.6 电波穿破梦境、击碎孤独巨影）！\n\n'+
    '漫天萤火虫散去，布布在真实悉尼汽车后座的晨光里缓缓醒来，前排收音机亮起北京萌萌传来的 FM 98.6——\n'+
    '🏅 已永久解锁前传全通纪念信物：「📻 98.6 破晓晶体」\n'+
    '✨ 微恐前传正式收官，温暖勇敢的 6 章正篇《布布回家记》就此无缝启程！'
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
  const sydneyKnown=isStoryStarted('sydney')
  const tc=$('teaserCaption')
  if(tc)tc.textContent=sydneyKnown?'✨ 序幕完结 · 正式启程：《布布回家记》第一章 FM 98.6':'✨ 序幕完结 · 现实中的微光亮起来了……'
  addB(sydneyKnown?'✨ 正式启程：《布布回家记》第一章 · 悉尼夜车 (FM 98.6) →':'✨ 顺着微光醒来 · 踏入未知正篇第一章 →',()=>location.href='./sydney.html',true)
  addB('🎬 重温 36 秒三幕破晓苏醒大电影',()=>startFinaleMovie(0))
  addB('从头重玩前传终章（房间 1/5）',()=>{
    st.room=1;st.dawnBroken=false;persist()
    sound.setDawn(false)
    world.resetDawnFx()
    bubuRim.intensity=4.6;bubuRim.color.setHex(0xffd28a)
    for(let i=1;i<=5;i++)world.resetRoomMechanics(i,st)
    phase='play';$('hud').hidden=false;atomicResetCurrentRoom(true);showRoomBanner(1)
  })
  addB('回萌萌的家',()=>location.href='./index.html')
  $('endModal').showModal()
}

// ===== 2.5D Movement, Jump & Dive-Slide Physics =====
function ceilingBlockedAt(x,y,z){
  const rad=.42
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(x+rad>b.min.x&&x-rad<b.max.x&&z+rad>b.min.z&&z-rad<b.max.z){
      if(b.min.y>y+1.05&&b.min.y<y+1.9)return true
    }
  }
  return false
}

function stepPlayer(dt){
  const p=hero.pos

  const ctrlHeld=keys.has('ControlLeft')||keys.has('ControlRight')
  if(ctrlHeld&&!hero.crouching)enterCrouchOrSlide()
  if(hero.autoStandSlide&&hero.slideTimer<=0&&!ceilingBlockedAt(p.x,p.y,p.z)){
    hero.autoStandSlide=false;crouchToggled=false;hero.crouching=false;$('crouchBtn').classList.remove('active')
  }
  if(!ctrlHeld&&!crouchToggled&&hero.crouching&&hero.slideTimer<=0&&!ceilingBlockedAt(p.x,p.y,p.z)){
    hero.crouching=false;$('crouchBtn').classList.remove('active')
  }

  const hHeight=hero.crouching?1.08:1.82
  const rad=.42

  let moveX=0,moveZ=0
  if(phase==='play'&&!pausedByUI){
    const inX=stickX+(Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')))
    const inZ=stickY+(Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp')))
    const mag=hypot(inX,inZ)
    if(mag>.1){
      moveX=inX/max(1,mag);moveZ=inZ/max(1,mag)
      if(hero.slideTimer<=0){
        const targetRot=Math.atan2(moveX,moveZ)
        let diff=targetRot-hero.rotY
        while(diff>PI)diff-=PI*2
        while(diff<-PI)diff+=PI*2
        hero.rotY+=diff*min(1,dt*16)
      }
    }
  }

  const wantsSprint=(keys.has('ShiftLeft')||keys.has('ShiftRight')||sprintHoldTouch)&&!hero.crouching&&hero.slideTimer<=0&&hypot(moveX,moveZ)>.15
  if(wantsSprint&&!hero.exhausted&&hero.stamina>0){
    hero.sprinting=true
    hero.stamina=max(0,hero.stamina-dt*.23)
    if(hero.stamina<=0){hero.exhausted=true;hero.sprinting=false}
  }else{
    hero.sprinting=false
    hero.stamina=min(1,hero.stamina+dt*(hero.exhausted?.32:.44))
    if(hero.exhausted&&hero.stamina>.28)hero.exhausted=false
  }
  $('sprintBtn').classList.toggle('active',hero.sprinting)

  if(hero.slideTimer>0){
    hero.slideTimer=max(0,hero.slideTimer-dt)
    const sSpd=5.8+hero.slideTimer*14.8
    hero.vel.x=hero.slideDir.x*sSpd;hero.vel.z=hero.slideDir.z*sSpd
    if(Math.random()<.45)burst(p.clone().add(V(0,.15,0)),1,1.6)
  }else{
    const spdLimit=hero.crouching?4.1:(hero.sprinting?9.3:6.2)
    hero.vel.x=damp(hero.vel.x,moveX*spdLimit,hero.ground?14:6,dt)
    hero.vel.z=damp(hero.vel.z,moveZ*spdLimit,hero.ground?14:6,dt)
  }

  const hSpd=hypot(hero.vel.x,hero.vel.z)
  if(hero.ground&&!hero.crouching&&hSpd>1.5){
    hero.footAcc+=dt*(hero.sprinting?4.6:2.8)
    if(hero.footAcc>=1){hero.footAcc=0;sound.footstep(hero.sprinting)}
  }

  if(hero.ground)hero.coyote=.15;else hero.coyote=max(0,hero.coyote-dt)
  hero.jumpBuf=max(0,hero.jumpBuf-dt)
  if(hero.jumpBuf>0&&hero.coyote>0&&!ceilingBlockedAt(p.x,p.y,p.z)){
    hero.vel.y=hero.crouching?8.0:11.8
    hero.ground=false;hero.coyote=0;hero.jumpBuf=0
    sound.jump()
    juice.jump(bubu.pivot,p)
  }
  hero.vel.y=max(-28,hero.vel.y-32*dt)

  let nx=clamp(p.x+hero.vel.x*dt,.5,141.0)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.14){
      if(nx+rad>b.min.x&&nx-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
        nx=p.x;hero.vel.x=0
      }
    }
  }
  p.x=nx

  let nz=clamp(p.z+hero.vel.z*dt,-3.9,3.9)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.14){
      if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&nz+rad>b.min.z&&nz-rad<b.max.z){
        nz=p.z;hero.vel.z=0
      }
    }
  }
  p.z=nz

  // Abyssal Floor Gaps: Room 1 Footwell Chasm (x ∈ [14.6, 22.35]) & Room 4 Windshield Crack (x ∈ [98.25, 102.15])!
  const overAbyss=(p.x>14.6&&p.x<22.35)||(p.x>98.25&&p.x<102.15)
  let floorY=overAbyss?-3.5:0
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
      if(b.max.y<=p.y+.48&&b.max.y>floorY)floorY=b.max.y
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

  if(p.y<-1.5){
    triggerGrabCapture(null,'fall')
    return
  }

  // Room 5 Climax Goal: Touch the Giant Glowing FM 98.6 Broadcast Core!
  if(p.x>=135.4){
    triggerDawnClimax()
    return
  }

  checkRoomProgress()

  bubu.root.position.copy(p)
  bubu.root.rotation.y=hero.rotY
  const targetSy=hero.slideTimer>0?.55:(hero.crouching?.63:.84)
  bubu.root.scale.y=damp(bubu.root.scale.y,targetSy,14,dt)
  bubu.root.scale.x=bubu.root.scale.z=.84
  bubu.pivot.rotation.x=damp(bubu.pivot.rotation.x,hero.slideTimer>0?.32:(hero.sprinting?.18:0),10,dt)
  bubu.animate(time,dt,hSpd>.25,!hero.ground,false,hero.crouching?'sit':'',{speed:hSpd,wind:hero.sprinting?.6:.25})
  bubuShade.position.set(p.x,max(0,floorY)+.03,p.z)
}

// ===== 2.5D Cinematic Dolly Camera =====
const camPos=V(clamp(hero.pos.x+1.4,4.2,135.5),clamp(hero.pos.y+3.85,3.4,7.8),12.8)
const camLook=V(clamp(hero.pos.x+.7,3.8,137.0),hero.pos.y+1.65,-.5)
function snapCamera(){
  camPos.set(clamp(hero.pos.x+1.4,4.2,135.5),clamp(hero.pos.y+3.85,3.4,7.8),12.8)
  camLook.set(clamp(hero.pos.x+.7,3.8,137.0),hero.pos.y+1.65,-.5)
}
function updateCamera(dt){
  shakeAmp=max(0,shakeAmp-dt*1.4)
  const sx=(Math.random()-.5)*shakeAmp
  const sy=(Math.random()-.5)*shakeAmp*.75

  if(phase==='title'||phase==='video'){
    camera.fov=44;camera.updateProjectionMatrix()
    camera.position.set(71+sin(time*.22)*4.2,5.6,13.5)
    camera.lookAt(71,3.8,-1.5)
    bubu.animate(time,dt,false,false,false,'sit')
    return
  }
  if(phase==='caught'&&grabber){
    camera.fov=damp(camera.fov,54,9,dt);camera.updateProjectionMatrix()
    const gPos=grabber.root.position
    camera.position.lerp(V((hero.pos.x+gPos.x)*.5,hero.pos.y+1.8,hero.pos.z+5.4),1-Math.exp(-10*dt))
    camera.position.x+=sx*1.2;camera.position.y+=sy*1.2
    camera.lookAt((hero.pos.x+gPos.x)*.5,hero.pos.y+2.2,(hero.pos.z+gPos.z)*.5)
    return
  }
  if(phase==='ending'){
    // Majestic Heroic Climax Camera Sweep: pull out slightly for shatter explosion, then glide in warm sunrise arc!
    const arc=clamp((endingTime-.25)/3.8,0,1)
    const targetFov=endingStage===0?52:(48-arc*5)
    camera.fov=damp(camera.fov,targetFov,4,dt);camera.updateProjectionMatrix()
    const sweepX=133.2+sin(arc*1.35)*3.2
    const sweepY=3.0+arc*1.65
    const sweepZ=11.6-arc*2.4
    camera.position.lerp(V(sweepX,sweepY,sweepZ),1-Math.exp(-3.2*dt))
    camera.position.x+=sx*1.1;camera.position.y+=sy*1.1
    camera.lookAt(137.4,2.35+arc*.4,0)
    bubu.root.rotation.y=damp(bubu.root.rotation.y,.55,5,dt)
    bubu.animate(time,dt,false,false,false,'cheer')
    if(endingTime>1.85&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(world.scene,camera)
      rememberMoment('nightmare-dawn','悉尼长夜梦魇终章 · 破晓的 FM 98.6',canvas)
    }
    return
  }

  const wantFov=st.chaseStarted?51:(hero.crouching?41:44)
  if(abs(camera.fov-wantFov)>.03){
    camera.fov=damp(camera.fov,wantFov,6,dt)
    camera.updateProjectionMatrix()
  }

  const lookAhead=st.chaseStarted?2.6:1.4
  const desiredPos=V(
    clamp(hero.pos.x+lookAhead,4.2,135.5),
    clamp(hero.pos.y+3.85,3.4,7.8),
    st.chaseStarted?13.6:12.8
  )
  const desiredLook=V(
    clamp(hero.pos.x+lookAhead*.5,3.8,137.0),
    hero.pos.y+1.65,
    hero.pos.z*.3-.5
  )
  camPos.lerp(desiredPos,1-Math.exp(-6.5*dt))
  camLook.lerp(desiredLook,1-Math.exp(-8.5*dt))
  camera.position.copy(camPos)
  camera.position.x+=sx;camera.position.y+=sy
  camera.lookAt(camLook)
}

// ===== Controls & Input =====
function enterCrouchOrSlide(){
  if(phase!=='play'||pausedByUI)return
  const hSpd=hypot(hero.vel.x,hero.vel.z)
  // In Room 4 (Giant Wipers), pressing C stays safely crouched underneath the sweeping blades instead of auto-standing!
  if(hero.sprinting&&hSpd>4.8&&hero.ground&&roomAtX(hero.pos.x)!==4){
    hero.crouching=true;hero.slideTimer=.46;hero.autoStandSlide=true
    hero.slideDir.set(sin(hero.rotY),0,cos(hero.rotY)).normalize()
    sound.slideWhoosh();shakeAmp=max(shakeAmp,.09)
  }else{
    hero.crouching=true;hero.autoStandSlide=false;sound.crouch(true)
  }
  $('crouchBtn').classList.add('active')
}

function toggleCrouch(){
  if(phase!=='play'||pausedByUI)return
  if(!hero.crouching){crouchToggled=true;enterCrouchOrSlide()}
  else{
    if(ceilingBlockedAt(hero.pos.x,hero.pos.y,hero.pos.z)){say('上方空间太矮，先钻出去！',1.5);return}
    crouchToggled=false;hero.crouching=false;hero.slideTimer=0
    sound.crouch(false);$('crouchBtn').classList.remove('active')
  }
  updateHud()
}

function handleKey(code){
  sound.unlock()
  if(fcActive){
    if(code==='Escape')closeFinaleMovie(true)
    else if(code==='ArrowRight')$('fcNextBtn').click()
    return
  }
  if(phase==='video'){if(code==='Escape'||code==='Space')finishIntroVideo();return}
  if(story.isTalking()){if(code==='Space'||code==='Enter'||code==='KeyE')story.advanceDialogue();return}
  if(phase!=='play'||pausedByUI)return
  if(code==='KeyC'){toggleCrouch();return}
  if(code==='KeyF'){fireRadioPulse();return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='Space'){hero.jumpBuf=.17}
}

addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  if(!keys.has(e.code)){keys.add(e.code);handleKey(e.code)}
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();stickX=stickY=0;sprintHoldTouch=false})

canvas.onpointerdown=e=>{
  if(phase!=='play'||pausedByUI)return
  sound.unlock()
  if(e.pointerType==='mouse'&&e.button===0)fireRadioPulse()
}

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
$('pulseBtn').onclick=()=>{sound.unlock();fireRadioPulse()}
$('sprintBtn').onpointerdown=e=>{e.preventDefault();sound.unlock();$('sprintBtn').setPointerCapture?.(e.pointerId);sprintHoldTouch=true}
$('sprintBtn').onpointerup=$('sprintBtn').onpointercancel=()=>{sprintHoldTouch=false}
$('jumpBtn').onpointerdown=e=>{e.preventDefault();sound.unlock();hero.jumpBuf=.17}
$('crouchBtn').onclick=()=>{sound.unlock();toggleCrouch()}
$('use').onclick=()=>{sound.unlock();actionFn?.()}
$('resetRoom').onclick=()=>{sound.unlock();atomicResetCurrentRoom(false)}
sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{sound.setMuted(!sound.muted);setMuted(sound.muted);$('mute').textContent=sound.muted?'🔇':'🔊'}
$('voiceBtn').onclick=()=>{sound.setVoiceEnabled(!sound.voiceEnabled);$('voiceBtn').textContent=sound.voiceEnabled?'🗣️ 语音开':'🔇 语音关'}

// ===== Start Flow: ComfyUI MiniMax H3 FL2VA Video -> 2.5D Car Abyss Climax! =====
const cinema=$('cinemaOverlay')
const video=$('cinemaVideo')

function enterCarAbyss(){
  cinema.hidden=true
  try{video.pause()}catch{}
  st.started=true
  persist()
  mysteryIntro.reveal(true)
  $('intro').hidden=true
  $('hud').hidden=false
  phase='play'
  snapCamera()
  sound.startBgm()
  setTimeout(()=>showRoomBanner(st.room),3000)
  updateHud()
  if(st.room===1&&!st.completed){
    sayVoiced([
      {who:'bubu',place:'梦境第 3 层 · 扭曲的车厢深渊',text:'糟糕！刚逃回梦里的黑车，整座车厢就被三天的孤独撕裂成万丈深渊了！它不想让我醒来……'},
      {who:'bubu',place:'举起穿透梦境的 98.6 金色晶体',text:'可是现实中北京传来的 98.6 电波穿进梦里，化作了我手里的金色晶体！爬上绿箱和灰毯，按 F（或左键）释放金色电波凝结声波桥，一路冲向现实的呼唤！'}
    ])
  }
}

function finishIntroVideo(){if(phase==='video')enterCarAbyss()}
$('skipVideo').onclick=finishIntroVideo
video.onended=finishIntroVideo
video.onerror=()=>{if(phase==='video')enterCarAbyss()}

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  phase='video'
  cinema.hidden=false
  if(video.readyState>0)video.currentTime=0
  const pr=video.play()
  if(pr&&typeof pr.catch==='function')pr.catch(()=>enterCarAbyss())
}
$('startDirect').onclick=()=>{sound.unlock();enterCarAbyss()}

// ===== Main Loop =====
let prev=performance.now()
function frame(now){
  const rawDt=min(.05,(now-prev)/1000)
  prev=now
  if(phase==='video'||!$('finaleCinema').hidden){
    requestAnimationFrame(frame)
    return
  }
  // Dramatic 0.16x slow-mo hit-stop right at Titan shatter impact (endingStage===0)!
  const dt=(phase==='ending'&&endingStage===0)?rawDt*.16:rawDt
  const simDt=(phase==='play'&&pausedByUI)?0:dt
  time+=simDt
  if(time>noticeUntil)$('line').hidden=true

  world.update(time,simDt,st,
    ()=>sound.thunder(),
    wx=>{
      if(phase==='play'&&!pausedByUI&&abs(hero.pos.x-wx)<12)sound.wiperSweep(clamp((12-abs(hero.pos.x-wx))/12,0,1)*.075)
    },
    hero.pos.x
  )

  if(phase==='ending'){
    stepEndingClimax(rawDt)
  }else if(phase==='caught'){
    stepCaughtCinematic(dt)
  }else if(phase==='play'&&!pausedByUI){
    stepPlayer(dt)
    if(phase==='play'){
      updatePulseVisual(dt)
      stepHazards(dt)
      checkInteractions()
      updateHud()
    }
  }

  juice.step([bubu.pivot],dt)
  updateFx(dt)
  updateCamera(dt)
  renderer.render(world.scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
