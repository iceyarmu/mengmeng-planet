import * as T from 'three'
import {box,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildDeskWorld} from './desk-world.js'
import {createDeskSound} from './desk-sound.js'
import {rememberMoment} from './memories.js'
import {getMuted,setMuted} from './world-save.js'
import './mobile-chapter.js'
import {upgradeScene,enhanceChapterIntro,createStoryCard,MEDIA} from './cinema.js'

const $=id=>document.getElementById(id)
const dialog=document.querySelector('#modal')
const drawDialog=document.querySelector('#drawModal')
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp,smoothstep}=T.MathUtils

// ===== Renderer & Scene =====
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(55,1,.08,140)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
upgradeScene(renderer,scene,{exposure:1.05,envIntensity:.38})
enhanceChapterIntro(4)
const canvas=renderer.domElement
document.body.prepend(canvas)

function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
resize()

const world=buildDeskWorld(scene)
const sound=createDeskSound()

// ===== Characters =====
// 0: 萌萌 (Player), 1: 熊哥哥 (Trapped inside Ink Tornado!)
const bear=travelActor(scene,0)
const brother=travelActor(scene,1)
const p=bear.root.position
p.set(0,0,20.5)
bear.root.rotation.y=PI
brother.root.position.set(world.arena.x,world.arena.y,world.arena.z)

// Giant Magic Pink-and-Blue Eraser prop swung when pressing Shift!
const eraserProp=group(scene)
box(eraserProp,0xff92ad,0,0,.35,.72,.38,.95,.08)
box(eraserProp,0x5ba8f0,0,0,-.32,.72,.38,.48,.08)
eraserProp.visible=false

// Ground shadow disc
const shade=disc(scene,new T.MeshBasicMaterial({color:0x24192e,transparent:true,opacity:.28}),0,0,0,.56,.012)
shade.castShadow=false

// ===== Dual Magic Hoodie Strings =====
function makeCord(){
  const m=disc(scene,new T.MeshBasicMaterial({color:0xffffff}),0,0,0,.032,1)
  m.castShadow=false
  m.visible=false
  m.join=(a,b)=>{
    m.visible=true
    m.position.lerpVectors(a,b,.5)
    m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
  }
  return m
}
const cords=[makeCord(),makeCord()]

// ===== Eraser Shavings / Paper Confetti / Ink Spark Particles =====
const particles=Array.from({length:48},(_,i)=>{
  const m=box(scene,[0xff9ab5,0xffe478,0x7ce8ff,0xffffff,0xc49bff][i%5],0,0,0,.14,.14,.14,.03)
  m.castShadow=false
  m.visible=false
  return {mesh:m,vel:V(),age:99,life:1}
})
function burst(origin,count=18,speed=6.2){
  let spawned=0
  for(const pt of particles){
    if(spawned>=count)break
    pt.mesh.visible=true
    pt.mesh.position.copy(origin)
    const a=Math.random()*PI*2
    const up=.35+Math.random()*.95
    pt.vel.set(cos(a)*speed*(.4+Math.random()*.8),up*speed,sin(a)*speed*(.4+Math.random()*.8))
    pt.age=0
    pt.life=.55+Math.random()*.5
    spawned++
  }
}
function updateParticles(dt){
  for(const pt of particles){
    if(!pt.mesh.visible)continue
    pt.age+=dt
    if(pt.age>=pt.life){pt.mesh.visible=false;continue}
    pt.vel.y-=12*dt
    pt.mesh.position.addScaledVector(pt.vel,dt)
    pt.mesh.rotation.x+=dt*7
    pt.mesh.rotation.y+=dt*6
    pt.mesh.scale.setScalar(1-pt.age/pt.life)
  }
}

// ===== Interactive Draw-a-Bridge Sketchpad =====
const sketchCanvas=$('sketchCanvas')
const sCtx=sketchCanvas.getContext('2d')
let drawingBridge=null
let isDrawing=false
let strokeCount=0
let brushColor='#f25c6e'

function resetSketchCanvas(){
  sCtx.fillStyle='#fff9eb'
  sCtx.fillRect(0,0,sketchCanvas.width,sketchCanvas.height)
  sCtx.strokeStyle='#d4e8fa';sCtx.lineWidth=2
  for(let y=28;y<sketchCanvas.height;y+=28){
    sCtx.beginPath();sCtx.moveTo(0,y);sCtx.lineTo(sketchCanvas.width,y);sCtx.stroke()
  }
  // Guide banks on left & right
  sCtx.fillStyle='#8c6244'
  sCtx.fillRect(0,150,42,90)
  sCtx.fillRect(sketchCanvas.width-42,150,42,90)
  sCtx.fillStyle='#8a6f52';sCtx.font='bold 16px sans-serif';sCtx.textAlign='center'
  sCtx.fillText('在纸上画一座桥连起两岸，或点击“一键画彩虹桥”',sketchCanvas.width/2,26)
  strokeCount=0
}

function autoDrawRainbowBridge(){
  resetSketchCanvas()
  const cols=['#f25c6e','#ffa64d','#ffe45c','#64d68c','#5cb8f2']
  cols.forEach((col,i)=>{
    sCtx.strokeStyle=col
    sCtx.lineWidth=14
    sCtx.lineCap='round'
    sCtx.beginPath()
    sCtx.moveTo(24,162+i*10)
    sCtx.quadraticCurveTo(sketchCanvas.width/2,70+i*12,sketchCanvas.width-24,162+i*10)
    sCtx.stroke()
  })
  strokeCount=5
  sound.scribble()
}

