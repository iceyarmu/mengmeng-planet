import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildStorybookWorld} from './storybook-world.js'
import {createStorybookSound} from './storybook-sound.js'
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
const camera=new T.PerspectiveCamera(BASE_FOV,1,.1,650)
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

// ===== Audio & Shared Story Core =====
const sound=createStorybookSound()
const bgm=createStoryBgm('book')
let pausedByUI=false
const story=createStoryCore({
  chapterId:'book',
  sound,
  onPauseChange(p){
    pausedByUI=p
    if(p){keys.clear();stickX=stickY=0}
  }
})

// ===== Build 3D Beijing Study Desk + Giant Live-Canvas Resonance Sea-Chart =====
const world=buildStorybookWorld()
upgradeScene(renderer,world.scene,{exposure:.94,envIntensity:.14})
const guide=createWayfinder(world.scene)
const juice=createJumpJuice(world.scene)

// ===== 3D Mengmeng on Beijing Study Desk =====
const meng=travelActor(world.scene,0)
const mengShade=disc(world.scene,new T.MeshBasicMaterial({color:0x2b1929,transparent:true,opacity:.3}),0,0,0,.5,.012)
mengShade.castShadow=false

const plushMap=new T.TextureLoader().load(plushUrl)
plushMap.colorSpace=T.SRGBColorSpace
plushMap.wrapS=plushMap.wrapT=T.RepeatWrapping;plushMap.repeat.set(3,2)
const ballFur=new T.MeshStandardMaterial({color:0xb88360,map:plushMap,bumpMap:plushMap,bumpScale:.03})
const mengBall=group(world.scene)
ball(mengBall,ballFur,0,0,0,.52,.5,.52)
const hBand=new T.Mesh(new T.TorusGeometry(.47,.11,10,24),new T.MeshStandardMaterial({color:0x138ee5}))
hBand.rotation.x=PI/2;mengBall.add(hBand)
for(const s of [-1,1]){
  ball(mengBall,ballFur,s*.32,.38,0,.15,.15,.09)
  ball(mengBall,0x694131,s*.33,.39,.04,.08,.08,.05)
}
mengBall.visible=false

// 3D Pink Magic Eraser prop
const eraserProp=group(world.scene)
box(eraserProp,0xff82a9,0,0,0,.9,.35,.5,.08)
box(eraserProp,0x4988e0,.25,0,0,.4,.37,.52,.04)
eraserProp.visible=false

// Dual White Hoodie Strings for 3D Mengmeng
function makeCord(){
  const m=disc(world.scene,new T.MeshBasicMaterial({color:0xffffff}),0,0,0,.03,1)
  m.castShadow=false;m.visible=false
  m.join=(a,b)=>{
    m.visible=true;m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
  }
  return m
}
const cords=[makeCord(),makeCord()]

// Sparkle Burst FX
const fxList=Array.from({length:36},(_,i)=>{
  const m=box(world.scene,[0xffe478,0xff6e8a,0x7af4ff,0xffffff][i%4],0,0,0,.15,.15,.15,.03)
  m.castShadow=false;m.visible=false
  return {mesh:m,vel:V(),age:99,life:.9}
})
function burst3D(origin,count=20,speed=6.5){
  let n=0
  for(const pt of fxList){
    if(n>=count)break
    pt.mesh.visible=true;pt.mesh.position.copy(origin)
    const a=Math.random()*PI*2
    pt.vel.set(cos(a)*speed*(.4+Math.random()*.7),(.45+Math.random()*.8)*speed,sin(a)*speed*(.4+Math.random()*.7))
    pt.age=0;pt.life=.65+Math.random()*.45;n++
  }
}
function updateFx(dt){
  for(const pt of fxList){
    if(!pt.mesh.visible)continue
    pt.age+=dt
    if(pt.age>=pt.life){pt.mesh.visible=false;continue}
    pt.vel.y-=14*dt
    pt.mesh.position.addScaledVector(pt.vel,dt)
    pt.mesh.rotation.x+=dt*7;pt.mesh.rotation.y+=dt*5
    pt.mesh.scale.setScalar(1-pt.age/pt.life)
  }
}

// ===== Persistent Chapter 3 State (v2 — clean progression & strict per-page rules!) =====
const saveKey='mengmeng.story.book.v2'
let st={
  page:0,               // 0=Page 1 (South Pacific), 1=Page 2 (Equator 0°), 2=Page 3 (North Pacific -> Flight to Beijing)
  maxPage:0,
  inkErased:false,
  wordOpenPlaced:false,
  bookTilt:0,           // -1=Left tilt (right wedge lifts right), 0=Flat, +1=Right tilt (left wedge lifts left)
  crateX:260,
  crateSwitchPressed:false,
  crossedEquator:false,
  globeSpun:false,
  wordClearPlaced:false,
  bridgeProfile:null,
  bridgeImage:null,
  carrying:null,
  photoDesk:false,
  photoBook:false,
  buttons:[],
  completed:false
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(st,raw,{carrying:null,bookTilt:0})
}catch{}

// Sanitize strict progression invariants so saved state can never violate story order
if(st.maxPage<2){st.bridgeProfile=null;st.bridgeImage=null}
if(!st.wordClearPlaced){st.bridgeProfile=null;st.bridgeImage=null}
if(st.page>st.maxPage)st.page=st.maxPage

function persist(){
  const clean={...st,carrying:null}
  try{localStorage.setItem(saveKey,JSON.stringify(clean))}catch{}
  saveStoryProgress('book',{
    completed:st.completed,
    buttons:st.buttons,
    keepsakes:st.completed?['flight-boarding-pass']:[]
  })
}

let bridgeImgObj=null
function loadBridgeImage(dataUrl){
  if(!dataUrl){bridgeImgObj=null;return}
  const img=new Image()
  img.onload=()=>{bridgeImgObj=img}
  img.src=dataUrl
}
if(st.bridgeImage)loadBridgeImage(st.bridgeImage)
if(st.bridgeProfile)world.rebuildOrigamiBridge(st.bridgeProfile)
for(const b of world.buttons)if(st.buttons.includes(b.id))b.collected=true

// ===== Dual-Dimension Hero States =====
const bubu2D={x:135,y:495,vx:0,vy:0,ground:true,dir:1,walkPhase:0}
const meng3D={
  pos:V(0,0,7.6),vel:V(),yaw:0,pitch:.16,rotY:PI,
  ground:true,coyote:0,jumpBuf:0,ballMode:false,eraseTimer:0,
  camPos:V(0,5.2,17.5),camLook:V(0,2.4,1.0)
}
meng.root.position.copy(meng3D.pos)
meng.root.rotation.y=PI

let mode='2d' // '2d' (Bubu on Pacific Sea-Chart) | '3d' (Mengmeng on Beijing Desk)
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

// ===== Strict Page Turning (only to unlocked pages; resets book tilt cleanly!) =====
function setPage(nextPage,resetBubu=true){
  const p=clamp(nextPage,0,st.maxPage)
  if(p!==st.page){
    st.page=p
    st.bookTilt=0
    world.triggerPageFlip()
    sound.pageFlip()
    persist()
  }
  if(resetBubu){
    bubu2D.x=125
    bubu2D.y=st.page===2?458:495
    bubu2D.vx=bubu2D.vy=0;bubu2D.ground=true;bubu2D.dir=1
  }
  updateHud()
}

// ===== Guidance & Progressive 2-Stage Hints =====
function currentGuidance(){
  if(st.completed){
    return {
      stage:'布布已搭上飞往北京的国际航班！（自由探索模式）',
      goal:'可以在 3 页航海图与 3D 书桌间自由探索，集齐全部 6 枚红丝带纽扣与 2 张拍立得！',
      nudge:'3 页航海图各藏 1 枚纽扣（第 1 页高台擦墨、第 2 页把书向左倾垫箱上左云、第 3 页画高拱桥碰空中纽扣）；3D 书桌也有 3 枚。',
      full:'2D：第 1 页高台、第 2 页在 3D 书右侧边缘垫木楔向左倾书再跳左云、第 3 页把桥画高碰到中间纽扣。3D：铅笔筒顶、辞典山顶、缩球钻进前方抽屉缝！'
    }
  }
  if(st.page===0){
    if(!st.inkErased||!st.wordOpenPlaced){
      return {
        stage:'第一页 · 告别悉尼 · 距离 1,200 km',
        goal:'按 Tab 切到 3D 北京书桌：用橡皮擦擦掉打翻的黑墨，并搬来词语积木【敞开】替换【关闭】！',
        nudge:'书桌左前方有个打翻的墨水瓶，走上绘本按 E 擦掉墨水；再去左边彩色铅笔森林顶找金色积木！',
        full:'按 Tab 切到 3D 萌萌：1) 走上绘本按 E 擦掉黑墨；2) 踩书叠或按 F 荡上彩色铅笔筒顶抱起【敞开】，放到绘本北边发光圆环替换【关闭】！再按 Tab 回 2D 穿过海门驶向赤道！'
      }
    }
    return {
      stage:'第一页 · 南太平洋北上洋流已打通！',
      goal:'按 Tab 切回 2D 航海图，护送布布穿过海门驶向赤道（第二页）！',
      nudge:'石门已经大大敞开，按 Tab 回 2D 让布布一路向右驶入星门吧！',
      full:'按 Tab 切到 2D 布布，按 D 向右走过敞开的石门，碰触最右边的金色星门翻到第二页赤道！'
    }
  }
  if(st.page===1){
    if(!st.crateSwitchPressed){
      return {
        stage:'第二页 · 跨越 0° 赤道线 · 距离 4,500 km',
        goal:'按 Tab 切到 3D 书桌，站在绘本【左侧边缘】垫木楔抬高左缘（让书向右倾），把 2D 风车箱滑上赤道开关！',
        nudge:'走到 3D 绘本的左边缘按 E 塞入木楔把左边垫高，整本书就会向右倾斜，箱子会咕噜噜滑向赤道另一侧的开关！（站在右边缘垫高则向左倾，能垫脚拿左云隐藏纽扣哦）',
        full:'按 Tab 切到 3D 萌萌：走到绘本【左边缘】发光蓝点处按 E 垫木楔抬高左边（绘本向右倾），2D 里的暖流风车箱就会跨过 0° 赤道线滑到右边压下金色开关，盛开两朵北半球彩虹云！'
      }
    }
    return {
      stage:'第二页 · 跨越赤道！已进入北半球！',
      goal:'按 Tab 切回 2D 航海图，踩着彩虹云跃入星门驶向西太平洋（第三页）！',
      nudge:'赤道暖流风车已启动，按 Tab 回 2D 踩着两朵彩虹云跳上右上角星门吧！',
      full:'按 Tab 切回 2D 布布，向右走依次跳上两朵彩虹云，进入右上方的金色星门翻到第三页！'
    }
  }
  if(!st.wordClearPlaced){
    return {
      stage:'第三页 · 北太平洋墨水风暴 · 距离 7,400 km',
      goal:'切到 3D 书桌转动复古地球仪点亮北京航线，解锁并搬运【晴空】积木驱散风暴！',
      nudge:'先去 3D 书桌右后方按 E 转动复古地球仪，再去旁边的精装大辞典山顶抱起蓝色积木！',
      full:'按 Tab 切到 3D 萌萌：1) 转动右后方地球仪；2) 踩订书机或按 F 荡上大辞典山顶抱起【晴空】；3) 放到绘本北边发光圆环替换【封锁】，墨水风暴会立刻散成暖阳，水彩画板随之解锁！'
    }
  }
  if(!st.bridgeProfile){
    return {
      stage:'第三页 · 亲手画出跨海登机彩虹桥！',
      goal:'风暴已散！去 3D 书桌右侧【水彩颜料盒】按 E 打开画板，为布布画一座通往海岛机场的跨海桥！',
      nudge:'绘本右边那盒彩色水彩颜料现在解锁了——靠近按 E 打开画板，把左岸和右边的「飞往北京登机岛」连起来！',
      full:'在 3D 书桌走到绘本右侧水彩颜料盒按 E 打开画板，用鼠标从左侧绿色起点连续画到右侧金色机场岸（画高拱起可顺路摘空中纽扣），确认放入海图！'
    }
  }
  return {
    stage:'终幕 · 踏上彩虹桥，登上飞往北京的国际客机！',
    goal:'按 Tab 切回 2D，让布布走过你亲手画的跨海彩虹桥，登上机场跑道上的「BEIJING EXPRESS」客机！',
    nudge:'彩虹桥已就绪！按 Tab 切回 2D 护送布布走过断崖登上右岸的小飞机吧！',
    full:'按 Tab 切回 2D 布布，按 D 沿着亲手画的彩虹曲线走过断崖到达海岛机场跑道，碰触跑道尽头的红白小客机起飞飞往北京！'
  }
}

