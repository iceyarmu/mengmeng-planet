import * as T from 'three'
import {disc} from './art.js'
import {buildBubu} from './bubu-actor.js'
import {createVolumetricBeamMat} from './nightmare1-world.js'
import {buildLunaParkWorld} from './nightmare2-world.js'
import {createLunaSound} from './nightmare2-sound.js'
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

const camera=new T.PerspectiveCamera(44,1,.12,160)
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.25))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

// ===== Audio, Voice & Shared Story Core =====
const sound=createLunaSound()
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

// ===== Build 2.5D High-Contrast 5-Room Luna Park Diorama World =====
const world=buildLunaParkWorld()
const juice=createJumpJuice(world.scene)

// ===== Persistent Progress (Atomic Room Checkpoints 1..5!) =====
const SAVE_KEY='mengmeng.nightmare.luna.v1'
function loadSave(){try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch{return {}}}
const saved=loadSave()

const ROOM_INFO=[
  null,
  {id:1,sub:'ROOM 1 / 5',title:'雾夜码头 · 咧嘴月亮大门',goal:'推木箱靠紧售票亭爬上屋顶，跳到招牌拉闸打开笑脸巨口',spawn:V(2.2,0,0)},
  {id:2,sub:'ROOM 2 / 5',title:'失落玩偶陈列长廊',goal:'移动鼠标用暖光手电照住木偶使其定格！爬上东柜台拉通风口闸门',spawn:V(27.5,0,0)},
  {id:3,sub:'ROOM 3 / 5',title:'发条木偶工坊（双层）',goal:'拧响吊笼下的八音盒引来木偶 → 爬二楼拉闸关笼 → 拉最右端电源闸！',spawn:V(56.2,0,0)},
  {id:4,sub:'ROOM 4 / 5',title:'迷雾旋转木马',goal:'躲在旋转木马中心铜柱的暗影里避开红光，拿到铜钥匙打开东大门！',spawn:V(85.8,0,0)},
  {id:5,sub:'ROOM 5 / 5',title:'坍塌玩具廊 · 绝命追逐',goal:'Shift 全速向右冲刺！空格跳积木、C 滑铲钻铁闸，扑进黑色汽车后备箱！',spawn:V(113.5,0,0)}
]

const st={
  room:clamp(Number.isInteger(saved.room)?saved.room:1,1,5),
  started:!!(saved.started||saved.completed||saved.room>1),
  completed:!!saved.completed,
  // Transient per-room atomic puzzle state (RESET cleanly on death inside this room!)
  mouthUnlocked:false,
  ventUnlocked:false,
  cageDropped:false,
  musicBoxTimer:0,
  powerOn:false,
  hasKey:false,
  gate4Unlocked:false,
  chaseStarted:false
}

function persist(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify({room:st.room,started:st.started,completed:st.completed}))}catch{}
  if(st.completed)saveStoryProgress('nightmare2',{completed:true,keepsakes:['luna-ticket']})
}

const mysteryIntro=setupMysteryIntro({
  chapterId:'nightmare2',
  theme:'nightmare',
  realDocTitle:'悉尼长夜梦魇 · 02 雾夜月亮公园 · 布布前传',
  mysteryDocTitle:'？？？ · 未知梦境',
  mysterySmall:'未知梦境 · 02 / 03',
  mysteryHeading:'？？？？',
  mysterySigil:'🌑',
  mysteryLead:'浓雾深处飘来走音的八音盒旋律，黑暗里隐约传来细碎的咔哒声……在真正迈出脚步之前，一切仍隐没在雾中。',
  mysteryHint:'开始游玩后，本章画面与真名才会显现',
  mysteryStartText:'🎬 闭上眼，踏入未知梦境',
  mysteryDirectText:'直接走进浓雾',
  revealEyebrow:'悉尼长夜梦魇 · 梦境第 2 层',
  revealTitle:'雾夜月亮公园 · 遗忘玩具屋',
  revealSubtitle:'遗忘之惧 · 序幕 02',
  maskLinks:[
    {selector:'a[href="./nightmare1.html"]',targetId:'nightmare1',mysteryText:'回上一段未知梦境'}
  ]
})

// Unlock gates belonging to already-passed rooms when resuming mid-chapter
if(st.room>1)st.mouthUnlocked=true
if(st.room>2)st.ventUnlocked=true
if(st.room>3)st.powerOn=true
if(st.room>4){st.hasKey=true;st.gate4Unlocked=true}

// ===== Playable Tiny Brave 3D Bubu + 360° Aimable Shadow-Casting Warm Flashlight =====
const bubu=buildBubu(world.scene)
bubu.root.scale.setScalar(.84)
// Subtle personal warm rim-light (keeps Bubu crisp & readable in pitch-dark doorways without washing out the room!)
const bubuRim=new T.PointLight(0xffcf88,4.2,4.6,1.8)
bubuRim.position.set(0,1.65,.95)
bubu.root.add(bubuRim)
const bubuShade=disc(world.scene,new T.MeshBasicMaterial({color:0x020408,transparent:true,opacity:.55,depthWrite:false}),0,.03,0,.52,.02)
bubuShade.castShadow=false

const torchLight=new T.SpotLight(0xffe096,0,20,.58,.62,1.15)
// Keep flashlight shadow-free so sweeping the mouse never forces an extra dynamic shadow-map pass every frame!
torchLight.castShadow=false
const torchTarget=new T.Object3D()
world.scene.add(torchLight,torchTarget)
torchLight.target=torchTarget

const tConeGeo=new T.ConeGeometry(3.4,12.5,24,1,true)
tConeGeo.translate(0,-6.25,0)
tConeGeo.rotateX(-PI/2)
const torchCone=new T.Mesh(tConeGeo,createVolumetricBeamMat(0xffdf8c,.44,12.5))
torchCone.visible=false
world.scene.add(torchCone)

// Dramatic crimson overhead rim light for 3D Little-Nightmares Grab Close-Up!
const grabRimLight=new T.PointLight(0xff3d5c,0,12,1.2)
world.scene.add(grabRimLight)
const dropTorchVel=V()