function drawPoint(e){
  const rect=sketchCanvas.getBoundingClientRect()
  const x=(e.clientX-rect.left)*(sketchCanvas.width/rect.width)
  const y=(e.clientY-rect.top)*(sketchCanvas.height/rect.height)
  sCtx.strokeStyle=brushColor
  sCtx.lineWidth=12
  sCtx.lineCap='round'
  sCtx.lineJoin='round'
  sCtx.lineTo(x,y)
  sCtx.stroke()
  strokeCount++
}
sketchCanvas.onpointerdown=e=>{
  isDrawing=true
  sketchCanvas.setPointerCapture(e.pointerId)
  const rect=sketchCanvas.getBoundingClientRect()
  sCtx.beginPath()
  sCtx.moveTo((e.clientX-rect.left)*(sketchCanvas.width/rect.width),(e.clientY-rect.top)*(sketchCanvas.height/rect.height))
  sound.scribble()
}
sketchCanvas.onpointermove=e=>{if(isDrawing)drawPoint(e)}
sketchCanvas.onpointerup=()=>{isDrawing=false}
sketchCanvas.onpointercancel=()=>{isDrawing=false}

for(const btn of document.querySelectorAll('.swatch')){
  btn.onclick=()=>{
    brushColor=btn.dataset.color
    document.querySelectorAll('.swatch').forEach(b=>b.classList.toggle('active',b===btn))
  }
}
$('clearPad').onclick=resetSketchCanvas
$('autoDraw').onclick=autoDrawRainbowBridge
$('cancelDraw').onclick=()=>{drawingBridge=null;drawDialog.close()}
$('finishDraw').onclick=()=>{
  if(!drawingBridge)return
  if(strokeCount<2)autoDrawRainbowBridge()
  const copy=document.createElement('canvas')
  copy.width=sketchCanvas.width;copy.height=sketchCanvas.height
  copy.getContext('2d').drawImage(sketchCanvas,0,0)
  world.buildPaperBridge(drawingBridge,copy)
  if(!state.bridges.includes(drawingBridge.id)){
    state.bridges.push(drawingBridge.id)
    persist()
  }
  const bPos=V(drawingBridge.bx,drawingBridge.by+.6,drawingBridge.bz)
  const bLabel=drawingBridge.label
  drawingBridge=null
  drawDialog.close()
  sound.paperFold()
  burst(bPos,32,7.5)
  say('哗啦——你画的「'+bLabel+'」从画纸里折成立体纸桥啦！快走过去吧！',4.0)
  updateHud()
}

function openDrawPad(bridge){
  keys.clear();stickX=stickY=0
  drawingBridge=bridge
  $('drawTitle').textContent='魔法铅笔 · '+bridge.label
  resetSketchCanvas()
  drawDialog.showModal()
}

// ===== Save State =====
const saveKey='mengmeng.desk.v1'
let state={
  bridges:[],
  erasedWalls:[],
  photo:false,
  stars:[],
  anchors:[],
  bossDefeated:false,
  toys:[]
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(state,raw)
}catch{}

function persist(){
  try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}
}

// Restore saved world state
state.bridges.forEach(id=>{
  const br=world.paperBridges.find(b=>b.id===id)
  if(br){
    autoDrawRainbowBridge()
    const c=document.createElement('canvas')
    c.width=sketchCanvas.width;c.height=sketchCanvas.height
    c.getContext('2d').drawImage(sketchCanvas,0,0)
    world.buildPaperBridge(br,c)
    br.fold=1;br.mesh.scale.set(1,1,1)
  }
})
state.erasedWalls.forEach(id=>{
  const w=world.doodleWalls.find(k=>k.id===id)
  if(w)world.eraseWall(w)
})
if(state.photo)world.photoFrame.visible=false
state.stars.forEach(i=>{if(world.stars[i])world.stars[i].collected=true})
state.anchors.forEach(i=>{if(world.inkAnchors[i])world.inkAnchors[i].erased=true})
if(state.bossDefeated){
  world.setBossDefeated()
  brother.root.position.set(1.8,0,19.2)
}

function recordToy(id){
  if(!state.toys.includes(id)){
    state.toys.push(id)
    persist()
  }
}

// ===== Runtime Variables =====
let phase='title' // 'title' | 'intro' | 'play' | 'ending'
let time=0,introTime=0,endingTime=0
let yaw=0,pitch=.3,camDist=7.0
let vx=0,vy=0,vz=0
let ground=true,coyote=0,jumpBuffer=0
let in2D=false           // Inside the 2D Spiral Sketchbook World!!
let eraseTimer=0         // Active Magic Eraser swing timer!
let sittingDiary=false
let dizzy=0
let idleTime=0
let activeHook=null
let grapple=null
let currentZone=''
let noticeUntil=0
let actionFn=null
let stickX=0,stickY=0
let endingShotTaken=false
const keys=new Set()

const zones=[
  {id:'forest',name:'21 · 铅笔森林',sub:'探索彩色铅笔与尺子桥 · Shift 挥动魔法橡皮擦'},
  {id:'paper2d',name:'22 · 会动的涂鸦',sub:'二维笔记本世界！A/D 奔跑 · 空格跳跃，从高处出口跳出画纸'},
  {id:'bridge',name:'23 · 画一座桥',sub:'在画架按 E 用魔法铅笔画纸桥，变成真实立体纸桥！'},
  {id:'eraser',name:'24 · 橡皮擦的秘密',sub:'按 Shift 擦掉素描障碍墙，发现隐藏全家福与水彩阁楼'},
  {id:'arena',name:'25 · 从画里逃出来',sub:'擦除或拉散 3 枚涂鸦锚点，再拉上书扣救出熊哥哥！'}
]

