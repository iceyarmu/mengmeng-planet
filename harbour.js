import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {buildBubu} from './bubu-actor.js'
import {travelActor} from './travel-actors.js'
import {buildSydneyHarbourWorld,buildBeijingBathWorld} from './harbour-world.js'
import {createHarbourSound} from './harbour-sound.js'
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

// ===== Renderer & Long-Vista Camera (far = 1150 for 1000m Sydney Harbour!) =====
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const canvas=renderer.domElement
document.body.prepend(canvas)

const BASE_FOV=56
const camera=new T.PerspectiveCamera(BASE_FOV,1,.1,1150)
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

// ===== Build Sculpted 3D Worlds (340m Sydney Harbour Voyage + Beijing Bath Hub) =====
const harbour=buildSydneyHarbourWorld()
const bath=buildBeijingBathWorld()
upgradeScene(renderer,harbour.scene,{exposure:.95,envIntensity:.14})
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
  const list=Array.from({length:36},(_,i)=>{
    const m=box(parent,[0xffe478,0xff6e8a,0x7af4ff,0xffffff][i%4],0,0,0,.16,.16,.16,.03)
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
const gateTotal=harbour.buoyGates.length
let st={
  tideLevel:0,
  highUnlocked:false,
  mirrorWiped:false,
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
  dryerBlowing:false,
  tradeWindTimer:0
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(st,raw,{dryerBlowing:false,tradeWindTimer:0})
}catch{}
if(st.completed)st.gatesPassed=gateTotal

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
    pos:V(0,2.65,30.0),vel:V(),yaw:0,pitch:.22,rotY:PI,
    ground:true,coyote:0,jumpBuf:0,stompTimer:0,inBoat:false,
    boatX:-2.0,boatZ:20.5,boatRot:PI,boatSpeed:0,
    camPos:V(0,7.2,39),camLook:V(0,4.0,28)
  },
  meng:{
    pos:V(2.6,0,5.8),vel:V(),yaw:0,pitch:.28,rotY:PI,
    ground:true,coyote:0,jumpBuf:0,ballMode:false,wetness:0,
    camPos:V(2.6,3.6,11.6),camLook:V(2.6,1.2,5.8)
  }
}
bubu.root.position.copy(heroes.bubu.pos)
bubu.root.rotation.y=PI
if(st.tideLevel>=2&&st.hasRudder){
  heroes.bubu.inBoat=true
  heroes.bubu.boatX=-22.0;heroes.bubu.boatZ=-148.0;heroes.bubu.boatRot=PI
  harbour.boat.position.set(-22.0,4.55,-148.0)
  heroes.bubu.pos.set(-22.0,5.5,-146.5)
  bubu.root.position.copy(heroes.bubu.pos)
}
meng.root.position.copy(heroes.meng.pos)
meng.root.rotation.y=PI

let activeHero='bubu'
let phase='title' // 'title' | 'play' | 'ending'
let time=0,endingTime=0,noticeUntil=0
let grapple=null,actionFn=null
let stickX=0,stickY=0,endingShotTaken=false
let seaArchTipSeen=false
const keys=new Set()

function say(msg,dur=3.0){
  $('line').textContent=msg
  $('line').hidden=false
  noticeUntil=time+dur
}

function snapActiveCamera(){
  const isBubu=activeHero==='bubu'
  const hs=heroes[activeHero]
  const sailing=isBubu&&hs.inBoat
  const dist=sailing?15.0:isBubu?8.8:6.4
  const effPitch=sailing?.30:hs.pitch
  const focus=hs.pos.clone().add(V(0,sailing?2.0:isBubu?1.45:1.2,0))
  const camYaw=sailing?(hs.boatRot+PI):hs.yaw
  const dir=V(sin(camYaw)*cos(effPitch),sin(effPitch),cos(camYaw)*cos(effPitch)).normalize()
  hs.camPos.copy(focus).addScaledVector(dir,dist)
  if(isBubu)hs.camPos.y=max(harbour.waterY+1.4,hs.camPos.y)
  hs.camLook.copy(focus)
  camera.position.copy(hs.camPos)
  camera.lookAt(hs.camLook)
}

