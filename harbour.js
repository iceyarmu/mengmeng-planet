import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {buildBubu} from './bubu-actor.js'
import {travelActor} from './travel-actors.js'
import {buildSydneyHarbourWorld,buildBeijingBathWorld} from './harbour-world.js'
import {createHarbourSound} from './harbour-sound.js'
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
const sound=createHarbourSound()
const bgm=createStoryBgm('ocean')
let pausedByUI=false
const story=createStoryCore({
  chapterId:'ocean',
  sound,
  onPauseChange(p){
    pausedByUI=p
    if(p){keys.clear();stickX=stickY=0}
  }
})

// ===== Build Sculpted 3D Worlds =====
const harbour=buildSydneyHarbourWorld()
const bath=buildBeijingBathWorld()
upgradeScene(renderer,harbour.scene,{exposure:.94,envIntensity:.14})
upgradeScene(renderer,bath.scene,{exposure:.94,envIntensity:.14})
const harbourGuide=createWayfinder(harbour.scene)
const bathGuide=createWayfinder(bath.scene)
const harbourJuice=createJumpJuice(harbour.scene)
const bathJuice=createJumpJuice(bath.scene)

// ===== Characters =====
const bubu=buildBubu(harbour.scene)
const bubuShade=disc(harbour.scene,new T.MeshBasicMaterial({color:0x071224,transparent:true,opacity:.35}),0,0,0,.62,.012)
bubuShade.castShadow=false

const meng=travelActor(bath.scene,0)
const mengShade=disc(bath.scene,new T.MeshBasicMaterial({color:0x1b3347,transparent:true,opacity:.28}),0,0,0,.5,.012)
mengShade.castShadow=false

// Mengmeng Plush Ball mesh
const plushMap=new T.TextureLoader().load(plushUrl)
plushMap.colorSpace=T.SRGBColorSpace
plushMap.wrapS=plushMap.wrapT=T.RepeatWrapping;plushMap.repeat.set(3,2)
const ballFur=new T.MeshStandardMaterial({color:0xb88360,map:plushMap,bumpMap:plushMap,bumpScale:.03})
const mengBall=group(bath.scene)
ball(mengBall,ballFur,0,0,0,.52,.5,.52)
const hBand=new T.Mesh(new T.TorusGeometry(.47,.11,10,24),new T.MeshStandardMaterial({color:0x138ee5}))
hBand.rotation.x=PI/2;mengBall.add(hBand)
for(const s of [-1,1]){
  ball(mengBall,ballFur,s*.32,.38,0,.15,.15,.09)
  ball(mengBall,0x694131,s*.33,.39,.04,.08,.08,.05)
}
mengBall.visible=false

// Water drip particles when Mengmeng is Wet & Heavy!
const drips=Array.from({length:8},(_,i)=>{
  const d=ball(bath.scene,new T.MeshBasicMaterial({color:0x7eeeff}),0,0,0,.07,.11,.07)
  d.castShadow=false;d.visible=false
  return {mesh:d,ph:i*.8}
})

// Lassos (Crimson Ribbon in Sydney, Dual White Hoodie Strings in Beijing)
function makeCord(parent,color,r=.034){
  const m=disc(parent,new T.MeshBasicMaterial({color}),0,0,0,r,1)
  m.castShadow=false;m.visible=false
  m.join=(a,b)=>{
    m.visible=true
    m.position.lerpVectors(a,b,.5)
    m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
  }
  return m
}
const sydneyRibbon=[makeCord(harbour.scene,0xd61e3a,.042),makeCord(harbour.scene,0xff758c,.024)]
const beijingCords=[makeCord(bath.scene,0xffffff,.03),makeCord(bath.scene,0xffffff,.03)]

// Sparkle Burst FX per Scene
function makeBurster(parent){
  const list=Array.from({length:32},(_,i)=>{
    const m=box(parent,[0xffe478,0xff6e8a,0x7af4ff,0xffffff][i%4],0,0,0,.15,.15,.15,.03)
    m.castShadow=false;m.visible=false
    return {mesh:m,vel:V(),age:99,life:.9}
  })
  return {
    pop(origin,count=18,speed=6.5){
      let n=0
      for(const pt of list){
        if(n>=count)break
        pt.mesh.visible=true;pt.mesh.position.copy(origin)
        const a=Math.random()*PI*2
        pt.vel.set(cos(a)*speed*(.4+Math.random()*.7),(.45+Math.random()*.8)*speed,sin(a)*speed*(.4+Math.random()*.7))
        pt.age=0;pt.life=.65+Math.random()*.45;n++
      }
    },
    update(dt){
      for(const pt of list){
        if(!pt.mesh.visible)continue
        pt.age+=dt
        if(pt.age>=pt.life){pt.mesh.visible=false;continue}
        pt.vel.y-=14*dt
        pt.mesh.position.addScaledVector(pt.vel,dt)
        pt.mesh.rotation.x+=dt*7;pt.mesh.rotation.y+=dt*5
        pt.mesh.scale.setScalar(1-pt.age/pt.life)
      }
    }
  }
}
const harbourFx=makeBurster(harbour.scene)
const bathFx=makeBurster(bath.scene)

// ===== Chapter 2 Persistent State =====
const saveKey='mengmeng.story.ocean.v1'
let st={
  tideLevel:0,          // 0=Low (sandbar), 1=Mid (sailing + Opera), 2=High (Lighthouse cliff)
  highUnlocked:false,   // unlocked by Wet-Weight Mengmeng pressing brass plate!
  mirrorWiped:false,    // wiped in Beijing bathroom -> reveals 240° alignment!
  cranePulled:false,
  hasRudder:false,
  clamOpen:false,
  hasLens:false,
  hasWick:false,
  lighthouseLit:false,
  beamAngle:120,
  lighthouseAligned:false,
  gatesPassed:0,
  completed:false,
  photoOpera:false,
  photoBath:false,
  buttons:[],
  // Transient runtime
  dryerBlowing:false,
  tradeWindTimer:0
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(st,raw,{dryerBlowing:false,tradeWindTimer:0})
}catch{}

function persist(){
  const clean={...st}
  delete clean.dryerBlowing;delete clean.tradeWindTimer
  try{localStorage.setItem(saveKey,JSON.stringify(clean))}catch{}
  saveStoryProgress('ocean',{
    completed:st.completed,
    buttons:st.buttons,
    keepsakes:st.completed?['opera-origami']:[]
  })
}

function syncRestored(){
  if(st.cranePulled){
    const ch=harbour.hooks.find(h=>h.id==='crane-pull')
    if(ch)ch.active=false
  }
  for(const b of [...harbour.buttons,...bath.buttons]){
    if(st.buttons.includes(b.id))b.collected=true
  }
  harbour.buoyGates.forEach((g,i)=>{if(i<st.gatesPassed)g.passed=true})
  bath.updateTideSign(st.tideLevel,st.highUnlocked)
}
syncRestored()

// ===== Dual-Hero State =====
const heroes={
  bubu:{
    pos:V(0,2.65,19.8),vel:V(),yaw:0,pitch:.24,rotY:PI,
    ground:true,coyote:0,jumpBuf:0,stompTimer:0,inBoat:false,
    boatX:-2.0,boatZ:12.5,boatRot:PI,boatSpeed:0,
    camPos:V(0,6.5,27),camLook:V(0,3.8,19)
  },
  meng:{
    pos:V(2.6,0,5.8),vel:V(),yaw:0,pitch:.28,rotY:PI,
    ground:true,coyote:0,jumpBuf:0,ballMode:false,wetness:0,
    camPos:V(2.6,3.6,11.6),camLook:V(2.6,1.2,5.8)
  }
}
bubu.root.position.copy(heroes.bubu.pos)
bubu.root.rotation.y=PI
meng.root.position.copy(heroes.meng.pos)
meng.root.rotation.y=PI