// Sparkle / Wood Dust Burst Pool
const fxPool=[]
const fxGeo=new T.SphereGeometry(.11,6,6)
const fxMats=[0xffe194,0x86e8ff,0xff7a96,0xd6c3a5].map(c=>new T.MeshBasicMaterial({color:c}))
function burst(pos,n=14,spd=4.5){
  for(let i=0;i<n;i++){
    const m=new T.Mesh(fxGeo,fxMats[i%4])
    m.position.copy(pos)
    world.scene.add(m)
    const a=Math.random()*PI*2,up=1.6+Math.random()*spd
    fxPool.push({m,v:V(cos(a)*spd*.6,up,sin(a)*spd*.6),life:.48+Math.random()*.32})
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
const hero={
  pos:ROOM_INFO[st.room].spawn.clone(),
  vel:V(),
  rotY:PI/2,      // Facing Right (+X)!
  aimYaw:PI/2,    // 360° Flashlight Aim Yaw!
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
  torchOn:true,
  footAcc:0,
  clownExpose:0
}
bubu.root.position.copy(hero.pos)
bubu.root.rotation.y=hero.rotY

let phase='title' // 'title' | 'video' | 'play' | 'caught' | 'ending'
let time=0,noticeUntil=0,actionFn=null,bannerTimer=null
let caughtTime=0,grabber=null,caughtReason='mannequin'
let endingTime=0,endingShotTaken=false
let shakeAmp=0,frozenCount=0,activeDanger=false,crouchToggled=false
let sprintHoldTouch=false,aimBackTouch=false
let pointerActive=false
const pointerNDC=new T.Vector2()
const projTmp=new T.Vector3()
const bubuProj=new T.Vector3()
let hoveredMannequin=null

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

// ===== Room Detection & Atomic Checkpoint Transitions =====
function roomAtX(x){
  if(x<25.8)return 1
  if(x<54.2)return 2
  if(x<84.0)return 3
  if(x<111.8)return 4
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
    const entryLines={
      2:'钻进月亮公园里面了……货架上全是被主人忘在异乡的旧木偶！我不想变成它们那样……',
      3:'前面是双层发条工坊！吊笼下面有个发条八音盒，也许可以把扑来的木偶引到笼子底下困住！',
      4:'迷雾里的旋转木马亮起来了……小心高空扫过的小丑红光，快躲在中间铜柱阴影里拿钥匙！',
      5:'打开最后一道门了——前方雾气尽头亮着暖光的，是那辆停着绿杂物箱的黑色汽车！那里还有家人的气味！'
    }
    if(entryLines[r])say(entryLines[r],3.6,'bubu')
    // Auto-open flashlight entering dark Room 2 so player immediately discovers the Freeze mechanic!
    if(r===2)hero.torchOn=true
  }
}

// ===== HUD (Dirty-checked so DOM is NEVER thrashed 60x/sec!) =====
let lastHudRoom=-1,lastHudPill='',lastHudCls='',lastHudStam=-1,lastHudStamVis=false,lastHudBarBg=''
function updateHud(){
  const info=ROOM_INFO[roomAtX(hero.pos.x)]??ROOM_INFO[1]
  if(info.id!==lastHudRoom){
    lastHudRoom=info.id
    $('roomPill').textContent='🚪 房间 '+info.id+'/5'
    $('placeName').textContent=info.title
    $('goalText').textContent=info.goal
  }

  const sp=$('stealthPill')
  const sb=$('staminaBar')
  if(phase!=='play'){sp.hidden=true;sb.hidden=true;lastHudStamVis=false;return}
  if(sp.hidden)sp.hidden=false
  const showBar=!(hero.stamina>.99&&!hero.sprinting)
  if(showBar!==lastHudStamVis){lastHudStamVis=showBar;sb.hidden=!showBar}
  if(showBar){
    const pct=Math.round(hero.stamina*100)
    const barBg=hero.exhausted?'#ff5268':hero.stamina<.3?'#ffa94d':'linear-gradient(90deg,#ffbe5c,#7af0c8)'
    if(pct!==lastHudStam){lastHudStam=pct;sb.querySelector('i').style.width=pct+'%'}
    if(barBg!==lastHudBarBg){lastHudBarBg=barBg;sb.querySelector('i').style.background=barBg}
  }

  let nextCls='',nextText=''
  if(st.chaseStarted){
    nextCls='danger'
    nextText='🚨 全员苏醒追捕中！！按住 Shift 向右冲刺、空格跳积木、C 滑铲钻铁闸！！'
  }else if(hero.clownExpose>.08){
    nextCls='danger'
    nextText='⚠️ 被旋转木马红光照到了！快绕到中央铜柱背面阴影躲起来！'
  }else if(activeDanger&&frozenCount===0){
    nextCls='danger'
    nextText='👁️ 黑暗里有木偶正在咔哒逼近！！立刻用鼠标把暖光手电照向它！！'
  }else if(frozenCount>0){
    nextCls='frozen'
    nextText='🔦 已用暖光定格 '+frozenCount+' 只木偶！保持光束照着它，边退边解机关！'
  }else if(hero.torchOn){
    nextText='🔦 暖光手电开启 · 移动鼠标 360° 扫描黑暗角落'
  }else{
    nextText='🌑 手电已关闭 · 按 F 或左键打开暖光手电'
  }
  if(nextCls!==lastHudCls){lastHudCls=nextCls;sp.className=nextCls}
  if(nextText!==lastHudPill){lastHudPill=nextText;sp.textContent=nextText}
}

// ===== 360° Smooth Screen-Space Flashlight Aiming & Volumetric SpotLight (Zero Oscillation, Zero Lag!) =====
function shortestAngleLerp(cur,target,rate,dt){
  let diff=target-cur
  while(diff>PI)diff-=PI*2
  while(diff<-PI)diff+=PI*2
  return cur+diff*(1-Math.exp(-rate*dt))
}

function updateFlashlight(dt){
  const on=hero.torchOn&&phase==='play'
  torchCone.visible=on
  // Always keep torchLight.visible=true (only change intensity) to avoid Three.js shader recompiles!
  torchLight.intensity=on?74:0
  $('torchBtn').classList.toggle('active',hero.torchOn)
  hoveredMannequin=null

  // Aim via keyboard arrows, touch aim-back, OR smooth continuous screen-space cursor aiming!
  if(phase==='play'&&!pausedByUI){
    let wantYaw=hero.aimYaw
    const ax=Number(keys.has('ArrowRight')||keys.has('KeyL'))-Number(keys.has('ArrowLeft')||keys.has('KeyJ'))
    const az=Number(keys.has('ArrowDown')||keys.has('KeyK'))-Number(keys.has('ArrowUp')||keys.has('KeyI'))
    if(ax||az){
      pointerActive=false
      wantYaw=Math.atan2(ax,az)
    }else if(aimBackTouch){
      // Point toward nearest active mannequin on touchscreens!
      const nearest=world.mannequins
        .filter(m=>m.active&&!m.trapped)
        .sort((a,b)=>a.root.position.distanceTo(hero.pos)-b.root.position.distanceTo(hero.pos))[0]
      if(nearest){
        wantYaw=Math.atan2(nearest.root.position.x-hero.pos.x,nearest.root.position.z-hero.pos.z)
      }
    }else if(pointerActive){
      // 1) Fast screen-space check: if mouse hovers near any active mannequin's body, lock cleanly onto it!
      let bestScreenDist=.22
      for(const m of world.mannequins){
        if(!m.active||m.trapped)continue
        const mp=m.root.position
        if(hypot(mp.x-hero.pos.x,mp.z-hero.pos.z)>15.5)continue
        for(const hy of [.9,1.8,2.65]){
          projTmp.set(mp.x,mp.y+hy,mp.z).project(camera)
          if(projTmp.z>1)continue
          const sd=hypot((projTmp.x-pointerNDC.x)*camera.aspect,projTmp.y-pointerNDC.y)
          if(sd<bestScreenDist){bestScreenDist=sd;hoveredMannequin=m}
        }
      }
      if(hoveredMannequin){
        const mp=hoveredMannequin.root.position
        const dx=mp.x-hero.pos.x,dz=mp.z-hero.pos.z
        if(hypot(dx,dz)>.2)wantYaw=Math.atan2(dx,dz)
      }else{
        // 2) Continuous 360° screen-space delta relative to Bubu (ZERO horizon jump, ZERO plane-switch snap!)
        bubuProj.set(hero.pos.x,hero.pos.y+1.1,hero.pos.z).project(camera)
        const sx=(pointerNDC.x-bubuProj.x)*camera.aspect
        const sy=pointerNDC.y-bubuProj.y
        if(hypot(sx,sy)>.08){
          wantYaw=Math.atan2(sx,-sy*.85)
        }
      }
    }else{
      wantYaw=hero.rotY
    }
    hero.aimYaw=shortestAngleLerp(hero.aimYaw,wantYaw,15,dt)
  }

  if(!on)return
  const fx=sin(hero.aimYaw),fz=cos(hero.aimYaw)
  // Keep Bubu facing smoothly in sync with flashlight aim on the exact same frame!
  if(pointerActive||aimBackTouch)bubu.root.rotation.y=hero.aimYaw
  const origin=hero.pos.clone().add(V(fx*.45,hero.crouching?.75:1.12,fz*.45))
  torchLight.position.copy(origin)
  torchTarget.position.set(origin.x+fx*10,origin.y-.35,origin.z+fz*10)
  torchCone.position.copy(origin)
  torchCone.rotation.set(.05,hero.aimYaw,0,'YXZ')
}

// ===== Signature Mechanic: Little Nightmares 2 Flashlight-Freeze Mannequins + Carousel Clown Light! =====
function stepHazards(dt){
  const p=hero.pos
  const fx=sin(hero.aimYaw),fz=cos(hero.aimYaw)

  // Tick Room 3 Music Box Lure timer
  if(st.musicBoxTimer>0)st.musicBoxTimer=max(0,st.musicBoxTimer-dt)

  // Trigger Room 2 Mannequin #0 eerily when player crosses x > 32.5!
  const m0=world.mannequins[0]
  if(!m0.active&&p.x>32.5&&p.x<53.5){
    m0.active=true
    sound.mannequinFreeze()
    shakeAmp=max(shakeAmp,.16)
    say('咔嚓——！货架旁的发条木偶突然转过头来了！！快把鼠标手电光束照向它！！',3.4,'bubu')
  }
  // Trigger Room 3 Workshop Mannequins when entering x > 57.5!
  if(p.x>57.5&&p.x<83.5){
    for(const m of [world.mannequins[1],world.mannequins[2]]){
      if(!m.active&&!m.trapped)m.active=true
    }
  }
  // Trigger Room 5 Finale Chase Horde when crossing x > 115.2!
  if(!st.chaseStarted&&p.x>115.2){
    st.chaseStarted=true
    sound.bellToll()
    sound.setChasing(true)
    shakeAmp=.42
    for(const m of world.mannequins){
      if(m.roomId===5){
        m.root.position.set(p.x-7.5,0,(m.homePos.z))
        m.active=true
      }
    }
    say('🔔 咚——！！所有被遗忘的木偶都醒来追我了！不，我不会被忘掉的——快 Shift 冲刺、滑铲逃回前面留着家人味道的黑车里！！',4.0,'bubu')
  }

  let fCount=0,danger=false,maxTension=st.chaseStarted?1:0

  for(const m of world.mannequins){
    if(!m.active)continue
    const mp=m.root.position

    // Trapped inside the slammed Iron Birdcage in Room 3!
    if(m.trapped){
      m.windKey.rotation.z+=dt*8
      m.head.rotation.z=sin(time*9+m.twitchSeed)*.28
      m.leftArm.rotation.x=-1.1+sin(time*11)*.18
      m.rightArm.rotation.x=-1.1-sin(time*11)*.18
      continue
    }

    // Check if Bubu's Warm Flashlight Beam hits this Mannequin -> INSTANT FREEZE!
    let inTorch=false
    if(hero.torchOn){
      const dx=mp.x-p.x,dz=mp.z-p.z
      const dist=hypot(dx,dz)
      if(dist<15.0&&dist>.01){
        const dot=(dx*fx+dz*fz)/dist
        // Generous 39° cone matching the wider spotlight + extra forgiveness at close range (< 2.8m)!
        if(dot>.77||(dist<2.8&&dot>.48))inTorch=true
      }
      // Also guarantee freeze if player's mouse cursor is hovering directly over this mannequin while flashlight is ON!
      if(!inTorch&&hoveredMannequin===m&&dist<15.5)inTorch=true
    }

    // Brief 0.32s freeze grace so tiny aim jitters never cause unfair instant lunges!
    if(inTorch)m.freezeGrace=.32
    else if(m.freezeGrace>0)m.freezeGrace=max(0,m.freezeGrace-dt)

    const wasFrozen=m.frozen
    m.frozen=inTorch||m.freezeGrace>0
    // Clear warm golden freeze highlight so player instantly sees the clown is locked!
    m.porcMat.emissive.setHex(m.frozen?0xffd274:0x000000)
    m.porcMat.emissiveIntensity=m.frozen?.55:0
    m.freezeGlow.material.opacity=m.frozen?(.48+sin(time*10)*.1):0
    if(m.frozen){
      fCount++
      if(!wasFrozen)sound.mannequinFreeze()
      // DEAD STILL frozen statue in whatever horrifying pose it was mid-lunge!
      const d=hypot(mp.x-p.x,mp.z-p.z)
      if(d<10)maxTension=max(maxTension,clamp((10-d)/10,0,.85))
      continue
    }

    // UNSEEN IN DARKNESS -> STALK & LUNGE!
    danger=true
    // Target: Room 3 Music Box bait lures nearest free Room 3 mannequin right under the Iron Cage!
    let tx=p.x,tz=p.z
    if(m.roomId===3&&st.musicBoxTimer>0&&hypot(mp.x-64.5,mp.z)<11.5){
      tx=64.5;tz=0
    }
    const dx=tx-mp.x,dz=tz-mp.z
    const dist=hypot(dx,dz)
    if(dist<14)maxTension=max(maxTension,clamp((14-dist)/11,0,1))

    if(dist>.35){
      const wantYaw=Math.atan2(dx,dz)
      let diff=wantYaw-m.yaw
      while(diff>PI)diff-=PI*2
      while(diff<-PI)diff+=PI*2
      m.yaw+=diff*min(1,dt*10)
      m.root.rotation.y=m.yaw

      // Keep mannequin within its own room X bounds (except Room 5 chase!)
      const step=m.speed*dt
      let nx=mp.x+(dx/dist)*step
      let nz=clamp(mp.z+(dz/dist)*step,-3.8,3.8)
      if(m.roomId===2)nx=clamp(nx,26.6,52.8)
      if(m.roomId===3)nx=clamp(nx,55.2,82.6)
      mp.x=nx;mp.z=nz

      // Rapid eerie wooden ball-joint clicking + spinning brass wind-up key!
      m.windKey.rotation.z+=dt*18
      m.stepPhase+=dt*13.5
      const sgn=sin(m.stepPhase)>=0?1:-1
      if(sgn!==m.lastClack){
        m.lastClack=sgn
        sound.mannequinClack(clamp((15-dist)/15,0,1)*.085)
      }
      const stride=sin(m.stepPhase)
      m.leftLeg.rotation.x=stride*.62
      m.rightLeg.rotation.x=-stride*.62
      m.torso.rotation.x=.22
      m.head.rotation.z=sin(time*7+m.twitchSeed)*.36
      m.leftArm.rotation.x=-1.35+stride*.28
      m.rightArm.rotation.x=-1.35-stride*.28
    }

    // GRAB CAPTURE CHECK (Mannequin catches Bubu in darkness; cannot grab vertically through elevated counters!)
    const grabDist=hypot(mp.x-p.x,mp.z-p.z)
    if(grabDist<1.38&&abs(p.y-mp.y)<1.28){
      triggerGrabCapture(m,'mannequin')
      return
    }
  }

  // ===== Room 4: Orbiting Carousel Clown Searchlight Detection (Real Central Pillar Shadow!) =====
  let inClownBeam=false
  if(roomAtX(p.x)===4){
    const cb=world.getClownBeam()
    const vx=p.x-cb.ox,vz=p.z-cb.oz
    const dist=hypot(vx,vz)
    if(dist<cb.range&&dist>.5){
      const dot=(vx*cb.dirX+vz*cb.dirZ)/dist
      if(dot>cos(cb.halfAngle)){
        // Check if Carousel Central Brass Pillar (98, 0) casts protective shadow over Bubu (generous 1.85m shadow core)!
        const cx=world.carouselCenter.x,cz=world.carouselCenter.z
        const ux=vx/dist,uz=vz/dist
        const fx=cb.ox-cx,fz=cb.oz-cz
        const b=2*(fx*ux+fz*uz)
        const shadowR=world.pillarR+.30
        const c=fx*fx+fz*fz-shadowR*shadowR
        const discr=b*b-4*c
        let blocked=false
        if(discr>=0){
          const tHit=(-b-Math.sqrt(discr))/2
          if(tHit>0&&tHit<dist)blocked=true
        }
        if(!blocked)inClownBeam=true
      }
    }
    if(inClownBeam){
      maxTension=1
      hero.clownExpose=min(1,hero.clownExpose+dt*1.15)
      if(hero.clownExpose>=1){
        triggerGrabCapture(null,'clown')
        return
      }
    }else{
      hero.clownExpose=max(0,hero.clownExpose-dt*1.8)
    }
  }else{
    hero.clownExpose=0
  }

  frozenCount=fCount
  activeDanger=danger
  sound.setTension(maxTension)
  sound.tickHeartbeat(dt)
  $('dangerFx').style.opacity=String(clamp(
    (st.chaseStarted?.52:0)+hero.clownExpose*.85+(danger&&fCount===0?maxTension*.55:0),0,.82
  ))
}

// ===== Dramatic Little-Nightmares 3D Grab Close-Up + ATOMIC ROOM RESET! =====
function triggerGrabCapture(mannequin,reason='mannequin'){
  if(phase!=='play')return
  phase='caught'
  caughtTime=0
  grabber=mannequin
  caughtReason=reason
  sound.setChasing(false)
  sound.setTension(0)
  sound.grabImpact()
  shakeAmp=.65
  hero.torchOn=false
  torchCone.visible=false
  torchLight.intensity=0

  if(reason==='water'){
    $('caughtTitle').textContent='布布滑进了冰冷漆黑的悉尼海港深水……'
    $('caughtSub').textContent='码头已重置——助跑跳过断口，再把木箱推向售票亭！'
    caughtTime=1.05 // Faster fade on water drop
    return
  }

  if(mannequin){
    const toB=V(hero.pos.x-mannequin.root.position.x,0,hero.pos.z-mannequin.root.position.z)
    if(toB.length()<.01)toB.set(1,0,0)
    toB.normalize()
    mannequin.root.position.set(hero.pos.x-toB.x*1.35,hero.pos.y,hero.pos.z-toB.z*1.35)
    mannequin.yaw=Math.atan2(toB.x,toB.z)
    mannequin.root.rotation.y=mannequin.yaw
    hero.rotY=Math.atan2(-toB.x,-toB.z)
    bubu.root.rotation.y=hero.rotY
    grabRimLight.position.set(hero.pos.x-toB.x*.6,hero.pos.y+2.6,hero.pos.z+1.2)
    grabRimLight.intensity=34
  }

  // Pop Bubu's flashlight tumbling across the floorboards!
  world.droppedTorch.visible=true
  world.droppedTorch.position.copy(hero.pos).add(V(0,.9,0))
  dropTorchVel.set(2.4,3.6,2.2)

  if(reason==='clown'){
    $('caughtTitle').textContent='小丑的猩红聚光灯锁死了旋转木马上的布布……'
    $('caughtSub').textContent='房间 4 已原子化重置——紧贴中央铜柱背后的暗影，等红光扫过再拿钥匙！'
  }else if(st.room===5){
    $('caughtTitle').textContent='漆黑的木偶群在坍塌走廊里追上了布布……'
    $('caughtSub').textContent='绝命追逐重新开始！按住 Shift 别松手，空格跳积木、C 滑铲钻过两道铁闸！'
  }else{
    $('caughtTitle').textContent='冰冷的木偶关节从暗处合拢了……'
    $('caughtSub').textContent='房间 '+st.room+' 所有机关与木偶已重置——用鼠标一直拿手电照住木偶，一命闯过这一屋！'
  }
}

function stepCaughtCinematic(dt){
  caughtTime+=dt
  if(world.droppedTorch.visible){
    dropTorchVel.y-=18*dt
    world.droppedTorch.position.addScaledVector(dropTorchVel,dt)
    world.droppedTorch.rotation.x+=dt*9;world.droppedTorch.rotation.z+=dt*6
    if(world.droppedTorch.position.y<hero.pos.y+.12){
      world.droppedTorch.position.y=hero.pos.y+.12
      dropTorchVel.y=abs(dropTorchVel.y)*.38
      dropTorchVel.x*=.78;dropTorchVel.z*=.78
    }
  }
  if(grabber){
    const p=clamp(caughtTime/1.1,0,1)
    grabber.torso.rotation.x=.22+p*.45
    grabber.leftArm.rotation.x=-1.45-p*.5
    grabber.rightArm.rotation.x=-1.45-p*.5
    grabber.leftArm.rotation.z=p*.35
    grabber.rightArm.rotation.z=-p*.35
  }
  bubu.animate(time,dt,false,false,true,'')

  if(caughtTime>=1.3&&$('caughtFx').style.opacity!=='1'){
    $('caughtFx').style.opacity='1'
    grabRimLight.intensity=0
    sound.speak(caughtReason==='clown'
      ?'糟了，被旋转木马的红光照住了！快躲到铜柱背面暗影里！'
      :'啊——木偶趁黑扑上来了！一定要用手电一直照着它们！','bubu')
  }

  if(caughtTime>=2.65){
    $('caughtFx').style.opacity='0'
    grabRimLight.intensity=0
    world.droppedTorch.visible=false
    grabber=null
    atomicResetCurrentRoom(true)
    phase='play'
  }
}

// ===== ATOMIC ROOM RESET (No suicide-rushing past puzzles!) =====
function atomicResetCurrentRoom(silent=false){
  const r=st.room
  world.resetRoomMechanics(r,st)
  hero.pos.copy(ROOM_INFO[r].spawn)
  hero.vel.set(0,0,0)
  hero.rotY=PI/2
  hero.aimYaw=PI/2
  hero.crouching=false
  crouchToggled=false
  hero.slideTimer=0
  hero.autoStandSlide=false
  hero.stamina=1
  hero.exhausted=false
  hero.clownExpose=0
  hero.torchOn=r>=2
  sound.setChasing(false)
  if(!silent){
    sound.checkpointChime()
    say('↻ 当前房间机关与木偶已重置，重新出发！',2.4)
  }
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
  const near=(x,y,z,r)=>hypot(p.x-x,p.z-z)<r&&abs(p.y-y)<1.8

  // Room 1: Pull Glowing Luna Park Mouth Gate Crank on Elevated Signboard Beam (`22.8, 3.18, -1.1`)!
  if(!st.mouthUnlocked&&near(22.8,3.18,-1.1,2.6)){
    return offer('拉下月亮大门铁闸开关！',()=>{
      st.mouthUnlocked=true
      sound.leverPull()
      shakeAmp=.24
      burst(V(22.8,3.8,-1.1),20,5)
      say('⚙️ 嘎吱轰隆——咧着大嘴笑的月亮公园铁门升起来了！跳下去钻进玩具屋吧！',3.4,'bubu')
    })
  }

  // Room 2: Flip Vent Latch Lever on East Display Counter (`49.0, 1.68, -0.7`)!
  if(!st.ventUnlocked&&near(49.0,1.68,-.7,2.4)){
    return offer('扳开高处通风管道铁栅门！',()=>{
      st.ventUnlocked=true
      sound.leverPull()
      shakeAmp=.18
      burst(V(49.0,2.2,-.7),18,4.5)
      say('⚙️ 通风口铁栅升起来了！一直用手电照着身后的木偶，倒退钻进右边通风道！',3.2,'bubu')
    })
  }

  // Room 3: Wind up Brass Music Box Bait beneath Hanging Iron Cage (`64.5, 0, 0`)!
  if(!st.cageDropped&&near(64.5,0,0,2.6)){
    return offer('拧响发条八音盒（引诱木偶走到吊笼底下！）',()=>{
      st.musicBoxTimer=14.0
      sound.musicBoxWind()
      burst(V(64.5,1.0,0),16,4)
      say('🎵 八音盒叮咚响起来了！别照着它，快爬上东侧楼梯到二楼拉动吊笼开关！',3.4,'bubu')
    })
  }

  // Room 3: Pull Cage Drop Lever on Upper Catwalk (`67.8, 2.86, -3.3`)!
  if(!st.cageDropped&&near(67.8,2.86,-3.3,2.7)){
    return offer('拉闸放下生锈铁笼（困住笼底木偶！）',()=>{
      st.cageDropped=true
      sound.cageSlam()
      shakeAmp=.42
      let trappedAny=false
      for(const m of world.mannequins){
        if(m.roomId===3&&hypot(m.root.position.x-64.5,m.root.position.z)<3.8){
          m.trapped=true
          m.root.position.set(64.5,0,0)
          trappedAny=true
        }
      }
      burst(V(64.5,.8,0),26,6)
      if(trappedAny){
        say('💥 哐当——！！成功把发条木偶关进铁笼里了！快去二楼最右边拉下电源总闸！',3.4,'bubu')
      }else{
        say('💥 哐当——铁笼砸空了！1.5 秒后铁笼会自动升起，可以再拧八音盒诱捕它！',3.2,'bubu')
        setTimeout(()=>{
          if(phase==='play'&&st.room===3&&!world.mannequins.some(m=>m.roomId===3&&m.trapped)){
            st.cageDropped=false
            world.raiseCage()
          }
        },1600)
      }
    })
  }

  // Room 3: Throw Carousel Power Breaker (`80.2, 2.86, -1.8`)!
  if(!st.powerOn&&near(80.2,2.86,-1.8,2.5)){
    return offer('拉下旋转木马电源总闸 · 开启猩红幕布门！',()=>{
      st.powerOn=true
      sound.leverPull()
      shakeAmp=.28
      burst(V(80.2,3.4,-1.8),24,5.5)
      say('⚡ 轰隆——隔壁旋转木马亮灯转起来了！红丝绒大门正在升起，快冲进去！',3.4,'bubu')
    })
  }

  // Room 4: Unlock Toyhouse Exit Gate (`111.0, 0, 0`) with Carousel Golden Key!
  if(!st.gate4Unlocked&&near(111.0,0,0,2.8)){
    if(st.hasKey){
      return offer('用黄铜钥匙打开玩具屋出口铁门！',()=>{
        st.gate4Unlocked=true
        sound.leverPull()
        shakeAmp=.24
        burst(V(111.0,1.6,0),22,5)
        say('🗝️ 咔嗒——出口铁门打开了！外面好像有车灯的暖光……快冲出去！',3.0,'bubu')
      })
    }
    return offer('铁门锁着（需先跳上旋转木马拿中央铜柱旁的金钥匙）',()=>{
      say('门上挂着黄铜大锁！钥匙就在旋转木马中间发光的铜柱旁边，躲开红光去拿！',3.0,'bubu')
    })
  }
}

// ===== Chapter 2 Finale: Slam Black Car Trunk Shut & Hear First Crackle of FM 98.6! =====
function triggerChapter2Ending(){
  if(phase==='ending')return
  st.completed=true
  persist()
  phase='ending'
  endingTime=0
  endingShotTaken=false
  sound.setChasing(false)
  sound.setTension(0)
  $('hud').hidden=true
  $('dangerFx').style.opacity='0'
  sound.cageSlam()
  setTimeout(()=>sound.radioCrackle(),750)
  setTimeout(()=>sound.escapeChord(),1500)

  sayVoiced([
    {who:'bubu',place:'梦境第 2 层终点 · 扣紧黑色车门',text:'砰——！！呼、呼……终于把那些冰冷的发条木偶全部挡在车门外面了！'},
    {who:'bubu',place:'缩回黑车后座 · 抱紧绿杂物箱与灰毯子',text:'原来外面的异乡梦境才最可怕……只有这辆留着绿杂物箱和家人气味的黑车，是我和北京最后的联系。我不再逃跑了，我就在车里守着红蝴蝶结等他们回来！'},
    {who:'radio',place:'前排中控台 · 现实世界的微光渗入梦境',text:'滋滋……咔啦……就在布布决心不再逃避的瞬间，现实世界里前排收音机亮起了一道微弱的 98.6 信号！可漆黑的孤独阴影，也正顺着车窗缝隙悄然涌进车厢……'}
  ],showEndingCard)
}

function showEndingCard(){
  const nm3Known=isStoryStarted('nightmare3')
  const sydneyKnown=isStoryStarted('sydney')
  const tc=$('teaserCaption')
  if(tc)tc.textContent=nm3Known?'NEXT · 前传第三章（终章）：午夜车厢深渊 · 破晓的 98.6':'NEXT · 最终未知梦境 · ？？？'
  const body=
    '【梦境第 2 层 · 遗忘之惧 完成】\n'+
    '布布看透了外面「月亮公园遗忘玩具屋」只是自己害怕被抛弃的噩梦幻象，拼尽全力逃回了唯一留有家人气息的黑色汽车后座。\n\n'+
    '📻 转折点到来：就在布布决定不再逃避的那一刻，微弱的电波信号首次渗进了它的梦境——最后一层未知深渊即将展开！'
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
  addB(nm3Known?'📻 继续前传终章 · 午夜车厢深渊 (破晓的 98.6) →':'🌑 踏入最终未知梦境 →',()=>location.href='./nightmare3.html',true)
  addB('从头重玩第二章（房间 1/5）',()=>{
    st.room=1;persist()
    for(let i=1;i<=5;i++)world.resetRoomMechanics(i,st)
    phase='play';$('hud').hidden=false;atomicResetCurrentRoom(true);showRoomBanner(1)
  })
  addB(sydneyKnown?'跳至正篇第一章 · 悉尼夜车 (FM 98.6)':'跳至另一段未知线索 →',()=>location.href='./sydney.html')
  addB('回萌萌的家',()=>location.href='./index.html')
  $('endModal').showModal()
}

// ===== 2.5D Movement, Pushable Crate, Rotating Carousel Carry & Dive-Slide Physics =====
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
    hero.crouching=false
    $('crouchBtn').classList.remove('active')
  }

  const hHeight=hero.crouching?1.08:1.82
  const rad=.42

  // 2.5D Diorama Controls: D/Right = +X, A/Left = -X, S = +Z (toward camera), W = -Z (into stage)!
  let moveX=0,moveZ=0
  if(phase==='play'&&!pausedByUI){
    const inX=stickX+(Number(keys.has('KeyD'))-Number(keys.has('KeyA')))
    const inZ=stickY+(Number(keys.has('KeyS'))-Number(keys.has('KeyW')))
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
    hero.stamina=max(0,hero.stamina-dt*.24)
    if(hero.stamina<=0){hero.exhausted=true;hero.sprinting=false}
  }else{
    hero.sprinting=false
    hero.stamina=min(1,hero.stamina+dt*(hero.exhausted?.32:.42))
    if(hero.exhausted&&hero.stamina>.28)hero.exhausted=false
  }
  $('sprintBtn').classList.toggle('active',hero.sprinting)

  if(hero.slideTimer>0){
    hero.slideTimer=max(0,hero.slideTimer-dt)
    const sSpd=5.8+hero.slideTimer*14.8
    hero.vel.x=hero.slideDir.x*sSpd;hero.vel.z=hero.slideDir.z*sSpd
    if(Math.random()<.45)burst(p.clone().add(V(0,.15,0)),1,1.6)
  }else{
    const spdLimit=hero.crouching?4.1:(hero.sprinting?9.2:6.1)
    hero.vel.x=damp(hero.vel.x,moveX*spdLimit,hero.ground?14:6,dt)
    hero.vel.z=damp(hero.vel.z,moveZ*spdLimit,hero.ground?14:6,dt)
  }

  // Room 1: Push Wooden Shipping Crate smoothly along X when Bubu walks into it!
  if(roomAtX(p.x)===1&&p.y<.6&&abs(p.z-world.pushCrate.position.z)<1.05){
    const cx=world.pushCrate.position.x
    const distX=p.x-cx
    if(abs(distX)<1.28&&abs(distX)>.78){
      if(distX<0&&moveX>.2){
        const ncx=clamp(cx+3.2*dt,12.9,16.15)
        world.pushCrate.position.x=ncx
        world.crateSolid.min.set(ncx-.74,0,world.pushCrate.position.z-.74)
        world.crateSolid.max.set(ncx+.74,1.48,world.pushCrate.position.z+.74)
      }else if(distX>0&&moveX<-.2){
        const ncx=clamp(cx-3.2*dt,12.9,16.15)
        world.pushCrate.position.x=ncx
        world.crateSolid.min.set(ncx-.74,0,world.pushCrate.position.z-.74)
        world.crateSolid.max.set(ncx+.74,1.48,world.pushCrate.position.z+.74)
      }
    }
  }

  // Room 4: Gentle Carousel Rotation Carry while standing on the spinning wooden carousel deck!
  if(hero.ground&&p.y>.65&&hypot(p.x-world.carouselCenter.x,p.z-world.carouselCenter.z)<world.carouselRadius-.2){
    const rx=p.x-world.carouselCenter.x,rz=p.z-world.carouselCenter.z
    const ang=.36*dt
    const ca=cos(ang),sa=sin(ang)
    p.x=world.carouselCenter.x+(rx*ca+rz*sa)
    p.z=world.carouselCenter.z+(-rx*sa+rz*ca)
  }

  const hSpd=hypot(hero.vel.x,hero.vel.z)
  if(hero.ground&&!hero.crouching&&hSpd>1.5){
    hero.footAcc+=dt*(hero.sprinting?4.6:2.8)
    if(hero.footAcc>=1){hero.footAcc=0;sound.footstep(hero.sprinting)}
  }

  // Jump (with forgiving coyote + buffer for crisp 2.5D platforming!)
  if(hero.ground)hero.coyote=.15;else hero.coyote=max(0,hero.coyote-dt)
  hero.jumpBuf=max(0,hero.jumpBuf-dt)
  if(hero.jumpBuf>0&&hero.coyote>0&&!ceilingBlockedAt(p.x,p.y,p.z)){
    hero.vel.y=hero.crouching?8.0:11.6
    hero.ground=false;hero.coyote=0;hero.jumpBuf=0
    sound.jump()
    juice.jump(bubu.pivot,p)
  }
  hero.vel.y=max(-28,hero.vel.y-32*dt)

  // X Collisions (keep within [0.5, 138.2])
  let nx=clamp(p.x+hero.vel.x*dt,.5,138.2)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.14){
      if(nx+rad>b.min.x&&nx-rad<b.max.x&&p.z+rad>b.min.z&&p.z-rad<b.max.z){
        nx=p.x;hero.vel.x=0
      }
    }
  }
  p.x=nx

  // Z Collisions (2.5D corridor depth z ∈ [-4.0, +4.0])
  let nz=clamp(p.z+hero.vel.z*dt,-4.0,4.0)
  for(const b of world.solids){
    if(b.min.y>900)continue
    if(p.y+hHeight>b.min.y+.05&&p.y<b.max.y-.14){
      if(p.x+rad>b.min.x&&p.x-rad<b.max.x&&nz+rad>b.min.z&&nz-rad<b.max.z){
        nz=p.z;hero.vel.z=0
      }
    }
  }
  p.z=nz

  // Vertical Floor Support (including Room 1 Broken Pier Water Gap x ∈ [9.95, 12.05]!)
  const overWaterGap=(p.x>9.95&&p.x<12.05)
  let floorY=overWaterGap?-2.2:0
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

  // Water fall hazard in Room 1 broken pier!
  if(p.y<-1.15){
    triggerGrabCapture(null,'water')
    return
  }

  // Collect Room 4 Golden Key!
  if(!st.hasKey&&p.distanceTo(world.keyPos)<1.8){
    st.hasKey=true
    sound.keyPickup()
    burst(world.keyPos,24,5.5)
    story.celebrate('拿到旋转木马黄铜钥匙！','快跳下旋转木马去最右侧打开出口铁门！','🗝️')
    say('🗝️ 拿到铜钥匙了！快躲着红光跳下去开东侧大门！',2.8,'bubu')
  }

  // Room 5 Finale Goal: Dive into Glowing Half-Open Black Car Trunk (`x >= 135.8`)!
  if(p.x>=135.8){
    triggerChapter2Ending()
    return
  }

  checkRoomProgress()

  // Visual Sync & Facing
  bubu.root.position.copy(p)
  // When flashlight is ON & aimed by mouse, Bubu's upper body faces smoothly toward flashlight aim when stationary/backing up!
  bubu.root.rotation.y=(hero.torchOn&&(pointerActive||aimBackTouch))?hero.aimYaw:hero.rotY
  const targetSy=hero.slideTimer>0?.55:(hero.crouching?.63:.84)
  bubu.root.scale.y=damp(bubu.root.scale.y,targetSy,14,dt)
  bubu.root.scale.x=bubu.root.scale.z=.84
  bubu.pivot.rotation.x=damp(bubu.pivot.rotation.x,hero.slideTimer>0?.32:(hero.sprinting?.18:0),10,dt)
  bubu.animate(time,dt,hSpd>.25,!hero.ground,false,hero.crouching?'sit':'',{speed:hSpd,wind:hero.sprinting?.6:.2})
  bubuShade.position.set(p.x,max(0,floorY)+.03,p.z)
}