// ===== Guidance & Progressive 2-Stage Hints =====
function currentGuidance(){
  if(st.completed){
    return {
      stage:'已驶过悉尼港大桥（自由大航海中）',
      goal:'自由驾船纵横 340 米悉尼港夜海，收集全部 6 枚红丝带纽扣与 2 张拍立得！',
      nudge:'悉尼港与北京浴室各藏 3 枚红丝带纽扣；试试低潮暗礁、巨型歌剧院贝壳阶梯、灯塔海崖孤峰、高潮浴缸鸭子壁龛和洗手台柜底！',
      full:'悉尼：低潮暗礁沉锚旁、歌剧院贝壳阶梯、灯塔悬崖观景孤峰（红丝带荡过去）。北京：吹干变轻跳高毛巾架、高潮踩大黄鸭跳上左侧壁龛、缩毛绒球钻洗手台柜底。'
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
      stage:'第二幕 · 中潮扬帆 · 驶向巨型悉尼歌剧院',
      goal:'切到北京把浴缸调至【中潮】浮起帆船，顺着发光浮标航道开往东北方的巨型悉尼歌剧院取「暖光灯芯」！',
      nudge:'按 Tab 去北京浴室，在浴缸北边黄铜水龙头按 E 切到【中潮】，再回悉尼上船沿着东侧发光航标驶向白色的悉尼歌剧院半岛。',
      full:'在北京浴缸北沿按 E 调到【中潮】→ 切回悉尼走近「红丝带号」按 E 上船 → WASD 驶向东北方巨型悉尼歌剧院码头按 E 登岸 → 爬上阶梯拿到暖光灯芯！'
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
      stage:'第四幕 · 穿海蚀拱门 · 高潮登霍恩比巨塔',
      goal:'保持【高潮】驾船穿过海上拱门停靠西北悬崖码头，攀登红白巨塔装上零件并校准 165m 光束至 240°！',
      nudge:'确认水位在【高潮】后，顺着浮标穿过中央海蚀拱门驶向西北角红白灯塔巨崖木码头按 E 登岸，沿螺旋木梯爬上 20 米塔顶！',
      full:'水位设为高潮 → 驾船驶向西北灯塔木码头按 E 上岸 → 绕着红白灯塔爬 20 级螺旋木梯到顶层阳台 → 按 E 装好部件，将灯塔光束转到 240°（正照宏伟海港大桥中央）并点击锁定！'
    }
  }
  return {
    stage:'终幕 · 顺风破雾，全速冲出悉尼港大桥！',
    goal:'去北京开启粉红吹风机送来 36 秒太平洋顺风，立刻回悉尼全速穿过 5 道发光浮标冲出百米海港大桥！',
    nudge:'海峡前聚着厚海雾！按 Tab 去北京按 E 打开墙上的【粉红吹风机】送去太平洋强顺风，再回悉尼全速冲刺！',
    full:'切到北京浴室在右侧粉红吹风机前按 E 启动跨海暖风（36 秒吹散浓雾并加速帆船）→ 立刻按 Tab 回悉尼上船，全速穿过 5 道发光浮标门直冲宏伟悉尼港大桥中央拱门！'
  }
}