let activeHero='bubu'
let phase='title' // 'title' | 'play' | 'ending'
let time=0,endingTime=0,noticeUntil=0
let grapple=null,actionFn=null
let stickX=0,stickY=0,endingShotTaken=false
const keys=new Set()

function say(msg,dur=3.0){
  $('line').textContent=msg
  $('line').hidden=false
  noticeUntil=time+dur
}

// ===== Guidance & Progressive 2-Stage Hints =====
function currentGuidance(){
  if(st.completed){
    return {
      stage:'已驶过悉尼港大桥（自由探索中）',
      goal:'自由开船游览悉尼港，收集全部 6 枚红丝带纽扣与 2 张拍立得！',
      nudge:'悉尼港与北京浴室各藏 3 枚红丝带纽扣；试试低潮暗礁、歌剧院贝壳后、高潮浴缸鸭子壁龛和洗手台柜底！',
      full:'悉尼：低潮暗礁沉锚旁、歌剧院贝壳阶梯、灯塔悬崖观景台（红丝带荡过去）。北京：吹干变轻跳高毛巾架、高潮踩大黄鸭跳上左侧壁龛、缩毛绒球钻洗手台柜底。'
    }
  }
  if(!st.hasRudder||!st.hasLens){
    return {
      stage:'第一幕 · 低潮探礁与修帆船',
      goal:'在码头用红丝带吊起「船舵齿轮」，趁低潮走下海床沙洲打开大贝壳拿「灯塔棱镜」！',
      nudge:'码头西端有座吊车挂着船舵；趁现在是低潮，沿码头木楼梯下到露出的沙洲踩开粉色大贝壳。',
      full:'1) 走到码头左边按 F 用红丝带拉动黄色起重机，再按 E 拿走船舵齿轮；2) 沿码头前侧木楼梯下到沙洲，按 E/Shift 打开大贝壳拿走发光棱镜（如果已涨潮，先按 Tab 去北京把浴缸调回低潮）。'
    }
  }
  if(!st.hasWick){
    return {
      stage:'第二幕 · 中潮扬帆 · 悉尼歌剧院',
      goal:'切到北京把浴缸调至【中潮】浮起帆船，开船前往东边悉尼歌剧院取回「灯塔暖光灯芯」！',
      nudge:'按 Tab 去北京浴室，在浴缸北边黄铜水龙头按 E 切到【中潮】，再回悉尼上船开往东边白色的悉尼歌剧院。',
      full:'在北京浴缸北沿按 E 调到【中潮】→ 切回悉尼走近「红丝带号」按 E 上船 → WASD 开向东边悉尼歌剧院码头按 E 登岸 → 爬上阶梯拿到暖光灯芯！'
    }
  }
  if(!st.highUnlocked||!st.mirrorWiped){
    return {
      stage:'第三幕 · 北京浴室：吸水压总阀 & 擦雾镜',
      goal:'在北京让萌萌踩水变重压下黄铜总阀（解锁高潮），并用白帽绳擦净大镜子查看灯塔角度！',
      nudge:'踩进地上的蓝色水洼让毛绒吸水变重，再去踩旁边的黄铜总阀；抬头看看蒙满水蒸气的大镜子！',
      full:'切到北京浴室：1) 走过蓝水洼吸水变重，直接踩上右侧【重压总阀】解锁高潮水压，再去浴缸水龙头切到【高潮】；2) 对着洗手台上方雾气镜子按 F 拉白帽绳擦净，记住领航角度 240°！'
    }
  }
  if(!st.lighthouseAligned){
    return {
      stage:'第四幕 · 高潮登霍恩比灯塔 · 校准光束',
      goal:'保持【高潮】驾船停靠西北悬崖码头，攀登红白灯塔装上棱镜与灯芯并校准光束至 240°！',
      nudge:'确认水位在【高潮】后，开「红丝带号」到西北角红白灯塔下的木码头按 E 登岸，沿螺旋木梯爬上塔顶！',
      full:'水位设为高潮 → 驾船驶向西北灯塔木码头按 E 上岸 → 绕着红白灯塔爬螺旋木梯到顶层阳台 → 按 E 装好部件，将灯塔光束转到 240°（对准海港大桥中央）并点击锁定！'
    }
  }
  return {
    stage:'终幕 · 吹散浓雾，驶过悉尼港大桥！',
    goal:'去北京开启粉红吹风机吹散大桥海雾，立刻切回悉尼驾船穿过 3 道发光浮标冲出大桥！',
    nudge:'大桥前聚着厚海雾！按 Tab 去北京按 E 打开墙上的【粉红吹风机】送去太平洋顺风，再回悉尼开船穿过 3 道发光门！',
    full:'切到北京浴室在右侧粉红吹风机前按 E 启动跨海暖风（22 秒吹散浓雾）→ 立刻按 Tab 回悉尼上船，全速穿过 3 道发光浮标门直冲海港大桥中央拱门！'
  }
}

const tideNames=['🌊 低潮','🌊 中潮','🌊 高潮']
function updateHud(){
  const isBubu=activeHero==='bubu'
  const g=currentGuidance()
  $('hemiLabel').textContent=isBubu?'🇦🇺 悉尼港 · 霍恩比灯塔夜海':'🇨🇳 北京 · 潮汐共振浴室'
  $('placeName').textContent=isBubu?detectHarbourZone():detectBathZone()
  $('goalText').textContent=g.goal
  $('switchLabel').textContent=isBubu?'切换至 🐻 北京浴室':'切换至 🧸 悉尼港'
  $('btnCount').textContent='🎀 '+st.buttons.length+'/6'
  if(isBubu){
    $('statusPill').textContent=st.tradeWindTimer>0?('💨 顺风 '+Math.ceil(st.tradeWindTimer)+'s'):tideNames[st.tideLevel]
    $('moveHelp').textContent=heroes.bubu.inBoat?'掌舵开船':'移动'
    $('jumpHelp').textContent=heroes.bubu.inBoat?'拉响雾笛':'跳跃'
    $('shiftHelp').textContent='熊熊重压'
    $('fHelp').textContent='红丝带套索'
    $('shiftBtn').textContent='重压'
    $('shiftBtn').classList.remove('active')
    $('fBtn').textContent='丝带'
  }else{
    const wet=heroes.meng.wetness>=35
    $('statusPill').textContent=wet?'💧 吸水变重':'☁️ 蓬松轻盈'
    $('moveHelp').textContent='移动'
    $('jumpHelp').textContent='跳跃'
    $('shiftHelp').textContent='缩成毛绒球'
    $('fHelp').textContent='白帽绳'
    $('shiftBtn').textContent=heroes.meng.ballMode?'站起':'缩球'
    $('shiftBtn').classList.toggle('active',heroes.meng.ballMode)
    $('fBtn').textContent='帽绳'
  }
}

function detectHarbourZone(){
  const hs=heroes.bubu,p=hs.pos
  if(hs.inBoat)return '掌舵中 · 帆船「红丝带号」'
  if(p.x<-12&&p.z<-4)return p.y>13?'霍恩比灯塔顶层':'霍恩比灯塔悬崖'
  if(p.x>12)return '悉尼歌剧院半岛'
  if(p.z<13&&p.y<2.0)return '低潮暗礁沙洲'
  return '达令港木码头'
}
function detectBathZone(){
  const p=heroes.meng.pos
  if(p.x<-1.5&&p.z<3.5)return '共振大浴缸'
  if(p.y>=5.0)return '高处毛巾阁楼'
  if(p.z<-8.5&&p.y<1.2)return '洗手台柜底暗道'
  return '暖光瓷砖浴室'
}