const pageTitles=[
  '第一页 · 告别悉尼 · 南太平洋 (1,200 km)',
  '第二页 · 跨越 0° 赤道 · 南→北半球 (4,500 km)',
  '第三页 · 北太平洋 · 登机飞往北京 (7,400 km)'
]
function detectDeskZone(){
  if(st.carrying)return '正抱着词语积木【'+(st.carrying==='open'?'敞开':'晴空')+'】'
  const p=meng3D.pos
  if(p.x<-11&&p.z<3)return '西侧 · 彩色铅笔森林与墨水瓶'
  if(p.x<-14&&p.z>=3)return '西侧 · 黄铜台灯暖光区'
  if(p.x>11&&p.z<-3)return '东侧 · 复古地球仪天文台'
  if(p.x>11&&p.z>=0)return '东侧 · 订书机弹射与辞典山'
  if(p.z>11)return '南缘 · 橡木抽屉暗道'
  return '小人国大书房 · 立体绘本桌'
}
function updateHud(){
  const is2D=mode==='2d'
  const g=currentGuidance()
  $('dimLabel').textContent=is2D?'📖 2D 魔法航海图 · 太平洋上的布布':'🏠 3D 小人国书房 · 护航中的萌萌'
  $('placeName').textContent=is2D?pageTitles[st.page]:detectDeskZone()
  $('goalText').textContent=g.goal
  $('switchLabel').textContent=is2D?'切到 🐻 3D 北京书桌':'切入 📖 2D 航海图'
  $('pagePill').textContent='第 '+(st.page+1)+' / 3 页'+(st.bookTilt?(st.bookTilt<0?' ◀向左倾':' ▶向右倾'):'')
  $('btnCount').textContent='🎀 '+st.buttons.length+'/6'
  $('moveKey').textContent=is2D?'A D':'WASD'
  $('moveHelp').textContent=is2D?'2D 航行移动':'3D 自由移动'
  $('extraHelp').innerHTML=is2D?'<kbd>Tab</kbd> 切到 3D 书桌帮布布改写海图':'<kbd>Shift</kbd> 缩球 · <kbd>F</kbd> 白帽绳 · <kbd>Tab</kbd> 看 2D 航海图'
  $('shiftBtn').hidden=is2D
  $('fBtn').hidden=is2D
  $('shiftBtn').textContent=meng3D.ballMode?'站起':'缩球'
  $('shiftBtn').classList.toggle('active',meng3D.ballMode)
}

// ===== Switch Between 2D Sea-Chart & 3D Beijing Desk (Tab) =====
function switchDimension(target){
  if(phase!=='play'||pausedByUI||grapple||$('drawModal').open)return
  const next=target??(mode==='2d'?'3d':'2d')
  if(next===mode)return
  mode=next
  keys.clear();stickX=stickY=0
  sound.switchDim(mode==='2d')
  story.flashSwitch(
    '🧭 魔法航海图共振 · 太平洋 ⇄ 北京书桌',
    mode==='2d'?'切入 2D 航海图（观察并护送布布）':'切回 3D 北京书桌（萌萌改写海图帮布布开路）'
  )
  updateHud()
}
$('switchBtn').onclick=()=>switchDimension()

const mysteryIntro=setupMysteryIntro({
  chapterId:'book',
  theme:'warm',
  realDocTitle:'世界航海图绘本 × 跨维度书桌 · 布布回家记',
  mysteryDocTitle:'？？？ · 未知篇章',
  mysterySmall:'未知篇章 · 03 / 06',
  mysteryHeading:'？？？？',
  mysterySigil:'📖',
  mysteryLead:'昏暗的书桌角落，有一页泛着微光的旧纸正在等待被翻开……在开始游玩前，这一章的名字仍是一片空白。',
  mysteryHint:'开始游玩后，本章真名将缓缓显现',
  mysteryStartText:'✨ 翻开未知的第 03 章',
  revealEyebrow:'布布回家记 · 第三章',
  revealTitle:'世界航海图绘本 × 跨维度书桌',
  revealSubtitle:'跨越赤道与太平洋航线',
  maskLinks:[
    {selector:'a[href="./harbour.html"]',targetId:'ocean',mysteryText:'回第 02 章'}
  ]
})

// ===== Start Chapter =====
function startChapter(){
  sound.unlock()
  st.started=true
  persist()
  mysteryIntro.reveal(true)
  $('intro').hidden=true
  $('hud').hidden=false
  phase='play'
  updateHud()
  if(!st.inkErased&&!st.wordOpenPlaced&&st.page===0){
    story.sayDialogue([
      {who:'meng',place:'北京 · 书房书桌',text:'快看！布布乘帆船驶出悉尼港后，书桌上的《世界航海图绘本》亮起来了——纸上这个小小的布布，正映照着太平洋上的它！'},
      {who:'bubu',place:'南太平洋 · 航海图第一页',text:'萌萌！我刚离开悉尼海港，可前方海面被一片黑墨礁石和写着【关闭】的海门挡住了，洋流进不去呀！'},
      {who:'meng',place:'北京 · 书房书桌',text:'原来桌角那瓶打翻的墨水滴到了海图上！按 Tab 切回 3D 书桌找我——我擦掉墨水、改写海图文字，帮你把北上的太平洋航道打开！'}
    ])
  }else{
    say('按 Tab 随时在 2D 太平洋航海图与 3D 北京书桌之间切换！',3.2)
  }
}
$('start').onclick=startChapter
if(st.inkErased||st.page>0||st.buttons.length){
  $('start').textContent='继续跨越太平洋航程'
}

// ===== REAL CONNECTIVITY-VERIFIED WATERCOLOR BRIDGE SKETCHPAD =====
const drawModal=$('drawModal')
const drawCanvas=$('drawCanvas')
const dCtx=drawCanvas.getContext('2d')
const inkMaskCanvas=document.createElement('canvas')
inkMaskCanvas.width=480;inkMaskCanvas.height=270
const mCtx=inkMaskCanvas.getContext('2d',{willReadFrequently:true})

const palette=['#ff5978','#ffaa3b','#3ec98c','#3b9dff','#a96eff']
let brushColor=palette[0]
let drawing=false,lastPt=null

const swBox=$('swatches')
palette.forEach((col,i)=>{
  const b=document.createElement('button')
  b.className='swatch'+(i===0?' active':'')
  b.style.background=col
  b.onclick=()=>{
    brushColor=col
    swBox.querySelectorAll('.swatch').forEach(el=>el.classList.remove('active'))
    b.classList.add('active')
  }
  swBox.append(b)
})

function resetSketchpad(){
  mCtx.clearRect(0,0,480,270)
  dCtx.clearRect(0,0,480,270)
  const g=dCtx.createLinearGradient(0,0,0,270)
  g.addColorStop(0,'#fff5dd');g.addColorStop(1,'#d6f0ff')
  dCtx.fillStyle=g;dCtx.fillRect(0,0,480,270)
  dCtx.fillStyle='rgba(25,40,86,0.12)';dCtx.fillRect(52,0,376,270)
  dCtx.fillStyle='#52b88a';dCtx.fillRect(0,185,56,85)
  dCtx.fillStyle='#fff';dCtx.font='bold 13px sans-serif';dCtx.textAlign='center'
  dCtx.fillText('北太平洋岸',28,225)
  dCtx.fillStyle='#e59d45';dCtx.fillRect(424,185,56,85)
  dCtx.fillStyle='#fff';dCtx.fillText('登机岛 ✈️',452,225)
  dCtx.fillStyle='#e63956'
  dCtx.beginPath();dCtx.arc(240,86,14,0,PI*2);dCtx.fill()
  dCtx.strokeStyle='#ffe185';dCtx.lineWidth=3;dCtx.stroke()
  dCtx.fillStyle='#5c2a3a';dCtx.font='bold 11px sans-serif'
  dCtx.fillText('🎀 高拱桥可顺路摘到纽扣!',240,64)
}
resetSketchpad()