function say(msg,dur=3.2){
  $('line').textContent=msg
  $('line').hidden=false
  noticeUntil=time+dur
}

function detectZone(){
  if(in2D)return zones[1]
  if(p.x<1.0&&p.z<-11.0&&p.y>=7.4)return zones[4]
  if(p.x>4.2&&p.z<-3.0)return zones[3]
  if(p.x>4.0&&p.z<=10.8&&p.z>=-3.2&&p.y>=3.0)return zones[2]
  return zones[0]
}

function updateHud(){
  const z=detectZone()
  if(z.id!==currentZone){
    currentZone=z.id
    $('zoneName').textContent=z.name
    $('zoneSub').textContent=z.sub
  }
  const erased=world.inkAnchors.filter(a=>a.erased).length
  let goalText=''
  if(state.bossDefeated){
    goalText='♥ 熊哥哥已获救 · 调皮涂鸦乖乖回到了画本里'
  }else if(erased>=3){
    goalText='用帽绳 (F) 拉上黄金书扣，把涂鸦旋风收回画本！'
  }else if(z.id==='arena'){
    goalText='清除涂鸦锚点 '+erased+'/3（按 Shift 橡皮擦擦掉，或 F 帽绳扯散）'
  }else{
    goalText='穿过二维笔记本或亲手画一座立体纸桥，救出被涂鸦困住的熊哥哥！'
  }
  $('goal').textContent=goalText
  $('stars').textContent='★ '+state.stars.length+'/3'+(state.photo?'　♥ 合影':'')
  $('modeBadge').textContent=in2D?'2D 画纸世界':eraseTimer>0?'魔法橡皮擦!':'3D 书桌世界'
  $('eraseBtn').classList.toggle('active',eraseTimer>0)
}

// ===== Dialog / Help / Map =====
function popup(title,body,buttons,art){
  keys.clear();stickX=stickY=0
  dialog.querySelector('h2').textContent=title
  dialog.querySelector('.mm-story-cg')?.remove()
  if(art)dialog.querySelector('h2').after(createStoryCard({...art,dark:true}))
  dialog.querySelector('p').textContent=body
  const row=dialog.querySelector('.btns')
  row.replaceChildren()
  for(const [label,fn,primary] of buttons){
    const b=document.createElement('button')
    b.textContent=label
    if(primary)b.className='gold'
    b.onclick=()=>{dialog.close();fn?.()}
    row.append(b)
  }
  dialog.showModal()
}

function resetChapter(){
  try{localStorage.removeItem(saveKey)}catch{}
  location.reload()
}

function teleportTo(x,y,z,msg,enter2d=false){
  in2D=enter2d
  sittingDiary=false
  grapple=null
  bear.root.scale.set(in2D?.08:1,1,1)
  p.set(x,y,z)
  vx=vy=vz=0
  camPos.set(in2D?clamp(x,-16,-9):clamp(x,-25,25),y+3.8,in2D?7.8:clamp(z+6.8,-24.5,24.8))
  camLook.set(x,y+1.25,z)
  say(msg,2.8)
  checkInteractions()
  updateHud()
}

function openMap(){
  const stars=(state.bossDefeated?1:0)+(state.photo?1:0)+(state.stars.length>=3||state.toys.length>=3?1:0)
  const body=
    '当前星级：'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'\n'+
    '水彩星贴纸：'+state.stars.length+' / 3　｜　隐藏合影：'+(state.photo?'已找到 ♥':'藏在百科全书台涂鸦墙后面')+'\n'+
    '立体纸桥：已画出 '+state.bridges.length+' / 2 座\n'+
    '书桌彩蛋：已体验 '+state.toys.length+' / 4（画冒险日记 / 台灯切换 / 旋转地球仪 / 订书机弹射）\n\n'+
    'WASD 移动 · 空格 跳跃 · Shift 挥动魔法橡皮擦\n'+
    'F 或右键 魔法帽绳 · E 互动 / 画纸桥 / 进出 2D 画本'
  popup('第五章 · 书桌上的魔法世界',body,[
    ['继续冒险',null,true],
    ['回铅笔森林起点',()=>teleportTo(0,0,20.5,'回到了书桌冒险日记旁')],
    ['进 2D 笔记本世界',()=>teleportTo(-19.5,1.7,-3.72,'哇！变成了纸片萌萌！按 A/D 和空格攀登涂鸦画本吧！',true)],
    ['去画桥峡谷画架',()=>teleportTo(6.8,4.0,5.2,'来到了墨水峡谷边！靠近左侧画架按 E 亲手画一座纸桥吧~')],
    ['去橡皮擦迷宫',()=>teleportTo(15.2,4.0,-6.0,'来到了百科全书台，按 Shift 擦掉素描墙！')],
    ['去大画板终战',()=>teleportTo(-5.2,8.6,-12.5,'抵达大画板舞台，救出熊哥哥！')],
    ['重玩本章',()=>popup('重新开始第五章？','会清除本章画好的纸桥、水彩星与合影进度。',[['取消'],['重新开始',resetChapter,true]])]
  ])
}
$('help').onclick=openMap

sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{
  sound.setMuted(!sound.muted)
  setMuted(sound.muted)
  $('mute').textContent=sound.muted?'🔇':'🔊'
}