// ===== Switch Hemispheres (Tab) =====
function switchHero(target){
  if(phase!=='play'||pausedByUI||grapple||$('beamModal').open)return
  const next=target??(activeHero==='bubu'?'meng':'bubu')
  if(next===activeHero)return
  activeHero=next
  keys.clear();stickX=stickY=0
  sound.switchWorld(activeHero==='bubu')
  story.flashSwitch(
    '🌊 跨越太平洋 · 潮汐与海风共振',
    activeHero==='bubu'?'🇦🇺 悉尼港夜海（布布）':'🇨🇳 北京暖光浴室（萌萌）'
  )
  updateHud()
}
$('switchBtn').onclick=()=>switchHero()

const mysteryIntro=setupMysteryIntro({
  chapterId:'ocean',
  theme:'warm',
  realDocTitle:'悉尼港灯塔大航海 × 北京浴室造海潮 · 布布回家记',
  mysteryDocTitle:'？？？ · 未知篇章',
  mysterySmall:'未知篇章 · 02 / 06',
  mysteryHeading:'？？？？',
  mysterySigil:'🌊',
  mysteryLead:'星光映在深蓝的海面上，远方隐约传来低沉的潮汐与风声……踏出这一步，才会揭晓这一章的真名。',
  mysteryHint:'开始游玩后，本章真名将缓缓显现',
  mysteryStartText:'✨ 踏入未知的第 02 章',
  revealEyebrow:'布布回家记 · 第二章',
  revealTitle:'悉尼港灯塔大航海 × 北京浴室造海潮',
  revealSubtitle:'跨越太平洋的第一帆',
  maskLinks:[
    {selector:'a[href="./sydney.html"]',targetId:'sydney',mysteryText:'回第 01 章'}
  ]
})

// ===== Opening Dialogue =====
function startChapter(){
  sound.unlock()
  st.started=true
  persist()
  mysteryIntro.reveal(true)
  $('intro').hidden=true
  $('hud').hidden=false
  phase='play'
  updateHud()
  if(!st.cranePulled&&!st.hasLens&&st.tideLevel===0){
    story.sayDialogue([
      {who:'bubu',place:'悉尼 · 达令港码头',text:'哇……这就是悉尼港！白色的悉尼歌剧院、好大的海港大桥，还有一座红白条纹的灯塔！'},
      {who:'bro',name:'企鹅船长 企企',place:'码头边',text:'嘎嘎！想去北方的太平洋，就坐我的「红丝带号」帆船吧！不过大退潮把船搁浅了，船舵也掉在西边吊车下，灯塔也熄了灯。'},
      {who:'meng',place:'北京 · 浴室连线',text:'布布！我把家里浴缸一放水，竟然感应到了悉尼港的潮汐！按 Tab 随时切回北京让我帮你调低潮、中潮和高潮！'}
    ])
  }else{
    say('欢迎回到悉尼港与北京浴室！按 Tab 随时切换两位主角。',3.2)
  }
}
$('start').onclick=startChapter
if(st.cranePulled||st.hasLens||st.buttons.length){
  $('start').textContent='继续悉尼港大航海'
}

// ===== Interactive Lighthouse Beam Alignment Modal =====
const beamModal=$('beamModal')
const beamSlider=$('beamSlider')
function openBeamModal(){
  keys.clear();stickX=stickY=0
  pausedByUI=true
  beamSlider.value=st.beamAngle
  updateBeamUI()
  beamModal.showModal()
}
function updateBeamUI(){
  const deg=Number(beamSlider.value)
  st.beamAngle=deg
  $('beamVal').textContent=deg+'°'
  const diff=abs(deg-240)
  if(diff<=10){
    $('beamHint').textContent='✨ 璀璨的金色光柱正正照在了悉尼港大桥中央航道上！快点击「锁定光束方向」！'
  }else if(st.mirrorWiped){
    $('beamHint').textContent='北京浴室镜子里的星图写着【240° ↗】，旋转光束照向海港大桥中央！'
  }else{
    $('beamHint').textContent='转动滑块观察灯塔光束的朝向——也可以去北京浴室擦净大镜子查看精确角度！'
  }
}
beamSlider.oninput=updateBeamUI
$('beamLock').onclick=()=>{
  const diff=abs(st.beamAngle-240)
  if(diff<=12){
    st.beamAngle=240
    st.lighthouseAligned=true
    persist()
    sound.lighthouseBeam()
    beamModal.close()
    pausedByUI=false
    harbourFx.pop(V(-22,16,-15),28,8)
    story.watchReveal(V(-6,18,-2),V(0,10,-30),1.8)
    story.celebrate('霍恩比灯塔全功率点亮！','海港大桥航道 3 道发光浮标已亮起，快去北京吹散浓雾！','🗼')
    story.sayDialogue([
      {who:'bubu',place:'霍恩比灯塔顶',text:'好亮呀！金色光束一下子照到了悉尼港大桥正下方，三道航标门全亮起来了！'},
      {who:'meng',place:'北京 · 暖光浴室',text:'不过桥洞前面还有厚厚的海雾挡路！按 Tab 切回北京，让我打开壁挂粉红吹风机，给你送去一阵暖暖的太平洋顺风！'}
    ],updateHud)
  }else{
    sound.foghorn()
    say('光束好像还偏了一点，没有正对海港大桥中央（或去北京擦净雾镜看精确度数）！',3.0)
  }
}
$('beamClose').onclick=()=>{beamModal.close();pausedByUI=false}
beamModal.addEventListener('cancel',()=>{pausedByUI=false})