// ===== 2.5D Cinematic Little-Nightmares Dolly Camera =====
const camPos=V(clamp(hero.pos.x+1.4,4.0,134.0),clamp(hero.pos.y+3.85,3.4,7.6),12.6)
const camLook=V(clamp(hero.pos.x+.7,3.5,135.5),hero.pos.y+1.55,-.5)
function snapCamera(){
  camPos.set(clamp(hero.pos.x+1.4,4.0,134.0),clamp(hero.pos.y+3.85,3.4,7.6),12.6)
  camLook.set(clamp(hero.pos.x+.7,3.5,135.5),hero.pos.y+1.55,-.5)
}
function updateCamera(dt){
  shakeAmp=max(0,shakeAmp-dt*1.4)
  const sx=(Math.random()-.5)*shakeAmp
  const sy=(Math.random()-.5)*shakeAmp*.75

  if(phase==='title'||phase==='video'){
    camera.fov=44;camera.updateProjectionMatrix()
    camera.position.set(17+sin(time*.25)*4.5,4.6,13.8)
    camera.lookAt(20,2.6,-1.0)
    bubu.animate(time,dt,false,false,false,'sit')
    return
  }
  if(phase==='caught'&&grabber){
    camera.fov=damp(camera.fov,52,9,dt);camera.updateProjectionMatrix()
    const gPos=grabber.root.position
    const targetCam=V((hero.pos.x+gPos.x)*.5,hero.pos.y+1.45,hero.pos.z+4.4)
    camera.position.lerp(targetCam,1-Math.exp(-11*dt))
    camera.position.x+=sx*1.2;camera.position.y+=sy*1.2
    camera.lookAt((hero.pos.x+gPos.x)*.5,hero.pos.y+1.65,(hero.pos.z+gPos.z)*.5)
    return
  }
  if(phase==='ending'){
    endingTime+=dt
    camera.fov=damp(camera.fov,42,4,dt);camera.updateProjectionMatrix()
    camera.position.lerp(V(133.5,2.4,6.5),1-Math.exp(-3*dt))
    camera.lookAt(137.4,1.4,0)
    if(endingTime>1.4&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(world.scene,camera)
      rememberMoment('nightmare-luna','悉尼长夜梦魇 02 · 逃出雾夜月亮公园',canvas)
    }
    return
  }

  // Smooth 2.5D Diorama Side-Dolly Camera (NEVER depends on hero.aimYaw so moving the mouse NEVER causes camera/aim oscillation!)
  const wantFov=st.chaseStarted?50:(hero.crouching?41:44)
  if(abs(camera.fov-wantFov)>.03){
    camera.fov=damp(camera.fov,wantFov,6,dt)
    camera.updateProjectionMatrix()
  }

  const lookAhead=st.chaseStarted?2.6:1.2
  const desiredPos=V(
    clamp(hero.pos.x+lookAhead*.8,4.0,134.0),
    clamp(hero.pos.y+3.85,3.4,7.6),
    st.chaseStarted?13.2:12.6
  )
  const desiredLook=V(
    clamp(hero.pos.x+lookAhead*.4,3.5,135.5),
    hero.pos.y+1.55,
    hero.pos.z*.32-.5
  )
  camPos.lerp(desiredPos,1-Math.exp(-6.5*dt))
  camLook.lerp(desiredLook,1-Math.exp(-8.5*dt))
  camera.position.copy(camPos)
  camera.position.x+=sx;camera.position.y+=sy
  camera.lookAt(camLook)
  camera.updateMatrixWorld()
}