// ===== Start / Resume =====
const hasProgress=state.bridges.length>0||state.erasedWalls.length>0||state.photo||state.stars.length>0||state.bossDefeated
if(hasProgress)$('start').textContent='继续魔法书桌冒险'

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  if(hasProgress){
    enterPlay()
    return
  }
  phase='intro'
  introTime=0
  sound.paperFold()
  say('书桌上的画本哗啦啦翻开，纸里的涂鸦竟然自己动了起来！',3.4)
}

function enterPlay(){
  phase='play'
  $('intro').hidden=true
  $('hud').hidden=false
  yaw=0
  pitch=.28
  camPos.set(p.x,p.y+3.6,min(25.0,p.z+6.8))
  camLook.set(p.x,p.y+1.25,p.z)
  updateHud()
  if(!state.bossDefeated)say('按 Shift 挥动魔法橡皮擦，按 E 钻进 2D 笔记本或亲手画一座立体纸桥！',4.2)
}

// ===== Magic Pink Eraser Action (Shift) =====
function swingEraser(){
  if(phase!=='play'||grapple||in2D||drawDialog.open)return
  sittingDiary=false
  eraseTimer=.45
  sound.eraseSwipe()
  const front=p.clone().add(V(sin(bear.root.rotation.y)*1.3,1.0,cos(bear.root.rotation.y)*1.3))
  burst(front,10,4.5)

  // Erase nearby Sketched Doodle Walls!
  for(const w of world.doodleWalls){
    if(w.erased)continue
    if(hypot(p.x-w.x,p.z-w.z)<max(w.w,w.d)/2+2.6&&abs(p.y-w.y)<3.0){
      world.eraseWall(w)
      if(!state.erasedWalls.includes(w.id)){
        state.erasedWalls.push(w.id)
        persist()
      }
      sound.erasePoof()
      burst(V(w.x,w.y+1.5,w.z),28,7.2)
      say(w.hint,3.2)
    }
  }

  // Erase nearby Boss Ink Anchors!
  for(const a of world.inkAnchors){
    if(!a.erased&&p.distanceTo(a.pos)<3.2){
      eraseAnchor(a.id)
    }
  }
  updateHud()
}

function eraseAnchor(idx){
  const a=world.inkAnchors[idx]
  if(!a||a.erased)return
  a.erased=true
  if(!state.anchors.includes(idx)){
    state.anchors.push(idx)
    persist()
  }
  sound.erasePoof()
  burst(a.pos,28,7.5)
  const left=world.inkAnchors.filter(k=>!k.erased).length
  if(left>0){
    say('擦掉了一枚涂鸦锚点！还剩 '+left+' 枚！',2.8)
  }else{
    sound.chime(4)
    say('所有涂鸦锚点都擦干净啦！快用帽绳 (F) 拉上黄金书扣救出熊哥哥！',4.2)
  }
  updateHud()
}

// ===== Magic Hoodie Strings =====
function findBestHook(){
  if(phase!=='play'||grapple||in2D||drawDialog.open)return null
  const forward=V(-sin(yaw),0,-cos(yaw))
  let best=null,bestScore=Infinity
  for(const h of world.hooks){
    if(!h.active)continue
    const dist=p.distanceTo(h.pos)
    if(dist>h.radius||dist<1.1)continue
    const dir=h.pos.clone().sub(p).normalize()
    const align=forward.dot(V(dir.x,0,dir.z).normalize())
    const score=dist-(align>0?align*3.2:-2.2)
    if(score<bestScore){bestScore=score;best=h}
  }
  return best
}

function fireHoodieStrings(){
  if(phase!=='play'||dialog.open||drawDialog.open||grapple||in2D)return
  const h=findBestHook()
  if(!h){
    sound.stringShoot()
    say('附近没有帽绳挂钩，靠近发光圆环再按 F 试试~',2.0)
    return
  }
  sittingDiary=false
  sound.stringShoot()
  bear.root.rotation.y=Math.atan2(h.pos.x-p.x,h.pos.z-p.z)
  grapple={
    hook:h,kind:h.kind,start:time,
    dur:h.kind==='boss'?1.15:h.kind==='swing'?.64:.6,
    origin:p.clone()
  }
}

function updateGrapple(dt){
  if(!grapple)return false
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  const target=grapple.hook.pos
  cords[0].join(p.clone().add(V(-.18,1.05,0)),target)
  cords[1].join(p.clone().add(V(.18,1.05,0)),target)

  if(grapple.kind==='swing'){
    p.lerpVectors(grapple.origin,target.clone().add(V(0,.5,0)),smoothstep(t,0,1))
    p.y+=sin(t*PI)*1.8
    vx=vy=vz=0
    if(t>=1){vy=5.5;grapple=null;cords.forEach(c=>c.visible=false);sound.chime(1)}
  }else if(grapple.kind==='anchor'){
    bear.pivot.rotation.x=-.32*sin(t*PI)
    const idx=Number(grapple.hook.id.split('-')[1])
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);eraseAnchor(idx)}
  }else if(grapple.kind==='boss'){
    bear.pivot.rotation.x=-.42*sin(t*PI)
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);triggerVictory()}
  }
  return true
}

// ===== Victory & Ending =====
function triggerVictory(){
  state.bossDefeated=true
  persist()
  world.setBossDefeated()
  burst(V(world.arena.x,world.arena.y+2.2,world.arena.z),46,9.5)
  sound.paperFold()
  sound.fanfare()
  phase='ending'
  endingTime=0
  endingShotTaken=false
  in2D=false
  bear.root.scale.set(1,1,1)
  $('hud').hidden=true
  $('reticle').hidden=true
  p.set(world.arena.x-1.6,world.arena.y,world.arena.z+4.2)
  brother.root.position.set(world.arena.x+1.6,world.arena.y,world.arena.z+4.2)
  world.catPal.root.position.set(world.arena.x,world.arena.y,world.arena.z+5.1)
  bear.root.rotation.y=.35
  brother.root.rotation.y=-.35
  world.catPal.root.rotation.y=0
  say('哗啦——黄金书扣合上了！熊哥哥：萌萌画的立体纸桥太酷啦！',4.4)
}