// ===== Travel Journal Button =====
$('journalBtn').onclick=()=>{
  const g=currentGuidance()
  const cps=[
    {label:'🇦🇺 达令港码头',go:()=>{
      activeHero='bubu';heroes.bubu.inBoat=false
      heroes.bubu.pos.set(0,2.7,19.5);heroes.bubu.vel.set(0,0,0)
      updateHud()
    }},
    {label:'🇨🇳 北京暖光浴室',go:()=>{
      activeHero='meng';heroes.meng.ballMode=false
      heroes.meng.pos.set(2.6,0,5.8);heroes.meng.vel.set(0,0,0)
      updateHud()
    }}
  ]
  if(st.hasWick){
    cps.push({label:'🇦🇺 悉尼歌剧院',go:()=>{
      activeHero='bubu';heroes.bubu.inBoat=false
      heroes.bubu.pos.set(16.5,3.0,-1.5);heroes.bubu.vel.set(0,0,0)
      updateHud()
    }})
  }
  if(st.highUnlocked){
    cps.push({label:'🇦🇺 灯塔悬崖码头',go:()=>{
      activeHero='bubu';heroes.bubu.inBoat=false
      heroes.bubu.pos.set(-14.5,4.9,-12.5);heroes.bubu.vel.set(0,0,0)
      updateHud()
    }})
  }
  story.openJournal({
    title:'第二章 · 悉尼港灯塔大航海',
    stageName:g.stage,
    nudgeHint:g.nudge,
    fullHint:g.full,
    buttonsCount:st.buttons.length,
    buttonsTotal:6,
    hasSydneyPhoto:st.photoOpera,
    hasBeijingPhoto:st.photoBath,
    checkpoints:cps,
    onReset(){
      try{localStorage.removeItem(saveKey)}catch{}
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
  const isBubu=activeHero==='bubu'
  const from=heroes[activeHero].pos
  let target=null,tip=''
  if(isBubu){
    if(!st.cranePulled){target=V(-7.8,6.5,16.5);tip='红丝带指向：码头吊臂（按 F 放下红丝带号小船！）'}
    else if(!st.hasLens){target=V(24.2,5.6,-2.0);tip='红丝带指向：悉尼歌剧院平台上的黄铜灯塔棱镜！'}
    else if(!st.lighthouseAligned){target=V(-22.0,15.5,-15.0);tip='红丝带指向：霍恩比灯塔顶（对准 240° 照亮大桥！）'}
    else if(st.tradeWindTimer<=0&&!st.fogCleared){tip='按 Tab 切回北京浴室开吹风机，给悉尼港吹散海雾吧！'}
    else{target=V(0,4.0,-31.0);tip='红丝带指向：悉尼海港大桥发光航道门！驾红丝带号穿过它！'}
    if(target)harbourGuide.ping(from,target)
  }else{
    if(!st.mirrorWiped){target=V(3.8,5.2,-10.2);tip='红丝带指向：蒙满水汽的浴室镜子（擦出灯塔度数线索！）'}
    else if(st.tide<2){target=V(-6.2,3.6,-7.8);tip='红丝带指向：浴缸黄铜水龙头（调高海潮水位！）'}
    else if(!st.dryerOn){target=V(10.8,5.8,4.8);tip='红丝带指向：壁挂粉红吹风机（给布布吹散太平洋海雾！）'}
    else{tip='北京浴室顺风已送达！按 Tab 切回悉尼港驾帆船穿过海港大桥吧！'}
    if(target)bathGuide.ping(from,target)
  }
  sound.blip(560)
  if(tip)say('🎀 '+tip,2.8)
}
$('placeCard').style.cursor='pointer'
$('placeCard').title='点击或按 Q 放出红丝带寻路微光！'
$('placeCard').onclick=pingObjective

// ===== Lasso / Hoodie Strings (F / Right-Click) =====
function findBestHook(){
  if(phase!=='play'||pausedByUI||grapple||heroes.bubu.inBoat)return null
  const worldObj=activeHero==='bubu'?harbour:bath
  const hs=heroes[activeHero]
  const forward=V(-sin(hs.yaw),0,-cos(hs.yaw))
  let best=null,bestScore=Infinity
  for(const h of worldObj.hooks){
    if(!h.active)continue
    const d=hs.pos.distanceTo(h.pos)
    if(d>h.radius||d<1.0)continue
    const dir=h.pos.clone().sub(hs.pos).normalize()
    const align=forward.dot(V(dir.x,0,dir.z).normalize())
    const sc=d-(align>0?align*3.2:-2.0)
    if(sc<bestScore){bestScore=sc;best=h}
  }
  return best
}

function fireLasso(){
  if(phase!=='play'||pausedByUI||grapple||heroes.bubu.inBoat)return
  const h=findBestHook()
  if(!h){
    sound.ribbon()
    say(activeHero==='bubu'?'附近没有红丝带挂钩，走近发光圆环再按 F 试试~':'附近没有白帽绳挂钩，靠近发光圆环再按 F 试试~',2.0)
    return
  }
  sound.ribbon()
  const hs=heroes[activeHero]
  hs.rotY=Math.atan2(h.pos.x-hs.pos.x,h.pos.z-hs.pos.z)
  grapple={hero:activeHero,hook:h,start:time,dur:h.kind==='swing'?.6:.85,origin:hs.pos.clone()}
}

function updateGrapple(dt){
  if(!grapple)return false
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  const isBubu=grapple.hero==='bubu'
  const hs=heroes[grapple.hero]
  const cords=isBubu?sydneyRibbon:beijingCords
  const a=hs.pos.clone().add(V(-.16,isBubu?1.25:1.0,0))
  const b=hs.pos.clone().add(V(.16,isBubu?1.25:1.0,0))
  cords[0].join(a,grapple.hook.pos)
  cords[1].join(b,grapple.hook.pos)

  if(grapple.hook.kind==='swing'){
    const dest=V(-27.0,9.8,-6.0)
    hs.pos.lerpVectors(grapple.origin,dest,smoothstep(t,0,1))
    hs.pos.y+=sin(t*PI)*2.4
    hs.vel.set(0,0,0)
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);sound.discover()}
    return true
  }

  if(t>=1){
    const id=grapple.hook.id
    grapple=null
    cords.forEach(c=>c.visible=false)
    if(id==='crane-pull'){
      st.cranePulled=true
      harbour.hooks.find(h=>h.id==='crane-pull').active=false
      persist()
      sound.crane()
      harbourFx.pop(V(-7.8,4.6,15.5),22,6)
      say('嘎吱——吊臂把装有「船舵齿轮」的木箱吊回码头边啦，快按 E 拿起来！',3.6)
      updateHud()
    }else if(id==='mirror-wipe'){
      st.mirrorWiped=true
      persist()
      sound.wipe()
      bathFx.pop(V(3.8,6.1,-11.0),24,6)
      story.celebrate('雾气大镜子擦干净啦！','镜面映出霍恩比灯塔星图：光束对准 240° ↗！','🪞')
      updateHud()
    }
  }
  return true
}

// ===== Hero Shift Abilities =====
function triggerShift(){
  if(phase!=='play'||pausedByUI||grapple)return
  if(activeHero==='bubu'){
    if(heroes.bubu.inBoat){sound.foghorn();return}
    const hs=heroes.bubu
    hs.stompTimer=.42
    sound.stomp()
    harbourFx.pop(hs.pos.clone().add(V(0,.2,0)),10,3.8)
    // Open clamshell chest by stomping near it!
    if(!st.clamOpen&&hypot(hs.pos.x-2.6,hs.pos.z-5.4)<2.8&&hs.pos.y<1.8){
      openClam()
    }
  }else{
    const hs=heroes.meng
    if(hs.ballMode&&abs(hs.pos.x-3.8)<3.8&&hs.pos.z<-8.6&&hs.pos.y<1.2){
      say('洗手台柜底太矮啦，先滚出来再站起来吧~',2.0)
      return
    }
    hs.ballMode=!hs.ballMode
    sound.ball(hs.ballMode)
    if(!hs.ballMode)hs.vel.y=max(hs.vel.y,4.0)
    updateHud()
  }
}

function openClam(){
  st.clamOpen=true
  persist()
  sound.discover()
  harbourFx.pop(V(2.6,1.3,5.4),22,6)
  say('啪嗒！粉色大贝壳弹开了，里面闪着一枚透明的「灯塔菲涅耳棱镜」！',3.4)
}

// ===== Context Interactions (E Key) =====
function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||pausedByUI||grapple)return

  const offer=(label,fn)=>{
    $('use').hidden=false
    $('use').textContent='E　'+label
    actionFn=fn
  }
  const hs=heroes[activeHero],p=hs.pos
  const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r

  if(activeHero==='bubu'){
    // Sailing docking options
    if(hs.inBoat){
      const bx=hs.boatX,bz=hs.boatZ
      if(bz>9.5&&abs(bx)<11.5){
        return offer('靠岸登上达令港码头',()=>{
          hs.inBoat=false;p.set(0,2.75,16.5);hs.vel.set(0,0,0);sound.splash();updateHud()
        })
      }
      if(bx>10.5&&abs(bz+1.0)<10.0){
        return offer('停靠悉尼歌剧院码头',()=>{
          hs.inBoat=false;p.set(14.6,2.95,0.0);hs.vel.set(0,0,0);sound.splash();updateHud()
        })
      }
      if(bx<-10.0&&bz<-5.5&&bz>-22.0){
        return offer('停靠霍恩比灯塔悬崖码头',()=>{
          if(st.tideLevel<2){
            say('现在是中潮，悬崖码头太高啦！按 Tab 让北京的萌萌把浴缸调到【高潮】再来靠岸！',4.0)
            return
          }
          hs.inBoat=false;p.set(-14.5,4.85,-12.5);hs.vel.set(0,0,0);sound.splash();updateHud()
        })
      }
      return offer('在船上鸣响雾笛',()=>sound.foghorn())
    }

    // Board Sailboat「红丝带号」
    if(hypot(p.x-hs.boatX,p.z-hs.boatZ)<5.5&&p.y<5.5){
      return offer('登上帆船「红丝带号」',()=>{
        if(!st.hasRudder){
          say('帆船还缺少「船舵齿轮」！用红丝带（F）拉动码头西边的黄色起重机吧！',3.4)
          return
        }
        if(st.tideLevel===0){
          say('现在是大退潮，「红丝带号」搁浅在浅滩上！按 Tab 让北京的萌萌把浴缸水位调高！',3.8)
          return
        }
        hs.inBoat=true
        sound.foghorn()
        say('扬帆起航！WASD 掌舵开船，空格拉响雾笛，靠岸按 E 上岸！',3.6)
        updateHud()
      })
    }

    // Pick up Rudder Gear after crane pulled
    if(st.cranePulled&&!st.hasRudder&&near(-4.5,16.8,4.8)){
      return offer('拾取「船舵齿轮」装回帆船',()=>{
        st.hasRudder=true
        persist()
        sound.discover()
        harbourFx.pop(V(-4.5,3.2,16.5),22,6)
        story.celebrate('船舵修复完成！',st.hasLens?'去北京把浴缸切到【中潮】就能扬帆去歌剧院啦！':'趁现在低潮，先下木梯去沙洲大贝壳找灯塔棱镜！','⚙️')
        updateHud()
      })
    }
    // Pull Crane E fallback
    if(!st.cranePulled&&near(-7.8,16.5,4.2)){
      return offer('用红丝带拉动码头起重机',fireLasso)
    }
    // Open Clamshell & collect Fresnel Lens on Low-Tide Sandbar
    if(!st.clamOpen&&near(2.6,5.4,3.0)&&p.y<2.0){
      return offer('掀开粉色大贝壳',openClam)
    }
    if(st.clamOpen&&!st.hasLens&&near(2.6,5.4,3.0)&&p.y<2.0){
      return offer('拾取「灯塔菲涅耳棱镜」',()=>{
        st.hasLens=true
        persist()
        sound.discover()
        story.celebrate('拿到灯塔菲涅耳棱镜！','现在可以切到北京调【中潮】，开船去东边悉尼歌剧院找暖光灯芯！','💎')
        updateHud()
      })
    }
    // Collect Warm Wick on Sydney Opera House Promenade
    if(!st.hasWick&&near(18.6,-2.0,3.4)&&p.y>=4.0){
      return offer('拾取悉尼歌剧院「暖光灯芯」',()=>{
        st.hasWick=true
        persist()
        sound.discover()
        harbourFx.pop(V(18.6,5.6,-2.0),24,6)
        story.celebrate('拿到灯塔暖光灯芯！','棱镜与灯芯都齐啦！去北京解锁【高潮】并擦净镜子吧！','🔥')
        updateHud()
      })
    }
    // Collect Sydney Opera Polaroid
    if(!st.photoOpera&&near(26.2,4.4,3.2)&&p.y>=4.0){
      return offer('拾起珍藏拍立得（悉尼港夜色）',()=>{
        st.photoOpera=true
        persist()
        sound.discover()
        harbourFx.pop(V(26.2,5.6,4.4),24,6)
        story.celebrate('珍藏拍立得已收入手账！','白色贝壳下的璀璨悉尼港，记录进《布布回家手账》啦！','📷')
      })
    }
    // Repair & Align Hornby Lighthouse Top!
    if(near(-22.0,-15.0,5.0)&&p.y>=13.8){
      if(!st.lighthouseLit){
        return offer('安装棱镜与暖光灯芯点亮灯塔！',()=>{
          if(!st.hasLens||!st.hasWick){
            say('还差灯塔零件（低潮沙洲大贝壳的棱镜 + 悉尼歌剧院的暖光灯芯）！',3.6)
            return
          }
          st.lighthouseLit=true
          persist()
          sound.lighthouseBeam()
          openBeamModal()
        })
      }
      if(!st.lighthouseAligned){
        return offer('转动霍恩比灯塔光束方向',openBeamModal)
      }
    }
    // Chat with Captain Penguin 企企
    if(near(4.4,17.2,3.4)){
      return offer('和企鹅船长 企企 说话',()=>{
        const g=currentGuidance()
        story.sayDialogue([
          {who:'bro',name:'企鹅船长 企企',place:'达令港码头',text:'嘎嘎！这艘「红丝带号」最稳啦。只要把潮汐调对、灯塔点亮、海雾吹散，咱们就能直冲海港大桥驶向太平洋！'},
          {who:'bro',name:'企鹅船长 企企',place:'达令港码头',text:'航海提示：'+g.nudge}
        ])
      })
    }
  }else{
    // ===== BEIJING BATHROOM INTERACTIONS =====
    // 1) Bathtub Tide Resonance Faucets (North/East rim of tub)
    if(near(-6.2,-7.6,4.8)||near(-1.4,-2.5,3.2)){
      const next=(st.tideLevel+1)%(st.highUnlocked?3:2)
      const label=st.highUnlocked
        ? ('切换潮汐水位 → '+tideNames[next])
        : ('切换潮汐水位 → '+tideNames[next]+'（高潮需吸水压黄铜总阀）')
      return offer(label,()=>{
        const prev=st.tideLevel
        st.tideLevel=next
        persist()
        sound.tideShift(next>prev)
        bath.updateTideSign(st.tideLevel,st.highUnlocked)
        bathFx.pop(V(-6.2,3.5,-7.2),18,5)
        story.celebrate('悉尼港潮汐已切换：'+tideNames[st.tideLevel],[
          '海水大退潮，悉尼海床沙洲露出来啦！',
          '海水涨到中潮，布布的帆船浮起来啦！',
          '大涨潮！布布可以开船直达霍恩比灯塔悬崖码头！'
        ][st.tideLevel],'🌊')
        updateHud()
      })
    }
    // 2) Pink Hairdryer (Dry off OR blast Warm Pacific Trade Wind!)
    if(near(9.2,-3.5,3.6)){
      const label=st.lighthouseAligned
        ? '开启粉红吹风机 · 吹散悉尼港海雾！'
        : '打开粉红吹风机把自己吹干蓬松'
      return offer(label,()=>{
        sound.dryer()
        hs.wetness=0
        st.dryerBlowing=true
        setTimeout(()=>{st.dryerBlowing=false},2800)
        bathFx.pop(V(8.6,2.2,-3.5),22,6)
        if(st.lighthouseAligned){
          st.tradeWindTimer=24.0
          story.celebrate('暖暖的太平洋顺风送达悉尼！','海港大桥前的浓雾被吹散 24 秒！快按 Tab 回悉尼全速开船！','💨')
        }else{
          say('呼呼呼——毛发吹得蓬松又轻盈！现在可以轻松跳上高高的毛巾架啦！',3.0)
        }
        updateHud()
      })
    }
    // 3) Steamy Mirror Wipe E fallback
    if(!st.mirrorWiped&&near(3.8,-9.2,4.4)){
      return offer('用白帽绳擦净雾气大镜子',fireLasso)
    }
    // 4) Collect High Tub Niche Polaroid
    if(!st.photoBath&&near(-11.6,-4.5,3.0)&&p.y>=4.2){
      return offer('拾起珍藏拍立得（小黄鸭领航照）',()=>{
        st.photoBath=true
        persist()
        sound.discover()
        bathFx.pop(V(-11.6,5.8,-4.5),24,6)
        story.celebrate('浴缸壁龛里的珍藏拍立得！','已收入《布布回家手账》，等布布回家一起看！','📷')
      })
    }
    // 5) Helpful climb-out fallback whenever Mengmeng is inside the bathtub!
    if(abs(p.x-bath.tubCenter.x)<4.1&&abs(p.z-bath.tubCenter.z)<4.8&&p.y<3.1){
      return offer('爬出浴缸',()=>{
        p.set(2.0,.25,bath.tubCenter.z);hs.vel.set(0,3.2,0);sound.splash()
      })
    }
  }
}