const tideNames=['🌊 低潮','🌊 中潮','🌊 高潮']
function updateHud(){
  const isBubu=activeHero==='bubu'
  const g=currentGuidance()
  $('hemiLabel').textContent=isBubu?'🇦🇺 悉尼港 · 340m 灯塔大航海':'🇨🇳 北京 · 潮汐共振浴室'
  $('placeName').textContent=isBubu?detectHarbourZone():detectBathZone()
  $('goalText').textContent=g.goal
  $('switchLabel').textContent=isBubu?'切换至 🐻 北京浴室':'切换至 🧸 悉尼港'
  $('btnCount').textContent='🎀 '+st.buttons.length+'/6'
  if(isBubu){
    $('statusPill').textContent=st.tradeWindTimer>0?('💨 强顺风 '+Math.ceil(st.tradeWindTimer)+'s'):tideNames[st.tideLevel]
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
  if(hs.inBoat){
    if(hs.boatZ<-180)return '全速冲刺 · 悉尼港大桥海峡'
    if(hs.boatZ<-115)return '掌舵航行 · 霍恩比巨崖海域'
    if(hs.boatZ<-25)return '掌舵航行 · 歌剧院月光海湾'
    return '掌舵中 · 帆船「红丝带号」'
  }
  if(p.x<-30&&p.z<-110)return p.y>18?'霍恩比灯塔 20m 顶层阳台':p.x<-65?'海崖观景孤峰':'霍恩比灯塔巨崖'
  if(p.x>30&&p.z<-35)return '巨型悉尼歌剧院半岛'
  if(p.z<21&&p.y<2.0)return '低潮暗礁沙洲'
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
  if(activeHero==='bubu')harbour.shadowFollower.update(heroes.bubu.pos,.016,true)
  snapActiveCamera()
  story.flashSwitch(
    '🌊 跨越太平洋 · 潮汐与海风共振',
    activeHero==='bubu'?'🇦🇺 悉尼港广袤夜海（布布）':'🇨🇳 北京暖光浴室（萌萌）'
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
  revealSubtitle:'340 米广袤星海 · 跨越太平洋的第一帆',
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
  harbour.shadowFollower.update(heroes.bubu.pos,.016,true)
  snapActiveCamera()
  updateHud()
  if(!st.cranePulled&&!st.hasLens&&st.tideLevel===0){
    story.sayDialogue([
      {who:'bubu',place:'悉尼 · 达令港码头',text:'哇……好辽阔的悉尼港！！远处东边是发光的巨型悉尼歌剧院，西北悬崖上矗立着霍恩比灯塔，天边还有一座横跨大海的宏伟海港大桥！'},
      {who:'bro',name:'企鹅船长 企企',place:'码头边',text:'嘎嘎！想去北方的太平洋，就驾着我的「红丝带号」帆船穿越整片海湾吧！不过大退潮把船搁浅了，船舵也掉在西边吊车下，灯塔也熄了灯。'},
      {who:'meng',place:'北京 · 浴室连线',text:'布布！我把家里浴缸一放水，竟然感应到了悉尼港的潮汐！按 Tab 随时切回北京让我帮你调低潮、中潮和高潮！'}
    ])
  }else{
    say('欢迎回到 340 米悉尼港大航海！按 Tab 随时切换两位主角。',3.2)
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
    $('beamHint').textContent='✨ 165 米璀璨金光正正照穿了百米悉尼港大桥中央航道！快点击「锁定光束方向」！'
  }else if(st.mirrorWiped){
    $('beamHint').textContent='北京浴室镜子里的星图写着【240° ↗】，旋转光束照向远方的海港大桥中央！'
  }else{
    $('beamHint').textContent='转动滑块观察 165 米灯塔光束的朝向——也可以去北京浴室擦净大镜子查看精确角度！'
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
    harbourFx.pop(V(-58,22,-152),32,9)
    story.watchReveal(V(-34,34,-128),V(0,18,-240),2.1)
    story.celebrate('霍恩比灯塔全功率点亮！','百米海峡 5 道发光航标门已亮起，快去北京吹散浓雾！','🗼')
    story.sayDialogue([
      {who:'bubu',place:'霍恩比灯塔 20m 顶层',text:'好震撼呀！！165 米金色光柱一下子刺破夜空照到了宏伟的悉尼港大桥正下方，五道航标门全亮起来了！'},
      {who:'meng',place:'北京 · 暖光浴室',text:'不过海峡前面还有厚厚的海雾挡路！按 Tab 切回北京，让我打开壁挂粉红吹风机，给你送去一阵超强的太平洋顺风！'}
    ],updateHud)
  }else{
    sound.foghorn()
    say('光束好像还偏了一点，没有正对海港大桥中央（或去北京擦净雾镜看精确度数）！',3.0)
  }
}
$('beamClose').onclick=()=>{beamModal.close();pausedByUI=false}
beamModal.addEventListener('cancel',()=>{pausedByUI=false})

// ===== Travel Journal Button & Multi-Zone Maritime Checkpoints =====
$('journalBtn').onclick=()=>{
  const g=currentGuidance()
  const warpSydney=(x,y,z,bx,bz)=>{
    activeHero='bubu';heroes.bubu.inBoat=false
    heroes.bubu.pos.set(x,y,z);heroes.bubu.vel.set(0,0,0)
    if(bx!==undefined){
      heroes.bubu.boatX=bx;heroes.bubu.boatZ=bz;heroes.bubu.boatRot=PI
      harbour.boat.position.x=bx;harbour.boat.position.z=bz;harbour.boat.rotation.y=PI
    }
    harbour.shadowFollower.update(heroes.bubu.pos,.016,true)
    snapActiveCamera()
    updateHud()
  }
  const cps=[
    {label:'🇦🇺 第一区 · 达令港木码头',go:()=>warpSydney(0,2.7,30.0,-2.0,20.5)},
    {label:'🇨🇳 北京暖光浴室',go:()=>{
      activeHero='meng';heroes.meng.ballMode=false
      heroes.meng.pos.set(2.6,0,5.8);heroes.meng.vel.set(0,0,0)
      snapActiveCamera();updateHud()
    }}
  ]
  if(st.hasRudder){
    cps.push({label:'🇦🇺 第二区 · 巨型悉尼歌剧院码头',go:()=>warpSydney(40.5,3.0,-62.0,34.5,-62.0)})
  }
  if(st.highUnlocked){
    cps.push({label:'🇦🇺 第三区 · 霍恩比灯塔悬崖码头',go:()=>warpSydney(-44.0,4.9,-147.0,-36.0,-147.0)})
  }
  if(st.lighthouseAligned){
    cps.push({label:'🇦🇺 第四区 · 驾船直赴大桥航道口',go:()=>{
      activeHero='bubu';heroes.bubu.inBoat=true
      heroes.bubu.boatX=-22.0;heroes.bubu.boatZ=-156.0;heroes.bubu.boatRot=PI;heroes.bubu.boatSpeed=0
      harbour.boat.position.set(-22.0,harbour.waterY+.16,-156.0)
      harbour.shadowFollower.update(V(-22,2,-156),.016,true)
      snapActiveCamera();updateHud()
    }})
  }
  story.openJournal({
    title:'第二章 · 悉尼港 340m 灯塔大航海',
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

sound.setMuted(getMuted());bgm.setMuted(sound.muted);$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{
  sound.setMuted(!sound.muted)
  bgm.setMuted(sound.muted)
  setMuted(sound.muted)
  $('mute').textContent=sound.muted?'🔇':'🔊'
}

// Fixed & accurate Q-key Red-Ribbon Wayfinder!
function pingObjective(){
  if(phase!=='play'||pausedByUI)return
  const isBubu=activeHero==='bubu'
  const from=heroes[activeHero].pos
  let target=null,tip=''
  if(isBubu){
    if(!st.cranePulled){target=V(-9.4,6.2,23.2);tip='红丝带指向：码头西侧吊臂（按 F 吊起船舵齿轮！）'}
    else if(!st.hasRudder){target=V(-6.5,3.2,26.8);tip='红丝带指向：码头边吊起的船舵木箱（按 E 拾取！）'}
    else if(!st.hasLens){target=V(3.2,1.2,11.8);tip='红丝带指向：低潮沙洲上的粉色大贝壳（拿灯塔棱镜！）'}
    else if(!st.hasWick){target=V(51.0,6.8,-65.0);tip='红丝带指向：东北方巨型悉尼歌剧院平台上的暖光灯芯！'}
    else if(!st.lighthouseAligned){target=V(-58.0,20.5,-152.0);tip='红丝带指向：西北方 20 米霍恩比灯塔顶（对准 240° 照亮大桥！）'}
    else if(st.tradeWindTimer<=0&&!st.completed){tip='按 Tab 切回北京浴室开【粉红吹风机】，给悉尼港吹散海峡浓雾吧！'}
    else{
      const nextGate=harbour.buoyGates.find(g=>!g.passed)
      target=nextGate?V(nextGate.x,harbour.waterY+3.5,nextGate.z):V(0,8.0,-242.0)
      tip='红丝带指向：前方悉尼港大桥海峡发光航标门！全速穿过它！'
    }
    if(target)harbourGuide.ping(from,target)
  }else{
    if(!st.hasWick&&st.tideLevel<1){target=V(-6.2,3.6,-7.8);tip='红丝带指向：浴缸黄铜水龙头（切到中潮浮起帆船！）'}
    else if(!st.highUnlocked){target=V(5.2,.8,1.2);tip='红丝带指向：黄铜重压总阀（先踩蓝水洼吸水变重再去压！）'}
    else if(!st.mirrorWiped){target=V(3.8,6.0,-10.8);tip='红丝带指向：蒙满水汽的大镜子（按 F 擦出 240° 领航图！）'}
    else if(st.tideLevel<2){target=V(-6.2,3.6,-7.8);tip='红丝带指向：浴缸黄铜水龙头（切到高潮靠上灯塔悬崖！）'}
    else if(st.lighthouseAligned&&st.tradeWindTimer<=0){target=V(10.8,2.4,-3.5);tip='红丝带指向：壁挂粉红吹风机（给布布吹散海峡浓雾！）'}
    else{tip='北京浴室准备就绪！按 Tab 切回悉尼港继续大航海吧！'}
    if(target)bathGuide.ping(from,target)
  }
  sound.blip(560)
  if(tip)say('🎀 '+tip,3.0)
}
$('placeCard').style.cursor='pointer'
$('placeCard').title='点击或按 Q 放出红丝带寻路微光！'
$('placeCard').onclick=pingObjective

// ===== Lasso / Hoodie Strings (F / Right-Click) =====
function findBestHook(){
  if(phase!=='play'||pausedByUI||grapple||(activeHero==='bubu'&&heroes.bubu.inBoat))return null
  const hs=heroes[activeHero]
  const hookList=activeHero==='bubu'?harbour.stream.getActiveHooks(hs.pos,28):bath.hooks
  const forward=V(-sin(hs.yaw),0,-cos(hs.yaw))
  let best=null,bestScore=Infinity
  for(const h of hookList){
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
  if(phase!=='play'||pausedByUI||grapple||(activeHero==='bubu'&&heroes.bubu.inBoat))return
  const h=findBestHook()
  if(!h){
    sound.ribbon()
    say(activeHero==='bubu'?'附近没有红丝带挂钩，走近发光圆环再按 F 试试~':'附近没有白帽绳挂钩，靠近发光圆环再按 F 试试~',2.0)
    return
  }
  sound.ribbon()
  const hs=heroes[activeHero]
  hs.rotY=Math.atan2(h.pos.x-hs.pos.x,h.pos.z-hs.pos.z)
  grapple={hero:activeHero,hook:h,start:time,dur:h.kind==='swing'?.68:.85,origin:hs.pos.clone()}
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
    const dest=V(-72.0,13.8,-132.0)
    hs.pos.lerpVectors(grapple.origin,dest,smoothstep(t,0,1))
    hs.pos.y+=sin(t*PI)*3.2
    hs.vel.set(0,0,0)
    if(t>=1){
      grapple=null;cords.forEach(c=>c.visible=false);sound.discover()
      say('哇——站在海崖孤峰上，整个 340 米悉尼港夜海尽收眼底！',3.6)
    }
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
      harbourFx.pop(V(-9.4,4.6,25.5),22,6)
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
    if(!st.clamOpen&&hypot(hs.pos.x-3.2,hs.pos.z-11.8)<3.0&&hs.pos.y<1.8){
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
  harbourFx.pop(V(3.2,1.3,11.8),22,6)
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
    // Sailing docking options across our 340m harbour!
    if(hs.inBoat){
      const bx=hs.boatX,bz=hs.boatZ
      if(bz>15.0&&abs(bx)<16.0){
        return offer('靠岸登上达令港码头',()=>{
          if(st.tideLevel>=2){
            say('现在是大涨潮，达令港低码头被海水淹没啦！直接驾船去西北角【霍恩比灯塔悬崖码头】靠岸，或回北京调低潮位吧~',4.0)
            return
          }
          hs.inBoat=false;p.set(0,2.75,26.5);hs.vel.set(0,0,0);sound.splash();updateHud()
        })
      }
      if(bx>27.0&&bx<52.0&&abs(bz+62.0)<19.0){
        return offer('停靠巨型悉尼歌剧院码头',()=>{
          hs.inBoat=false
          if(st.tideLevel>=2)p.set(50.5,5.6,-65.0)
          else p.set(40.5,3.0,-62.0)
          hs.vel.set(0,0,0);sound.splash();updateHud()
        })
      }
      if(bx<-27.0&&bx>-56.0&&abs(bz+147.0)<19.0){
        return offer('停靠霍恩比灯塔悬崖码头',()=>{
          if(st.tideLevel<2){
            say('现在是中潮，悬崖码头太高啦！按 Tab 让北京的萌萌把浴缸调到【高潮】再来靠岸！',4.0)
            return
          }
          hs.inBoat=false;p.set(-44.0,4.88,-147.0);hs.vel.set(0,0,0);sound.splash();updateHud()
        })
      }
      return offer('在船上鸣响雾笛',()=>sound.foghorn())
    }

    // Board Sailboat「红丝带号」
    if(hypot(p.x-hs.boatX,p.z-hs.boatZ)<9.5&&p.y<6.0){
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
        say('扬帆起航！WASD 极速掌舵横渡悉尼港，顺着发光浮标驶向歌剧院、灯塔与百米大桥！',3.8)
        updateHud()
      })
    }

    // Pick up Rudder Gear after crane pulled inward onto pier (-4.58, 3.2, 27.07)
    if(st.cranePulled&&!st.hasRudder&&near(-4.8,27.0,5.4)){
      return offer('拾取「船舵齿轮」装回帆船',()=>{
        st.hasRudder=true
        persist()
        sound.discover()
        harbourFx.pop(V(-4.6,3.5,27.1),22,6)
        story.celebrate('船舵修复完成！',st.hasLens?'去北京把浴缸切到【中潮】就能扬帆去歌剧院啦！':'趁现在低潮，先下木梯去沙洲大贝壳找灯塔棱镜！','⚙️')
        updateHud()
      })
    }
    if(!st.cranePulled&&near(-9.4,26.2,4.5)){
      return offer('用红丝带拉动码头起重机',fireLasso)
    }
    if(!st.clamOpen&&near(3.2,11.8,3.4)&&p.y<2.0){
      return offer('掀开粉色大贝壳',openClam)
    }
    if(st.clamOpen&&!st.hasLens&&near(3.2,11.8,3.4)&&p.y<2.0){
      return offer('拾取「灯塔菲涅耳棱镜」',()=>{
        st.hasLens=true
        persist()
        sound.discover()
        story.celebrate('拿到灯塔菲涅耳棱镜！','现在切到北京调【中潮】，扬帆驶向东北方的巨型悉尼歌剧院！','💎')
        updateHud()
      })
    }
    if(!st.hasWick&&near(51.0,-65.0,4.2)&&p.y>=4.5){
      return offer('拾取悉尼歌剧院「暖光灯芯」',()=>{
        st.hasWick=true
        persist()
        sound.discover()
        harbourFx.pop(V(51.0,6.5,-65.0),26,6.5)
        story.celebrate('拿到灯塔暖光灯芯！','棱镜与灯芯都齐啦！去北京解锁【高潮】并擦净镜子吧！','🔥')
        updateHud()
      })
    }
    if(!st.photoOpera&&near(68.0,-53.5,3.8)&&p.y>=4.5){
      return offer('拾起珍藏拍立得（悉尼歌剧院夜航）',()=>{
        st.photoOpera=true
        persist()
        sound.discover()
        harbourFx.pop(V(68.0,6.5,-53.5),24,6)
        story.celebrate('珍藏拍立得已收入手账！','白色巨帆下的璀璨悉尼港，记录进《布布回家手账》啦！','📷')
      })
    }
    // Repair & Align 20m Hornby Lighthouse Top!
    if(near(-58.0,-152.0,6.2)&&p.y>=19.0){
      if(!st.lighthouseLit){
        return offer('安装棱镜与暖光灯芯点亮 20m 灯塔！',()=>{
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
        return offer('转动霍恩比灯塔 165m 光束方向',openBeamModal)
      }
    }
    // Chat with Captain Penguin 企企
    if(near(5.4,27.0,3.6)){
      return offer('和企鹅船长 企企 说话',()=>{
        const g=currentGuidance()
        story.sayDialogue([
          {who:'bro',name:'企鹅船长 企企',place:'达令港码头',text:'嘎嘎！这片悉尼港可宽阔啦，顺着发光浮标能先去东边巨型歌剧院，再穿过海上石拱门去西北悬崖登灯塔，最后全速冲出百米海港大桥！'},
          {who:'bro',name:'企鹅船长 企企',place:'达令港码头',text:'航海提示：'+g.nudge}
        ])
      })
    }
  }else{
    // ===== BEIJING BATHROOM INTERACTIONS =====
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
    if(near(9.2,-3.5,3.6)){
      const label=st.lighthouseAligned
        ? '开启粉红吹风机 · 送去 36 秒强顺风吹散海雾！'
        : '打开粉红吹风机把自己吹干蓬松'
      return offer(label,()=>{
        sound.dryer()
        hs.wetness=0
        st.dryerBlowing=true
        st.dryerBlowUntil=time+2.8
        bathFx.pop(V(8.6,2.2,-3.5),22,6)
        if(st.lighthouseAligned){
          st.tradeWindTimer=36.0
          story.celebrate('超强太平洋暖风送达悉尼！','海峡浓雾被吹散 36 秒且帆船加速！快按 Tab 回悉尼冲刺！','💨')
        }else{
          say('呼呼呼——毛发吹得蓬松又轻盈！现在可以轻松跳上高高的毛巾架啦！',3.0)
        }
        updateHud()
      })
    }
    if(!st.mirrorWiped&&near(3.8,-9.2,4.4)){
      return offer('用白帽绳擦净雾气大镜子',fireLasso)
    }
    if(!st.photoBath&&near(-11.6,-4.5,3.0)&&p.y>=4.2){
      return offer('拾起珍藏拍立得（小黄鸭领航照）',()=>{
        st.photoBath=true
        persist()
        sound.discover()
        bathFx.pop(V(-11.6,5.8,-4.5),24,6)
        story.celebrate('浴缸壁龛里的珍藏拍立得！','已收入《布布回家手账》，等布布回家一起看！','📷')
      })
    }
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
  heroes.bubu.boatZ=-242.0
  heroes.bubu.boatRot=PI
  $('hud').hidden=true
  $('reticle').hidden=true
  sound.finaleChord()
  sound.foghorn()
  harbourFx.pop(V(0,7.5,-242.0),42,10)

  story.sayDialogue([
    {who:'bubu',place:'红丝带号船头 · 宏伟悉尼港大桥下',text:'穿过百米悉尼港大桥啦！！身后霍恩比灯塔的金色光柱一直照着我们，太平洋的夜风暖暖的！'},
    {who:'meng',place:'北京 · 浴室镜子里的倒影',text:'布布！我们乘着潮汐和顺风送你出海啦！前面就是漫天星辰的太平洋，下一站我们在《世界旅行绘本》里汇合！'},
    {who:'bubu',place:'太平洋航线',text:'嗯！红丝带迎着风飘起来了——下一站，跨越赤道，离北京的家又近了一大步！'}
  ],()=>{
    showEndingCard()
  })
}

function showEndingCard(){
  const body=
    '在 165 米霍恩比灯塔金光与北京浴室暖风的双向护航下，「红丝带号」横渡 340 米悉尼港夜海、连穿 5 道航标门，迎着星辰冲出雄伟的悉尼港大桥驶向北太平洋！\n\n'+
    '🎀 红丝带纽扣收集：'+st.buttons.length+' / 6\n'+
    '📷 珍藏拍立得回忆：'+((st.photoOpera?1:0)+(st.photoBath?1:0))+' / 2\n'+
    '🗺️ 航线进度：第 2 / 6 站完成（悉尼夜车 ✓ → 灯塔大航海 ✓ → 下一站：2D/3D 世界地图绘本）'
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
  addB('继续自由开船游览悉尼港',()=>{
    phase='play';$('hud').hidden=false
    heroes.bubu.boatZ=-190.0
    snapActiveCamera()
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

  // ===== OPEN-SEA BOAT SAILING PHYSICS (340m SYDNEY HARBOUR!) =====
  if(isBubu&&hs.inBoat){
    const throttle=-inZ
    const steer=-inX
    hs.boatRot+=steer*1.75*dt
    const boost=st.tradeWindTimer>0?32.0:24.0
    const targetSpd=throttle>0?boost:throttle<0?-9.0:0
    hs.boatSpeed=damp(hs.boatSpeed,targetSpd,3.2,dt)
    const nx=clamp(hs.boatX+sin(hs.boatRot)*hs.boatSpeed*dt,-92,92)
    const nz=clamp(hs.boatZ+cos(hs.boatRot)*hs.boatSpeed*dt,-256,28)

    // Generous island/pier/sea-arch hull collision (center of Sea Arch at x=4, z=-102 is OPEN to sail through!)
    const blockedPier=nz>22.5&&abs(nx)<14.0
    const blockedOpera=nx>39.0&&nx<78.0&&nz>-86.0&&nz<-44.0
    const blockedLH=nx<-41.0&&nx>-78.0&&nz<-133.0&&nz>-171.0
    const blockedArchPillar=(hypot(nx+5,nz+102)<5.2)||(hypot(nx-13,nz+102)<5.2)
    const blockedFog=!st.completed&&st.tradeWindTimer<=0&&nz<-178.0
    if(blockedFog&&time>noticeUntil-1){
      say(st.lighthouseAligned
        ? '海峡海雾太浓看不清航道！按 Tab 去北京打开【粉红吹风机】送来太平洋顺风吧！'
        : '前面海雾浓重且航道漆黑！先去西北悬崖点亮并对准霍恩比灯塔（240°），再让北京萌萌吹散海雾吧！',3.4)
    }
    if(!blockedPier&&!blockedOpera&&!blockedLH&&!blockedArchPillar&&!blockedFog){
      hs.boatX=nx;hs.boatZ=nz
    }else{
      hs.boatSpeed*=-.3
    }

    // Scenic delight when sailing right through the Sea Arch!
    if(!seaArchTipSeen&&hypot(hs.boatX-4,hs.boatZ+102)<7.0){
      seaArchTipSeen=true
      sound.discover()
      say('⛵ 酷呀！「红丝带号」迎着月光穿过悉尼海湾的天然海蚀石拱门！',3.4)
    }

    harbour.boat.position.x=hs.boatX
    harbour.boat.position.z=hs.boatZ
    harbour.boat.rotation.y=hs.boatRot
    const helmX=hs.boatX-sin(hs.boatRot)*1.55
    const helmZ=hs.boatZ-cos(hs.boatRot)*1.55
    hs.pos.set(helmX,harbour.boat.position.y+.98,helmZ)
    hs.rotY=hs.boatRot
    bubu.root.position.copy(hs.pos)
    bubu.root.rotation.y=hs.boatRot
    bubu.animate(time,dt,false,false,false,'cheer',{wind:abs(hs.boatSpeed)/22+.4})
    bubuShade.visible=false

    // Check passing the 5 glowing Channel Buoy Gates during Finale!
    if(st.lighthouseAligned&&!st.completed&&st.tradeWindTimer>0){
      for(const g of harbour.buoyGates){
        if(!g.passed&&hypot(hs.boatX-g.x,hs.boatZ-g.z)<7.2){
          g.passed=true
          st.gatesPassed=harbour.buoyGates.filter(k=>k.passed).length
          persist()
          sound.buoyGate(g.id)
          harbourFx.pop(V(g.x,harbour.waterY+2.6,g.z),26,7.5)
          story.celebrate('穿过航标门 '+st.gatesPassed+'/'+gateTotal+'！',st.gatesPassed===gateTotal?'全速冲穿宏伟海港大桥拱门！':'顺风全速冲向下一道发光航标！','⛵')
        }
      }
      if(st.gatesPassed>=gateTotal&&hs.boatZ<-239.0&&abs(hs.boatX)<13.5){
        triggerHarbourEnding()
        return
      }
      if(st.gatesPassed<gateTotal&&hs.boatZ<-242.0&&time>noticeUntil-.5){
        say('⚓ 前面还有漏掉的发光航标门（当前 '+st.gatesPassed+'/'+gateTotal+'）！调转船头补穿漏掉的航标门就能冲出大桥！',3.2)
      }
    }
    checkInteractions()
    return
  }

  // ===== ON-FOOT PHYSICS (ZONE-STREAMED LOCAL COLLISIONS IN SYDNEY HARBOUR!) =====
  if(isBubu)bubuShade.visible=true
  const worldObj=isBubu?harbour:bath
  const activeSolids=isBubu?harbour.stream.getActiveSolids(hs.pos,8):bath.solids
  const p=hs.pos
  const ballOn=!isBubu&&hs.ballMode
  const wet=!isBubu&&hs.wetness>=35

  const len=hypot(inX,inZ)
  const moving=len>.12
  const speed=isBubu?7.0:(wet?4.55:ballOn?6.9:5.9)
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
    hs.vel.y=isBubu?11.8:(wet?9.3:ballOn?12.2:11.6)
    hs.ground=false;hs.coyote=0;hs.jumpBuf=0
    sound.jump(isBubu||wet)
  }
  hs.vel.y=max(-26,hs.vel.y-(wet?27.5:24.2)*dt)

  const radius=isBubu?.54:(ballOn?.44:.42)
  const height=isBubu?2.05:(ballOn?.84:1.82)
  const hits=b=>{
    if(b.tag==='lhBalcony'&&p.y<b.min.y-.1)return false
    return p.x+radius>b.min.x&&p.x-radius<b.max.x&&
      p.z+radius>b.min.z&&p.z-radius<b.max.z&&
      p.y<b.max.y-.04&&p.y+height>b.min.y+.04
  }
  const canStep=b=>b.tag==='lhStair'||b.tag==='lhBalcony'||b.tag==='operaStair'||b.tag==='operaDeck'||b.tag==='pierStair'||b.tag==='pier'||b.tag==='sandbar'||(b.max.y-p.y)<=.45

  const limX=isBubu?86:12.4
  const limZMin=isBubu?-182:-11.4
  const limZMax=isBubu?38:11.4

  const ox=p.x
  p.x=clamp(p.x+hs.vel.x*dt,-limX,limX)
  if(activeSolids.some(hits)){
    // Smooth step-up for Lighthouse spiral stairs, balcony landing, Opera stairs & Pier stairs!
    const stepBox=activeSolids.find(b=>hits(b)&&canStep(b)&&(b.max.y-p.y)<=.95&&(b.max.y-p.y)>0)
    if(stepBox)p.y=stepBox.max.y
    else{p.x=ox;hs.vel.x=0}
  }

  const oz=p.z
  p.z=clamp(p.z+hs.vel.z*dt,limZMin,limZMax)
  if(activeSolids.some(hits)){
    const stepBox=activeSolids.find(b=>hits(b)&&canStep(b)&&(b.max.y-p.y)<=.95&&(b.max.y-p.y)>0)
    if(stepBox)p.y=stepBox.max.y
    else{p.z=oz;hs.vel.z=0}
  }

  let floorY=0
  for(const b of activeSolids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.48&&b.max.y>floorY)floorY=b.max.y
    }
  }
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

  // Sydney deep-water splash rescue (High-Tide safe: never loops on submerged Pier or Opera Dock!)
  if(isBubu&&p.y<harbour.waterY-.38){
    if(st.tideLevel>=2&&p.x>25&&p.z<-25){
      sound.splash()
      p.set(50.5,5.6,-65.0)
      hs.vel.set(0,0,0)
      say('咕嘟！涨大潮啦，先回到高高的歌剧院贝壳露台上吧~',2.6)
    }else if(st.tideLevel>=2&&p.x>=-25&&st.hasRudder){
      hs.inBoat=true
      if(hypot(p.x-hs.boatX,p.z-hs.boatZ)>28){hs.boatX=-2.0;hs.boatZ=18.5;hs.boatRot=PI}
      hs.vel.set(0,0,0)
      sound.foghorn()
      say('🌊 大涨潮淹过低码头啦！布布机灵地跳上漂浮的「红丝带号」帆船，扬帆出发去灯塔悬崖吧！',3.8)
      updateHud()
    }else if(st.tideLevel>=2&&p.x>=-25){
      if(time>noticeUntil-.4){
        sound.splash()
        say('现在是大涨潮淹过码头啦！按 Tab 去北京把浴缸水位调回【低潮】吧~',3.2)
      }
    }else{
      sound.splash()
      if(p.x>25&&p.z<-25)p.set(40.5,3.0,-62.0)
      else if(p.x<-25&&p.z<-100)p.set(-44.0,4.9,-147.0)
      else p.set(0,2.8,28.5)
      hs.vel.set(0,0,0)
      say('咕嘟！水太深啦，先回岸上，等退潮或坐「红丝带号」帆船吧~',2.4)
    }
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
    const inDryer=p.x>6.8&&p.x<11.0&&abs(p.z+3.5)<2.0&&p.y<3.2
    if(inDryer&&hs.wetness>0){
      hs.wetness=max(0,hs.wetness-dt*90)
      st.dryerBlowing=true
      if(hs.wetness===0){sound.shake();updateHud()}
    }else if(!inDryer&&st.tradeWindTimer<=0&&time>(st.dryerBlowUntil??0)){
      st.dryerBlowing=false
    }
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
    if(hypot(p.x-1.8,p.z-4.8)<.85&&p.y<.35&&moving){
      hs.vel.x*=1.55;hs.vel.z*=1.55
      if(time>noticeUntil-1){sound.quack();say('呜哇——踩到粉红香皂滑出去啦！',1.6)}
    }
    if(hypot(p.x-bath.duck.position.x,p.z-bath.duck.position.z)<1.5&&p.y>bath.duck.position.y+1.1&&hs.ground&&time>noticeUntil-1.5){
      sound.quack()
    }
  }

  // Collect Red-Ribbon Buttons!
  for(const bt of worldObj.buttons){
    if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<1.8){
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
    bubu.animate(time,dt,spd>.25,!hs.ground,false,hs.stompTimer>0?'stomp':'',{speed:spd,wind:.38})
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

// ===== Dynamic Camera with Open-Sea Speed FOV! =====
function setFov(targetFov,dt){
  const next=damp(camera.fov,targetFov,5,dt)
  if(abs(next-camera.fov)>.03){
    camera.fov=next
    camera.updateProjectionMatrix()
  }
}

function updateCamera(dt){
  if(phase==='title'){
    // Majestic panoramic sweep across 340m Sydney Harbour, Opera House, Hornby Cliff & Harbour Bridge!
    setFov(58,dt)
    camera.position.set(sin(time*.18)*18,16.5,42.0)
    camera.lookAt(0,10.0,-120)
    bubu.root.position.set(0,2.65,30.0)
    bubu.root.rotation.y=PI
    bubu.animate(time,dt,false,false,false,'wave',{wind:.45})
    return
  }
  if(phase==='ending'){
    setFov(BASE_FOV,dt)
    endingTime+=dt
    const ang=.32+sin(endingTime*.28)*.36
    const desired=V(sin(ang)*26,16.5,-214+cos(ang)*16)
    camera.position.lerp(desired,1-Math.exp(-3*dt))
    camera.lookAt(0,11.0,-245)
    harbour.boat.position.set(0,harbour.waterY+.2,-242-endingTime*3.2)
    harbour.boat.rotation.y=PI
    bubu.root.position.set(0,harbour.boat.position.y+.98,harbour.boat.position.z+1.55)
    bubu.root.rotation.y=PI
    bubu.animate(time,dt,false,false,false,'cheer',{wind:1.0})
    if(endingTime>1.6&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(harbour.scene,camera)
      rememberMoment('harbour-bridge','红丝带号驶过百米悉尼港大桥',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  const isBubu=activeHero==='bubu'
  const hs=heroes[activeHero]
  const p=hs.pos
  const sailing=isBubu&&hs.inBoat
  const underVanity=!isBubu&&p.z<-8.6&&p.y<1.2

  // Frame the colossal 165m Lighthouse Beam sweeping across Sydney Harbour toward the Bridge!
  if($('beamModal').open){
    setFov(58,dt)
    camera.position.lerp(V(-38,38,-120),1-Math.exp(-5*dt))
    camera.lookAt(-18,16,-212)
    return
  }

  const targetFov=sailing?(58+min(8,abs(hs.boatSpeed)*.26)):BASE_FOV
  setFov(targetFov,dt)

  const dist=sailing?15.2:underVanity?3.6:isBubu?8.8:6.4
  const effPitch=sailing?.30:underVanity?clamp(hs.pitch,-.02,.22):hs.pitch
  const focus=p.clone().add(V(0,sailing?2.0:underVanity?.65:isBubu?1.45:1.2,0))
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
    desired.y=max(harbour.waterY+1.4,desired.y)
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

  const bubuFocus=phase==='title'?V(0,2.6,30):heroes.bubu.pos
  harbour.update(time,dt,st,bubuFocus)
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