function showEndingModal(){
  const stars=1+(state.photo?1:0)+(state.stars.length>=3||state.toys.length>=3?1:0)
  const rating='★'.repeat(stars)+'☆'.repeat(3-stars)
  const summary=
    rating+'\n\n'+
    '调皮的涂鸦旋风变成了乖乖眨眼的小画龙，轻轻趴在画本里。\n'+
    '熊哥哥、小猫墨墨和萌萌一起在纸页上签下了名字。\n'+
    '地板角落的玩具箱盖子，啪嗒一声自己弹开了……\n\n'+
    '⭐ 收服涂鸦旋风救出熊哥哥　✓\n'+
    (state.photo?'⭐ 隐藏书桌画画合影（已存入成长相册）　✓\n':'☆ 隐藏书桌画画合影（用橡皮擦擦开百科全书台东侧涂鸦墙）\n')+
    (state.stars.length>=3||state.toys.length>=3
      ?'⭐ 绘本魔法大师（水彩星 '+state.stars.length+'/3 · 彩蛋 '+state.toys.length+'/4）　✓'
      :'☆ 绘本魔法大师（水彩星 '+state.stars.length+'/3 · 彩蛋 '+state.toys.length+'/4）')
  popup('第五章 · 书桌上的魔法世界',summary,[
    ['前往第六章 · 玩具箱大作战',()=>location.href='./toybox.html',true],
    ['继续留在书桌画画',()=>{
      phase='play'
      $('hud').hidden=false
      updateHud()
    }],
    ['回萌萌的家',()=>location.href='./index.html'],
    ['回第四章',()=>location.href='./bath.html'],
    ['再玩一次',resetChapter]
  ],{img:MEDIA.chapters[4].img,caption:MEDIA.chapters[4].caption})
}

// ===== Context Interactions (E Key) =====
const near2d=(x,z,r)=>hypot(p.x-x,p.z-z)<r

function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||grapple||drawDialog.open)return

  function offer(label,fn){
    $('use').hidden=false
    $('use').textContent='E　'+label
    actionFn=fn
  }

  // Inside 2D Sketchbook World: exit at top-right Exit Portal OR back out of Entry Portal
  if(in2D){
    if(hypot(p.x-(-5.2),p.y-9.1)<2.4){
      return offer('跳出画纸，回到 3D 大画板通道！',()=>{
        in2D=false
        bear.root.scale.set(1,1,1)
        p.set(-5.2,8.6,-6.2)
        vy=6.2;ground=false
        sound.portalSwitch(false)
        burst(p.clone().add(V(0,1,0)),24,6.5)
        say('嗖！从二维笔记本里跳回立体世界啦！前方就是大画板舞台！',3.6)
        updateHud()
      })
    }
    if(hypot(p.x-(-20.2),p.y-2.0)<2.4){
      return offer('退回 3D 书桌',()=>{
        in2D=false
        bear.root.scale.set(1,1,1)
        p.set(-20.2,.2,-1.6)
        sound.portalSwitch(false)
        updateHud()
      })
    }
    return
  }

  // Enter 2D Sketchbook World Portal!
  if(near2d(-20.2,-3.2,3.4)&&p.y<3.2){
    return offer('跳进笔记本二维世界！',()=>{
      in2D=true
      sittingDiary=false
      bear.root.scale.set(.08,1,1)
      p.set(-19.5,1.7,-3.72)
      vx=vy=vz=0
      sound.portalSwitch(true)
      burst(V(-20.2,2.2,-3.8),24,6)
      say('哇！变成二维纸片萌萌啦！用 A / D 跑、空格跳，躲开会动的涂鸦怪！',4.0)
      updateHud()
    })
  }

  // Magic Pencil Draw-a-Bridge Easels!
  for(const br of world.paperBridges){
    if(near2d(br.easelX,br.easelZ,3.6)&&abs(p.y-br.easelY)<2.2){
      return offer(br.built?'重画「'+br.label+'」':'拿起魔法铅笔画一座纸桥！',()=>openDrawPad(br))
    }
  }

  // Hidden Family Photo behind Doodle Wall #1
  if(!state.photo&&near2d(22.0,-8.2,3.2)&&p.y>=3.0){
    return offer('收好书桌画画合影！',()=>{
      state.photo=true
      world.photoFrame.visible=false
      persist()
      sound.fanfare()
      burst(V(22.0,5.0,-8.2),28,6.5)
      renderer.render(scene,camera)
      rememberMoment('desk-photo','书桌上的魔法画画合影',canvas)
      popup('♥ 书桌画画合影','水彩纸背面写着：\n「萌萌趴在书桌前认真地画了一整晚，\n把所有伙伴都画进了星光城堡里！」\n\n（已收录进萌萌的家 · 成长相册）',[['收好照片',null,true]])
      updateHud()
    })
  }

  // Sit at Desk & Sketch Today's Adventure Diary (Easter Egg 1)
  if(near2d(4.2,21.2,3.2)&&p.y<1.5){
    return offer('坐到书桌前画出刚才的冒险',()=>{
      sittingDiary=true
      world.drawDiary(true)
      recordToy('diary')
      p.set(4.2,.42,22.4)
      bear.root.rotation.y=PI
      sound.scribble()
      sound.chime(2)
      burst(V(4.2,.9,21.2),16,4.5)
      say('沙沙沙……萌萌把客厅、被窝、冰箱和浴室的冒险都画进笔记本啦！',3.4)
    })
  }

  // Gooseneck Desk Lamp Click (Easter Egg 2)
  if(near2d(-14.5,17.5,3.2)&&p.y<2.0){
    return offer('咔嗒切换台灯光色',()=>{
      const m=world.cycleLamp()
      recordToy('lamp')
      sound.lampClick()
      say(['暖暖护眼黄光','静谧星空蓝光','金色午后暖阳'][m]+'，书桌气氛瞬间变啦！',2.4)
    })
  }

  // Spinning Vintage Globe (Easter Egg 3)
  if(near2d(19.5,19.2,3.4)&&p.y<2.0){
    return offer('拨动旋转复古地球仪',()=>{
      world.spinGlobe()
      recordToy('globe')
      sound.chime(3)
      say('呼噜噜——地球仪飞快地转了起来，下一站去哪儿冒险呢？',2.8)
    })
  }

  // Artist Cat Pal Chat
  const cp=world.catPal.root.position
  if(near2d(cp.x,cp.z,3.0)&&p.y<1.8){
    return offer('和小猫墨墨说话',()=>{
      sound.meow()
      say(state.bossDefeated
        ?'墨墨：喵~你的画技太棒了，纸桥比我的胡须还要稳！'
        :'墨墨：喵！熊哥哥被画本里的涂鸦旋风困住啦！西边能跳进 2D 笔记本，东边能亲手画立体纸桥！',4.4)
    })
  }

  // Boss Clasp direct E shortcut
  const bh=world.hooks.find(h=>h.id==='boss-clasp')
  if(bh?.active&&p.distanceTo(bh.pos)<7.5){
    return offer('拉上黄金书扣救出熊哥哥！',fireHoodieStrings)
  }
}