// ===== Pacific Bridge Finale! =====
function triggerHarbourEnding(){
  if(phase==='ending')return
  st.completed=true
  persist()
  phase='ending'
  endingTime=0
  endingShotTaken=false
  activeHero='bubu'
  heroes.bubu.inBoat=true
  heroes.bubu.boatX=0
  heroes.bubu.boatZ=-33.0
  heroes.bubu.boatRot=PI
  $('hud').hidden=true
  $('reticle').hidden=true
  sound.finaleChord()
  sound.foghorn()
  harbourFx.pop(V(0,5.5,-32.5),36,9)

  story.sayDialogue([
    {who:'bubu',place:'红丝带号船头 · 悉尼港大桥下',text:'穿过悉尼港大桥啦！！霍恩比灯塔的光一直在背后照着我们，海风暖暖的！'},
    {who:'meng',place:'北京 · 浴室镜子里的倒影',text:'布布！我们乘着潮汐和顺风送你出海啦！前面就是漫天星辰的太平洋，下一站我们在《世界旅行绘本》里汇合！'},
    {who:'bubu',place:'太平洋航线',text:'嗯！红丝带迎着风飘起来了——下一站，跨越赤道，离北京的家又近了一大步！'}
  ],()=>{
    showEndingCard()
  })
}