function canvasCoords(e){
  const r=drawCanvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*(480/r.width),y:(e.clientY-r.top)*(270/r.height)}
}
drawCanvas.onpointerdown=e=>{
  drawCanvas.setPointerCapture(e.pointerId)
  drawing=true;lastPt=canvasCoords(e);drawStroke(lastPt,lastPt)
}
drawCanvas.onpointermove=e=>{
  if(!drawing)return
  const pt=canvasCoords(e);drawStroke(lastPt,pt);lastPt=pt;sound.brush()
}
drawCanvas.onlostpointercapture=()=>{drawing=false;lastPt=null}

function drawStroke(a,b){
  dCtx.strokeStyle=brushColor;dCtx.lineWidth=16;dCtx.lineCap='round';dCtx.lineJoin='round'
  dCtx.beginPath();dCtx.moveTo(a.x,a.y);dCtx.lineTo(b.x,b.y);dCtx.stroke()
  mCtx.strokeStyle='#ffffff';mCtx.lineWidth=18;mCtx.lineCap='round';mCtx.lineJoin='round'
  mCtx.beginPath();mCtx.moveTo(a.x,a.y);mCtx.lineTo(b.x,b.y);mCtx.stroke()
}

function verifyAndExtractBridge(){
  const W=120,H=68
  const tmp=document.createElement('canvas')
  tmp.width=W;tmp.height=H
  const tc=tmp.getContext('2d',{willReadFrequently:true})
  tc.drawImage(inkMaskCanvas,0,0,W,H)
  const img=tc.getImageData(0,0,W,H).data
  const solid=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&img[(y*W+x)*4+3]>40

  const vis=new Uint8Array(W*H),q=[]
  for(let y=34;y<H;y++){
    for(let x=0;x<=17;x++){
      if(solid(x,y)){
        const idx=y*W+x
        if(!vis[idx]){vis[idx]=1;q.push(idx)}
      }
    }
  }
  let reachedRight=false,head=0
  while(head<q.length){
    const cur=q[head++],cx=cur%W,cy=Math.floor(cur/W)
    if(cx>=W-18&&cy>=34){reachedRight=true;break}
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const nx=cx+dx,ny=cy+dy
      if(solid(nx,ny)){
        const ni=ny*W+nx
        if(!vis[ni]){vis[ni]=1;q.push(ni)}
      }
    }
  }
  if(!reachedRight)return null

  // Extract walkable bridge deck strictly from the BFS-connected bridge component (ignores stray ink above!)
  const fullData=mCtx.getImageData(0,0,480,270).data
  const samples=90,profile=[]
  let lastValidY=458
  for(let i=0;i<samples;i++){
    const px=Math.round(52+(i/(samples-1))*376)
    const gx=clamp(Math.floor(px*(W/480)),0,W-1)
    let botY=-1
    for(let py=261;py>=20;py--){
      const gy=clamp(Math.floor(py*(H/270)),0,H-1)
      if(vis[gy*W+gx]&&fullData[(py*480+px)*4+3]>40){botY=py;break}
    }
    let foundY=botY
    if(botY>=0){
      while(foundY>20&&fullData[((foundY-1)*480+px)*4+3]>40)foundY--
    }
    if(foundY>=0){
      const pageY=clamp(458-(185-foundY)*2.05,165,525)
      lastValidY=pageY;profile.push(pageY)
    }else{
      profile.push(lastValidY)
    }
  }
  const overlay=document.createElement('canvas')
  overlay.width=480;overlay.height=270
  const oc=overlay.getContext('2d')
  oc.drawImage(drawCanvas,0,0)
  oc.globalCompositeOperation='destination-in'
  oc.drawImage(inkMaskCanvas,0,0)
  return {profile,image:overlay.toDataURL('image/png')}
}

$('drawClear').onclick=()=>{resetSketchpad();$('drawHint').textContent='画板已清空，从左侧【北太平洋岸】连续画到右侧【登机岛】吧！'}
$('drawConfirm').onclick=()=>{
  const res=verifyAndExtractBridge()
  if(!res){
    sound.wrong()
    $('drawHint').textContent='⚠️ 彩虹桥还没把左岸（绿色）和右岸（金色登机岛）真正连通哦！再补几笔接上两边吧！'
    return
  }
  st.bridgeProfile=res.profile
  st.bridgeImage=res.image
  loadBridgeImage(res.image)
  world.rebuildOrigamiBridge(res.profile)
  persist()
  drawModal.close()
  pausedByUI=false
  sound.bridgePop()
  burst3D(V(0,1.6,-.5),28,7)
  story.watchReveal(V(0,6.2,6.2),V(0,1.2,-.8),1.75)
  story.celebrate('跨海彩虹纸桥铺进海图啦！','按 Tab 切回 2D 护送布布走过你画的桥登上飞往北京的航班！','🌈')
  updateHud()
}
$('drawClose').onclick=()=>{drawModal.close();pausedByUI=false}
drawModal.addEventListener('cancel',()=>{pausedByUI=false})