// ===== Controls & Input =====
function enterCrouchOrSlide(){
  if(phase!=='play'||pausedByUI)return
  const hSpd=hypot(hero.vel.x,hero.vel.z)
  if(hero.sprinting&&hSpd>4.8&&hero.ground){
    hero.crouching=true
    hero.slideTimer=.46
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
    crouchToggled=true;enterCrouchOrSlide()
  }else{
    if(ceilingBlockedAt(hero.pos.x,hero.pos.y,hero.pos.z)){
      say('头顶太矮了，先钻出去再站起来！',1.6);return
    }
    crouchToggled=false;hero.crouching=false;hero.slideTimer=0
    sound.crouch(false);$('crouchBtn').classList.remove('active')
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
  if(phase==='video'){if(code==='Escape'||code==='Space')finishIntroVideo();return}
  if(story.isTalking()){if(code==='Space'||code==='Enter'||code==='KeyE')story.advanceDialogue();return}
  if(phase!=='play'||pausedByUI)return
  if(code==='KeyC'){toggleCrouch();return}
  if(code==='KeyF'){toggleTorch();return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='Space'){hero.jumpBuf=.17}
}

addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  if(!keys.has(e.code)){keys.add(e.code);handleKey(e.code)}
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();stickX=stickY=0;sprintHoldTouch=false})