function showEndingCard(){
  const body=
    '在悉尼灯塔光束与北京浴室暖风的双向护航下，「红丝带号」顺利穿过雄伟的悉尼港大桥，驶向广阔的北太平洋！\n\n'+
    '🎀 红丝带纽扣收集：'+st.buttons.length+' / 6\n'+
    '📷 珍藏拍立得回忆：'+((st.photoOpera?1:0)+(st.photoBath?1:0))+' / 2\n'+
    '🗺️ 航线进度：第 2 / 6 站完成（悉尼夜车 ✓ → 灯塔海路 ✓ → 下一站：2D/3D 世界地图绘本）'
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
  addB(isStoryStarted('book')?'前往第三章 · 世界地图绘本 📖':'✨ 踏入未知的第 03 章 →',()=>location.href='./storybook.html',true)
  addB('继续自由开船探索',()=>{
    phase='play';$('hud').hidden=false
    heroes.bubu.boatZ=-16.0
    updateHud()
  })
  addB('打开 📖 布布回家手账',()=>{
    phase='play';$('hud').hidden=false;updateHud();$('journalBtn').click()
  })
  addB('回萌萌的家',()=>location.href='./index.html')
  $('endModal').showModal()
}

// ===== Input Controls =====
function handleKey(code){
  sound.unlock()
  if(story.isTalking()){
    if(code==='Space'||code==='Enter'||code==='KeyE')story.advanceDialogue()
    return
  }
  if(phase!=='play'||pausedByUI)return
  if(code==='Tab'){switchHero();return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireLasso();return}
  if(code==='KeyQ'){pingObjective();return}
  if(code==='KeyH'){
    const isBubu=activeHero==='bubu'
    const hs=heroes[activeHero]
    ;(isBubu?harbourFx:bathFx).pop(hs.pos.clone().add(V(0,1.5,0)),16,4.6)
    sound.blip(isBubu?380:520)
    say(isBubu?'布布在海风里高举双爪：红丝带号，向着北京全速前进！⛵♥':'萌萌拍了拍泡泡开心地挥手：浴室海潮和顺风都交给我！🫧✨',2.5)
    return
  }
  if(code==='ShiftLeft'||code==='ShiftRight'){triggerShift();return}
  if(code==='Space'){
    if(activeHero==='bubu'&&heroes.bubu.inBoat){sound.foghorn();return}
    heroes[activeHero].jumpBuf=.14
  }
  if(code==='KeyJ')$('journalBtn').click()
}
onkeydown=e=>{
  if(e.code==='Tab'&&phase==='play'&&!pausedByUI)e.preventDefault()
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&!$('beamModal').open)e.preventDefault()
  keys.add(e.code)
  if(!e.repeat)handleKey(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();stickX=stickY=0}
canvas.oncontextmenu=e=>{e.preventDefault();fireLasso()}

function bindDrag(el,onMove,onEnd){
  el.onpointerdown=e=>{
    if(e.button===2)return
    el.setPointerCapture(e.pointerId)
    let lx=e.clientX,ly=e.clientY
    el.onpointermove=a=>{
      if(a.pointerId!==e.pointerId)return
      onMove(a.clientX-lx,a.clientY-ly,a);lx=a.clientX;ly=a.clientY
    }
    el.onlostpointercapture=()=>{el.onpointermove=null;onEnd?.()}
  }
}
bindDrag(canvas,(dx,dy)=>{
  if(phase!=='play'||pausedByUI)return
  const hs=heroes[activeHero]
  hs.yaw-=dx*.0075
  hs.pitch=clamp(hs.pitch+dy*.005,-.04,1.15)
})
bindDrag($('pad'),(_,__,e)=>{
  const r=$('pad').getBoundingClientRect()
  const cx=e.clientX-r.left-r.width/2,cy=e.clientY-r.top-r.height/2
  const len=max(38,hypot(cx,cy))
  stickX=cx/len;stickY=cy/len
  $('pad').firstChild.style.transform=`translate(${36*stickX}px,${36*stickY}px)`
},()=>{stickX=stickY=0;$('pad').firstChild.style.transform=''})

$('jumpBtn').onpointerdown=e=>{e.preventDefault();handleKey('Space')}
$('shiftBtn').onpointerdown=e=>{e.preventDefault();handleKey('ShiftLeft')}
$('fBtn').onpointerdown=e=>{e.preventDefault();handleKey('KeyF')}
$('use').onpointerdown=e=>{e.preventDefault();handleKey('KeyE')}

