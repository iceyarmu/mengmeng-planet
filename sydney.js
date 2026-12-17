import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {buildBubu} from './bubu-actor.js'
import {travelActor} from './travel-actors.js'
import {buildSydneyCarWorld,buildBeijingRoomWorld} from './sydney-world.js'
import {createSydneySound} from './sydney-sound.js'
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

// ===== Renderer & Camera =====
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const canvas=renderer.domElement
document.body.prepend(canvas)

const BASE_FOV=56
const camera=new T.PerspectiveCamera(BASE_FOV,1,.1,1100)
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

// ===== Audio & Story Core =====
const sound=createSydneySound()
const bgm=createStoryBgm('sydney')
let pausedByUI=false
const story=createStoryCore({
  chapterId:'sydney',
  sound,
  onPauseChange(p){
    pausedByUI=p
    if(p){keys.clear();stickX=stickY=0}
  }
})
$('introImg').dataset.realSrc=story.photos.sydney
const mysteryIntro=setupMysteryIntro({
  chapterId:'sydney',
  theme:'warm',
  realDocTitle:'悉尼夜车 × 北京午夜电波 · 布布回家记',
  mysteryDocTitle:'？？？ · 未知篇章',
  mysterySmall:'未知篇章 · 01 / 06',
  mysteryHeading:'？？？？',
  mysterySigil:'📡',
  mysteryLead:'午夜零点，一缕微弱的电波穿过九千公里的夜空……在亲手开启之前，这段故事的名字仍隐匿在静谧的黑夜中。',
  mysteryHint:'开始游玩后，本章真名将缓缓显现',
  mysteryStartText:'✨ 睁开眼睛，踏入未知的第 01 章',
  revealEyebrow:'布布回家记 · 第一章',
  revealTitle:'悉尼夜车 × 北京午夜电波',
  revealSubtitle:'9,000 公里的起点',
  maskLinks:[
    {selector:'a[href="./nightmare1.html"]',targetId:'nightmare1',mysteryText:'🌑 窥探深夜未知梦境 · 01'}
  ]
})

// ===== Build Dual Worlds =====
const sydney=buildSydneyCarWorld()
const beijing=buildBeijingRoomWorld()
upgradeScene(renderer,sydney.scene,{exposure:.94,envIntensity:.12})
upgradeScene(renderer,beijing.scene,{exposure:.94,envIntensity:.14})
const sydneyGuide=createWayfinder(sydney.scene)
const beijingGuide=createWayfinder(beijing.scene)
const sydneyJuice=createJumpJuice(sydney.scene)
const beijingJuice=createJumpJuice(beijing.scene)

// ===== Characters =====
// Hero A: Bubu in Sydney Night Car!
const bubu=buildBubu(sydney.scene)
const bubuShade=disc(sydney.scene,new T.MeshBasicMaterial({color:0x070812,transparent:true,opacity:.38}),0,0,0,.62,.012)
bubuShade.castShadow=false

// Bubu's flashlight beam (enabled after opening glovebox!)
const bubuTorch=new T.SpotLight(0xffe7aa,0,18,.62,.55,1.35)
sydney.scene.add(bubuTorch,bubuTorch.target)

// Hero B: Mengmeng in Beijing Midnight Living Room!
const meng=travelActor(beijing.scene,0)
const bro=travelActor(beijing.scene,1)
bro.root.position.set(7.6,0,-7.4)
bro.root.rotation.y=-.55
const mengShade=disc(beijing.scene,new T.MeshBasicMaterial({color:0x2b1322,transparent:true,opacity:.32}),0,0,0,.52,.012)
mengShade.castShadow=false

// Mengmeng Plush Ball mesh (for rolling under the Beijing sofa!)
const plushMap=new T.TextureLoader().load(plushUrl)
plushMap.colorSpace=T.SRGBColorSpace
plushMap.wrapS=plushMap.wrapT=T.RepeatWrapping;plushMap.repeat.set(3,2)
const ballFur=new T.MeshStandardMaterial({color:0xb88360,map:plushMap,bumpMap:plushMap,bumpScale:.03})
const mengBall=group(beijing.scene)
ball(mengBall,ballFur,0,0,0,.54,.52,.54)
const hBand=new T.Mesh(new T.TorusGeometry(.49,.12,10,24),new T.MeshStandardMaterial({color:0x138ee5}))
hBand.rotation.x=PI/2
mengBall.add(hBand)
for(const s of [-1,1]){
  ball(mengBall,ballFur,s*.33,.4,0,.16,.16,.1)
  ball(mengBall,0x694131,s*.34,.41,.04,.09,.09,.05)
}
mengBall.visible=false

// ===== Dual Lassos (Crimson Ribbon in Sydney, Dual White Cords in Beijing) =====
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
const sydneyRibbon=[makeCord(sydney.scene,0xd61e3a,.042),makeCord(sydney.scene,0xff6b82,.024)]
const beijingCords=[makeCord(beijing.scene,0xffffff,.03),makeCord(beijing.scene,0xffffff,.03)]