// ===== Journal Button =====
$('journalBtn').onclick=()=>{
  const g=currentGuidance()
  const cps=[
    {label:'📖 2D 当前页起点',go:()=>{
      mode='2d';bubu2D.x=125;bubu2D.y=st.page===2?458:495;bubu2D.vx=bubu2D.vy=0;updateHud()
    }},
    {label:'🏠 3D 小人国书桌前缘',go:()=>{
      mode='3d';meng3D.pos.set(0,0,7.6);meng3D.vel.set(0,0,0);meng3D.ballMode=false
      world.shadowFollower.update(meng3D.pos,.016,true)
      snapDeskCamera()
      updateHud()
    }}
  ]
  for(let i=0;i<=st.maxPage;i++){
    const idx=i
    cps.push({label:'翻到第 '+(idx+1)+' 页',go:()=>setPage(idx,true)})
  }
  story.openJournal({
    title:'第三章 · 世界航海图绘本',
    stageName:g.stage,
    nudgeHint:g.nudge,
    fullHint:g.full,
    buttonsCount:st.buttons.length,
    buttonsTotal:6,
    hasSydneyPhoto:st.photoBook,
    hasBeijingPhoto:st.photoDesk,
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
  if(mode==='2d'){
    sound.blip(520)
    const hints=[
      !st.inkErased?'按 Tab 切到 3D 书桌擦掉第 1 页打翻的黑墨！':!st.wordOpenPlaced?'按 Tab 去 3D 书桌左铅笔森林抱【敞开】积木放进绘本！':'一直往右跑穿过海门驶向 0° 赤道线！',
      !st.crateSwitchPressed?'按 Tab 去 3D 书桌左书缘垫木楔，把木箱向右滑压下赤道开关！':'踩着彩虹云梯跳向右侧进入北太平洋！',
      !st.wordClearPlaced?'按 Tab 去 3D 书桌转地球仪解锁【晴空】积木驱散风暴！':!st.bridgeProfile?'按 Tab 去 3D 书桌右侧水彩盒亲手画一座跨海登机桥！':'走过你亲手画的彩虹桥，登上右侧飞往北京的航班！'
    ]
    say('🎀 '+hints[st.page],3.0)
    return
  }
  const from=meng3D.pos
  let target=null,tip=''
  if(st.page===0){
    if(!st.inkErased){target=V(0,1.2,-1.2);tip='红丝带指向：第 1 页打翻的黑墨（靠近按 E 擦掉！）'}
    else if(!st.wordOpenPlaced&&!st.carrying){target=V(-16.5,5.1,-5.2);tip='红丝带指向：西侧铅笔森林顶的【敞开】积木！'}
    else if(st.carrying==='open'){target=V(0,1.2,-5.0);tip='红丝带指向：绘本北侧的发光词语槽！'}
    else{tip='第 1 页海门已敞开！按 Tab 切回 2D 护送布布驶向赤道！'}
  }else if(st.page===1){
    if(!st.crateSwitchPressed){target=V(-8.2,1.0,-1.2);tip='红丝带指向：绘本左边缘（按 E 垫木楔向右倾滑箱！）'}
    else{tip='赤道开关已压下！按 Tab 回 2D 踩彩虹云梯进入第 3 页！'}
  }else{
    if(!st.globeSpun){target=V(18.5,3.2,-7.8);tip='红丝带指向：东侧复古地球仪天文台（按 E 点亮北京航线！）'}
    else if(!st.wordClearPlaced&&!st.carrying){target=V(19.2,5.9,2.2);tip='红丝带指向：精装大辞典山顶的【晴空】积木！'}
    else if(st.carrying==='clear'){target=V(0,1.2,-5.0);tip='红丝带指向：绘本北侧的发光词语槽！'}
    else if(!st.bridgeProfile){target=V(12.4,1.2,-1.0);tip='红丝带指向：五彩水彩颜料盒（按 E 手绘跨海桥！）'}
    else{tip='彩虹纸桥已就位！按 Tab 回 2D 护送布布登机飞往北京！'}
  }
  if(target)guide.ping(from,target)
  sound.blip(560)
  if(tip)say('🎀 '+tip,2.8)
}
$('placeCard').style.cursor='pointer'
$('placeCard').title='点击或按 Q 放出红丝带寻路微光！'
$('placeCard').onclick=pingObjective

// ===== 2D PACIFIC VOYAGE PHYSICS & HIGH-CRAFT WATERCOLOR ILLUSTRATIONS =====
function bridgeHeightAt(x){
  if(!st.bridgeProfile||x<285||x>735)return 999
  const t=clamp((x-285)/450,0,1)
  const idx=t*(st.bridgeProfile.length-1)
  const i0=Math.floor(idx),i1=min(st.bridgeProfile.length-1,i0+1)
  return st.bridgeProfile[i0]*(1-(idx-i0))+st.bridgeProfile[i1]*(idx-i0)
}

function step2D(dt){
  // Page 2 Equator Crate slides smoothly whenever 3D book is tilted on a wooden wedge!
  if(st.page===1&&st.bookTilt!==0){
    const maxRight=762
    const minLeft=152
    const oldX=st.crateX
    st.crateX=clamp(st.crateX+st.bookTilt*235*dt,minLeft,maxRight)
    // Trigger Equatorial Switch cleanly once crate reaches right switch!
    if(!st.crateSwitchPressed&&abs(st.crateX-756)<20){
      st.crateX=756
      st.crateSwitchPressed=true
      st.bookTilt=0
      persist()
      sound.switchClick()
      burst3D(V(2.8,1.1,-1.0),24,6)
      story.celebrate('赤道暖流开关已压下！','木楔自动收回，北半球彩虹云梯盛开啦！','☁️')
      updateHud()
    }else if(st.bookTilt<0&&st.crateX<=minLeft+2&&oldX>minLeft+2){
      // Gently flatten after sliding left under the High Cloud so player can hop cleanly in 2D!
      sound.switchClick()
      say('木箱滑到左云正下方啦！按 Tab 切回 2D 踩着箱子跳拿左云纽扣吧！',3.0)
    }
  }

  if(mode!=='2d'||phase!=='play'||pausedByUI)return

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const moving=abs(inX)>.15
  if(moving)bubu2D.dir=inX>0?1:-1
  const tiltDrift=(st.page===1&&st.bookTilt!==0)?st.bookTilt*55:0
  bubu2D.vx=damp(bubu2D.vx,(moving?inX*310:0)+tiltDrift,bubu2D.ground?14:6,dt)
  bubu2D.vy=min(900,bubu2D.vy+1350*dt)

  let nx=clamp(bubu2D.x+bubu2D.vx*dt,65,960)
  if(st.page===0){
    if(!st.inkErased&&nx>388&&nx<512&&bubu2D.y>375){
      nx=bubu2D.x<=450?388:512
      if(time>noticeUntil-1)say('打翻的黑墨水挡住了海路！按 Tab 切到 3D 书桌擦掉它！',2.6)
    }
    if(!st.wordOpenPlaced&&nx>704){
      nx=704
      if(time>noticeUntil-1)say('海门写着【关闭】！按 Tab 去 3D 书桌左边的铅笔森林抱【敞开】积木！',2.8)
    }
  }
  if(st.page===1){
    if(!st.crateSwitchPressed&&abs(nx-st.crateX)<54&&bubu2D.y>440){
      if(time>noticeUntil-1)say('暖流风车木箱太重啦！按 Tab 去 3D 书桌左边缘垫木楔，把绘本向右倾滑过去！',3.0)
    }
    // Celebrate the magical moment Bubu crosses the 0° Equator into the Northern Hemisphere!
    if(!st.crossedEquator&&nx>512){
      st.crossedEquator=true
      persist()
      sound.discover()
      story.celebrate('✨ 跨越 0° 赤道线！','告别南十字星，布布正式进入北半球啦！','🌏')
    }
  }
  if(st.page===2&&!st.wordClearPlaced&&nx>272){
    nx=272
    if(time>noticeUntil-1)say('北太平洋墨水风暴【封锁】了航线！按 Tab 去 3D 书桌转地球仪解锁【晴空】！',3.0)
  }
  bubu2D.x=nx

  // 2D Floor & Platform detection
  let floorY=900
  if(st.page===0){
    floorY=495
    if(bubu2D.x>=95&&bubu2D.x<=265&&bubu2D.y<=378)floorY=min(floorY,372)
  }else if(st.page===1){
    floorY=495
    // Standing on top of heavy suitcase crate
    if(abs(bubu2D.x-st.crateX)<46&&bubu2D.y<=432)floorY=min(floorY,424)
    // High Left Cloud holding Button #1
    if(bubu2D.x>=85&&bubu2D.x<=245&&bubu2D.y<=315)floorY=min(floorY,308)
    // Rainbow Stepping Clouds unlocked by Equator switch
    if(st.crateSwitchPressed){
      if(bubu2D.x>=465&&bubu2D.x<=625&&bubu2D.y<=408)floorY=min(floorY,400)
      if(bubu2D.x>=665&&bubu2D.x<=940&&bubu2D.y<=308)floorY=min(floorY,300)
    }
  }else if(st.page===2){
    if(bubu2D.x<=295)floorY=458
    else if(bubu2D.x>=725)floorY=458
    else if(st.bridgeProfile){
      const by=bridgeHeightAt(bubu2D.x)
      if(bubu2D.y<=by+36)floorY=by
    }
  }

  bubu2D.y+=bubu2D.vy*dt
  if(bubu2D.y>=floorY){bubu2D.y=floorY;bubu2D.vy=0;bubu2D.ground=true}
  else bubu2D.ground=false

  if(st.page===2&&bubu2D.y>615){
    bubu2D.x=145;bubu2D.y=458;bubu2D.vx=bubu2D.vy=0
    say('海图在这里撕裂了！按 Tab 去 3D 书桌的水彩颜料盒画一座跨海桥吧！',3.0)
  }
  if(moving&&bubu2D.ground)bubu2D.walkPhase+=dt*14

  // Collect 2D Red-Ribbon Buttons (#0, #1, #2)
  const collect2DBtn=(id,bx,by,label)=>{
    if(!st.buttons.includes(id)&&hypot(bubu2D.x-bx,bubu2D.y-36-by)<46){
      st.buttons.push(id);persist();sound.discover()
      story.celebrate('在航海图里找到红丝带纽扣！('+st.buttons.length+'/6)',label,'🎀')
      updateHud()
    }
  }
  if(st.page===0&&st.inkErased)collect2DBtn(0,180,335,'第 1 页擦除墨水后露出的南太平洋纽扣')
  if(st.page===1)collect2DBtn(1,165,264,'第 2 页向左倾书垫箱拿到的赤道云朵纽扣')
  if(st.page===2)collect2DBtn(2,510,242,'第 3 页画高拱彩虹桥碰到的北太平洋纽扣！')

  // Page 3 Airport Control Tower Polaroid!
  if(st.page===2&&!st.photoBook&&hypot(bubu2D.x-810,bubu2D.y-458)<55){
    st.photoBook=true;persist();sound.discover()
    story.celebrate('找到登机岛的珍藏拍立得！','布布在国际登机口前留下的纪念照已收入手账','📷')
  }

  // Page Progress Portals
  if(st.page===0&&st.wordOpenPlaced&&bubu2D.x>895&&bubu2D.ground){
    st.maxPage=max(st.maxPage,1)
    story.celebrate('驶离悉尼外海 → 抵达 0° 赤道！','翻到第二页：用木楔倾斜绘本启动赤道暖流！','🧭')
    setPage(1,true)
  }else if(st.page===1&&st.crateSwitchPressed&&bubu2D.x>870&&bubu2D.y<320){
    st.maxPage=max(st.maxPage,2)
    story.celebrate('越过赤道 → 抵达北太平洋！','翻到第三页：驱散墨水风暴，画桥登上飞往北京的航班！','✈️')
    setPage(2,true)
  }else if(st.page===2&&st.bridgeProfile&&bubu2D.x>905&&bubu2D.y<=465){
    triggerFlightFinale()
  }
}

function draw2DStorybook(){
  const c=world.pageCtx
  const W=1024,H=640

  // Illustrated Sky Gradient per Pacific Leg!
  const bg=c.createLinearGradient(0,0,0,H)
  if(st.page===0){
    bg.addColorStop(0,'#1b2e5e');bg.addColorStop(.52,'#466ca6');bg.addColorStop(1,'#f8e8c8')
  }else if(st.page===1){
    bg.addColorStop(0,'#244675');bg.addColorStop(.48,'#56a8b8');bg.addColorStop(1,'#fff2d6')
  }else{
    if(st.wordClearPlaced){
      bg.addColorStop(0,'#3b4e8c');bg.addColorStop(.45,'#e08e79');bg.addColorStop(1,'#ffe9be')
    }else{
      bg.addColorStop(0,'#1d1833');bg.addColorStop(.6,'#3d355e');bg.addColorStop(1,'#655b82')
    }
  }
  c.fillStyle=bg;c.fillRect(0,0,W,H)

  // Subtle decorative parchment grain & illustrated compass rose in sky
  drawCompassRose(c,128,170,38,'rgba(255,238,196,0.34)')

  // Center book crease shadow & stitched red-ribbon border
  const crease=c.createLinearGradient(W/2-30,0,W/2+30,0)
  crease.addColorStop(0,'rgba(40,20,15,0)');crease.addColorStop(.5,'rgba(40,20,15,0.22)');crease.addColorStop(1,'rgba(40,20,15,0)')
  c.fillStyle=crease;c.fillRect(W/2-30,0,60,H)
  c.strokeStyle='#d6586e';c.lineWidth=6;c.setLineDash([16,10]);c.strokeRect(18,18,W-36,H-36);c.setLineDash([])

  // Top Printed Storybook Sentence Banner
  c.fillStyle='#fff9eb';c.fillRect(58,30,W-116,64)
  c.strokeStyle='#d49b5a';c.lineWidth=4;c.strokeRect(58,30,W-116,64)
  c.textAlign='center';c.font='bold 26px "Microsoft YaHei",sans-serif'
  if(st.page===0){
    c.fillStyle='#4a2f24'
    c.fillText('第一页 · 南太平洋：北上洋流石门紧紧                     着',W/2,71)
    c.fillStyle=st.wordOpenPlaced?'#ffe17d':'#38334f'
    c.fillRect(W/2+142,40,118,44)
    c.strokeStyle='#c81f38';c.lineWidth=3;c.strokeRect(W/2+142,40,118,44)
    c.fillStyle=st.wordOpenPlaced?'#7a2216':'#ff9fb2'
    c.fillText(st.wordOpenPlaced?'敞开':'关闭',W/2+201,71)
  }else if(st.page===1){
    c.fillStyle='#4a2f24'
    const tLabel=st.bookTilt<0?'（◀ 向左倾斜中）':st.bookTilt>0?'（▶ 向右倾斜中）':'（在 3D 书缘垫木楔可倾斜洋流！）'
    c.fillText('第二页 · 0° 赤道线：滑箱压下暖流开关 '+tLabel,W/2,71)
  }else{
    c.fillStyle='#4a2f24'
    c.fillText('第三页 · 北太平洋：                  北京航线，画桥登机！',W/2,71)
    c.fillStyle=st.wordClearPlaced?'#7ce8ff':'#30264a'
    c.fillRect(W/2-110,40,126,44)
    c.strokeStyle='#c81f38';c.lineWidth=3;c.strokeRect(W/2-110,40,126,44)
    c.fillStyle=st.wordClearPlaced?'#123c66':'#d49eff'
    c.fillText(st.wordClearPlaced?'晴空照亮':'风暴封锁',W/2-47,71)
  }

  // ===== PAGE-SPECIFIC PACIFIC VOYAGE ILLUSTRATIONS =====
  if(st.page===0){
    // Southern Cross constellation twinkling in the sky!
    drawConstellation(c,[[780,145],[810,185],[755,190],[782,235]],'南十字星')
    // Distant Sydney Opera House waving goodbye on far left horizon!
    c.fillStyle='rgba(255,248,232,0.82)'
    for(const [sx,sw,sh] of [[44,36,42],[74,44,54],[110,32,36]]){
      c.beginPath();c.moveTo(sx,495);c.quadraticCurveTo(sx+sw*.25,495-sh,sx+sw,495);c.closePath();c.fill()
    }
    // Layered animated ocean waves & rocky shore
    drawOceanWaves(c,495,'#2a7aa8','#4cb5d6')
    c.fillStyle='#6db878';c.fillRect(36,495,W-72,26)
    // Raised coral reef ledge on left
    c.fillStyle='#d49f6e';c.fillRect(100,372,165,24)
    if(!st.buttons.includes(0)){
      if(st.inkErased)draw2DButton(c,180,335+sin(time*4)*6)
      else drawInkBlob(c,180,338,44)
    }
    // Main Path Spilled Ink Blotch
    if(!st.inkErased){
      drawInkBlob(c,450,438,64)
      c.fillStyle='#fff';c.font='bold 20px sans-serif';c.fillText('打翻的黑墨',450,444)
    }
    // Stone Pacific Current Gate
    if(!st.wordOpenPlaced){
      c.fillStyle='#4b5670';c.fillRect(722,275,50,220)
      c.strokeStyle='#ffd478';c.lineWidth=4;c.strokeRect(722,275,50,220)
      c.fillStyle='#ff94a8';c.font='bold 24px sans-serif';c.fillText('关',747,390)
    }else{
      c.fillStyle='rgba(255,226,138,0.28)';c.fillRect(722,275,50,220)
      c.fillStyle='#ffe68c';c.font='bold 22px sans-serif';c.fillText('洋流敞开!',747,264)
    }
    drawStarPortal(c,920,445,'驶向赤道')
  }else if(st.page===1){
    // Southern Cross on Left (South Hemisphere) & Big Dipper on Right (North Hemisphere)!
    drawConstellation(c,[[235,148],[262,182],[212,186],[238,225]],'南半球 · 南十字星')
    drawConstellation(c,[[710,148],[755,155],[795,172],[835,165],[865,195],[825,215],[790,198]],'北半球 · 北斗七星')
    // Iconic Glowing 0° EQUATOR Vertical Dashed Line!
    c.strokeStyle='#ffe17d';c.lineWidth=5;c.setLineDash([14,10])
    c.beginPath();c.moveTo(W/2,108);c.lineTo(W/2,530);c.stroke();c.setLineDash([])
    c.fillStyle='#ffe17d';c.font='bold 20px sans-serif'
    c.fillText('✦ 0° 赤道线 ✦',W/2,134)

    // Animated playful leaping dolphin in background!
    const da=(time*1.4)%PI
    const dx=340+cos(da)*55,dy=470-sin(da)*62
    c.fillStyle='#8fdcff'
    c.beginPath();c.ellipse(dx,dy,22,11,-cos(da)*.7,0,PI*2);c.fill()

    drawOceanWaves(c,495,'#208ea8','#52d1d6')
    c.fillStyle='#f0c984';c.fillRect(52,495,W-104,26)
    // High Left Cloud (Button #1)
    drawCloud2D(c,165,322,165)
    if(!st.buttons.includes(1))draw2DButton(c,165,264+sin(time*4)*6)
    // Equatorial Golden Switch (x = 756)
    c.fillStyle=st.crateSwitchPressed?'#52e09b':'#ffd24c'
    c.fillRect(718,484,76,14)
    c.fillStyle='#fff6d6';c.font='bold 18px sans-serif';c.fillText(st.crateSwitchPressed?'✓ 暖流已启动':'赤道暖流开关',756,536)
    // Heavy Caramel Windmill Crate!
    c.fillStyle='#a66238';c.fillRect(st.crateX-42,424,84,71)
    c.strokeStyle='#ffd885';c.lineWidth=5;c.strokeRect(st.crateX-42,424,84,71)
    c.fillStyle='#fff3d4';c.font='bold 19px sans-serif';c.fillText('暖流箱',st.crateX,466)

    if(st.crateSwitchPressed){
      drawCloud2D(c,545,412,160,'#ffd6e8')
      drawCloud2D(c,800,312,270,'#d8f5ff')
      drawStarPortal(c,890,252,'北太平洋')
    }else{
      c.strokeStyle='rgba(255,255,255,0.4)';c.setLineDash([8,8])
      c.strokeRect(475,396,140,26);c.strokeRect(685,296,240,26);c.setLineDash([])
    }
  }else{
    // Page 3: North Pacific Torn Chasm -> Island Airport Runway (FLIGHT TO BEIJING ✈️)!
    drawConstellation(c,[[160,150],[200,158],[236,174],[274,168],[300,196],[262,212],[232,196]],'北斗七星指引北京')
    // Torn Chasm Void (x: 285 -> 735)
    c.fillStyle='#171c38';c.fillRect(285,112,450,432)
    c.fillStyle='#fff6d2'
    for(let i=0;i<30;i++)c.fillRect(300+(i*67)%420,130+(i*53)%390,3,3)
    c.fillStyle=st.wordClearPlaced?'#ffeec6':'#524873'
    for(let y=112;y<540;y+=28){
      c.beginPath();c.moveTo(285,y);c.lineTo(298,y+14);c.lineTo(285,y+28);c.fill()
      c.beginPath();c.moveTo(735,y);c.lineTo(722,y+14);c.lineTo(735,y+28);c.fill()
    }
    // Left North Pacific Island Cliff
    c.fillStyle='#52b88a';c.fillRect(36,458,252,86)
    // Right Island Airport Runway (FLIGHT TO BEIJING ✈️)!
    c.fillStyle='#4f5c78';c.fillRect(732,458,256,86)
    // Runway centerline dashes & glowing runway edge lights
    c.fillStyle='#fff6d8'
    for(let rx=750;rx<965;rx+=32)c.fillRect(rx,474,18,5)
    for(let rx=745;rx<975;rx+=36){
      c.fillStyle=sin(time*6+rx)>0?'#7cf7ff':'#ffd875'
      c.beginPath();c.arc(rx,460,4,0,PI*2);c.fill()
    }
    // Mini Control Tower + Cute Paper Airliner「BEIJING EXPRESS」on Runway!
    c.fillStyle='#d8e4f5';c.fillRect(790,382,36,76)
    c.fillStyle='#5cb8e6';c.fillRect(782,374,52,24)
    c.fillStyle='#ffd885';c.font='bold 18px sans-serif';c.fillText('北京登机岛 ✈️',860,516)
    // Cute 2D Red-and-White Jetliner waiting at x = 928, y = 436!
    c.fillStyle='#fff9eb'
    c.beginPath();c.ellipse(928,434,42,15,0,0,PI*2);c.fill()
    c.fillStyle='#c81f38'
    c.beginPath();c.moveTo(892,430);c.lineTo(876,406);c.lineTo(908,424);c.closePath();c.fill()
    c.fillStyle='#72c8f5';c.fillRect(924,426,22,8)
    c.fillStyle='#ffe285';c.font='bold 16px sans-serif';c.fillText('飞往北京!',926,396)

    // Mid-air Button #2 & Tower Polaroid #2
    if(!st.buttons.includes(2))draw2DButton(c,510,242+sin(time*4)*7)
    if(!st.photoBook){
      c.fillStyle='#fffaf0';c.fillRect(796,412,32,38)
      c.fillStyle='#f291a8';c.fillRect(800,416,24,22)
    }

    if(!st.wordClearPlaced){
      for(let i=0;i<6;i++)drawInkBlob(c,430+i*42+sin(time*3+i)*18,270+cos(time*2+i)*35,58)
      c.fillStyle='#ffd2e2';c.font='bold 26px sans-serif';c.fillText('🌪️ 北太平洋风暴封锁中！',510,312)
    }

    if(bridgeImgObj){
      c.drawImage(bridgeImgObj,52,0,376,270,285,78,450,554)
    }else if(st.bridgeProfile){
      c.strokeStyle='#ff7c9c';c.lineWidth=18;c.lineCap='round'
      c.beginPath()
      st.bridgeProfile.forEach((py,i)=>{
        const px=285+(i/(st.bridgeProfile.length-1))*450
        if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
      })
      c.stroke()
    }
  }

  // ===== BOTTOM PACIFIC VOYAGE MILEAGE RULER (0 km Sydney -> 9,000 km Beijing!) =====
  c.fillStyle='rgba(20,22,46,0.78)';c.fillRect(58,560,W-116,44)
  c.strokeStyle='#ffd98a';c.lineWidth=2;c.strokeRect(58,560,W-116,44)
  c.fillStyle='#ffe8ad';c.font='bold 16px sans-serif';c.textAlign='left'
  c.fillText('🇦🇺 悉尼 0km',74,588)
  c.textAlign='right';c.fillText('9,000km 北京 🇨🇳',W-74,588)
  const barX=215,barW=W-430
  c.strokeStyle='#7a88b8';c.lineWidth=5;c.beginPath();c.moveTo(barX,582);c.lineTo(barX+barW,582);c.stroke()
  const progressT=(st.page+(bubu2D.x/W))/3.65
  c.strokeStyle='#ff5c77';c.lineWidth=6;c.beginPath();c.moveTo(barX,582);c.lineTo(barX+barW*progressT,582);c.stroke()
  c.fillStyle='#ffe185';c.beginPath();c.arc(barX+barW*progressT,582,8,0,PI*2);c.fill()
  c.textAlign='center';c.fillStyle='#9cf4ff';c.font='bold 14px sans-serif'
  c.fillText(['南太平洋 · 1,200 km','跨越 0° 赤道 · 4,500 km','北太平洋登机口 · 7,400 km'][st.page],W/2,575)

  // Draw Adorable 2D Illustrated Bubu!
  draw2DBubu(c,bubu2D.x,bubu2D.y,bubu2D.dir,bubu2D.walkPhase)
  world.pageTex.needsUpdate=true
}

function drawCompassRose(c,x,y,r,col){
  c.save();c.translate(x,y);c.strokeStyle=col;c.fillStyle=col;c.lineWidth=2
  c.beginPath();c.arc(0,0,r,0,PI*2);c.stroke()
  for(let i=0;i<4;i++){
    c.rotate(PI/2);c.beginPath();c.moveTo(0,-r-8);c.lineTo(6,-6);c.lineTo(-6,-6);c.closePath();c.fill()
  }
  c.restore()
}
function drawConstellation(c,pts,label){
  c.strokeStyle='rgba(255,240,180,0.45)';c.lineWidth=2;c.beginPath()
  pts.forEach(([x,y],i)=>{if(i===0)c.moveTo(x,y);else c.lineTo(x,y)})
  c.stroke()
  c.fillStyle='#fff6cc'
  for(const [x,y] of pts){c.beginPath();c.arc(x,y,4.2,0,PI*2);c.fill()}
  c.fillStyle='rgba(255,244,200,0.85)';c.font='bold 15px sans-serif';c.textAlign='center'
  c.fillText(label,pts[0][0]+20,pts[0][1]-14)
}
function drawOceanWaves(c,y,col1,col2){
  c.fillStyle=col1;c.fillRect(24,y,976,120)
  c.fillStyle=col2
  for(let x=24;x<1000;x+=56){
    c.beginPath();c.arc(x+((time*26)%56),y+18,28,PI,0);c.fill()
  }
}
function drawInkBlob(c,x,y,r){
  c.fillStyle='#1c152b'
  c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
  c.beginPath();c.arc(x-r*.65,y+r*.2,r*.55,0,PI*2);c.fill()
  c.beginPath();c.arc(x+r*.62,y-r*.15,r*.5,0,PI*2);c.fill()
}
function drawCloud2D(c,x,y,w,col='#fffdf7'){
  c.fillStyle=col
  c.beginPath();c.ellipse(x,y,w/2,24,0,0,PI*2);c.fill()
  c.beginPath();c.arc(x-w*.26,y-8,22,0,PI*2);c.fill()
  c.beginPath();c.arc(x+w*.24,y-6,20,0,PI*2);c.fill()
}
function draw2DButton(c,x,y){
  c.fillStyle='#d62442';c.beginPath();c.arc(x,y,18,0,PI*2);c.fill()
  c.strokeStyle='#ffe185';c.lineWidth=4;c.stroke()
  c.fillStyle='#fff2cf'
  for(const [dx,dy] of [[-5,-5],[5,-5],[-5,5],[5,5]]){
    c.beginPath();c.arc(x+dx,y+dy,2.4,0,PI*2);c.fill()
  }
}
function drawStarPortal(c,x,y,label){
  c.save();c.translate(x,y);c.rotate(time*1.6)
  c.fillStyle='#ffd764';c.beginPath()
  for(let i=0;i<10;i++){
    const r=i%2?16:34,a=i*PI/5
    if(i===0)c.moveTo(cos(a)*r,sin(a)*r);else c.lineTo(cos(a)*r,sin(a)*r)
  }
  c.closePath();c.fill();c.strokeStyle='#fff7d4';c.lineWidth=3;c.stroke()
  c.restore()
  c.fillStyle='#ffe89c';c.font='bold 18px sans-serif';c.textAlign='center'
  c.fillText(label,x,y-44)
}
function draw2DBubu(c,x,y,dir,walk){
  c.save();c.translate(x,y);c.scale(dir,1)
  const bob=abs(sin(walk))*6
  c.fillStyle='rgba(30,18,16,0.25)';c.beginPath();c.ellipse(0,0,26,7,0,0,PI*2);c.fill()
  c.fillStyle='#c99357'
  c.beginPath();c.ellipse(-11,-10-sin(walk)*5,10,12,0,0,PI*2);c.fill()
  c.beginPath();c.ellipse(11,-10+sin(walk)*5,10,12,0,0,PI*2);c.fill()
  c.beginPath();c.ellipse(0,-34-bob,25,27,0,0,PI*2);c.fill()
  // Crimson satin bow + flowing tails
  c.fillStyle='#c81f38'
  c.beginPath();c.ellipse(-10,-52-bob,10,6,-.2,0,PI*2);c.fill()
  c.beginPath();c.ellipse(10,-52-bob,10,6,.2,0,PI*2);c.fill()
  c.fillRect(-10,-50-bob,7,18);c.fillRect(3,-50-bob,7,18)
  c.fillStyle='#c99357'
  c.beginPath();c.arc(-19,-92-bob,11,0,PI*2);c.fill()
  c.beginPath();c.arc(19,-92-bob,11,0,PI*2);c.fill()
  // Iconic red heart ear tag!
  c.fillStyle='#c81f38';c.beginPath();c.arc(28,-86-bob,7,0,PI*2);c.fill()
  c.fillStyle='#c99357';c.beginPath();c.arc(0,-76-bob,25,0,PI*2);c.fill()
  c.fillStyle='#f7e0bc';c.beginPath();c.ellipse(5,-70-bob,14,10,0,0,PI*2);c.fill()
  c.fillStyle='#1c1518'
  c.beginPath();c.ellipse(8,-74-bob,6,4.5,0,0,PI*2);c.fill()
  c.beginPath();c.arc(-2,-82-bob,3.2,0,PI*2);c.fill()
  c.beginPath();c.arc(11,-82-bob,3.2,0,PI*2);c.fill()
  c.strokeStyle='#1c1518';c.lineWidth=2.2
  c.beginPath();c.arc(6,-69-bob,7,.15,PI-.3);c.stroke()
  c.restore()
}

// ===== 3D DESK GRAPPLE HOOKS & STRICT-PROGRESSION INTERACTIONS =====
function findBestHook(){
  if(phase!=='play'||mode!=='3d'||pausedByUI||grapple)return null
  const forward=V(-sin(meng3D.yaw),0,-cos(meng3D.yaw))
  let best=null,bestScore=Infinity
  for(const h of world.hooks){
    if(!h.active)continue
    const d=meng3D.pos.distanceTo(h.pos)
    if(d>h.radius||d<1.0)continue
    const dir=h.pos.clone().sub(meng3D.pos).normalize()
    const align=forward.dot(V(dir.x,0,dir.z).normalize())
    const sc=d-(align>0?align*3.2:-2.0)
    if(sc<bestScore){bestScore=sc;best=h}
  }
  return best
}

function fireHoodieStrings(){
  if(phase!=='play'||mode!=='3d'||pausedByUI||grapple)return
  const h=findBestHook()
  if(!h){sound.ribbon();say('附近没有白帽绳挂钩，靠近发光圆环再按 F 试试~',2.0);return}
  sound.ribbon()
  meng3D.rotY=Math.atan2(h.pos.x-meng3D.pos.x,h.pos.z-meng3D.pos.z)
  grapple={hook:h,start:time,dur:.58,origin:meng3D.pos.clone()}
}

function updateGrapple(dt){
  if(!grapple)return false
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  cords[0].join(meng3D.pos.clone().add(V(-.15,1.0,0)),grapple.hook.pos)
  cords[1].join(meng3D.pos.clone().add(V(.15,1.0,0)),grapple.hook.pos)
  const dest=grapple.hook.id==='pencil-swing'?V(-16.5,4.7,-5.2):V(19.2,5.4,2.2)
  meng3D.pos.lerpVectors(grapple.origin,dest,smoothstep(t,0,1))
  meng3D.pos.y+=sin(t*PI)*2.2
  meng3D.vel.set(0,0,0)
  if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);sound.discover()}
  return true
}