// ===== Physics Step =====
function stepHero(dt){
  if(updateGrapple(dt))return
  const isBubu=activeHero==='bubu'
  const hs=heroes[activeHero]

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')

  // ===== BOAT SAILING PHYSICS IN SYDNEY HARBOUR =====
  if(isBubu&&hs.inBoat){
    const throttle=-inZ
    const steer=-inX
    hs.boatRot+=steer*1.75*dt
    const targetSpd=throttle>0?11.2:throttle<0?-5.5:0
    hs.boatSpeed=damp(hs.boatSpeed,targetSpd,3.2,dt)
    const nx=clamp(hs.boatX+sin(hs.boatRot)*hs.boatSpeed*dt,-28,26)
    const nz=clamp(hs.boatZ+cos(hs.boatRot)*hs.boatSpeed*dt,-35,15.5)

    // Soft island / pier collision for boat hull
    const blockedPier=nz>13.8&&abs(nx)<11.8
    const blockedOpera=nx>12.5&&nz>-11.5&&nz<7.5
    const blockedLH=nx<-12.8&&nz<-6.5&&nz>-24.5
    const blockedFog=st.lighthouseAligned&&!st.completed&&st.tradeWindTimer<=0&&nz<-14.5
    if(blockedFog&&time>noticeUntil-1){
      say('海雾太浓看不清航道！按 Tab 去北京打开【粉红吹风机】吹散海雾吧！',3.2)
    }
    if(!blockedPier&&!blockedOpera&&!blockedLH&&!blockedFog){
      hs.boatX=nx;hs.boatZ=nz
    }else{
      hs.boatSpeed*=-.3
    }

    harbour.boat.position.x=hs.boatX
    harbour.boat.position.z=hs.boatZ
    harbour.boat.rotation.y=hs.boatRot
    // Stand Bubu cleanly at the stern helm behind the forward mast (-1.45 along boat forward axis)!
    const helmX=hs.boatX-sin(hs.boatRot)*1.45
    const helmZ=hs.boatZ-cos(hs.boatRot)*1.45
    hs.pos.set(helmX,harbour.boat.position.y+.95,helmZ)
    hs.rotY=hs.boatRot
    bubu.root.position.copy(hs.pos)
    bubu.root.rotation.y=hs.boatRot
    bubu.animate(time,dt,false,false,false,'cheer',{wind:abs(hs.boatSpeed)/11+.35})
    bubuShade.visible=false

    // Check passing the 3 glowing Channel Buoy Gates during Finale!
    if(st.lighthouseAligned&&!st.completed&&st.tradeWindTimer>0){
      for(const g of harbour.buoyGates){
        if(!g.passed&&hypot(hs.boatX-g.x,hs.boatZ-g.z)<4.8){
          g.passed=true
          st.gatesPassed=harbour.buoyGates.filter(k=>k.passed).length
          persist()
          sound.buoyGate(g.id)
          harbourFx.pop(V(g.x,harbour.waterY+2.0,g.z),22,6.5)
          story.celebrate('穿过航标门 '+st.gatesPassed+'/3！',st.gatesPassed===3?'直冲海港大桥拱门！':'继续向海港大桥全速前进！','⛵')
        }
      }
      if(st.gatesPassed>=3&&hs.boatZ<-29.0&&abs(hs.boatX)<6.5){
        triggerHarbourEnding()
        return
      }
    }
    checkInteractions()
    return
  }

  // ===== ON-FOOT PHYSICS (SYDNEY HARBOUR & BEIJING BATHROOM) =====
  if(isBubu)bubuShade.visible=true
  const worldObj=isBubu?harbour:bath
  const p=hs.pos
  const ballOn=!isBubu&&hs.ballMode
  const wet=!isBubu&&hs.wetness>=35

  const len=hypot(inX,inZ)
  const moving=len>.12
  const speed=isBubu?6.1:(wet?4.55:ballOn?6.9:5.9)
  let tvx=0,tvz=0
  if(moving){
    const ang=hs.yaw+Math.atan2(inX,inZ)
    hs.rotY=ang
    tvx=sin(ang)*speed*min(1,len)
    tvz=cos(ang)*speed*min(1,len)
  }
  hs.vel.x=damp(hs.vel.x,tvx,hs.ground?12:5,dt)
  hs.vel.z=damp(hs.vel.z,tvz,hs.ground?12:5,dt)

  hs.jumpBuf=max(0,hs.jumpBuf-dt)
  hs.coyote=hs.ground?.14:max(0,hs.coyote-dt)
  if(hs.jumpBuf>0&&hs.coyote>0){
    hs.vel.y=isBubu?11.4:(wet?9.3:ballOn?12.2:11.6)
    hs.ground=false;hs.coyote=0;hs.jumpBuf=0
    sound.jump(isBubu||wet)
  }
  hs.vel.y=max(-25,hs.vel.y-(wet?27.5:24.2)*dt)

  const radius=isBubu?.54:(ballOn?.44:.42)
  const height=isBubu?2.05:(ballOn?.84:1.82)
  const hits=b=>
    p.x+radius>b.min.x&&p.x-radius<b.max.x&&
    p.z+radius>b.min.z&&p.z-radius<b.max.z&&
    p.y<b.max.y-.04&&p.y+height>b.min.y+.04

  const limX=isBubu?31:12.4
  const limZMin=isBubu?-26:-11.4
  const limZMax=isBubu?25:11.4

  const ox=p.x
  p.x=clamp(p.x+hs.vel.x*dt,-limX,limX)
  if(worldObj.solids.some(hits)){p.x=ox;hs.vel.x=0}

  const oz=p.z
  p.z=clamp(p.z+hs.vel.z*dt,limZMin,limZMax)
  if(worldObj.solids.some(hits)){p.z=oz;hs.vel.z=0}

  let floorY=0
  for(const b of worldObj.solids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.42&&b.max.y>floorY)floorY=b.max.y
    }
  }
  // Beijing Bathtub gentle water buoyancy + Giant Floating Yellow Rubber Duck stepping platform!
  if(!isBubu){
    const inTubBounds=abs(p.x-bath.tubCenter.x)<4.0&&abs(p.z-bath.tubCenter.z)<4.75
    if(inTubBounds&&p.y<3.2){
      floorY=max(floorY,max(0,bath.tubY-.45))
    }
    const dp=bath.duck.position
    if(hypot(p.x-dp.x,p.z-dp.z)<1.65&&p.y>=dp.y+.72){
      floorY=max(floorY,dp.y+1.12)
    }
  }

  p.y+=hs.vel.y*dt
  if(p.y<=floorY){p.y=floorY;hs.vel.y=0;hs.ground=true}
  else hs.ground=false

  // Sydney deep-water splash rescue (never frustrating!)
  if(isBubu&&p.y<harbour.waterY-.38){
    sound.splash()
    if(p.x>11)p.set(14.8,3.0,0.0)
    else if(p.x<-11)p.set(-14.5,4.9,-12.5)
    else p.set(0,2.8,19.2)
    hs.vel.set(0,0,0)
    say('咕嘟！水太深啦，先回岸上，等退潮或坐「红丝带号」帆船吧~',2.4)
  }

  // Beijing Bathroom Wet/Dry Physics + Heavy Brass Pressure Plate + Soap Slide!
  if(!isBubu){
    const inPuddle=hypot(p.x-1.4,p.z-1.2)<1.95&&p.y<.3
    const inTub=abs(p.x-bath.tubCenter.x)<4.1&&abs(p.z-bath.tubCenter.z)<4.8&&p.y<bath.tubY+.4
    if((inPuddle||inTub)&&hs.wetness<100){
      if(hs.wetness<35)sound.splash()
      hs.wetness=100
      updateHud()
    }
    // Standing in front of Pink Hairdryer dries Mengmeng!
    const inDryer=p.x>6.8&&p.x<11.0&&abs(p.z+3.5)<2.0&&p.y<3.2
    if(inDryer&&hs.wetness>0){
      hs.wetness=max(0,hs.wetness-dt*90)
      st.dryerBlowing=true
      if(hs.wetness===0){sound.shake();updateHud()}
    }else if(!inDryer&&st.tradeWindTimer<=0){
      st.dryerBlowing=false
    }
    // Heavy Brass Main Valve Pressure Plate!
    if(!st.highUnlocked&&hypot(p.x-5.2,p.z-1.2)<1.45&&p.y<.6){
      if(hs.wetness>=35){
        st.highUnlocked=true
        persist()
        sound.valvePress()
        bath.updateTideSign(st.tideLevel,true)
        bathFx.pop(V(5.2,.6,1.2),26,6.5)
        story.celebrate('黄铜重压总阀压到底啦！','吸满水的萌萌解锁了浴缸【高潮】水压！','💧')
        updateHud()
      }else if(time>noticeUntil-1){
        say('萌萌太轻啦压不动总阀！先踩进旁边的蓝色水洼让毛绒吸水变重吧~',2.8)
      }
    }
    // Cute Soap Slide Easter Egg
    if(hypot(p.x-1.8,p.z-4.8)<.85&&p.y<.35&&moving){
      hs.vel.x*=1.55;hs.vel.z*=1.55
      if(time>noticeUntil-1){sound.quack();say('呜哇——踩到粉红香皂滑出去啦！',1.6)}
    }
    // Duck quack when jumping on giant rubber duck
    if(hypot(p.x-bath.duck.position.x,p.z-bath.duck.position.z)<1.5&&p.y>bath.duck.position.y+1.1&&hs.ground&&time>noticeUntil-1.5){
      sound.quack()
    }
  }

  // Collect Red-Ribbon Buttons!
  for(const bt of worldObj.buttons){
    if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<1.65){
      bt.collected=true
      if(!st.buttons.includes(bt.id))st.buttons.push(bt.id)
      persist()
      sound.discover()
      ;(isBubu?harbourFx:bathFx).pop(V(bt.x,bt.y,bt.z),22,6)
      story.celebrate('找到红丝带纽扣！('+st.buttons.length+'/6)',bt.label,'🎀')
      updateHud()
    }
  }

  // Update visual models
  const spd=hypot(hs.vel.x,hs.vel.z)
  if(isBubu){
    hs.stompTimer=max(0,hs.stompTimer-dt)
    bubu.root.position.copy(p)
    bubu.root.rotation.y=hs.rotY
    bubu.animate(time,dt,spd>.25,!hs.ground,false,hs.stompTimer>0?'stomp':'',{speed:spd,wind:.35})
    bubuShade.position.set(p.x,floorY+.035,p.z)
  }else{
    meng.root.visible=!ballOn
    mengBall.visible=ballOn
    if(ballOn){
      mengBall.position.set(p.x,p.y+.5,p.z)
      mengBall.rotation.y=hs.rotY
      mengBall.rotation.x+=spd*dt*2.2
    }else{
      meng.root.position.copy(p)
      meng.root.rotation.y=hs.rotY
      meng.animate(time,dt,spd>.25,!hs.ground,false,'',{speed:spd})
    }
    mengShade.position.set(p.x,floorY+.035,p.z)
    // Wet dripping droplets around Mengmeng!
    drips.forEach((d,i)=>{
      d.mesh.visible=wet&&!ballOn
      if(d.mesh.visible){
        const cyc=(time*2.2+d.ph)%1
        d.mesh.position.set(p.x+cos(i*2.1)*.45,p.y+1.25-cyc*1.2,p.z+sin(i*2.1)*.45)
      }
    })
  }
  checkInteractions()
}