// ===== Confetti / Sparkle Burst per Scene =====
function makeBurster(parent){
  const list=Array.from({length:30},(_,i)=>{
    const m=box(parent,[0xffe478,0xff6e8a,0x8aefff,0xffffff][i%4],0,0,0,.14,.14,.14,.03)
    m.castShadow=false;m.visible=false
    return {mesh:m,vel:V(),age:99,life:.9}
  })
  return {
    pop(origin,count=18,speed=6.2){
      let n=0
      for(const pt of list){
        if(n>=count)break
        pt.mesh.visible=true;pt.mesh.position.copy(origin)
        const a=Math.random()*PI*2
        pt.vel.set(cos(a)*speed*(.4+Math.random()*.7),(.4+Math.random()*.8)*speed,sin(a)*speed*(.4+Math.random()*.7))
        pt.age=0;pt.life=.6+Math.random()*.45;n++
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
const sydneyFx=makeBurster(sydney.scene)
const beijingFx=makeBurster(beijing.scene)

// ===== Chapter 1 Persistent State =====
const saveKey='mengmeng.story.sydney.v1'
let st={
  gloveOpen:false,
  foundFreq:false,
  trunkOpen:false,
  hasFuse:false,
  visorDropped:false,
  hasKey:false,
  antennaFixed:false,
  radioLinked:false,
  curtainOpen:false,
  fanOn:false,
  clues:{moon:false,wind:false,bear:false},
  powerOn:false,
  lockOpened:false,
  gullActive:false,
  gullDefeated:false,
  windowOpen:false,
  completed:false,
  blanketStomped:false,
  photoSydney:false,
  photoBeijing:false,
  buttons:[],
  // Runtime-only transient timers
  radioFlashing:false,
  radioFlashTimer:0,
  gullStunned:0
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object'){
    Object.assign(st,raw,{clues:{...st.clues,...(raw.clues??{})},radioFlashing:false,radioFlashTimer:0,gullStunned:0})
  }
}catch{}

function persist(){
  const toSave={...st}
  delete toSave.radioFlashing;delete toSave.radioFlashTimer;delete toSave.gullStunned
  try{localStorage.setItem(saveKey,JSON.stringify(toSave))}catch{}
  saveStoryProgress('sydney',{
    completed:st.completed,
    buttons:st.buttons,
    keepsakes:st.completed?['sydney-ticket']:[]
  })
}

// Apply restored state to worlds
function syncWorldFlags(){
  if(st.blanketStomped)sydney.buttons[0].hidden=false
  for(const b of [...sydney.buttons,...beijing.buttons]){
    if(st.buttons.includes(b.id))b.collected=true
  }
  const gh=sydney.hooks.find(h=>h.id==='glovebox')
  if(gh&&st.gloveOpen)gh.active=false
  sydney.updateCarRadioScreen(st.radioLinked,st.powerOn,st.lockOpened,st.radioFlashing)
  beijing.updateBeijingTv(st.antennaFixed,st.radioLinked,st.radioFlashing)
}
syncWorldFlags()

// ===== Dual-Hero Kinematic Controllers =====
const heroes={
  bubu:{
    pos:V(0,3.05,6.1),vel:V(),yaw:0,pitch:.22,rotY:PI,
    ground:true,coyote:0,jumpBuf:0,stompTimer:0,camPos:V(0,5.2,9.5),camLook:V(0,4.1,5.2)
  },
  meng:{
    pos:V(2.8,0,-3.2),vel:V(),yaw:PI,pitch:.26,rotY:0,
    ground:true,coyote:0,jumpBuf:0,ballMode:false,camPos:V(2.8,3.2,-9.2),camLook:V(2.8,1.2,-3.2)
  }
}
bubu.root.position.copy(heroes.bubu.pos)
bubu.root.rotation.y=PI
meng.root.position.copy(heroes.meng.pos)
meng.root.rotation.y=0

let activeHero='bubu'
let phase='title' // 'title' | 'play' | 'ending'
let time=0,endingTime=0,noticeUntil=0
let grapple=null
let actionFn=null
let stickX=0,stickY=0
let endingShotTaken=false
let roofEscapedTip=false
const keys=new Set()

function say(msg,dur=3.0){
  $('line').textContent=msg
  $('line').hidden=false
  noticeUntil=time+dur
}

// ===== Current Stage & Progressive 2-Stage Hints =====
function currentGuidance(){
  if(st.completed){
    return {
      stage:'已登上悉尼夜车车顶（自由探索模式）',
      goal:'自由探索两个世界，收集全部 6 枚红丝带纽扣和 2 张拍立得！',
      nudge:'悉尼车内与北京客厅各藏着 3 枚红丝带纽扣与 1 张珍藏拍立得。',
      full:'悉尼：重压灰毯子、前排脚坑暗格、后备箱行李顶（拍立得也在后备箱）。北京：拉开窗帘后的窗台、茶几底下、高书架顶（拍立得也在书架顶）。'
    }
  }
  if(!st.foundFreq){
    return {
      stage:'第一幕 · 悉尼车厢苏醒',
      goal:'探索前排驾驶舱，找找能联系北京的电波线索',
      nudge:'顺着中控台走到前排，留意左侧（副驾）那个带红色把手的手套箱。',
      full:'用布布走过中控扶手箱来到前排，对准左侧手套箱按 F（红丝带）拉开它，再按 E 拿起里面的《FM 98.6 频率卡》与小手电！'
    }
  }
  if(!st.radioLinked){
    return {
      stage:'第二幕 · 跨越 9,000 公里的电波',
      goal:'按 Tab 切换到北京的萌萌，修好客厅电视并调到 FM 98.6！',
      nudge:'按 Tab 切到北京客厅，看看电视机顶上歪掉的兔耳天线。',
      full:'切到北京萌萌后，对准电视机顶的天线按 F 用白帽绳拉直，然后靠近电视按 E 打开调频旋钮，滑到 FM 98.6 锁定频道！'
    }
  }
  if(!st.powerOn){
    return {
      stage:'第三幕 · 给悉尼夜车通电',
      goal:'帮布布找齐「备用车钥匙」和「黄色保险丝」插回中控台',
      nudge:'后排靠背正中央似乎能推开；前排头顶的小考拉挂件和遮阳板也很可疑。',
      full:'1) 走回后座正中央，按 Shift 重压或 E 推开扶手盖板钻进后备箱，拿走地上的黄色保险丝；2) 在前排按 F 勾住后视镜小考拉荡上遮阳板，按 E/Shift 震落备用车钥匙并拾取；3) 回到中控收音机前按 E 通电！'
    }
  }
  if(!st.lockOpened){
    const foundN=[st.clues.moon,st.clues.wind,st.clues.bear].filter(Boolean).length
    if(foundN<3){
      return {
        stage:'第四幕 · 破解儿童安全锁 ('+foundN+'/3 线索)',
        goal:'切回北京客厅，帮布布找齐【月】【风】【熊】三位车主密码',
        nudge:'留意客厅里的三件家具：厚窗帘遮住了月光、电风扇对着满桌传单、沙发底下有条低矮的缝隙。',
        full:'在北京客厅：1) 按 F 拉开厚窗帘，月光照在书架上显出「月 · 2」；2) 按 E 打开落地电风扇吹飞茶几传单，露出「风 · 9」；3) 按 Shift 缩成毛绒球钻到沙发底捡起考拉钥匙扣，得到「熊 · 5」。凑齐后切回悉尼中控输入 295！'
      }
    }
    return {
      stage:'第四幕 · 输入安全锁密码',
      goal:'切回悉尼的布布，在中控屏输入三位解锁码解除安全锁！',
      nudge:'三位线索已经找齐啦，按 Tab 回悉尼，在中控收音机屏前按 E 输入密码。',
      full:'回到悉尼车前排中控屏按 E 打开密码锁，依次输入 2、9、5！'
    }
  }
  if(!st.gullDefeated){
    return {
      stage:'第五幕 · 夺回升窗开关！',
      goal:'海鸥抢走了升窗开关！配合电波闪光与汽车喇叭震晕它，再用红丝带夺回！',
      nudge:'海鸥飞得太高了！先试试在方向盘按响喇叭，或者切到北京电视用金色电波闪光吸引它飞低。',
      full:'按 Tab 切到北京在电视前按 E 发送「电波闪光」吸引海鸥低飞（或者直接在悉尼右边方向盘按 E/Shift 猛按喇叭震晕它），等海鸥晕乎乎停在中控台上方时，按 F 用红丝带一键夺回升窗开关！'
    }
  }
  return {
    stage:'终幕 · 跃出车窗，冲向 100m 悉尼港星光栈桥！',
    goal:'左侧后车窗已降下！跳上车顶顺着引擎盖滑下码头，沿 100 米海滨栈桥冲过启航拱门！',
    nudge:'在后排左侧按 F 红丝带跃上车顶 → 跳上车头引擎盖落到海滨码头 → 沿发光栈桥跑向海港大桥前的启航拱门！',
    full:'在后排左窗旁按 F（红丝带跃上车顶）→ 往前跑到车头引擎盖跳下码头 → 沿百米木栈桥穿过海湾缺口（按 F 荡绳或走东侧木板桥）抵达星光启航拱门完成第一章！'
  }
}

function updateHud(){
  const isBubu=activeHero==='bubu'
  const g=currentGuidance()
  $('hemiLabel').textContent=isBubu?'🇦🇺 悉尼 · 深夜黑色汽车':'🇨🇳 北京 · 午夜温暖客厅'
  $('placeName').textContent=isBubu?detectSydneyZone():detectBeijingZone()
  $('goalText').textContent=g.goal
  $('switchLabel').textContent=isBubu?'切换至 🐻 北京萌萌':'切换至 🧸 悉尼布布'
  $('btnCount').textContent='🎀 '+st.buttons.length+'/6'
  $('shiftHelp').textContent=isBubu?'熊熊重压 / 推物':'缩成毛绒球'
  $('fHelp').textContent=isBubu?'红丝带套索':'双白魔法帽绳'
  $('shiftBtn').textContent=isBubu?'重压':(heroes.meng.ballMode?'站起':'缩球')
  $('shiftBtn').classList.toggle('active',!isBubu&&heroes.meng.ballMode)
  $('fBtn').textContent=isBubu?'丝带':'帽绳'
}

function detectSydneyZone(){
  const p=heroes.bubu.pos
  if(p.z<-32.0)return '悉尼夜港 100m 星光海滨栈桥'
  if(p.z<-12.0&&p.y<6.5&&p.y>3.2)return '车头引擎盖 · 眺望悉尼港大桥'
  if(p.z<-12.2||p.x<-10.6||p.x>10.6)return '海滨码头停车场'
  if(p.y>=10.0)return '车顶 · 悉尼港夜空全景'
  if(p.z>11.0)return '后备箱密室'
  if(p.y<1.5)return '座椅底脚坑暗道'
  if(p.z<-1.0)return '前排驾驶舱'
  return '后排座椅（起点）'
}
function detectBeijingZone(){
  const p=heroes.meng.pos
  if(p.y>=6.2)return '高书架阁楼'
  if(p.z<-6.5&&p.y<1.2)return '沙发底暗道'
  if(p.z>6.0)return '老式电视电波台'
  return '温暖的午夜客厅'
}

function snapActiveCamera(){
  const isBubu=activeHero==='bubu'
  const hs=heroes[activeHero]
  const p=hs.pos
  const inCarCabin=isBubu&&(abs(p.x)<10.3&&p.z>-11.8&&p.z<19.5&&p.y<10.0)
  const exteriorBubu=isBubu&&!inCarCabin
  const dist=exteriorBubu?10.6:isBubu?6.1:6.6
  const focus=p.clone().add(V(0,exteriorBubu?1.8:isBubu?1.35:1.2,0))
  const dir=V(sin(hs.yaw)*cos(hs.pitch),sin(hs.pitch),cos(hs.yaw)*cos(hs.pitch)).normalize()
  hs.camPos.copy(focus).addScaledVector(dir,dist)
  if(exteriorBubu)hs.camPos.y=max(1.2,hs.camPos.y)
  hs.camLook.copy(focus)
  camera.position.copy(hs.camPos)
  camera.lookAt(hs.camLook)
}

// ===== Cross-Hemisphere World Switch (Tab) =====
function switchHero(target){
  if(phase!=='play'||story.isPaused||grapple||$('radioModal').open||$('lockModal').open)return
  const next=target??(activeHero==='bubu'?'meng':'bubu')
  if(next===activeHero)return
  activeHero=next
  keys.clear();stickX=stickY=0
  sound.switchWorld(activeHero==='bubu')
  story.flashSwitch(
    '📡 跨越 9,000 公里 · 南北半球连线',
    activeHero==='bubu'?'🇦🇺 悉尼 · 深夜车厢（布布）':'🇨🇳 北京 · 午夜客厅（萌萌）'
  )
  updateHud()
}
$('switchBtn').onclick=()=>switchHero()

// ===== Opening & Story Dialogues =====
function startChapter(){
  sound.unlock()
  st.started=true
  persist()
  mysteryIntro.reveal(true)
  $('intro').hidden=true
  $('hud').hidden=false
  phase='play'
  updateHud()
  if(!st.gloveOpen&&!st.radioLinked){
    story.sayDialogue([
      {who:'bubu',place:'悉尼 · 深夜车厢',text:'唔……好安静呀。车子熄火了，车门也锁着……大家是不是已经先回北京了？'},
      {who:'bubu',place:'悉尼 · 深夜车厢',text:'摸摸左耳的红心吊牌还在，红丝带也好好系着。只要找到办法联系家里，萌萌一定能听见我！'},
      {who:'radio',place:'车载中控台',text:'滋……滋滋……前排中控收音机隐约亮起了一丝微光，左侧手套箱好像没完全关严。'}
    ])
  }else{
    say('欢迎回到悉尼与北京的跨海连线！按 Tab 随时切换两位主角。',3.4)
  }
}
$('start').onclick=startChapter
if(st.gloveOpen||st.radioLinked||st.buttons.length){
  $('start').textContent='继续这场回家冒险'
}

// ===== Interactive FM Radio Tuning Modal (Beijing) =====
const radioModal=$('radioModal')
const fmSlider=$('fmSlider')
function openRadioModal(){
  keys.clear();stickX=stickY=0
  pausedByUI=true
  fmSlider.value=st.radioLinked?986:880
  updateFmUI(false)
  radioModal.showModal()
}
function updateFmUI(playNoise=true){
  const v=Number(fmSlider.value)/10
  $('fmVal').textContent='FM '+v.toFixed(1)
  const diff=abs(v-98.6)
  const clarity=clamp(1-diff/4.2,0,1)
  $('fmBar').style.width=Math.round(clarity*100)+'%'
  if(playNoise)sound.radioStatic(clarity)
  if(st.radioLinked){
    $('radioHint').textContent='✓ 已锁定 FM 98.6！温暖的电波正在照亮 9,000 公里外布布的车厢。'
    return
  }
  if(diff<=.25){
    st.radioLinked=true
    persist()
    sound.radioLock()
    sydney.updateCarRadioScreen(true,st.powerOn,st.lockOpened)
    beijing.updateBeijingTv(true,true)
    radioModal.close()
    pausedByUI=false
    story.celebrate('跨半球电波连通！','FM 98.6 暖光照亮了悉尼的车厢','📡')
    story.sayDialogue([
      {who:'radio',place:'北京 ⇄ 悉尼 · FM 98.6',text:'咔嗒——滋啦！一道暖黄色的光线顺着电波，跨越 9,000 公里亮在了悉尼汽车的中控屏上！'},
      {who:'bubu',place:'悉尼 · 汽车驾驶舱',text:'哇！！屏幕亮起来了！喂——喂？是萌萌吗？我是布布！我被落在悉尼的车里啦！'},
      {who:'meng',place:'北京 · 午夜客厅',text:'布布！！真的是你！太好了，你的红丝带没事吧？别怕，我们现在就帮你想办法开车门！'},
      {who:'bro',place:'北京 · 午夜客厅',text:'布布听着，车子熄火后得先插上备用钥匙和保险丝通电。你先按 Tab 回悉尼找找遮阳板和后备箱！'}
    ],updateHud)
  }else if(diff<1.5){
    $('radioHint').textContent='信号越来越清晰了！好像隐约听见一只大熊的声音……再微调一点点！'
  }else{
    $('radioHint').textContent=st.foundFreq?'布布在手套箱里找到的频率是 FM 98.6，把指针滑过去吧！':'全是雪花电流声……也许布布在悉尼车里能找到写着频率的纸条？'
  }
}
fmSlider.oninput=()=>updateFmUI(true)
$('fmClose').onclick=()=>{radioModal.close();pausedByUI=false}
radioModal.addEventListener('cancel',()=>{pausedByUI=false})

// ===== Interactive 3-Digit Car Child-Safety Lock Modal (Sydney) =====
const lockModal=$('lockModal')
let typedCode=''
function openLockModal(){
  keys.clear();stickX=stickY=0
  pausedByUI=true
  typedCode=''
  renderLockUI()
  lockModal.showModal()
}
function renderLockUI(){
  const chips=[
    st.clues.moon?'月 = 2':'月 = ?',
    st.clues.wind?'风 = 9':'风 = ?',
    st.clues.bear?'熊 = 5':'熊 = ?'
  ]
  $('lockClueSummary').textContent='已从北京客厅收集到的线索：'+chips.join('　｜　')+'\n（未找到的线索请按 Tab 回北京客厅探索！）'
  for(let i=0;i<3;i++)$('c'+i).textContent=typedCode[i]??'_'
}
const kp=$('keypad')
for(const d of ['1','2','3','4','5','6','7','8','9','0']){
  const b=document.createElement('button')
  b.textContent=d
  b.onclick=()=>{
    sound.blip(420+Number(d)*25)
    if(typedCode.length>=3)return
    typedCode+=d
    renderLockUI()
    if(typedCode.length===3){
      if(typedCode==='295'){
        st.lockOpened=true
        st.gullActive=true
        persist()
        sound.windowMotor()
        sound.seagull()
        sydney.updateCarRadioScreen(true,true,true)
        lockModal.close()
        pausedByUI=false
        story.celebrate('儿童安全锁已解除！','糟了——窗外的悉尼海鸥飞进来了！','🕊️')
        story.sayDialogue([
          {who:'bubu',place:'悉尼 · 前排中控',text:'咔哒！安全锁解开了！左侧车窗开始往下——哎呀！！'},
          {who:'gull',place:'悉尼 · 驾驶舱上空',text:'嘎嘎嘎！闪闪发光的小绿方块归我啦！'},
          {who:'bubu',place:'悉尼 · 前排中控',text:'糟了！那只淘气的悉尼海鸥把升窗开关电池叼走了，飞得好高够不到！'},
          {who:'meng',place:'北京 · 电波连线',text:'我有办法！我可以在北京电视前按 E 发出【金色电波闪光】引它低头看屏幕，你趁机踩右边方向盘按喇叭震晕它，再用红丝带（F）抢回来！'}
        ],updateHud)
      }else{
        sound.wrong()
        typedCode=''
        renderLockUI()
        say('滴滴——密码不对，好像还得回北京客厅找找月、风、熊三条线索。',2.8)
      }
    }
  }
  kp.append(b)
}
$('lockClear').onclick=()=>{typedCode='';renderLockUI()}
$('lockClose').onclick=()=>{lockModal.close();pausedByUI=false}
lockModal.addEventListener('cancel',()=>{pausedByUI=false})

// ===== Journal / Progressive Hint Button =====
$('journalBtn').onclick=()=>{
  const g=currentGuidance()
  const cps=[
    {label:'🇦🇺 悉尼后座起点',go:()=>{
      activeHero='bubu'
      heroes.bubu.pos.set(0,3.1,6.1);heroes.bubu.vel.set(0,0,0)
      sydney.shadowFollower.update(heroes.bubu.pos,.016,true)
      snapActiveCamera()
      updateHud()
    }},
    {label:'🇨🇳 北京客厅地毯',go:()=>{
      activeHero='meng'
      heroes.meng.pos.set(2.8,0,-3.2);heroes.meng.vel.set(0,0,0);heroes.meng.ballMode=false
      snapActiveCamera()
      updateHud()
    }}
  ]
  if(st.trunkOpen){
    cps.push({label:'🇦🇺 悉尼后备箱',go:()=>{
      activeHero='bubu'
      heroes.bubu.pos.set(0,2.8,14.0);heroes.bubu.vel.set(0,0,0)
      sydney.shadowFollower.update(heroes.bubu.pos,.016,true)
      snapActiveCamera()
      updateHud()
    }})
  }
  if(st.radioLinked){
    cps.push({label:'🇦🇺 悉尼前排驾驶舱',go:()=>{
      activeHero='bubu'
      heroes.bubu.pos.set(0,3.6,-4.2);heroes.bubu.vel.set(0,0,0)
      sydney.shadowFollower.update(heroes.bubu.pos,.016,true)
      snapActiveCamera()
      updateHud()
    }})
  }
  if(st.windowOpen){
    cps.push({label:'🇦🇺 悉尼海滨 100m 星光栈桥',go:()=>{
      activeHero='bubu'
      heroes.bubu.pos.set(0,.2,-38.0);heroes.bubu.vel.set(0,0,0);heroes.bubu.yaw=0;heroes.bubu.pitch=.2
      sydney.shadowFollower.update(heroes.bubu.pos,.016,true)
      snapActiveCamera()
      updateHud()
    }})
  }
  story.openJournal({
    title:'第一章 · 悉尼夜车',
    stageName:g.stage,
    nudgeHint:g.nudge,
    fullHint:g.full,
    buttonsCount:st.buttons.length,
    buttonsTotal:6,
    hasSydneyPhoto:st.photoSydney,
    hasBeijingPhoto:st.photoBeijing,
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

function pingObjective(){
  if(phase!=='play'||pausedByUI)return
  const isBubu=activeHero==='bubu'
  const from=heroes[activeHero].pos
  let target=null,tip=''
  if(isBubu){
    if(!st.gloveOpen){target=V(-4.8,4.6,-8.6);tip='红丝带指向：左侧副驾手套箱！'}
    else if(!st.radioLinked){tip='先按 Tab 切到北京客厅，把电视收音机调到 FM 98.6 吧！'}
    else if(!st.trunkOpen){target=V(0,4.8,10.5);tip='红丝带指向：后座中央扶手暗门（推开进后备箱）！'}
    else if(!st.hasFuse){target=V(-4.0,3.4,17.2);tip='红丝带指向：后备箱左侧的黄色 15A 备用保险丝！'}
    else if(!st.hasKey){target=st.visorDropped?V(4.2,5.9,-8.2):V(5.6,8.65,-9.2);tip=st.visorDropped?'红丝带指向：掉在中控台上的备用车钥匙！':'红丝带指向：前排右侧头顶遮阳板（勾小考拉 F 荡上去！）'}
    else if(!st.powerOn){target=V(0,4.8,-8.8);tip='红丝带指向：前排中控台（插钥匙和保险丝通电）！'}
    else if(!st.windowOpen){target=V(0,6.2,-7.6);tip='红丝带指向：偷走开关的悉尼海鸥（按 F 甩红丝带！）'}
    else if(from.z>-18&&from.y<10.2){target=V(-10.5,6.4,6.3);tip='红丝带指向：已降下的左后车窗（按 F 跃上车顶出发！）'}
    else{target=V(0,3.5,-104.5);tip='红丝带指向：100 米悉尼星光栈桥尽头的启航拱门！'}
    if(target)sydneyGuide.ping(from,target)
  }else{
    if(!st.antennaFixed){target=V(0,7.6,10.2);tip='红丝带指向：北京电视机顶的天线（按 F 拉直！）'}
    else if(!st.radioLinked){target=V(0,4.5,9.0);tip='红丝带指向：老式电视机前按 E 调频 FM 98.6！'}
    else if(!st.lockOpened){target=V(0,2.2,-8.6);tip='红丝带指向：客厅里的月光窗帘 / 电扇茶几 / 沙发底线索！'}
    else{tip='北京这边已帮布布打通电波啦，按 Tab 切回悉尼护送布布脱困吧！'}
    if(target)beijingGuide.ping(from,target)
  }
  sound.blip(560)
  if(tip)say('🎀 '+tip,2.8)
}
$('placeCard').style.cursor='pointer'
$('placeCard').title='点击或按 Q 放出红丝带寻路微光！'
$('placeCard').onclick=pingObjective

// ===== Active Lasso / Hoodie Strings (F / Right-Click) =====
function findBestHook(){
  if(phase!=='play'||pausedByUI||grapple)return null
  const hState=heroes[activeHero]
  const hookList=activeHero==='bubu'?sydney.stream.getActiveHooks(hState.pos,24):beijing.hooks
  const forward=V(-sin(hState.yaw),0,-cos(hState.yaw))
  let best=null,bestScore=Infinity
  for(const h of hookList){
    if(!h.active)continue
    const d=hState.pos.distanceTo(h.pos)
    if(d>h.radius||d<1.0)continue
    const dir=h.pos.clone().sub(hState.pos).normalize()
    const align=forward.dot(V(dir.x,0,dir.z).normalize())
    const sc=d-(align>0?align*3.2:-2.0)
    if(sc<bestScore){bestScore=sc;best=h}
  }
  return best
}

function fireLasso(){
  if(phase!=='play'||pausedByUI||grapple)return
  const h=findBestHook()
  if(!h){
    sound.ribbon()
    say(activeHero==='bubu'?'附近没有红丝带可勾的挂钩，走近发光圆环再按 F 试试~':'附近没有白帽绳挂钩，靠近发光圆环再按 F 试试~',2.0)
    return
  }
  sound.ribbon()
  const hs=heroes[activeHero]
  hs.rotY=Math.atan2(h.pos.x-hs.pos.x,h.pos.z-hs.pos.z)
  grapple={
    hero:activeHero,
    hook:h,
    start:time,
    dur:h.kind==='swing'?.58:.82,
    origin:hs.pos.clone()
  }
}

function updateGrapple(dt){
  if(!grapple)return false
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  const isBubu=grapple.hero==='bubu'
  const hs=heroes[grapple.hero]
  const cords=isBubu?sydneyRibbon:beijingCords
  const chestA=hs.pos.clone().add(V(-.16,isBubu?1.25:1.0,0))
  const chestB=hs.pos.clone().add(V(.16,isBubu?1.25:1.0,0))
  cords[0].join(chestA,grapple.hook.pos)
  cords[1].join(chestB,grapple.hook.pos)

  if(grapple.hook.kind==='swing'||grapple.hook.kind==='pierSwing'){
    let dest=grapple.hook.pos.clone().add(V(0,.5,0))
    if(grapple.hook.id==='koala-swing')dest.set(5.4,8.6,-9.0)
    else if(grapple.hook.id==='window-hook')dest.set(-6.5,11.0,6.3)
    else if(grapple.hook.id==='shelf-star')dest.set(-12.0,7.0,-4.2)
    else if(grapple.hook.id==='pier-swing')dest.set(0,.4,grapple.origin.z>-69.0?-74.5:-63.5)
    hs.pos.lerpVectors(grapple.origin,dest,smoothstep(t,0,1))
    hs.pos.y+=sin(t*PI)*(grapple.hook.kind==='pierSwing'?2.8:1.8)
    hs.vel.set(0,0,0)
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      sound.latch()
      if(dest.y>=10.5&&isBubu&&!roofEscapedTip){
        roofEscapedTip=true
        sound.discover()
        sydneyFx.pop(hs.pos.clone().add(V(0,1.2,0)),24,6)
        say('🌟 跃上悉尼夜车车顶啦！顺着车头引擎盖跳下码头，跑过 100 米海滨星光栈桥前往启航拱门！',4.4)
      }
    }
    return true
  }

  // Pull interactions (Glovebox, Antenna, Curtain, Gull Snatch)
  if(t>=1){
    const id=grapple.hook.id
    grapple=null
    cords.forEach(c=>c.visible=false)
    if(id==='glovebox'){
      st.gloveOpen=true
      sydney.hooks.find(h=>h.id==='glovebox').active=false
      persist()
      sound.latch()
      sydneyFx.pop(V(-5.8,4.0,-6.8),18,5)
      say('咔哒！红丝带拉开了手套箱，里面掉出一张写着频率的卡片和小手电！',3.6)
      updateHud()
    }else if(id==='antenna'){
      st.antennaFixed=true
      persist()
      sound.latch()
      beijing.updateBeijingTv(true,st.radioLinked)
      beijingFx.pop(V(0,7.8,10.2),18,5.5)
      story.celebrate('电视天线拉直啦！','走近老式电视按 E 调准悉尼频率','📡')
      updateHud()
    }else if(id==='curtain'){
      st.curtainOpen=true
      persist()
      sound.curtain()
      beijingFx.pop(V(12.2,5.0,-2.5),22,5.5)
      story.celebrate('北京的月光照进客厅！','快看看对面书架上浮现了什么荧光字！','🌙')
      updateHud()
    }else if(id==='gull-snatch'){
      st.gullDefeated=true
      st.windowOpen=true
      persist()
      sound.discover()
      sound.windowMotor()
      sydneyFx.pop(V(0,6.3,-7.6),28,7)
      story.watchReveal(V(2.5,7.2,5.5),V(-9.5,6.8,2.5),1.7)
      story.celebrate('抢回升窗开关！','左侧车窗缓缓降下，悉尼港的夜风吹进来啦！','🚗')
      story.sayDialogue([
        {who:'gull',place:'悉尼夜空',text:'嘎嘎——好厉害的红丝带！不抢啦不抢啦，祝你一路顺风！'},
        {who:'bubu',place:'悉尼 · 车厢内',text:'嗡嗡……左边后车窗真的降下去了！外面就是悉尼的星空和海风！'},
        {who:'meng',place:'北京 · 午夜客厅',text:'布布，快回到后座左边车窗，踩着绿箱子或用红丝带跃上车顶，顺着车头滑下 100 米海滨星光栈桥迎接启程时刻！'}
      ],updateHud)
    }
  }
  return true
}

// ===== Hero Exclusive Shift Abilities =====
function triggerHeroShift(){
  if(phase!=='play'||pausedByUI||grapple)return
  if(activeHero==='bubu'){
    const hs=heroes.bubu
    hs.stompTimer=.42
    sound.stomp()
    sydneyFx.pop(hs.pos.clone().add(V(0,.2,0)),10,3.8)
    // Check contextual bear heavy-push / stomp puzzles!
    // 1) Stomp Grey Blanket on backseat -> pop Hidden Button #0!
    if(!st.blanketStomped&&hypot(hs.pos.x-3.4,hs.pos.z-6.6)<2.3&&hs.pos.y>=2.8){
      st.blanketStomped=true
      sydney.buttons[0].hidden=false
      persist()
      sound.discover()
      sydneyFx.pop(V(3.4,4.5,6.6),22,6)
      story.celebrate('毯子褶皱里的发现！','一颗亮晶晶的红丝带纽扣滚了出来！','🎀')
    }
    // 2) Push open Trunk Hatch at center backseat backrest!
    if(!st.trunkOpen&&abs(hs.pos.x)<2.5&&hs.pos.z>8.2&&hs.pos.z<11.2&&hs.pos.y>=2.5){
      openTrunkHatch()
    }
    // 3) Stomp Sun Visor -> drop Spare Car Key!
    if(!st.visorDropped&&hypot(hs.pos.x-5.6,hs.pos.z+9.2)<2.6&&hs.pos.y>=7.8){
      dropSunVisor()
    }
    // 4) Blast Australian Car Horn on Steering Wheel!
    if(hypot(hs.pos.x-5.6,hs.pos.z+6.9)<3.2&&hs.pos.y>=4.5){
      blastHorn()
    }
  }else{
    // Mengmeng Plush Ball Mode toggle!
    const hs=heroes.meng
    if(hs.ballMode&&abs(hs.pos.x)<6.0&&hs.pos.z<-6.0&&hs.pos.z>-11.2&&hs.pos.y<1.2){
      say('沙发底下太矮啦，先滚出来再站起来哦~',2.0)
      return
    }
    hs.ballMode=!hs.ballMode
    sound.ball(hs.ballMode)
    if(!hs.ballMode)hs.vel.y=max(hs.vel.y,4.2)
    updateHud()
  }
}

function openTrunkHatch(){
  st.trunkOpen=true
  persist()
  sound.latch()
  sydneyFx.pop(V(0,4.5,10.5),20,5.5)
  story.celebrate('打开后备箱密室！','里面藏着行李箱、保险丝，还有一件珍贵的回忆…','🧳')
  updateHud()
}
function dropSunVisor(){
  st.visorDropped=true
  persist()
  sound.latch()
  sydneyFx.pop(V(5.6,8.4,-9.2),18,5)
  say('啪嗒！遮阳板翻下来，备用车钥匙掉到中控台上了！',3.2)
}
function blastHorn(){
  sound.horn()
  sydney.triggerHornVisual()
  if(st.gullActive&&!st.gullDefeated){
    const gullPos=sydney.seagull.root.position
    if(st.radioFlashing||gullPos.y<7.6){
      st.gullStunned=9.5
      sound.seagull()
      story.celebrate('喇叭震晕了悉尼海鸥！','趁它晕乎乎停在中控上方，快按 F 用红丝带抢回开关！','📣')
    }else{
      say('嘀——！海鸥飞得太高啦！先按 Tab 切到北京电视发【电波闪光】吸引它俯冲下来，再按喇叭震晕它！',3.6)
    }
  }else{
    say('嘀——！！双音汽车喇叭在悉尼的夜空里回响起来！',2.4)
  }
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
  const hs=heroes[activeHero]
  const p=hs.pos
  const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r

  if(activeHero==='bubu'){
    // 1) Pick up Frequency Card & Flashlight from opened glovebox
    if(st.gloveOpen&&!st.foundFreq&&near(-5.8,-6.6,3.4)){
      return offer('拿起频率卡与车载电筒',()=>{
        st.foundFreq=true
        persist()
        sound.discover()
        story.celebrate('获得《FM 98.6 频率卡》与小电筒！','按 Tab 切到北京客厅，帮萌萌调准频道！','📻')
        story.sayDialogue([
          {who:'bubu',place:'悉尼 · 副驾手套箱',text:'看！卡片上写着「FM 98.6 · BEIJING HOME」，还有一把暖暖的小手电筒！'},
          {who:'bubu',place:'悉尼 · 副驾手套箱',text:'只要北京家里把收音机调到 FM 98.6，我们一定能通上话！按 Tab 切换去北京客厅看看吧！'}
        ],updateHud)
      })
    }
    // 2) Push open Trunk Hatch
    if(!st.trunkOpen&&abs(p.x)<2.6&&p.z>8.0&&p.z<11.2&&p.y>=2.5){
      return offer('推开后座中央盖板（通往后备箱）',openTrunkHatch)
    }
    // 3) Collect Spare 15A Fuse in Trunk
    if(!st.hasFuse&&near(-4.0,17.2,2.6)&&p.y>=2.0){
      return offer('拾取黄色 15A 备用保险丝',()=>{
        st.hasFuse=true
        persist()
        sound.discover()
        story.celebrate('找到备用保险丝！',st.hasKey?'钥匙和保险丝都齐了！回前排中控通电吧！':'还差一把备用车钥匙，去前排头顶找找！','⚡')
        updateHud()
      })
    }
    // 4) Collect Real Polaroid #1 in Trunk (bubu-sydney.jpg!)
    if(!st.photoSydney&&near(7.2,17.8,2.8)&&p.y>=2.0){
      return offer('拾起珍藏拍立得（悉尼夜车）',()=>{
        st.photoSydney=true
        persist()
        sound.discover()
        sydneyFx.pop(V(7.2,3.6,17.8),24,6)
        story.celebrate('珍藏拍立得已收入手账！','打开 📖 手账 就能看到真实的悉尼夜车照片','📷')
        story.sayDialogue([
          {who:'bubu',place:'悉尼 · 后备箱',text:'这是我被留在悉尼那晚的照片……绿箱子和灰毯子都在旁边。'},
          {who:'bubu',place:'悉尼 · 后备箱',text:'没关系，把照片收进手账，等回到北京以后，我要给萌萌看我这一路走过的风景！'}
        ])
      })
    }
    // 5) Drop Sun Visor
    if(!st.visorDropped&&near(5.6,-9.2,2.6)&&p.y>=7.5){
      return offer('翻下遮阳板',dropSunVisor)
    }
    // 6) Pick up Spare Car Key
    if(st.visorDropped&&!st.hasKey&&near(4.2,-8.2,3.0)&&p.y>=4.5){
      return offer('拾取备用车钥匙',()=>{
        st.hasKey=true
        persist()
        sound.discover()
        story.celebrate('拿到备用车钥匙！',st.hasFuse?'钥匙和保险丝都齐了！去中控收音机前通电吧！':'还差一枚保险丝，去后排中央推开盖板看看后备箱！','🔑')
        updateHud()
      })
    }
    // 7) Steering Wheel Car Horn
    if(near(5.6,-6.9,3.0)&&p.y>=4.5){
      return offer('按响汽车双音喇叭！',blastHorn)
    }
    // 8) Center Car Radio / Ignition / Safety Lock
    if(near(0,-7.2,3.4)&&p.y>=3.0){
      if(!st.radioLinked){
        return offer('查看车载收音机',()=>{
          say(st.foundFreq?'屏幕还没亮——按 Tab 去北京客厅，把电视调到 FM 98.6 吧！':'屏幕写着 NO SIGNAL，先去左边手套箱找找频率线索吧。',3.2)
        })
      }
      if(!st.powerOn){
        return offer('插入钥匙与保险丝通电',()=>{
          if(!st.hasKey||!st.hasFuse){
            const miss=[!st.hasKey?'备用车钥匙（遮阳板）':'',!st.hasFuse?'黄色保险丝（后备箱）':''].filter(Boolean).join(' 和 ')
            say('还缺少：'+miss+'，找齐就能给车窗通电啦！',3.4)
            return
          }
          st.powerOn=true
          persist()
          sound.discover()
          sydney.updateCarRadioScreen(true,true,false)
          story.celebrate('汽车 ACC 通电成功！','发现儿童安全锁，需要北京家里的 3 位密码！','🔋')
          story.sayDialogue([
            {who:'bubu',place:'悉尼 · 驾驶舱',text:'通电啦！可是中控屏跳出了「儿童安全锁」，需要输入【月 · 风 · 熊】三位车主密码！'},
            {who:'meng',place:'北京 · 午夜客厅',text:'交给我！客厅里一定藏着当年去澳洲租车的线索。我这就按 Tab 在北京找月光、微风和考拉的提示！'}
          ],updateHud)
        })
      }
      if(!st.lockOpened){
        return offer('输入 3 位儿童安全锁密码',openLockModal)
      }
    }
    // 9) Glovebox E fallback hint
    if(!st.gloveOpen&&near(-5.8,-6.9,3.4)){
      return offer('用红丝带拉开手套箱',fireLasso)
    }
    // 10) Chat with Captain Penguin 企企 at the end of the 100m Sydney Pier!
    if(near(5.4,-102.0,4.2)&&p.y<2.0){
      return offer('和企鹅船长 企企 挥手启程！',()=>{
        if(!st.completed){triggerRoofEnding();return}
        say('企企船长：嘎嘎！帆船「红丝带号」已经在前面港湾等你啦，准备去第二章大航海吧！⛵',3.4)
      })
    }
  }else{
    // ===== BEIJING LIVING ROOM INTERACTIONS =====
    // 1) Vintage TV / Radio Console
    if(near(0,8.2,3.8)){
      if(!st.antennaFixed){
        return offer('用白帽绳拉直电视天线',fireLasso)
      }
      if(st.gullActive&&!st.gullDefeated){
        return offer('向悉尼发送【金色电波闪光】引诱海鸥！',()=>{
          st.radioFlashing=true
          st.radioFlashTimer=8.0
          sound.radioLock()
          sydney.updateCarRadioScreen(true,true,true,true)
          beijing.updateBeijingTv(true,true,true)
          story.celebrate('电波闪光已送达悉尼！','快按 Tab 切回布布，趁海鸥飞低按方向盘喇叭震晕它！','✨')
        })
      }
      return offer(st.radioLinked?'查看 FM 98.6 连线收音机':'转动收音机调频旋钮',openRadioModal)
    }
    // 2) Turn on Retro Standing Fan -> Blows flyers off coffee table!
    if(!st.fanOn&&near(-6.6,1.2,3.0)){
      return offer('打开复古落地电风扇',()=>{
        st.fanOn=true
        persist()
        sound.fan()
        beijingFx.pop(V(0,2.5,1.2),20,5.5)
        story.celebrate('呼呼——传单全被吹飞了！','快去茶几上看看露出来的租车小票！','🌀')
      })
    }
    // 3) Read Rental Receipt on Coffee Table (Clue #2: 风 = 9)
    if(st.fanOn&&!st.clues.wind&&near(0,1.2,3.8)){
      return offer('查看悉尼租车小票（线索：风）',()=>{
        st.clues.wind=true
        persist()
        sound.discover()
        story.celebrate('发现密码线索 #2：风 · 9','悉尼租车小票背面写着安全锁第二位数字！','🧾')
        updateHud()
      })
    }
    // 4) Read UV Moonlight Glow-Ink on Bookshelf (Clue #1: 月 = 2)
    if(st.curtainOpen&&!st.clues.moon&&near(-10.5,-4.2,3.6)&&p.y<4.5){
      return offer('辨认月光荧光贴纸（线索：月）',()=>{
        st.clues.moon=true
        persist()
        sound.discover()
        story.celebrate('发现密码线索 #1：月 · 2','月光照出了书架上的悉尼隐形荧光数字！','🌙')
        updateHud()
      })
    }
    // 5) Pick up Koala Keychain under Sofa (Clue #3: 熊 = 5)
    if(!st.clues.bear&&near(0,-8.8,2.6)&&p.y<1.2){
      return offer('捡起沙发底的澳洲考拉扣（线索：熊）',()=>{
        st.clues.bear=true
        persist()
        sound.discover()
        beijingFx.pop(V(0,.8,-8.8),18,5)
        story.celebrate('发现密码线索 #3：熊 · 5','考拉钥匙扣背面刻着数字 5！','🐨')
        updateHud()
      })
    }
    // 6) Collect Polaroid #2 on top of Tall Bookshelf!
    if(!st.photoBeijing&&near(-12.1,-2.0,3.2)&&p.y>=6.0){
      return offer('拾起珍藏拍立得（重逢的约定）',()=>{
        st.photoBeijing=true
        persist()
        sound.discover()
        beijingFx.pop(V(-12.1,7.5,-2.0),24,6)
        story.celebrate('高书架顶的隐藏拍立得！','手账里多了一张期待布布回家的温暖合照','📷')
      })
    }
    // 7) Talk to Bear Brother
    if(near(bro.root.position.x,bro.root.position.z,3.2)){
      return offer('和熊哥哥聊聊天',()=>{
        const g=currentGuidance()
        story.sayDialogue([
          {who:'bro',place:'北京 · 午夜客厅',text:'布布一直最爱护它脖子上的大红蝴蝶结。别担心，只要咱们俩半球配合好，一定能接它回家！'},
          {who:'bro',place:'北京 · 午夜客厅',text:'提示一下：'+g.nudge}
        ])
      })
    }
  }
}

// ===== Chapter 1 Grand Sydney Harbourfront Pier Departure Finale =====
function triggerRoofEnding(){
  if(phase==='ending')return
  st.completed=true
  persist()
  phase='ending'
  endingTime=0
  endingShotTaken=false
  activeHero='bubu'
  heroes.bubu.pos.set(0,.1,-103.5)
  heroes.bubu.rotY=PI
  $('hud').hidden=true
  $('reticle').hidden=true
  sound.finaleChord()
  sydneyFx.pop(V(0,3.2,-104.0),38,8.5)

  story.sayDialogue([
    {who:'bubu',place:'悉尼 · 100m 星光海滨栈桥尽头',text:'呼——爬出车窗、跑过百米海滨栈桥啦！你看正前方，是巨大的悉尼港大桥、歌剧院和漫天南半球的星星！'},
    {who:'bro',name:'企鹅船长 企企',place:'悉尼港启航栈桥',text:'嘎嘎！勇敢的红丝带小熊，欢迎来到达令港！「红丝带号」小帆船已经在前方的灯塔航道等你启航啦！'},
    {who:'meng',place:'北京 · 窗边挥手',text:'布布！我们顺着电波一直在等你！下一站跟着灯塔光束横渡 340 米悉尼港向北出发吧！'},
    {who:'bubu',place:'悉尼 · 100m 星光海滨栈桥',text:'嗯！红丝带系好，出发！9,000 公里一步一步走，我一定会回到北京的家！'}
  ],()=>{
    showEndingCard()
  })
}

function showEndingCard(){
  const body=
    '布布成功逃出深夜的悉尼黑色汽车，翻越车顶与引擎盖、一路奔过 100 米星光海滨栈桥，站在启航拱门前望见了璀璨的悉尼港大桥与歌剧院！\n'+
    '跨越 9,000 公里的南北半球电波已经连通——回家的第一站圆满启程！\n\n'+
    '🎀 红丝带纽扣收集：'+st.buttons.length+' / 6\n'+
    '📷 珍藏拍立得回忆：'+((st.photoSydney?1:0)+(st.photoBeijing?1:0))+' / 2\n'+
    '🗺️ 航线进度：第 1 / 6 站（悉尼夜车与星光栈桥 ✓ → 下一站：340m 悉尼港灯塔大航海）'
  $('endBody').textContent=body
  const btns=$('endBtns')
  btns.replaceChildren()
  const makeBtn=(label,fn,gold)=>{
    const b=document.createElement('button')
    b.textContent=label
    if(gold)b.className='gold'
    b.onclick=()=>{$('endModal').close();fn()}
    btns.append(b)
  }
  makeBtn(isStoryStarted('ocean')?'前往第二章 · 悉尼港灯塔大航海 ⛵':'✨ 踏入未知的第 02 章 →',()=>location.href='./harbour.html',true)
  makeBtn('继续自由收集剩余纽扣',()=>{
    phase='play'
    $('hud').hidden=false
    updateHud()
  })
  makeBtn('打开 📖 布布回家手账',()=>{
    phase='play'
    $('hud').hidden=false
    updateHud()
    $('journalBtn').click()
  })
  makeBtn('回萌萌的家',()=>location.href='./index.html')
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
    const hs=heroes[activeHero]
    if(activeHero==='meng'&&hypot(hs.pos.x-bro.root.position.x,hs.pos.z-bro.root.position.z)<3.6){
      beijingFx.pop(hs.pos.clone().add(V(0,1.4,0)),18,4.8)
      sound.discover()
      say('萌萌紧紧抱了抱熊哥哥：放心，我们一定把布布从悉尼接回家 ♥',2.8)
    }else{
      ;(activeHero==='bubu'?sydneyFx:beijingFx).pop(hs.pos.clone().add(V(0,1.5,0)),14,4.2)
      sound.blip(activeHero==='bubu'?360:520)
      say(activeHero==='bubu'?'布布摇了摇红丝带和爱心耳牌，给自己打气：加油回家！♥':'萌萌冲着电波挥挥小爪子：布布，我们一直在听你说话！✨',2.5)
    }
    return
  }
  if(code==='ShiftLeft'||code==='ShiftRight'){triggerHeroShift();return}
  if(code==='Space'){heroes[activeHero].jumpBuf=.14}
  if(code==='KeyJ'){$('journalBtn').click()}
}

onkeydown=e=>{
  if(e.code==='Tab'&&phase==='play'&&!pausedByUI)e.preventDefault()
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&!$('radioModal').open)e.preventDefault()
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
      onMove(a.clientX-lx,a.clientY-ly,a)
      lx=a.clientX;ly=a.clientY
    }
    el.onlostpointercapture=()=>{el.onpointermove=null;onEnd?.()}
  }
}
bindDrag(canvas,(dx,dy)=>{
  if(phase!=='play'||pausedByUI)return
  const hs=heroes[activeHero]
  hs.yaw-=dx*.0075
  hs.pitch=clamp(hs.pitch+dy*.005,-.06,1.15)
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
  const worldObj=isBubu?sydney:beijing
  const hs=heroes[activeHero]
  const p=hs.pos
  const ballOn=!isBubu&&hs.ballMode

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')
  const len=hypot(inX,inZ)
  const moving=len>.12
  const inCarCabin=isBubu&&(abs(p.x)<10.2&&p.z>-11.6&&p.z<19.4&&p.y<10.0)
  const speed=isBubu?(inCarCabin?5.8:8.6):(ballOn?6.8:5.8)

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
    hs.vel.y=isBubu?12.0:(ballOn?11.6:11.2)
    hs.ground=false;hs.coyote=0;hs.jumpBuf=0
    sound.jump(isBubu)
    ;(isBubu?sydneyJuice:beijingJuice).jump(isBubu?bubu.root:meng.root,p)
  }
  hs.vel.y=max(-24,hs.vel.y-24.5*dt)

  const radius=isBubu?.54:(ballOn?.44:.42)
  const height=isBubu?2.05:(ballOn?.84:1.82)
  const hits=b=>
    p.x+radius>b.min.x&&p.x-radius<b.max.x&&
    p.z+radius>b.min.z&&p.z-radius<b.max.z&&
    p.y<b.max.y-.04&&p.y+height>b.min.y+.04

  const activeSolids=isBubu?sydney.stream.getActiveSolids(p,12):beijing.solids
  const limXMin=isBubu?(st.windowOpen?-25.0:-10.0):-13.2
  const limXMax=isBubu?(st.windowOpen?25.0:10.0):13.2
  const limZMin=isBubu?(st.windowOpen?-111.5:-11.4):-11.2
  const limZMax=isBubu?(st.windowOpen?21.5:19.0):11.2

  const ox=p.x
  p.x=clamp(p.x+hs.vel.x*dt,limXMin,limXMax)
  if(activeSolids.some(hits)){p.x=ox;hs.vel.x=0}

  const oz=p.z
  p.z=clamp(p.z+hs.vel.z*dt,limZMin,limZMax)
  if(activeSolids.some(hits)){p.z=oz;hs.vel.z=0}

  // Safety anti-stuck check: if Bubu ever clips into the under-trunk zone inside car (abs(x)<10.2, z > 9.6, y < 2.2), lift onto backseat!
  if(isBubu&&abs(p.x)<10.2&&p.z>9.6&&p.z<19.5&&p.y<2.2){
    p.y=3.05;p.z=min(p.z,9.2);hs.vel.y=0
  }

  // Floor & Roof detection (Exterior pier uses -4 ocean floor when over open water!)
  const insideCarFoot=isBubu&&abs(p.x)<10.7&&p.z>-12.2&&p.z<19.8
  let floorY=insideCarFoot||!isBubu?0:-4.0
  let hitSofa=false
  for(const b of activeSolids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.42&&b.max.y>floorY){
        floorY=b.max.y
        hitSofa=b.tag==='sofa'
      }
    }
  }
  // Car exterior roof surface (when climbing out the lowered window!)
  if(isBubu&&st.windowOpen&&p.y>=10.0&&abs(p.x)<10.7&&p.z>-10.4&&p.z<12.6){
    floorY=max(floorY,10.78)
  }

  p.y+=hs.vel.y*dt
  if(p.y<=floorY){
    const impact=-hs.vel.y
    const wasAir=!hs.ground
    p.y=floorY
    hs.vel.y=0
    hs.ground=true
    if(wasAir&&impact>4.5){(isBubu?sydneyJuice:beijingJuice).land(isBubu?bubu.root:meng.root,p)}
    // Beijing Bouncy Sofa reaction!
    if(!isBubu&&hitSofa&&(impact>3.5||hs.jumpBuf>0||keys.has('Space'))){
      hs.vel.y=ballOn?17.0:14.6
      hs.ground=false
      hs.jumpBuf=0
      beijing.triggerSofaBounce()
      sound.bounce()
      beijingFx.pop(V(p.x,p.y+.2,p.z),10,4)
    }
  }else{
    hs.ground=false
  }

  // Gentle splash rescue if Bubu hops off the Sydney Harbour Boardwalk into open water!
  if(isBubu&&p.y<-.6){
    sound.stomp()
    const safeZ=p.z<-69.0?clamp(p.z,-101,-73.5):clamp(p.z,-64.5,-24.0)
    p.set(0,.4,safeZ)
    hs.vel.set(0,4.5,0)
    say('咕嘟！悉尼港的海水好凉呀，先回到星光木栈桥上吧~',2.4)
  }

  // Cheerful rooftop escape cue when first climbing onto the Car Roof!
  if(isBubu&&st.windowOpen&&!roofEscapedTip&&p.y>=10.55&&abs(p.x)<10.2){
    roofEscapedTip=true
    sound.discover()
    sydneyFx.pop(p.clone().add(V(0,1.2,0)),24,6)
    say('🌟 爬上悉尼夜车车顶啦！顺着车头引擎盖滑下码头，沿 100 米海滨星光栈桥冲向启航拱门！',4.4)
  }

  // Reach the Glowing Departure Arch at the tip of the 100m Sydney Harbourfront Pier!
  if(isBubu&&st.windowOpen&&!st.completed&&p.z<=-100.5&&abs(p.x)<10.0&&p.y<3.5){
    triggerRoofEnding()
    return
  }

  // Collect Red-Ribbon Buttons in current world!
  for(const bt of worldObj.buttons){
    if(!bt.hidden&&!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<1.55){
      bt.collected=true
      if(!st.buttons.includes(bt.id))st.buttons.push(bt.id)
      persist()
      sound.discover()
      ;(isBubu?sydneyFx:beijingFx).pop(V(bt.x,bt.y,bt.z),22,6)
      story.celebrate('找到红丝带纽扣！('+st.buttons.length+'/6)',bt.label,'🎀')
      updateHud()
    }
  }

  // Update visual actors & shadows
  const spd=hypot(hs.vel.x,hs.vel.z)
  if(isBubu){
    hs.stompTimer=max(0,hs.stompTimer-dt)
    bubu.root.position.copy(p)
    bubu.root.rotation.y=hs.rotY
    bubu.animate(time,dt,spd>.25,!hs.ground,false,hs.stompTimer>0?'stomp':'',{speed:spd,wind:st.windowOpen?.45:0})
    bubuShade.position.set(p.x,floorY+.035,p.z)
    // Flashlight beam once found!
    bubuTorch.intensity=st.foundFreq?45:0
    bubuTorch.position.set(p.x,p.y+1.4,p.z)
    bubuTorch.target.position.set(p.x+sin(hs.rotY)*6,p.y+.6,p.z+cos(hs.rotY)*6)
  }else{
    meng.root.visible=!ballOn
    mengBall.visible=ballOn
    if(ballOn){
      mengBall.position.set(p.x,p.y+.52,p.z)
      mengBall.rotation.y=hs.rotY
      mengBall.rotation.x+=spd*dt*2.2
    }else{
      meng.root.position.copy(p)
      meng.root.rotation.y=hs.rotY
      meng.animate(time,dt,spd>.25,!hs.ground,false,'',{speed:spd})
    }
    mengShade.position.set(p.x,floorY+.035,p.z)
    bro.animate(time,dt,false,false,false,hypot(p.x-bro.root.position.x,p.z-bro.root.position.z)<4.5?'wave':'')
  }

  checkInteractions()
}