function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||mode!=='3d'||pausedByUI||grapple)return
  const offer=(label,fn)=>{$('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn}
  const p=meng3D.pos
  const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r

  // 1) Place Carried Word Block ONLY on its matching page!
  if(st.carrying&&near(0,-5.0,4.6)){
    if(st.carrying==='open'&&st.page===0){
      return offer('把词语积木【敞开】放进第一页海图！',()=>{
        st.wordOpenPlaced=true;st.carrying=null
        persist();sound.wordSnap();burst3D(V(0,1.2,-5.0),28,7)
        story.celebrate('海图文字改写成功！','南太平洋北上石门大大【敞开】啦！按 Tab 回 2D 驶向赤道！','✨')
        updateHud()
      })
    }
    if(st.carrying==='clear'&&st.page===2){
      return offer('把词语积木【晴空】放进第三页海图！',()=>{
        st.wordClearPlaced=true;st.carrying=null
        persist();sound.wordSnap();burst3D(V(0,1.2,-5.0),28,7)
        story.celebrate('北太平洋风暴散成【金色晴空】！','右边的水彩颜料盒解锁啦！去亲手画一座跨海登机桥吧！','☀️')
        updateHud()
      })
    }
    return offer('查看海图句子槽',()=>{
      say(st.carrying==='clear'?'【晴空】积木要等翻到第三页（北太平洋风暴）才能放进去哦！':'先翻回第一页再放入【敞开】积木吧！',3.0)
    })
  }

  // 2) Pick up Word Block #1 【敞开】
  if(!st.wordOpenPlaced&&!st.carrying&&near(-16.5,-5.2,3.6)&&p.y>=3.6){
    return offer('抱起金色词语积木【敞开】',()=>{
      st.carrying='open';sound.discover()
      say('抱起【敞开】啦！抱到第一页绘本北边的发光圆环放进去吧！',3.2)
      updateHud()
    })
  }

  // 3) Pick up Word Block #2 【晴空】
  if(st.globeSpun&&!st.wordClearPlaced&&!st.carrying&&near(19.2,2.2,3.8)&&p.y>=4.2){
    return offer('抱起蓝色词语积木【晴空】',()=>{
      st.carrying='clear';sound.discover()
      say('抱起【晴空】啦！到第三页绘本北边发光圆环把风暴改写成晴空吧！',3.2)
      updateHud()
    })
  }

  // 4) Erase Spilled Ink on Page 1
  if(st.page===0&&!st.inkErased&&abs(p.x)<7.2&&abs(p.z+1.2)<4.6){
    return offer('挥动粉红橡皮擦 · 擦掉海图上的黑墨！',()=>{
      st.inkErased=true;meng3D.eraseTimer=.75
      persist();sound.erase();burst3D(V(0,1.1,-1.2),24,6)
      story.celebrate('打翻的黑墨擦得一干二净！','南太平洋航道与隐藏礁石洞里的纽扣都露出来啦！','🧼')
      updateHud()
    })
  }

  // 5) INTUITIVE 3D Book Tilting on Page 2 (Stand on LEFT edge -> prop Left up -> Book tilts RIGHT!)
  if(st.page===1&&abs(p.z+1.2)<5.0&&(abs(p.x+8.1)<2.8||abs(p.x-8.1)<2.8)){
    const onLeftEdge=p.x<0
    const targetDir=onLeftEdge?1:-1
    const next=st.bookTilt===targetDir?0:targetDir
    const label=next===0
      ?'抽出木楔，把绘本放平'
      :(next>0?'在左侧垫木楔抬高左缘（绘本向右倾 ▶ 滑向开关）':'在右侧垫木楔抬高右缘（绘本向左倾 ◀ 垫箱拿纽扣）')
    return offer(label,()=>{
      st.bookTilt=next
      sound.bookTilt()
      say(next>0?'塞入左侧木楔！绘本向右倾斜，暖流箱正在滑向赤道开关！':next<0?'塞入右侧木楔！绘本向左倾斜，快切回 2D 踩箱拿左云纽扣！':'木楔抽出，绘本平放好啦。',3.2)
      updateHud()
    })
  }

  // 6) Spin Rotating Brass World Globe Observatory (+18.5, -7.8)
  if(near(18.5,-7.8,4.6)){
    return offer(st.globeSpun?'再转转地球仪看悉尼→北京航线':'转动复古地球仪寻找北京航线',()=>{
      sound.globe()
      if(st.maxPage<2){
        say('地球仪上闪着悉尼到北京的红色虚线——等布布跨越赤道进入第三页后，再来这里解锁晴空信标吧！',3.6)
        return
      }
      if(!st.globeSpun){
        st.globeSpun=true;persist();burst3D(V(19.2,5.9,2.2),24,6)
        story.watchReveal(V(8.5,9.8,9.5),V(19.2,5.5,2.2),1.65)
        story.celebrate('地球仪点亮北京航线！','旁边精装大辞典山顶出现了蓝色词语积木【晴空】！','🌍')
        updateHud()
      }else{
        say('红色航线已经直指北京！去大辞典山顶抱起【晴空】驱散北太平洋风暴吧！',3.0)
      }
    })
  }

  // 7) STRICT-ORDER Watercolor Paintbox (+12.4, -1.0)
  if(near(12.4,-1.0,3.6)){
    if(st.page<2){
      return offer('查看五彩水彩颜料盒',()=>{
        say('一盒亮晶晶的水彩颜料！等布布跨越赤道翻到第三页遇到断崖时，就能派上大用场啦！',3.2)
      })
    }
    if(!st.wordClearPlaced){
      return offer('查看五彩水彩颜料盒',()=>{
        say('第三页上空正刮着墨水风暴，画上去的纸桥会被吹散！先转地球仪搬【晴空】驱散风暴吧！',3.4)
      })
    }
    return offer(st.bridgeProfile?'重新手绘跨海彩虹桥':'打开水彩画板 · 为布布画跨海登机桥！',()=>{
      keys.clear();stickX=stickY=0;pausedByUI=true
      drawModal.showModal()
    })
  }

  // 8) Banker's Desk Lamp (-20.0, 7.6)
  if(near(-20.0,7.6,3.8)){
    return offer('轻按黄铜台灯切换书房光色',()=>{
      const m=world.cycleLampMood();sound.switchClick()
      say('小人国书房灯光切成了「'+m+'」~',2.2)
    })
  }

  // 9) Polaroid #1 behind Globe (+22.8, -10.5)
  if(!st.photoDesk&&near(22.8,-10.5,3.4)){
    return offer('拾起地球仪后的珍藏拍立得',()=>{
      st.photoDesk=true;persist();sound.discover()
      burst3D(V(22.8,1.2,-10.5),24,6)
      story.celebrate('珍藏拍立得已收入手账！','温暖的居家重逢约定照片已贴进《布布回家手账》','📷')
    })
  }
}

// ===== LOGICALLY AIRTIGHT FINALE: 3D STARLIGHT ORIGAMI AIRLINER TAKES OFF TOWARD BEIJING!! =====
function triggerFlightFinale(){
  if(phase==='ending')return
  st.completed=true
  st.bookTilt=0
  persist()
  mode='3d'
  phase='ending'
  endingTime=0
  endingShotTaken=false
  $('hud').hidden=true
  $('reticle').hidden=true

  meng3D.ballMode=false
  meng.root.visible=true;mengBall.visible=false
  meng.root.position.set(0,0,6.4)
  meng.root.rotation.y=PI
  world.paperPlane.root.visible=true
  world.paperPlane.root.position.set(5.2,1.2,-1.0)
  world.boardingPass.visible=false

  sound.finaleChord()
  burst3D(V(5.2,1.6,-1.0),32,8)

  story.sayDialogue([
    {who:'bubu',place:'北太平洋登机岛 · BEIJING EXPRESS 客机',text:'走过你亲手画的彩虹桥，我成功登上飞往北京的国际航班啦！！引擎启动，准备起飞！'},
    {who:'meng',place:'北京 · 书房书桌',text:'哇！！一架发光的折纸星光客机从绘本跑道飞起来了，正绕着地球仪上的红线飞向北京！'},
    {who:'bubu',place:'万米高空 · 飞往北京的航线上',text:'萌萌，我把登机牌顺着星风飘到你桌前啦！再过几个小时落地北京机场，我们在行李塔汇合！'}
  ],showEndingCard)
}

function showEndingCard(){
  const body=
    '布布在你的跨维度护航下成功跨越 0° 赤道线、告别南十字星，走过你亲手画出的跨海彩虹桥，坐上了飞往北京的国际客机！\n'+
    '发光的折纸星光客机绕着书桌地球仪飞向夜空，留下了一张写着「SYD → PEK · 布布」的登机牌。\n\n'+
    '🎀 红丝带纽扣收集：'+st.buttons.length+' / 6\n'+
    '📷 珍藏拍立得回忆：'+((st.photoBook?1:0)+(st.photoDesk?1:0))+' / 2\n'+
    '🗺️ 航线进度：第 3 / 6 站完成（悉尼夜车 ✓ → 灯塔海路 ✓ → 跨越太平洋 ✓ → 下一站：北京国际机场行李塔）'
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
  addB(isStoryStarted('airport')?'前往第四章 · 北京国际机场行李塔 ✈️':'✨ 踏入未知的第 04 章 →',()=>location.href='./airport.html',true)
  addB('继续在 2D/3D 书桌自由收集',()=>{
    phase='play';$('hud').hidden=false;world.paperPlane.root.visible=false;updateHud()
  })
  addB('打开 📖 布布回家手账',()=>{
    phase='play';$('hud').hidden=false;world.paperPlane.root.visible=false;updateHud();$('journalBtn').click()
  })
  addB('回萌萌的家',()=>location.href='./index.html')
  $('endModal').showModal()
}

// ===== Inputs =====
function handleKey(code){
  sound.unlock()
  if(story.isTalking()){
    if(code==='Space'||code==='Enter'||code==='KeyE')story.advanceDialogue()
    return
  }
  if(phase!=='play'||pausedByUI)return
  if(code==='Tab'){switchDimension();return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='KeyQ'){pingObjective();return}
  if(code==='KeyH'){
    if(mode==='3d'){
      burst3D(meng3D.pos.clone().add(V(0,1.5,0)),16,4.5)
      sound.blip(520)
      say('萌萌冲着绘本里的布布比了个大爱心：跨过太平洋就快见面啦 ♥',2.5)
    }else{
      sound.blip(380)
      say('2D 绘本里的布布开心跳起来挥动红丝带：谢谢你一直在书桌旁保护我！♥',2.5)
    }
    return
  }
  if(code==='ShiftLeft'||code==='ShiftRight'){
    if(mode==='3d'&&!grapple){
      if(meng3D.ballMode&&abs(meng3D.pos.x)<4.8&&meng3D.pos.z>12.6&&meng3D.pos.z<16.6&&meng3D.pos.y<1.2){
        say('抽屉缝太矮啦，先滚出来再站起来吧~',2.0);return
      }
      meng3D.ballMode=!meng3D.ballMode
      sound.ball(meng3D.ballMode)
      if(!meng3D.ballMode)meng3D.vel.y=max(meng3D.vel.y,4.0)
      updateHud()
    }
    return
  }
  if(code==='Space'){
    if(mode==='2d'){
      if(bubu2D.ground){bubu2D.vy=-585;bubu2D.ground=false;sound.jump(true)}
    }else{
      meng3D.jumpBuf=.14
    }
  }
  if(code==='KeyJ')$('journalBtn').click()
}
onkeydown=e=>{
  if(e.code==='Tab'&&phase==='play'&&!pausedByUI)e.preventDefault()
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&!drawModal.open)e.preventDefault()
  keys.add(e.code)
  if(!e.repeat)handleKey(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();stickX=stickY=0}
canvas.oncontextmenu=e=>{e.preventDefault();fireHoodieStrings()}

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
  if(phase!=='play'||mode!=='3d'||pausedByUI)return
  meng3D.yaw-=dx*.0075
  meng3D.pitch=clamp(meng3D.pitch+dy*.005,.04,1.15)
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

// ===== 3D Desk Physics (With TRUE Sloped Tilted-Book Surface Height — Zero Clipping!) =====
function step3D(dt){
  if(mode!=='3d'||phase!=='play'||pausedByUI)return
  if(updateGrapple(dt))return

  const p=meng3D.pos
  const ballOn=meng3D.ballMode
  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')
  const len=hypot(inX,inZ),moving=len>.12
  const speed=ballOn?7.8:6.8
  let tvx=0,tvz=0
  if(moving){
    const ang=meng3D.yaw+Math.atan2(inX,inZ)
    meng3D.rotY=ang
    tvx=sin(ang)*speed*min(1,len)
    tvz=cos(ang)*speed*min(1,len)
  }
  meng3D.vel.x=damp(meng3D.vel.x,tvx,meng3D.ground?12:5,dt)
  meng3D.vel.z=damp(meng3D.vel.z,tvz,meng3D.ground?12:5,dt)

  meng3D.jumpBuf=max(0,meng3D.jumpBuf-dt)
  meng3D.coyote=meng3D.ground?.14:max(0,meng3D.coyote-dt)
  if(meng3D.jumpBuf>0&&meng3D.coyote>0){
    meng3D.vel.y=ballOn?12.2:11.6
    meng3D.ground=false;meng3D.coyote=0;meng3D.jumpBuf=0
    sound.jump(false)
  }
  meng3D.vel.y=max(-25,meng3D.vel.y-24.2*dt)

  const radius=ballOn?.44:.42
  const height=ballOn?.84:1.82
  const hits=b=>
    p.x+radius>b.min.x&&p.x-radius<b.max.x&&
    p.z+radius>b.min.z&&p.z-radius<b.max.z&&
    p.y<b.max.y-.04&&p.y+height>b.min.y+.04

  const ox=p.x;p.x=clamp(p.x+meng3D.vel.x*dt,-32.5,32.5)
  if(world.solids.some(hits)){
    const sb=world.solids.find(b=>hits(b)&&(b.max.y-p.y)>0&&(b.max.y-p.y)<=.52)
    if(sb)p.y=sb.max.y
    else{p.x=ox;meng3D.vel.x=0}
  }
  const oz=p.z;p.z=clamp(p.z+meng3D.vel.z*dt,-18.5,22.5)
  if(world.solids.some(hits)){
    const sb=world.solids.find(b=>hits(b)&&(b.max.y-p.y)>0&&(b.max.y-p.y)<=.52)
    if(sb)p.y=sb.max.y
    else{p.z=oz;meng3D.vel.z=0}
  }

  // Floor detection including TRUE sloped book surface height!
  let floorY=0,hitStapler=false
  for(const b of world.solids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.45&&b.max.y>floorY){
        floorY=b.max.y;hitStapler=b.tag==='stapler'
      }
    }
  }
  const bookSurf=world.bookSurfaceAt(p.x,p.z)
  if(bookSurf&&p.y>=bookSurf.y-1.15){
    floorY=max(floorY,bookSurf.y)
  }

  p.y+=meng3D.vel.y*dt
  if(p.y<=floorY){
    const impact=-meng3D.vel.y
    p.y=floorY;meng3D.vel.y=0;meng3D.ground=true
    if(hitStapler&&(impact>3||meng3D.jumpBuf>0||keys.has('Space'))){
      meng3D.vel.y=ballOn?20.2:17.8
      meng3D.ground=false;meng3D.jumpBuf=0
      world.triggerStaplerBounce();sound.bounce()
      burst3D(V(14.6,1.2,7.2),14,5)
    }
  }else{
    meng3D.ground=false
  }

  // Collect 3D Desk Buttons (#3, #4, #5)
  for(const bt of world.buttons){
    if(!bt.collected&&p.distanceTo(V(bt.x,bt.y,bt.z))<1.6){
      bt.collected=true
      if(!st.buttons.includes(bt.id))st.buttons.push(bt.id)
      persist();sound.discover();burst3D(V(bt.x,bt.y,bt.z),22,6)
      story.celebrate('在 3D 书桌上找到红丝带纽扣！('+st.buttons.length+'/6)',bt.label,'🎀')
      updateHud()
    }
  }

  if(st.carrying==='open'){
    world.wordOpen.visible=true;world.wordOpen.position.set(p.x,p.y+2.55,p.z);world.wordOpen.rotation.y=time*1.5
  }else if(st.carrying==='clear'){
    world.wordClear.visible=true;world.wordClear.position.set(p.x,p.y+2.55,p.z);world.wordClear.rotation.y=time*1.5
  }

  meng3D.eraseTimer=max(0,meng3D.eraseTimer-dt)
  eraserProp.visible=meng3D.eraseTimer>0
  if(eraserProp.visible){
    const s=sin(time*28)*.8
    eraserProp.position.set(p.x+sin(meng3D.rotY)*1.1+cos(meng3D.rotY)*s,p.y+.9,p.z+cos(meng3D.rotY)*1.1-sin(meng3D.rotY)*s)
    eraserProp.rotation.y=meng3D.rotY+.3*s
  }

  const spd=hypot(meng3D.vel.x,meng3D.vel.z)
  meng.root.visible=!ballOn
  mengBall.visible=ballOn
  if(ballOn){
    mengBall.position.set(p.x,p.y+.5,p.z)
    mengBall.rotation.y=meng3D.rotY;mengBall.rotation.x+=spd*dt*2.2
  }else{
    meng.root.position.copy(p);meng.root.rotation.y=meng3D.rotY
    meng.animate(time,dt,spd>.25,!meng3D.ground,false,meng3D.eraseTimer>0?'wave':'',{speed:spd})
  }
  mengShade.position.set(p.x,floorY+.035,p.z)
  checkInteractions()
}