// ===== Dynamic Camera =====
function updateCamera(dt){
  if(phase==='title'){
    // Majestic panoramic sweep of sculpted 3D Sydney Harbour, Opera House, Bridge, & Lighthouse!
    camera.position.set(sin(time*.22)*11,11.5,28.5)
    camera.lookAt(0,5.2,-12)
    bubu.root.position.set(0,2.65,19.8)
    bubu.root.rotation.y=PI
    bubu.animate(time,dt,false,false,false,'wave',{wind:.45})
    return
  }
  if(phase==='ending'){
    endingTime+=dt
    const ang=.35+sin(endingTime*.3)*.35
    const desired=V(sin(ang)*14,9.5,-22+cos(ang)*11)
    camera.position.lerp(desired,1-Math.exp(-3*dt))
    camera.lookAt(0,5.2,-33)
    harbour.boat.position.set(0,harbour.waterY+.2,-33-endingTime*1.4)
    harbour.boat.rotation.y=PI
    bubu.root.position.set(0,harbour.boat.position.y+.96,harbour.boat.position.z+1.45)
    bubu.root.rotation.y=PI
    bubu.animate(time,dt,false,false,false,'cheer',{wind:1.0})
    if(endingTime>1.6&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(harbour.scene,camera)
      rememberMoment('harbour-bridge','红丝带号驶过悉尼港大桥',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  const isBubu=activeHero==='bubu'
  const hs=heroes[activeHero]
  const p=hs.pos
  const sailing=isBubu&&hs.inBoat
  const underVanity=!isBubu&&p.z<-8.6&&p.y<1.2

  // If Lighthouse Beam Modal is open, frame the glowing Lighthouse sweeping across the Bridge!
  if($('beamModal').open){
    camera.position.lerp(V(-12,21,-4),1-Math.exp(-5*dt))
    camera.lookAt(-6,12,-24)
    return
  }

  const dist=sailing?12.5:underVanity?3.6:isBubu?7.8:6.4
  const effPitch=sailing?.34:underVanity?clamp(hs.pitch,-.02,.22):hs.pitch
  const focus=p.clone().add(V(0,sailing?1.8:underVanity?.65:isBubu?1.35:1.2,0))
  const camYaw=sailing?(hs.boatRot+PI):hs.yaw
  const dir=V(sin(camYaw)*cos(effPitch),sin(effPitch),cos(camYaw)*cos(effPitch)).normalize()

  let safeDist=dist
  if(!isBubu){
    const ray=new T.Ray(focus,dir)
    for(const b of bath.solids){
      if(b.tag==='vanity'&&underVanity)continue
      const hit=ray.intersectBox(b,V())
      if(hit)safeDist=min(safeDist,max(.9,hit.distanceTo(focus)-.28))
    }
  }
  const desired=focus.clone().addScaledVector(dir,safeDist)
  if(!isBubu){
    desired.x=clamp(desired.x,-12.2,12.2)
    desired.z=clamp(desired.z,-11.2,11.2)
    desired.y=clamp(desired.y,.55,10.5)
  }else{
    desired.y=max(harbour.waterY+1.1,desired.y)
  }

  hs.camPos.lerp(desired,1-Math.exp(-(sailing?5:10)*dt))
  hs.camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(hs.camPos)
  camera.lookAt(hs.camLook)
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

// ===== Main Loop =====
let prev=performance.now()
function frame(now){
  const dt=min(.05,(now-prev)/1000)
  prev=now
  time+=dt
  if(phase==='play'){bgm.start();bgm.setMood(activeHero==='bubu'?'ocean':'bath')}
  harbourGuide.update(dt)
  bathGuide.update(dt)
  harbourJuice.step([bubu.root],dt)
  bathJuice.step([meng.root],dt)
  if(time>noticeUntil)$('line').hidden=true
  if(st.tradeWindTimer>0){
    st.tradeWindTimer=max(0,st.tradeWindTimer-dt)
    if(st.tradeWindTimer===0)updateHud()
  }

  harbour.update(time,dt,st)
  bath.update(time,dt,st)
  harbourFx.update(dt)
  bathFx.update(dt)

  if(phase==='play'&&!pausedByUI){
    stepHero(dt)
    updateHud()
  }
  updateCamera(dt)
  updateReticle()

  const activeScene=(phase==='title'||phase==='ending'||activeHero==='bubu')?harbour.scene:bath.scene
  renderer.render(activeScene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