// ===== Camera Controller (Cozy Car Interior -> Panoramic 62° Sydney Harbourfront Exterior!) =====
function setFov(targetFov,dt){
  const next=damp(camera.fov,targetFov,5,dt)
  if(abs(next-camera.fov)>.03){
    camera.fov=next
    camera.updateProjectionMatrix()
  }
}

function updateCamera(dt){
  if(phase==='title'){
    setFov(BASE_FOV,dt)
    camera.position.set(3.4+sin(time*.35)*.6,5.8,1.2)
    camera.lookAt(-.4,4.2,7.2)
    bubu.root.position.set(0,3.05,7.2)
    bubu.root.rotation.y=PI+.2
    bubu.animate(time,dt,false,false,false,'sit')
    return
  }
  if(phase==='ending'){
    setFov(60,dt)
    endingTime+=dt
    const ang=sin(endingTime*.32)*.42
    const desired=V(sin(ang)*11.5,5.2,-92.0)
    camera.position.lerp(desired,1-Math.exp(-3.2*dt))
    camera.lookAt(0,5.0,-125.0)
    bubu.root.position.set(0,.1,-103.5)
    bubu.animate(time,dt,false,false,false,'cheer',{wind:1.0})
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(sydney.scene,camera)
      rememberMoment('sydney-roof','悉尼夜港星光栈桥 · 启程回北京',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  const isBubu=activeHero==='bubu'
  const hs=heroes[activeHero]
  const p=hs.pos
  const inCarCabin=isBubu&&(abs(p.x)<10.3&&p.z>-11.8&&p.z<19.5&&p.y<10.0)
  const inTrunk=inCarCabin&&p.z>11.0
  const underCar=inCarCabin&&p.y<1.5
  const underSofa=!isBubu&&p.z<-6.2&&p.y<1.2
  const exteriorBubu=isBubu&&!inCarCabin

  setFov(exteriorBubu?62:BASE_FOV,dt)
  const dist=exteriorBubu?10.6:inTrunk?4.6:underCar||underSofa?3.8:isBubu?6.1:6.6
  const effPitch=underCar||underSofa?clamp(hs.pitch,-.02,.22):hs.pitch
  const focus=p.clone().add(V(0,underSofa?.65:exteriorBubu?1.8:isBubu?1.35:1.2,0))
  const dir=V(sin(hs.yaw)*cos(effPitch),sin(effPitch),cos(hs.yaw)*cos(effPitch)).normalize()
  let safeDist=dist
  if(!exteriorBubu){
    const worldObj=isBubu?sydney:beijing
    const ray=new T.Ray(focus,dir)
    for(const b of worldObj.solids){
      if(b.tag==='sofa'&&underSofa)continue
      const hit=ray.intersectBox(b,V())
      if(hit)safeDist=min(safeDist,max(.9,hit.distanceTo(focus)-.28))
    }
  }
  const desired=focus.clone().addScaledVector(dir,safeDist)

  if(isBubu){
    if(inCarCabin){
      desired.x=clamp(desired.x,-9.5,9.5)
      if(p.z<10.3)desired.z=clamp(desired.z,-11.0,9.55)
      else desired.z=clamp(desired.z,11.4,18.8)
      desired.y=clamp(desired.y,.55,9.5)
    }else{
      desired.y=max(1.2,desired.y)
    }
  }else{
    desired.x=clamp(desired.x,-13.0,13.0)
    desired.z=clamp(desired.z,-11.0,11.0)
    desired.y=clamp(desired.y,.5,10.5)
  }

  hs.camPos.lerp(desired,1-Math.exp(-(exteriorBubu?7:10)*dt))
  hs.camLook.lerp(focus,1-Math.exp(-12*dt))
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
  if(phase==='play'){bgm.start();bgm.setMood(activeHero==='bubu'?'sydney':'beijing')}
  sydneyGuide.update(dt)
  beijingGuide.update(dt)
  sydneyJuice.step([bubu.root],dt)
  beijingJuice.step([meng.root],dt)
  if(time>noticeUntil)$('line').hidden=true

  // Cross-hemisphere transient timers
  if(st.radioFlashTimer>0){
    st.radioFlashTimer=max(0,st.radioFlashTimer-dt)
    if(st.radioFlashTimer===0){
      st.radioFlashing=false
      sydney.updateCarRadioScreen(st.radioLinked,st.powerOn,st.lockOpened,false)
      beijing.updateBeijingTv(st.antennaFixed,st.radioLinked,false)
    }
  }
  if(st.gullStunned>0)st.gullStunned=max(0,st.gullStunned-dt)

  const sydneyFocus=phase==='title'?V(0,3,6):heroes.bubu.pos
  sydney.update(time,dt,st,sydneyFocus)
  beijing.update(time,dt,st)
  sydneyFx.update(dt)
  beijingFx.update(dt)

  if(phase==='play'&&!pausedByUI){
    stepHero(dt)
    updateHud()
  }
  updateCamera(dt)
  updateReticle()

  const activeScene=(phase==='title'||phase==='ending'||activeHero==='bubu')?sydney.scene:beijing.scene
  renderer.render(activeScene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