// ===== Input Handling =====
function handlePress(code){
  sound.unlock()
  if(phase==='intro'){enterPlay();return}
  if(phase!=='play'||dialog.open||drawDialog.open)return
  idleTime=0
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='ShiftLeft'||code==='ShiftRight'){swingEraser();return}
  if(code==='Space'){jumpBuffer=.14}
}

onkeydown=e=>{
  if(dialog.open||drawDialog.open)return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  keys.add(e.code)
  if(!e.repeat)handlePress(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();stickX=stickY=0}

canvas.oncontextmenu=e=>{
  e.preventDefault()
  fireHoodieStrings()
}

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
  if(phase!=='play'||in2D)return
  yaw-=dx*.0075
  pitch=clamp(pitch+dy*.005,-.06,1.18)
})
bindDrag($('pad'),(_,__,e)=>{
  const rect=$('pad').getBoundingClientRect()
  const cx=e.clientX-rect.left-rect.width/2
  const cy=e.clientY-rect.top-rect.height/2
  const r=max(40,hypot(cx,cy))
  stickX=cx/r;stickY=cy/r
  $('pad').firstChild.style.transform=`translate(${38*stickX}px,${38*stickY}px)`
},()=>{
  stickX=stickY=0
  $('pad').firstChild.style.transform=''
})

$('jump').onpointerdown=e=>{e.preventDefault();keys.add('Space');handlePress('Space')}
$('jump').onpointerup=()=>keys.delete('Space')
$('jump').onpointercancel=()=>keys.delete('Space')
$('eraseBtn').onpointerdown=e=>{e.preventDefault();handlePress('ShiftLeft')}
$('stringBtn').onpointerdown=e=>{e.preventDefault();handlePress('KeyF')}
$('use').onpointerdown=e=>{e.preventDefault();handlePress('KeyE')}