// Mouse & Touch 360° Flashlight Aim (window-level mouse so HUD overlays never break tracking!) + Left Click / Touch turns ON & aims!
let aimTouchId=null
addEventListener('pointermove',e=>{
  if(e.pointerType!=='touch'||e.pointerId===aimTouchId){
    pointerActive=true
    pointerNDC.set((e.clientX/innerWidth)*2-1,-(e.clientY/innerHeight)*2+1)
  }
})
canvas.onpointerdown=e=>{
  if(phase!=='play'||pausedByUI)return
  sound.unlock()
  if(e.pointerType!=='touch'&&e.button===0){
    pointerActive=true
    pointerNDC.set((e.clientX/innerWidth)*2-1,-(e.clientY/innerHeight)*2+1)
    if(!hero.torchOn){
      hero.torchOn=true
      sound.flashlight(true)
      updateHud()
    }
  }else if(e.pointerType==='touch'&&aimTouchId===null){
    aimTouchId=e.pointerId
    canvas.setPointerCapture(e.pointerId)
    pointerActive=true
    pointerNDC.set((e.clientX/innerWidth)*2-1,-(e.clientY/innerHeight)*2+1)
    if(!hero.torchOn){
      hero.torchOn=true
      sound.flashlight(true)
      updateHud()
    }
  }
}
canvas.onpointerup=canvas.onpointercancel=e=>{
  if(e.pointerId===aimTouchId)aimTouchId=null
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
$('aimBackBtn').onpointerdown=e=>{e.preventDefault();sound.unlock();aimBackTouch=!aimBackTouch;$('aimBackBtn').classList.toggle('active',aimBackTouch)}
$('sprintBtn').onpointerdown=e=>{e.preventDefault();sound.unlock();$('sprintBtn').setPointerCapture?.(e.pointerId);sprintHoldTouch=true}
$('sprintBtn').onpointerup=$('sprintBtn').onpointercancel=()=>{sprintHoldTouch=false}
$('jumpBtn').onpointerdown=e=>{e.preventDefault();sound.unlock();hero.jumpBuf=.17}
$('crouchBtn').onclick=()=>{sound.unlock();toggleCrouch()}
$('torchBtn').onclick=()=>{sound.unlock();toggleTorch()}
$('use').onclick=()=>{sound.unlock();actionFn?.()}
$('resetRoom').onclick=()=>{sound.unlock();atomicResetCurrentRoom(false)}
sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{sound.setMuted(!sound.muted);setMuted(sound.muted);$('mute').textContent=sound.muted?'🔇':'🔊'}
$('voiceBtn').onclick=()=>{sound.setVoiceEnabled(!sound.voiceEnabled);$('voiceBtn').textContent=sound.voiceEnabled?'🗣️ 语音开':'🔇 语音关'}

// ===== Start Flow: ComfyUI MiniMax H3 FL2VA Video -> 2.5D Diorama Gameplay! =====
const cinema=$('cinemaOverlay')
const video=$('cinemaVideo')

function enterLunaPark(){
  cinema.hidden=true
  try{video.pause()}catch{}
  $('intro').hidden=true
  $('hud').hidden=false
  st.started=true
  persist()
  mysteryIntro.reveal(true)
  phase='play'
  snapCamera()
  sound.startBgm()
  setTimeout(()=>showRoomBanner(st.room),3000)
  updateHud()
  if(st.room===1&&!st.completed){
    sayVoiced([
      {who:'bubu',place:'梦境第 2 层 · 雾夜悉尼码头',text:'逃出车库外面根本不是北京的家……前面海雾里咧着大嘴笑的大门，是白天我在车窗外瞥见过一眼的悉尼月亮公园！'},
      {who:'bubu',place:'断裂的木栈道前',text:'身后车库已经消失在浓雾里，我只能往前穿过这扇大门找回家的路！跳过断口、推木箱爬上售票亭屋顶，拉动招牌开关钻进去！'}
    ])
  }
}

function finishIntroVideo(){if(phase==='video')enterLunaPark()}
$('skipVideo').onclick=finishIntroVideo
video.onended=finishIntroVideo
video.onerror=()=>{if(phase==='video')enterLunaPark()}

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  phase='video'
  cinema.hidden=false
  if(video.readyState>0)video.currentTime=0
  const pr=video.play()
  if(pr&&typeof pr.catch==='function')pr.catch(()=>enterLunaPark())
}
$('startDirect').onclick=()=>{sound.unlock();enterLunaPark()}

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

  world.update(time,simDt,st,hero.pos.x)

  if(phase==='caught'){
    stepCaughtCinematic(dt)
    updateCamera(dt)
  }else if(phase==='play'&&!pausedByUI){
    stepPlayer(dt)
    // Update camera BEFORE projecting screen-space mouse aim so cursor targeting has 0-frame lag!
    updateCamera(dt)
    updateFlashlight(dt)
    stepHazards(dt)
    checkInteractions()
    updateHud()
  }else{
    updateCamera(simDt)
  }

  juice.step([bubu.pivot],dt)
  updateFx(dt)
  renderer.render(world.scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