// ===== Seamless 2D ⇄ 3D Grand Study Diorama Camera + Origami Jetliner Takeoff Finale =====
const camPos=V(0,12.2,-1.6)
const camLook=V(0,.68,-1.8)

function snapDeskCamera(){
  const p=meng3D.pos
  const focus=p.clone().add(V(0,1.4,0))
  const dir=V(sin(meng3D.yaw)*cos(meng3D.pitch),sin(meng3D.pitch),cos(meng3D.yaw)*cos(meng3D.pitch)).normalize()
  camPos.copy(focus).addScaledVector(dir,9.8)
  camPos.x=clamp(camPos.x,-32.0,32.0)
  camPos.z=clamp(camPos.z,-18.0,26.5)
  camPos.y=clamp(camPos.y,1.0,22.0)
  camLook.copy(focus)
  camera.position.copy(camPos)
  camera.lookAt(camLook)
}

function setFov(targetFov,dt){
  const next=damp(camera.fov,targetFov,5.5,dt)
  if(abs(next-camera.fov)>.03){
    camera.fov=next
    camera.updateProjectionMatrix()
  }
}

function updateCamera(dt){
  if(phase==='title'){
    // Majestic miniature study diorama sweep showing the giant glowing pop-up atlas, bookshelf cathedral, planet mobile & Beijing night window!
    setFov(58,dt)
    camera.position.set(sin(time*.2)*12,13.5,18.5)
    camera.lookAt(0,3.2,-4.0)
    meng.animate(time,dt,false,false,false,'wave')
    return
  }
  if(phase==='ending'){
    setFov(58,dt)
    endingTime+=dt
    const pl=world.paperPlane.root
    const t=endingTime
    const px=sin(t*.82)*14.5+cos(t*.4)*3.0
    const py=1.8+min(11.5,t*1.65)+sin(t*2)*.55
    const pz=-3.0-cos(t*.82)*9.5
    const nextPx=sin((t+.05)*.82)*14.5+cos((t+.05)*.4)*3.0
    const nextPy=1.8+min(11.5,(t+.05)*1.65)+sin((t+.05)*2)*.55
    const nextPz=-3.0-cos((t+.05)*.82)*9.5
    pl.position.set(px,py,pz)
    pl.lookAt(nextPx,nextPy,nextPz)
    if(t>1.4){
      world.boardingPass.visible=true
      const bt=clamp((t-1.4)/2.2,0,1)
      world.boardingPass.position.set(sin(bt*PI*2)*1.1,6.5-bt*6.38,5.2)
      world.boardingPass.rotation.set(sin(bt*PI*3)*.3,bt*1.6,cos(bt*PI*2)*.2)
    }
    meng.animate(time,dt,false,sin(time*8)>.4,false,'wave')
    camera.position.lerp(V(sin(t*.28)*9,10.5,19.0),1-Math.exp(-3.2*dt))
    camera.lookAt(px*.42,py*.65,-3.5)
    if(endingTime>2.2&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(world.scene,camera)
      rememberMoment('storybook-flight','星光纸飞机起飞飞往北京',canvas)
    }
    return
  }
  if(story.applyRevealCamera(camera,dt))return

  if(mode==='2d'){
    setFov(50,dt)
    const dist=camera.aspect<1.25?(15.2/camera.aspect):12.8
    const desired=V(0,dist+abs(world.curTilt)*2.9,-1.7)
    const look=V(0,.68+abs(world.curTilt)*2.9,-1.85)
    camPos.lerp(desired,1-Math.exp(-8*dt))
    camLook.lerp(look,1-Math.exp(-9*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    return
  }

  setFov(BASE_FOV,dt)
  const p=meng3D.pos
  const inDrawer=p.z>12.6&&p.z<16.6&&p.y<1.2
  const dist=inDrawer?4.0:10.6
  const effPitch=inDrawer?clamp(meng3D.pitch,.02,.24):meng3D.pitch
  const focus=p.clone().add(V(0,inDrawer?.65:2.25,0))
  const dir=V(sin(meng3D.yaw)*cos(effPitch),sin(effPitch),cos(meng3D.yaw)*cos(effPitch)).normalize()
  const desired=focus.clone().addScaledVector(dir,dist)
  desired.x=clamp(desired.x,-32.0,32.0)
  desired.z=clamp(desired.z,-18.0,26.5)
  desired.y=clamp(desired.y,.8,22.0)
  camPos.lerp(desired,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos)
  camera.lookAt(camLook)
}

function updateReticle(){
  const el=$('reticle')
  const h=findBestHook()
  if(!h||phase!=='play'||mode!=='3d'||pausedByUI){el.hidden=true;return}
  const proj=h.pos.clone().project(camera)
  if(proj.z>1){el.hidden=true;return}
  el.hidden=false
  el.style.left=clamp((proj.x*.5+.5)*innerWidth,75,innerWidth-75)+'px'
  el.style.top=clamp((-proj.y*.5+.5)*innerHeight,75,innerHeight-90)+'px'
  $('reticleLabel').textContent='F · '+h.label
}

// ===== Main Loop =====
let prev=performance.now()
let lastBookUpload=-1
let lastBookSig=''
function frame(now){
  const dt=min(.05,(now-prev)/1000)
  prev=now
  time+=dt
  if(phase==='play'){bgm.start();bgm.setMood(mode==='2d'?'2d':'3d')}
  guide.update(dt)
  juice.step([meng.root],dt)
  if(time>noticeUntil)$('line').hidden=true

  step2D(dt)
  const bookSig=`${st.page}|${st.wordOpenPlaced?1:0}|${st.wordClearPlaced?1:0}|${st.inkErased?1:0}|${st.bookTilt}|${Math.round(st.crateX)}|${st.crateSwitchPressed?1:0}|${st.crossedEquator?1:0}|${st.bridgeProfile?1:0}|${bridgeImgObj?1:0}|${st.buttons.length}|${mode}`
  const needBookDraw=(lastBookUpload<0)||(bookSig!==lastBookSig)||(mode==='2d'&&phase==='play'&&!pausedByUI&&(now-lastBookUpload>=33))
  if(needBookDraw){
    draw2DStorybook()
    lastBookUpload=now
    lastBookSig=bookSig
  }
  st.in3D=(mode==='3d'||phase==='title'||phase==='ending')
  const focusPos=(phase==='title'||mode==='2d')?V(0,1,-1.2):meng3D.pos
  world.update(time,dt,st,focusPos)
  step3D(dt)
  updateFx(dt)
  updateCamera(dt)
  updateReticle()
  if(phase==='play'&&!pausedByUI)updateHud()

  renderer.render(world.scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