// ===== Physics & Movement =====
function stepPhysics(dt,worldInfo){
  if(eraseTimer>0)eraseTimer=max(0,eraseTimer-dt)
  if(dizzy>0)dizzy=max(0,dizzy-dt)

  if(updateGrapple(dt))return

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')

  // ===== 2D NOTEBOOK SIDE-SCROLLER PHYSICS =====
  if(in2D){
    idleTime=0
    const moving=abs(inX)>.12
    const targetVx=moving?clamp(inX,-1,1)*6.4:0
    if(moving)bear.root.rotation.y=inX>0?PI/2:-PI/2
    vx=damp(vx,targetVx,14,dt)

    jumpBuffer=max(0,jumpBuffer-dt)
    coyote=ground?.14:max(0,coyote-dt)
    if(jumpBuffer>0&&coyote>0){
      vy=11.4
      ground=false;coyote=0;jumpBuffer=0
      sound.jump(true)
    }
    vy-=24.0*dt
    vy=max(vy,-22)

    p.x=clamp(p.x+vx*dt,-21.4,-4.2)
    p.z=-3.72
    let floor2D=1.6
    for(const pl of world.platforms2D){
      if(p.x>=pl.minX-.3&&p.x<=pl.maxX+.3&&p.y>=pl.y-.35){
        floor2D=max(floor2D,pl.y)
      }
    }
    p.y+=vy*dt
    if(p.y<=floor2D){p.y=floor2D;vy=0;ground=true}
    else ground=false

    // 2D Doodle Slime gentle bonk
    for(const d of world.doodles2D){
      if(hypot(p.x-d.x,p.y+.6-d.y)<.95&&dizzy<=0){
        dizzy=.65
        vx=p.x>=d.x?6.5:-6.5;vy=6.2;ground=false
        sound.bonk()
        say('哎呀！被纸上会动的涂鸦怪碰了一下~',1.8)
      }
    }
    shade.position.set(p.x,floor2D+.03,-3.72)
    eraserProp.visible=false
    bear.animate(time,dt,abs(vx)>.25,!ground,dizzy>0,'',{speed:abs(vx)})
    updateCollectiblesAndPals(dt)
    checkInteractions()
    return
  }

  // ===== 3D DESK WORLD PHYSICS =====
  const inputLen=hypot(inX,inZ)
  const moving=inputLen>.12
  if(moving)sittingDiary=false
  if(moving||!ground)idleTime=0
  else idleTime+=dt

  const baseSpeed=5.9
  let targetVx=0,targetVz=0
  if(moving){
    const ang=yaw+Math.atan2(inX,inZ)
    bear.root.rotation.y=ang
    targetVx=sin(ang)*baseSpeed*min(1,inputLen)
    targetVz=cos(ang)*baseSpeed*min(1,inputLen)
  }
  vx=damp(vx,targetVx,ground?13.5:4.8,dt)
  vz=damp(vz,targetVz,ground?13.5:4.8,dt)

  jumpBuffer=max(0,jumpBuffer-dt)
  coyote=ground?.14:max(0,coyote-dt)
  if(jumpBuffer>0&&coyote>0){
    vy=11.0
    ground=false;coyote=0;jumpBuffer=0
    sound.jump(false)
  }
  vy-=24.2*dt
  vy=max(vy,-26)

  const radius=.45,height=1.84
  const hitsBox=b=>
    p.x+radius>b.min.x&&p.x-radius<b.max.x&&
    p.z+radius>b.min.z&&p.z-radius<b.max.z&&
    p.y<b.max.y-.06&&p.y+height>b.min.y+.04

  const oldX=p.x
  p.x=clamp(p.x+vx*dt,-26.0,26.0)
  if(world.solids.some(hitsBox)){p.x=oldX;vx=0}

  const oldZ=p.z
  p.z=clamp(p.z+vz*dt,-25.0,25.0)
  if(world.solids.some(hitsBox)){p.z=oldZ;vz=0}

  let floorY=0
  let hitStapler=false
  for(const b of world.solids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.32)floorY=max(floorY,b.max.y)
    }
  }
  const rulerY=world.rulerRampAt(p.x,p.z)
  if(rulerY!==null&&p.y>=rulerY-.6)floorY=max(floorY,rulerY)

  const st=world.staplerPad
  if(abs(p.x-st.x)<st.w/2+radius&&abs(p.z-st.z)<st.d/2+radius&&p.y>=st.topY-.55){
    if(st.topY>floorY){floorY=st.topY;hitStapler=true}
  }

  p.y+=vy*dt
  if(p.y<=floorY){
    const impact=-vy
    p.y=floorY;vy=0;ground=true
    if(hitStapler&&(impact>2.0||keys.has('Space')||jumpBuffer>0)){
      vy=st.boost;ground=false;jumpBuffer=0
      st.kick=1
      recordToy('stapler')
      sound.stapler()
      burst(V(st.x,st.topY+.2,st.z),14,5.5)
      say('咔嗒！大红订书机把萌萌弹上厚字典高台啦！',2.4)
    }
  }else ground=false

  // Ink Canyon gentle rescue if player drops into the dark ink pool before drawing Bridge #1
  if(p.x>4.6&&p.x<16.4&&p.z>-3.0&&p.z<2.0&&p.y<.35){
    sound.bonk()
    p.set(8.5,4.0,4.6)
    vx=vy=vz=0
    say('墨水峡谷太宽啦！靠近画架按 E 亲手画一座纸桥吧~',3.2)
  }

  // Boss Ink-Blot Wave check
  if(worldInfo.waveRadius>0&&!state.bossDefeated&&dizzy<=0){
    const distBoss=hypot(p.x-world.arena.x,p.z-world.arena.z)
    if(abs(distBoss-worldInfo.waveRadius)<.72&&p.y<world.arena.y+.95){
      dizzy=.7
      const dir=V(p.x-world.arena.x,0,p.z-world.arena.z).normalize()
      vx=dir.x*9;vz=dir.z*9;vy=5.8;ground=false
      sound.bonk()
      say('小心墨水环！跳起来躲过去~',1.8)
    }
  }

  // Magic Pink Eraser visual swing in front of Mengmeng
  eraserProp.visible=eraseTimer>0
  if(eraseTimer>0){
    const swing=(1-eraseTimer/.45)*PI
    const ang=bear.root.rotation.y+sin(swing)*.9-.45
    eraserProp.position.set(p.x+sin(ang)*1.15,p.y+1.05,p.z+cos(ang)*1.15)
    eraserProp.rotation.set(.2,ang,sin(swing)*.6)
  }

  shade.position.set(p.x,floorY+.035,p.z)
  shade.scale.setScalar(clamp(1-max(0,p.y-floorY)*.07,.35,1))

  const horizSpeed=hypot(vx,vz)
  const act=sittingDiary||idleTime>7.5?'sit':''
  bear.animate(time,dt,horizSpeed>.25,!ground,dizzy>0,act,{speed:horizSpeed,idle:idleTime})
  updateCollectiblesAndPals(dt)
  checkInteractions()
}

function updateCollectiblesAndPals(dt){
  for(const st of world.stars){
    if(!st.collected&&p.distanceTo(V(st.x,st.y,st.z))<1.85){
      st.collected=true
      if(!state.stars.includes(st.id)){
        state.stars.push(st.id)
        persist()
      }
      burst(V(st.x,st.y,st.z),22,6.5)
      sound.chime(state.stars.length)
      say('收集到「'+st.label+'」！('+state.stars.length+'/3)',3.0)
      updateHud()
    }
  }

  const cpNear=near2d(world.catPal.root.position.x,world.catPal.root.position.z,5.5)
  world.catPal.animate(time,cpNear||state.bossDefeated)

  if(!state.bossDefeated){
    brother.root.position.set(world.arena.x,world.arena.y+.25+sin(time*2.6)*.18,world.arena.z)
    brother.root.rotation.y=Math.atan2(p.x-brother.root.position.x,p.z-brother.root.position.z)
    brother.animate(time,dt,false,true,false,'wave')
  }else if(phase==='play'){
    brother.animate(time,dt,false,false,false,'wave')
  }
}

// ===== Dynamic Camera State Machine (Including True 2D Side-Scroller View!) =====
const camPos=V(0,8.5,25)
const camLook=V(0,2.5,12)

function updateCamera(dt){
  if(phase==='title'||phase==='intro'){
    const t=phase==='title'?0:(introTime+=dt)
    const a=smoothstep(t,0,4.2)
    const b=smoothstep(t,4.2,7.6)
    const from=V(11,10.5,24).lerp(V(-3,6.8,22),a)
    const look=V(-3,6.0,-7).lerp(V(0,1.6,18.0),a)
    const endPos=V(0,3.8,25.2)
    camera.position.copy(from.lerp(endPos,b))
    camera.lookAt(look)
    if(t>1.4&&t-dt<=1.4){
      say('「萌萌——书本里的涂鸦跑出来了，把我困在大画板上了！」',3.0)
      sound.meow()
    }
    if(t>4.8&&t-dt<=4.8){
      say('拿起魔法铅笔与橡皮擦，在二维画纸和立体书桌之间穿梭吧！',3.0)
    }
    if(t>=7.6)enterPlay()
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    const ang=endingTime*.42
    const center=V(world.arena.x,world.arena.y+1.8,world.arena.z+3.2)
    const desired=V(center.x+sin(ang)*9.0,center.y+3.0,center.z+cos(ang)*9.0)
    camera.position.lerp(desired,1-Math.exp(-3.4*dt))
    camera.lookAt(center)
    bear.animate(time,dt,false,sin(time*8)>.4,false,'wave')
    brother.animate(time+.4,dt,false,sin(time*8+1)>.4,false,'wave')
    world.catPal.animate(time,true)
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(scene,camera)
      rememberMoment('desk-reunion','魔法书桌的暖阳画卷',canvas)
    }
    if(endingTime>4.4&&!dialog.open)showEndingModal()
    return
  }

  // TRUE 2D NOTEBOOK SIDE-SCROLLER CAMERA!
  if(in2D){
    const targetFov=48
    if(abs(camera.fov-targetFov)>.05){
      camera.fov=damp(camera.fov,targetFov,5,dt)
      camera.updateProjectionMatrix()
    }
    const cx=clamp(p.x,-16.2,-9.6)
    const cy=clamp(p.y+1.4,4.2,8.4)
    camPos.lerp(V(cx,cy,9.6),1-Math.exp(-7*dt))
    camLook.lerp(V(cx,cy,-4.0),1-Math.exp(-9*dt))
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    return
  }

  const inArena=currentZone==='arena'
  const targetFov=inArena?60:55
  if(abs(camera.fov-targetFov)>.05){
    camera.fov=damp(camera.fov,targetFov,4,dt)
    camera.updateProjectionMatrix()
  }

  const targetDist=inArena?9.2:(camera.aspect<1?8.0:6.8)
  camDist=damp(camDist,targetDist,5,dt)

  const focus=p.clone().add(V(0,1.25,0))
  const dir=V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
  const desiredPos=focus.clone().addScaledVector(dir,camDist)
  desiredPos.x=clamp(desiredPos.x,-26.1,26.1)
  desiredPos.z=clamp(desiredPos.z,-25.1,25.1)
  desiredPos.y=max(.8,desiredPos.y)

  camPos.lerp(desiredPos,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos)
  camera.lookAt(camLook)
}

// ===== 3D-to-2D Reticle =====
function updateReticle(){
  const reticle=$('reticle')
  activeHook=findBestHook()
  if(!activeHook||phase!=='play'||dialog.open||drawDialog.open){
    reticle.hidden=true
    return
  }
  const proj=activeHook.pos.clone().project(camera)
  if(proj.z>1){reticle.hidden=true;return}
  const x=(proj.x*.5+.5)*innerWidth
  const y=(-proj.y*.5+.5)*innerHeight
  reticle.hidden=false
  reticle.style.left=clamp(x,70,innerWidth-70)+'px'
  reticle.style.top=clamp(y,70,innerHeight-90)+'px'
  $('reticleLabel').textContent='F · '+activeHook.label
}

// ===== Main Loop =====
let prevNow=performance.now()
function frame(now){
  const dt=min(.05,(now-prevNow)/1000)
  prevNow=now
  if(!dialog.open&&!drawDialog.open){
    time+=dt
    if(time>noticeUntil)$('line').hidden=true
    const worldInfo=world.updateWorld(time,dt,p)
    if(phase==='play')stepPhysics(dt,worldInfo)
    updateParticles(dt)
    updateCamera(dt)
    updateReticle()
    if(phase==='play')updateHud()
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
