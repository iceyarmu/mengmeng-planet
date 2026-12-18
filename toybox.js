import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBunnyActor,buildToyboxWorld} from './toybox-world.js'
import {createToyboxSound} from './toybox-sound.js'
import {rememberMoment} from './memories.js'
import {getMuted,setMuted} from './world-save.js'
import './mobile-chapter.js'
import {upgradeScene,enhanceChapterIntro,createStoryCard,MEDIA} from './cinema.js'

const $=id=>document.getElementById(id)
const dialog=document.querySelector('dialog')
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp,smoothstep}=T.MathUtils

// ===== Renderer & Scene =====
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(56,1,.08,145)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
upgradeScene(renderer,scene,{exposure:1.05,envIntensity:.38})
enhanceChapterIntro(5)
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

const world=buildToyboxWorld(scene)
const sound=createToyboxSound()

// ===== Playable Character Squad (1: 萌萌, 2: 小兔子跳跳, 3: 熊哥哥) + Trapped 小笨笨 =====
const squad=[
  {id:0,name:'萌萌',skill:'帽绳 + 发条冲刺',actor:travelActor(scene,0),jump:11.0,speed:6.0},
  {id:1,name:'小兔子跳跳',skill:'超高弹跳',actor:buildBunnyActor(scene),jump:15.2,speed:6.6},
  {id:2,name:'熊哥哥',skill:'举起巨型积木',actor:travelActor(scene,1),jump:10.4,speed:5.5}
]
let activeChar=0
squad[0].actor.root.position.set(0,0,20.5)
squad[1].actor.root.position.set(-2.5,0,20.5)
squad[2].actor.root.position.set(2.5,0,20.5)
squad.forEach(m=>{m.actor.root.rotation.y=PI})

const friend=travelActor(scene,2) // 小笨笨 inside Toy Giant chest!
friend.root.position.set(world.arena.x,world.arena.y+2.5,world.arena.z+.4)

function playerActor(){return squad[activeChar].actor}
function pPos(){return squad[activeChar].actor.root.position}

// Golden Clockwork Wind-Up Key attached to back when turbo is active!
const windKeyProp=group(scene)
disc(windKeyProp,0xffd752,0,0,0,.09,.65).rotation.x=PI/2
for(const s of [-1,1]){
  const ring=new T.Mesh(new T.TorusGeometry(.26,.065,8,18),new T.MeshStandardMaterial({color:0xffd752,emissive:0xc98a14,emissiveIntensity:.6}))
  ring.position.set(s*.26,0,-.42)
  windKeyProp.add(ring)
}
windKeyProp.visible=false

// Silly Striped Sock Hat worn after diving into Laundry Basket!
const sockHat=group(scene)
disc(sockHat,0xff7597,0,.22,0,.26,.46)
disc(sockHat,0xffe478,0,.24,0,.27,.12)
ball(sockHat,0x7ce4ff,.18,.48,0,.25,.2,.22)
sockHat.visible=false

// Ground shadow disc
const shade=disc(scene,new T.MeshBasicMaterial({color:0x1b1533,transparent:true,opacity:.28}),0,0,0,.58,.012)
shade.castShadow=false

// ===== Dual Magic Hoodie Strings =====
function makeCord(){
  const m=disc(scene,new T.MeshBasicMaterial({color:0xffffff}),0,0,0,.032,1)
  m.castShadow=false;m.visible=false
  m.join=(a,b)=>{
    m.visible=true
    m.position.lerpVectors(a,b,.5)
    m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
  }
  return m
}
const cords=[makeCord(),makeCord()]

// ===== Particles =====
const particles=Array.from({length:48},(_,i)=>{
  const m=box(scene,[0xffe46b,0xff7da0,0x7ce8ff,0x9be8a8,0xffffff][i%5],0,0,0,.14,.14,.14,.03)
  m.castShadow=false;m.visible=false
  return {mesh:m,vel:V(),age:99,life:1}
})
function burst(origin,count=18,speed=6.5){
  let spawned=0
  for(const pt of particles){
    if(spawned>=count)break
    pt.mesh.visible=true
    pt.mesh.position.copy(origin)
    const a=Math.random()*PI*2
    const up=.35+Math.random()*.95
    pt.vel.set(cos(a)*speed*(.4+Math.random()*.8),up*speed,sin(a)*speed*(.4+Math.random()*.8))
    pt.age=0;pt.life=.55+Math.random()*.5;spawned++
  }
}
function updateParticles(dt){
  for(const pt of particles){
    if(!pt.mesh.visible)continue
    pt.age+=dt
    if(pt.age>=pt.life){pt.mesh.visible=false;continue}
    pt.vel.y-=12*dt
    pt.mesh.position.addScaledVector(pt.vel,dt)
    pt.mesh.rotation.x+=dt*7;pt.mesh.rotation.y+=dt*6
    pt.mesh.scale.setScalar(1-pt.age/pt.life)
  }
}

// ===== Save State =====
const saveKey='mengmeng.toybox.v1'
let state={
  slots:[],
  rail:false,
  photo:false,
  gears:[],
  fasteners:[],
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
state.slots.forEach(id=>{
  const sl=world.blockSlots[id],bl=world.carryBlocks[id]
  if(sl)world.fillBlockSlot(sl,bl)
})
if(state.rail)world.setRailSwitched(true)
if(state.photo)world.photoFrame.visible=false
state.gears.forEach(i=>{if(world.gears[i])world.gears[i].collected=true})
state.fasteners.forEach(i=>{if(world.fasteners[i])world.fasteners[i].popped=true})
if(state.bossDefeated){
  world.setBossDefeated()
  friend.root.position.set(0,0,17.8)
}

function recordToy(id){
  if(!state.toys.includes(id)){state.toys.push(id);persist()}
}

// ===== Runtime Variables =====
let phase='title'
let time=0,introTime=0,endingTime=0
let yaw=0,pitch=.3,camDist=7.2
let vx=0,vy=0,vz=0
let ground=true,coyote=0,jumpBuffer=0
let windTimer=0           // Clockwork wind-up turbo timer!
let carriedBlock=null     // Giant letter block currently lifted overhead
let onTrain=false         // Riding Wooden Toy Train!
let inPlane=false         // Free-flying Paper Airplane!
let planeYaw=-PI/2
let wearingSock=false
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
  {id:'city',name:'26 · 积木城市',sub:'1/2/3 切换萌萌、小兔子跳跳、熊哥哥 · 搬运积木搭桥！'},
  {id:'clock',name:'27 · 发条小熊',sub:'按 Shift 上发条获得涡轮冲刺 · 飞跃斜坡并撞倒保龄球！'},
  {id:'train',name:'28 · 玩具火车',sub:'扳动道岔升起吊桥 · 按 E 坐上红火车兜风鸣笛！'},
  {id:'plane',name:'29 · 纸飞机飞行员',sub:'驾驶纸飞机在玩具房上空自由翱翔 · 穿过 3 个黄金云环！'},
  {id:'boss',name:'30 · 失控的玩具巨人',sub:'拆下 3 枚齿轮螺丝，再用帽绳 (F) 拔出失控大发条！'}
]

function say(msg,dur=3.2){
  $('line').textContent=msg;$('line').hidden=false;noticeUntil=time+dur
}

function detectZone(){
  const p=pPos()
  if(inPlane)return zones[3]
  if(p.x<1.5&&p.z<-11.5&&p.y>=4.4)return zones[4]
  if(p.x>10.5&&p.z<-10.5&&p.y>=8.5)return zones[3]
  if(onTrain||(p.x>-13&&p.x<10&&p.z>-7.5&&p.z<10&&p.y<3.2))return zones[2]
  if(p.x<-9.5&&p.z>3.0)return zones[1]
  return zones[0]
}

function updateHud(){
  const z=detectZone()
  if(z.id!==currentZone){
    currentZone=z.id
    $('zoneName').textContent=z.name
    $('zoneSub').textContent=z.sub
  }
  const popped=world.fasteners.filter(f=>f.popped).length
  let goalText=''
  if(state.bossDefeated){
    goalText='♥ 玩具巨人冷静下来了 · 小笨笨已获救 · 自由畅玩中'
  }else if(popped>=3){
    goalText='用帽绳 (F) 拔出玩具巨人头顶的失控大发条！'
  }else if(z.id==='boss'){
    goalText='拆下失控螺丝齿轮 '+popped+'/3（按 F 帽绳拆解，或上发条冲撞！）'
  }else{
    goalText='切换伙伴搭积木、开火车、飞纸飞机，去北边安抚失控玩具巨人！'
  }
  $('goal').textContent=goalText
  $('stars').textContent='⚙ '+state.gears.length+'/3'+(state.photo?'　♥ 合影':'')
  const modeStr=inPlane?'纸飞机飞行中':onTrain?'红火车兜风':windTimer>0?'发条加速 '+Math.ceil(windTimer)+'s':squad[activeChar].name
  $('modeBadge').textContent=modeStr
  $('windBtn').classList.toggle('active',windTimer>0)
  for(let i=0;i<3;i++){
    const btn=$('char'+i)
    if(btn)btn.classList.toggle('active',activeChar===i)
  }
}

// ===== Character Switching (1 / 2 / 3 / Tab) =====
function switchCharacter(idx){
  if(phase!=='play'||grapple||onTrain||inPlane)return
  if(idx===activeChar)return
  const oldP=pPos().clone()
  const oldRot=playerActor().root.rotation.y
  if(carriedBlock){
    // Drop carried block gently onto the ground if switching away from Bear Brother
    carriedBlock.carried=false
    carriedBlock.x=oldP.x;carriedBlock.y=oldP.y;carriedBlock.z=oldP.z
    carriedBlock.node.position.set(oldP.x,oldP.y+1.0,oldP.z)
    carriedBlock=null
  }
  activeChar=idx%3
  // Swap positions cleanly so camera & player never jolt!
  const newP=pPos()
  const prevPartnerPos=newP.clone()
  newP.copy(oldP)
  playerActor().root.rotation.y=oldRot
  // Put previous active actor neatly beside
  squad.forEach((m,i)=>{
    if(i!==activeChar&&m.actor.root.position.distanceTo(oldP)<1.1){
      m.actor.root.position.copy(prevPartnerPos)
    }
  })
  sound.switchChar()
  burst(oldP.clone().add(V(0,1.0,0)),14,4.8)
  say('切换到「'+squad[activeChar].name+'」——特技：'+squad[activeChar].skill+'！',2.6)
  updateHud()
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

function teleportTo(x,y,z,msg){
  onTrain=false;inPlane=false;grapple=null
  const p=pPos()
  p.set(x,y,z);vx=vy=vz=0
  camPos.set(clamp(x,-25,25),y+4.2,clamp(z+7.2,-24.5,24.8))
  camLook.set(x,y+1.25,z)
  say(msg,2.8)
  checkInteractions()
  updateHud()
}

function openMap(){
  const stars=(state.bossDefeated?1:0)+(state.photo?1:0)+(state.gears.length>=3||state.toys.length>=3?1:0)
  const body=
    '当前星级：'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'\n'+
    '黄金发条齿轮：'+state.gears.length+' / 3　｜　隐藏合影：'+(state.photo?'已找到 ♥':'切小兔子 (2) 跳过东侧高围栏')+'\n'+
    '玩具房彩蛋：已体验 '+state.toys.length+' / 4（洗衣篮袜子帽 / 惊吓盒 / 保龄球 / 游行大鼓）\n\n'+
    '1/2/3 或 Tab 切换伙伴（萌萌 / 小兔子跳跳 / 熊哥哥）\n'+
    'Shift 上发条加速 · F 魔法帽绳 · E 搬积木 / 开火车 / 飞纸飞机'
  popup('第六章 · 玩具箱大作战',body,[
    ['继续冒险',null,true],
    ['回玩具地毯起点',()=>teleportTo(0,0,20.5,'回到了字母玩具地毯')],
    ['去积木城市',()=>teleportTo(12.2,2.6,10.5,'来到了积木城市！切熊哥哥 (3) 或按 E 搬积木搭桥~')],
    ['去火车道岔',()=>teleportTo(-11.5,.2,-.4,'来到了火车道岔！按 E 或 F 升起铁道吊桥~')],
    ['去纸飞机机场',()=>teleportTo(16.5,10.8,-13.0,'登上了纸飞机起飞机场！靠近纸飞机按 E 起飞！')],
    ['去失控玩具巨人',()=>teleportTo(-5.2,5.4,-13.8,'抵达玩具巨人城堡，准备拆解发条！')],
    ['重玩本章',()=>popup('重新开始第六章？','会清除本章的积木桥、齿轮与合影进度。',[['取消'],['重新开始',resetChapter,true]])]
  ])
}
$('help').onclick=openMap

sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{
  sound.setMuted(!sound.muted)
  setMuted(sound.muted)
  $('mute').textContent=sound.muted?'🔇':'🔊'
}
for(let i=0;i<3;i++){
  const b=$('char'+i)
  if(b)b.onclick=()=>switchCharacter(i)
}

// ===== Start / Resume =====
const hasProgress=state.slots.length>0||state.rail||state.photo||state.gears.length>0||state.bossDefeated
if(hasProgress)$('start').textContent='继续玩具箱大作战'

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  if(hasProgress){enterPlay();return}
  phase='intro';introTime=0
  sound.jackPop()
  say('啪嗒！巨大玩具箱弹开了，发条声和火车汽笛响彻整间屋子！',3.4)
}

function enterPlay(){
  phase='play'
  $('intro').hidden=true
  $('hud').hidden=false
  yaw=0;pitch=.28
  const p=pPos()
  camPos.set(p.x,p.y+3.8,min(25.0,p.z+7.0))
  camLook.set(p.x,p.y+1.25,p.z)
  updateHud()
  if(!state.bossDefeated)say('按 1/2/3 切换萌萌、小兔子跳跳、熊哥哥！Shift 上发条加速，E 开火车与纸飞机！',4.4)
}

// ===== Clockwork Wind-Up Boost (Shift) =====
function triggerWindUp(){
  if(phase!=='play'||grapple||onTrain||inPlane)return
  windTimer=6.5
  sound.windUp()
  burst(pPos().clone().add(V(0,1.0,0)),14,5.0)
  say('咔咔咔——发条上满啦！高速冲刺启动！',2.2)
  updateHud()
}

// ===== Pop Giant Fastener =====
function popFastener(idx){
  const f=world.fasteners[idx]
  if(!f||f.popped)return
  f.popped=true
  if(!state.fasteners.includes(idx)){state.fasteners.push(idx);persist()}
  sound.giantPop()
  burst(f.pos,28,8)
  const left=world.fasteners.filter(k=>!k.popped).length
  if(left>0)say('叮当！拆下了一枚失控螺丝齿轮，还剩 '+left+' 枚！',2.8)
  else{sound.chime(4);say('3 枚螺丝全拆下来啦！快用帽绳 (F) 拔出巨人头顶的大发条！',4.2)}
  updateHud()
}

// ===== Magic Hoodie Strings =====
function findBestHook(){
  if(phase!=='play'||grapple||onTrain||inPlane)return null
  const p=pPos()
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
  if(phase!=='play'||dialog.open||grapple||onTrain||inPlane)return
  const h=findBestHook()
  if(!h){
    sound.stringShoot()
    say('附近没有帽绳挂钩，靠近发光圆环再按 F 试试~',2.0)
    return
  }
  sound.stringShoot()
  const p=pPos()
  playerActor().root.rotation.y=Math.atan2(h.pos.x-p.x,h.pos.z-p.z)
  grapple={hook:h,kind:h.kind,start:time,dur:h.kind==='boss'?1.15:h.kind==='swing'?.64:.6,origin:p.clone()}
}

function updateGrapple(dt){
  if(!grapple)return false
  const p=pPos()
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  const target=grapple.hook.pos
  cords[0].join(p.clone().add(V(-.18,1.05,0)),target)
  cords[1].join(p.clone().add(V(.18,1.05,0)),target)

  if(grapple.kind==='swing'){
    p.lerpVectors(grapple.origin,target.clone().add(V(0,.5,0)),smoothstep(t,0,1))
    p.y+=sin(t*PI)*1.9;vx=vy=vz=0
    if(t>=1){vy=5.5;grapple=null;cords.forEach(c=>c.visible=false);sound.chime(1)}
  }else if(grapple.kind==='railSwitch'){
    if(t>=1){
      grapple=null;cords.forEach(c=>c.visible=false)
      state.rail=true;world.setRailSwitched(true);persist()
      sound.switchTrack();burst(target,24,6.5)
      say('哐当！道岔切换成功，通往玩具巨人城堡的铁道吊桥升起来啦！',3.8)
    }
  }else if(grapple.kind==='fastener'){
    const idx=Number(grapple.hook.id.split('-')[1])
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);popFastener(idx)}
  }else if(grapple.kind==='boss'){
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);triggerVictory()}
  }
  return true
}

// ===== Victory & Ending =====
function triggerVictory(){
  state.bossDefeated=true
  persist()
  world.setBossDefeated()
  burst(V(world.arena.x,world.arena.y+6.5,world.arena.z),48,10)
  sound.giantPop();sound.fanfare()
  phase='ending';endingTime=0;endingShotTaken=false
  onTrain=false;inPlane=false
  $('hud').hidden=true;$('reticle').hidden=true
  squad[0].actor.root.position.set(world.arena.x-2.0,world.arena.y,world.arena.z+4.4)
  squad[1].actor.root.position.set(world.arena.x-.6,world.arena.y,world.arena.z+5.2)
  squad[2].actor.root.position.set(world.arena.x+2.2,world.arena.y,world.arena.z+4.4)
  friend.root.position.set(world.arena.x+.8,world.arena.y,world.arena.z+5.0)
  squad.forEach(m=>{m.actor.root.rotation.y=0})
  friend.root.rotation.y=0
  say('咯嗒！失控大发条拔出来啦！积木巨人笑着挥手，小笨笨安全跳出来了！',4.4)
}

function showEndingModal(){
  const stars=1+(state.photo?1:0)+(state.gears.length>=3||state.toys.length>=3?1:0)
  const rating='★'.repeat(stars)+'☆'.repeat(3-stars)
  const summary=
    rating+'\n\n'+
    '大发条停下后，积木巨人变得温柔又害羞，还帮大家一起拼好了玩具火车轨道。\n'+
    '萌萌、小兔子跳跳、熊哥哥和小笨笨拍着巴掌围着它转圈。\n'+
    '推开阳台的玻璃门，清新的泥土香和晨风吹了进来……\n\n'+
    '⭐ 拆解失控发条救出小笨笨　✓\n'+
    (state.photo?'⭐ 隐藏积木城堡合影（已存入成长相册）　✓\n':'☆ 隐藏积木城堡合影（切换小兔子 2 跳过东侧高围栏）\n')+
    (state.gears.length>=3||state.toys.length>=3
      ?'⭐ 玩具大师（发条齿轮 '+state.gears.length+'/3 · 彩蛋 '+state.toys.length+'/4）　✓'
      :'☆ 玩具大师（发条齿轮 '+state.gears.length+'/3 · 彩蛋 '+state.toys.length+'/4）')
  popup('第六章 · 玩具箱大作战',summary,[
    ['前往第七章 · 阳台上的微型森林',()=>location.href='./balcony.html',true],
    ['继续留在玩具房玩',()=>{phase='play';$('hud').hidden=false;updateHud()}],
    ['回萌萌的家',()=>location.href='./index.html'],
    ['回第五章',()=>location.href='./desk.html'],
    ['再玩一次',resetChapter]
  ],{img:MEDIA.chapters[5].img,caption:MEDIA.chapters[5].caption})
}

// ===== Context Interactions (E Key) =====
const near2d=(x,z,r)=>hypot(pPos().x-x,pPos().z-z)<r

function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||grapple)return
  const p=pPos()

  function offer(label,fn){
    $('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn
  }

  // Exit Paper Airplane Flight!
  if(inPlane){
    return offer('跳伞降落（退出纸飞机）',()=>{
      inPlane=false
      world.airplane.position.set(16.5,11.35,-15.2)
      world.airplane.rotation.set(0,-PI/2,0)
      vy=2.5;ground=false
      sound.planeWhoosh()
      say('轻轻飘降回玩具房啦！',2.0)
      updateHud()
    })
  }

  // Exit Wooden Toy Train!
  if(onTrain){
    return offer('跳下玩具小火车',()=>{
      onTrain=false;vy=6.5;ground=false
      sound.trainWhistle()
      updateHud()
    })
  }

  // Place Carried Giant Wooden Block into Socket!
  if(carriedBlock){
    for(const sl of world.blockSlots){
      if(!sl.filled&&near2d(sl.x,sl.z,4.8)){
        return offer('放下积木搭起桥梁！',()=>{
          world.fillBlockSlot(sl,carriedBlock)
          carriedBlock=null
          if(!state.slots.includes(sl.id)){state.slots.push(sl.id);persist()}
          sound.blockPlace()
          burst(V(sl.x,sl.topY,sl.z),28,7)
          say('咚！巨型积木严丝合缝卡进桥墩啦！',3.0)
          updateHud()
        })
      }
    }
    return offer('放下手中的巨型积木',()=>{
      carriedBlock.carried=false
      carriedBlock.x=p.x;carriedBlock.y=p.y;carriedBlock.z=p.z
      carriedBlock.node.position.set(p.x,p.y+1.0,p.z)
      carriedBlock=null
      sound.blockPlace()
    })
  }

  // Pick up Giant Wooden Block (Bear Brother lifts, OR auto-switch assist!)
  for(const bl of world.carryBlocks){
    if(bl.placedSlot===-1&&!bl.carried&&near2d(bl.x,bl.z,3.2)&&abs(p.y-bl.y)<2.0){
      return offer(activeChar===2?'熊哥哥举起巨型积木':'请熊哥哥帮忙举起积木',()=>{
        if(activeChar!==2)switchCharacter(2)
        carriedBlock=bl;bl.carried=true
        sound.blockPlace()
        say('熊哥哥：嘿咻——轻轻松松！快搬到发光的桥墩圆环里吧！',3.2)
      })
    }
  }

  // Board Paper Airplane at Airport Tower!
  if(p.distanceTo(world.airplane.position)<4.2){
    return offer('起飞！驾驶折纸飞机翱翔！',()=>{
      inPlane=true
      planeYaw=-PI/2
      world.airplane.position.set(14.5,12.8,-15.2)
      p.copy(world.airplane.position).add(V(0,.3,0))
      vx=vy=vz=0
      sound.planeWhoosh()
      say('起飞啦！A/D 盘旋转向，空格爬升，Shift 俯冲，穿过 3 个黄金云环吧！',4.0)
      updateHud()
    })
  }

  // Board Wooden Toy Train!
  if(p.distanceTo(world.train.position)<4.2){
    return offer('坐上红火车兜风！',()=>{
      onTrain=true;vx=vy=vz=0
      sound.trainWhistle()
      say('呜——呜——玩具小火车出发啦！按空格拉响汽笛，按 E 随时跳下~',3.4)
      updateHud()
    })
  }

  // Railway Junction Switch E shortcut
  if(!state.rail&&near2d(-11.5,-2.5,3.4)&&p.y<2.0){
    return offer('扳动铁道道岔升起吊桥',()=>{
      state.rail=true;world.setRailSwitched(true);persist()
      sound.switchTrack();burst(V(-11.5,2.2,-2.5),24,6.5)
      say('哐当！铁道吊桥升起来啦，现在可以直接冲向玩具巨人城堡！',3.6)
    })
  }

  // Hidden Family Photo behind East Tall Fence
  if(!state.photo&&near2d(23.0,2.8,3.2)&&p.y<2.5){
    return offer('收好积木城堡合影！',()=>{
      state.photo=true;world.photoFrame.visible=false;persist()
      sound.fanfare();burst(V(23.0,1.4,2.8),28,6.5)
      renderer.render(scene,camera)
      rememberMoment('toybox-photo','玩具箱积木城堡大合影',canvas)
      popup('♥ 积木城堡合影','积木相框背面写着：\n「熊哥哥搬积木，小兔子蹦最高，\n萌萌把纸飞机折得像星星一样远！」\n\n（已收录进萌萌的家 · 成长相册）',[['收好照片',null,true]])
      updateHud()
    })
  }

  // Easter Egg 1: Laundry Basket Sock Hat!
  if(near2d(-15.5,18.8,3.4)&&p.y<2.8){
    return offer(wearingSock?'摘下头顶的小袜子':'钻进洗衣篮翻找惊喜！',()=>{
      wearingSock=!wearingSock
      recordToy('laundry')
      sound.jackPop()
      burst(V(-15.5,2.5,18.8),16,5.5)
      say(wearingSock?'噗嗤！爬出洗衣篮时头上顶了一只花条纹小袜子！':'把小袜子叠好放回洗衣篮啦~',3.2)
    })
  }

  // Easter Egg 2: Jack-in-the-Box!
  if(near2d(6.5,20.5,3.2)&&p.y<2.2){
    return offer('摇动惊吓八音盒！',()=>{
      world.openJackBox()
      recordToy('jackbox')
      sound.jackPop()
      burst(V(6.5,2.4,20.5),18,5.8)
      say('嘣！！笑眯眯的弹簧小丑弹出来打招呼啦！',2.8)
    })
  }

  // Boss Key E shortcut
  const bh=world.hooks.find(h=>h.id==='boss-key')
  if(bh?.active&&p.distanceTo(bh.pos)<9.0){
    return offer('拔出失控大发条！',fireHoodieStrings)
  }
}

// ===== Input Handling =====
function handlePress(code){
  sound.unlock()
  if(phase==='intro'){enterPlay();return}
  if(phase!=='play'||dialog.open)return
  idleTime=0
  if(code==='Digit1'){switchCharacter(0);return}
  if(code==='Digit2'){switchCharacter(1);return}
  if(code==='Digit3'){switchCharacter(2);return}
  if(code==='Tab'){switchCharacter((activeChar+1)%3);return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='ShiftLeft'||code==='ShiftRight'){
    if(!inPlane)triggerWindUp()
    return
  }
  if(code==='Space'){
    if(onTrain){sound.trainWhistle();burst(world.train.position.clone().add(V(0,2.2,0)),12,4.5);return}
    jumpBuffer=.14
  }
}

onkeydown=e=>{
  if(dialog.open)return
  if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  keys.add(e.code)
  if(!e.repeat)handlePress(e.code)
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
  if(phase!=='play')return
  yaw-=dx*.0075;pitch=clamp(pitch+dy*.005,-.06,1.18)
})
bindDrag($('pad'),(_,__,e)=>{
  const rect=$('pad').getBoundingClientRect()
  const cx=e.clientX-rect.left-rect.width/2,cy=e.clientY-rect.top-rect.height/2
  const r=max(40,hypot(cx,cy))
  stickX=cx/r;stickY=cy/r
  $('pad').firstChild.style.transform=`translate(${38*stickX}px,${38*stickY}px)`
},()=>{stickX=stickY=0;$('pad').firstChild.style.transform=''})

$('jump').onpointerdown=e=>{e.preventDefault();keys.add('Space');handlePress('Space')}
$('jump').onpointerup=()=>keys.delete('Space')
$('jump').onpointercancel=()=>keys.delete('Space')
$('windBtn').onpointerdown=e=>{e.preventDefault();keys.add('ShiftLeft');handlePress('ShiftLeft')}
$('windBtn').onpointerup=()=>keys.delete('ShiftLeft')
$('windBtn').onpointercancel=()=>keys.delete('ShiftLeft')
$('stringBtn').onpointerdown=e=>{e.preventDefault();handlePress('KeyF')}
$('use').onpointerdown=e=>{e.preventDefault();handlePress('KeyE')}

// ===== Physics & Movement =====
function stepPhysics(dt,worldInfo){
  if(windTimer>0)windTimer=max(0,windTimer-dt)
  if(dizzy>0)dizzy=max(0,dizzy-dt)

  const p=pPos()
  const actor=playerActor()

  if(updateGrapple(dt))return

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')

  // ===== MODE 1: FREE-FLYING PAPER AIRPLANE!! =====
  if(inPlane){
    idleTime=0
    const steer=-inX*2.1
    planeYaw+=steer*dt
    const climb=(keys.has('Space')?1:0)-(keys.has('ShiftLeft')||keys.has('ShiftRight')?1:0)
    const speed=10.5
    const ap=world.airplane.position
    ap.x=clamp(ap.x+sin(planeYaw)*speed*dt,-24.5,24.5)
    ap.z=clamp(ap.z+cos(planeYaw)*speed*dt,-23.5,23.5)
    ap.y=clamp(ap.y+climb*5.5*dt,4.0,19.5)
    world.airplane.rotation.set(-climb*.22,planeYaw,-steer*.25)
    p.copy(ap).add(V(0,.35,0))
    actor.root.rotation.y=planeYaw
    shade.position.set(p.x,.05,p.z)
    actor.animate(time,dt,false,true,false,'swim')

    // Pass through Golden Sky Rings!
    for(const sr of world.skyRings){
      if(!sr.passed&&ap.distanceTo(V(sr.x,sr.y,sr.z))<3.2){
        sr.passed=true
        sound.chime(world.skyRings.filter(k=>k.passed).length)
        burst(V(sr.x,sr.y,sr.z),26,7.5)
        const cnt=world.skyRings.filter(k=>k.passed).length
        if(cnt>=3){
          sound.fanfare()
          say('王牌纸飞机飞行员！全部 3 个黄金云环穿过啦！',3.6)
        }else say('漂亮穿过黄金云环！('+cnt+'/3)',2.2)
      }
    }
    updateFollowersAndCollectibles(dt)
    checkInteractions()
    return
  }

  // ===== MODE 2: RIDING WOODEN TOY TRAIN! =====
  if(onTrain){
    idleTime=0
    p.copy(world.train.position).add(V(0,1.75,0))
    actor.root.rotation.y=world.train.rotation.y
    shade.position.set(p.x,.22,p.z)
    actor.animate(time,dt,false,false,false,'sit')
    updateFollowersAndCollectibles(dt)
    checkInteractions()
    return
  }

  // ===== MODE 3: ON-FOOT + CLOCKWORK TURBO + CHARACTER SQUAD =====
  const inputLen=hypot(inX,inZ)
  const moving=inputLen>.12
  if(moving||!ground)idleTime=0
  else idleTime+=dt

  const charSpec=squad[activeChar]
  const baseSpeed=windTimer>0?10.4:charSpec.speed
  let targetVx=0,targetVz=0
  if(moving){
    const ang=yaw+Math.atan2(inX,inZ)
    actor.root.rotation.y=ang
    targetVx=sin(ang)*baseSpeed*min(1,inputLen)
    targetVz=cos(ang)*baseSpeed*min(1,inputLen)
  }
  vx=damp(vx,targetVx,ground?13.5:5.0,dt)
  vz=damp(vz,targetVz,ground?13.5:5.0,dt)

  jumpBuffer=max(0,jumpBuffer-dt)
  coyote=ground?.14:max(0,coyote-dt)
  if(jumpBuffer>0&&coyote>0){
    vy=windTimer>0?charSpec.jump+1.8:charSpec.jump
    ground=false;coyote=0;jumpBuffer=0
    sound.jump(activeChar===1||windTimer>0)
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
  let hitDrum=false
  for(const b of world.solids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.32)floorY=max(floorY,b.max.y)
    }
  }
  const cRampY=world.clockRampAt(p.x,p.z)
  if(cRampY!==null&&p.y>=cRampY-.65)floorY=max(floorY,cRampY)
  const dbY=world.drawbridgeAt(p.x,p.z)
  if(dbY!==null&&p.y>=dbY-.65)floorY=max(floorY,dbY)

  const dp=world.drumPad
  if(hypot(p.x-dp.x,p.z-dp.z)<dp.r+radius*.4&&p.y>=dp.topY-.55){
    if(dp.topY>floorY){floorY=dp.topY;hitDrum=true}
  }

  p.y+=vy*dt
  if(p.y<=floorY){
    const impact=-vy
    p.y=floorY;vy=0;ground=true
    if(hitDrum&&(impact>2.0||keys.has('Space')||jumpBuffer>0)){
      vy=dp.boost;ground=false;jumpBuffer=0
      dp.squashV=-5.6
      recordToy('drum')
      sound.drumBoom()
      burst(V(dp.x,dp.topY+.2,dp.z),16,5.5)
    }
  }else ground=false

  // Bowling pins strike when walking/dashing into them!
  let knockedNow=0
  for(const pin of world.bowlingPins){
    if(!pin.knocked&&hypot(p.x-pin.x,p.z-pin.z)<1.25&&p.y<1.5){
      pin.knocked=true;knockedNow++
      pin.vel.set((pin.x-p.x)*5+(Math.random()-.5)*4,0,(pin.z-p.z)*5-4)
    }
  }
  if(knockedNow>0){
    recordToy('bowling')
    sound.pinsStrike()
    if(world.bowlingPins.every(k=>k.knocked))say('全中 Strike！！玩具保龄球全倒啦！',2.6)
  }

  // Clockwork Turbo Bash on Giant Fasteners!
  if(windTimer>0){
    for(const f of world.fasteners){
      if(!f.popped&&p.distanceTo(f.pos)<2.3){
        vy=6.5;popFastener(f.id)
      }
    }
  }

  // Boss Wooden Wheel Wave check
  if(worldInfo.waveRadius>0&&!state.bossDefeated&&dizzy<=0){
    const dBoss=hypot(p.x-world.arena.x,p.z-world.arena.z)
    if(abs(dBoss-worldInfo.waveRadius)<.72&&p.y<world.arena.y+.95){
      dizzy=.7
      const dir=V(p.x-world.arena.x,0,p.z-world.arena.z).normalize()
      vx=dir.x*9;vz=dir.z*9;vy=5.8;ground=false
      sound.drumBoom()
      say('小心木轮震波！切小兔子跳高躲过吧~',1.8)
    }
  }

  // Carried Wooden Block follows overhead!
  if(carriedBlock){
    carriedBlock.node.position.set(p.x,p.y+2.85,p.z)
    carriedBlock.node.rotation.y=actor.root.rotation.y
  }

  // Wind-up key & Sock hat attachments!
  windKeyProp.visible=windTimer>0
  if(windTimer>0){
    const ang=actor.root.rotation.y
    windKeyProp.position.set(p.x-sin(ang)*.45,p.y+1.05,p.z-cos(ang)*.45)
    windKeyProp.rotation.set(0,ang,time*12)
  }
  sockHat.visible=wearingSock
  if(wearingSock){
    sockHat.position.set(p.x,p.y+1.78,p.z)
    sockHat.rotation.y=actor.root.rotation.y
    sockHat.rotation.z=sin(time*5)*.14
  }

  shade.position.set(p.x,floorY+.035,p.z)
  shade.scale.setScalar(clamp(1-max(0,p.y-floorY)*.07,.35,1))

  const horizSpeed=hypot(vx,vz)
  actor.animate(time,dt,horizSpeed>.25,!ground,dizzy>0,idleTime>7.5?'sit':'',{speed:horizSpeed,idle:idleTime})
  updateFollowersAndCollectibles(dt)
  checkInteractions()
}

function updateFollowersAndCollectibles(dt){
  const p=pPos()
  const leadYaw=playerActor().root.rotation.y

  // Inactive squad partners follow loyally beside you!
  let slotIdx=0
  for(const m of squad){
    if(m.id===activeChar)continue
    const mp=m.actor.root.position
    const side=slotIdx===0?-1:1
    slotIdx++
    const target=p.clone().add(V(-sin(leadYaw)*2.2+cos(leadYaw)*side*2.1,0,-cos(leadYaw)*2.2-sin(leadYaw)*side*2.1))
    const dist=mp.distanceTo(target)
    const shouldMove=!inPlane&&!onTrain&&dist>1.5&&dist<24&&abs(p.y-mp.y)<3.5
    if(shouldMove){
      mp.lerp(target,1-Math.exp(-3.4*dt))
      m.actor.root.rotation.y=Math.atan2(target.x-mp.x,target.z-mp.z)
    }
    m.actor.animate(time+m.id,dt,shouldMove,false,false,shouldMove?'':'wave')
  }

  // Collect Golden Toy Gears
  for(const g of world.gears){
    if(!g.collected&&p.distanceTo(V(g.x,g.y,g.z))<2.0){
      g.collected=true
      if(!state.gears.includes(g.id)){state.gears.push(g.id);persist()}
      burst(V(g.x,g.y,g.z),24,7)
      sound.chime(state.gears.length)
      say('收集到「'+g.label+'」！('+state.gears.length+'/3)',3.0)
      updateHud()
    }
  }

  // 小笨笨 animation (inside Giant chest OR rescued!)
  if(!state.bossDefeated){
    friend.root.position.set(world.arena.x,world.arena.y+2.5+sin(time*3)*.12,world.arena.z+.4)
    friend.animate(time,dt,false,true,false,'wave')
  }else if(phase==='play'){
    friend.animate(time,dt,false,false,false,'wave')
  }
}

// ===== Dynamic Camera =====
const camPos=V(0,9,25)
const camLook=V(0,3,10)

function updateCamera(dt){
  if(phase==='title'||phase==='intro'){
    const t=phase==='title'?0:(introTime+=dt)
    const a=smoothstep(t,0,4.2),b=smoothstep(t,4.2,7.6)
    const from=V(12,11.5,24).lerp(V(-3,7.2,22),a)
    const look=V(-3,5.5,-7).lerp(V(0,1.6,18.0),a)
    camera.position.copy(from.lerp(V(0,3.8,25.2),b))
    camera.lookAt(look)
    if(t>1.4&&t-dt<=1.4){say('「萌萌——积木巨人的发条失控啦，把我抱在肚子里不放啦！」',3.0);sound.trainWhistle()}
    if(t>4.8&&t-dt<=4.8)say('和小兔子跳跳、熊哥哥并肩作战，驾驶火车和纸飞机去帮忙吧！',3.0)
    if(t>=7.6)enterPlay()
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    const ang=endingTime*.42
    const center=V(world.arena.x,world.arena.y+2.6,world.arena.z+2.8)
    camera.position.lerp(V(center.x+sin(ang)*10.5,center.y+3.5,center.z+cos(ang)*10.5),1-Math.exp(-3.4*dt))
    camera.lookAt(center)
    squad.forEach((m,i)=>m.actor.animate(time+i*.3,dt,false,sin(time*8+i)>.4,false,'wave'))
    friend.animate(time+.6,dt,false,sin(time*8+2)>.4,false,'wave')
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(scene,camera)
      rememberMoment('toybox-reunion','玩具箱大作战的胜利合影',canvas)
    }
    if(endingTime>4.4&&!dialog.open)showEndingModal()
    return
  }

  const p=pPos()
  if(inPlane){
    const targetFov=68
    if(abs(camera.fov-targetFov)>.05){camera.fov=damp(camera.fov,targetFov,4,dt);camera.updateProjectionMatrix()}
    const behind=V(-sin(planeYaw)*9.5,3.4,-cos(planeYaw)*9.5)
    camPos.lerp(p.clone().add(behind),1-Math.exp(-5.5*dt))
    camLook.lerp(p.clone().add(V(sin(planeYaw)*4,0,cos(planeYaw)*4)),1-Math.exp(-8*dt))
    camera.position.copy(camPos);camera.lookAt(camLook)
    return
  }

  const inBoss=currentZone==='boss'
  const targetFov=windTimer>0?64:inBoss?61:56
  if(abs(camera.fov-targetFov)>.05){camera.fov=damp(camera.fov,targetFov,4,dt);camera.updateProjectionMatrix()}

  const targetDist=inBoss?10.0:onTrain?8.6:(camera.aspect<1?8.2:7.0)
  camDist=damp(camDist,targetDist,5,dt)

  const focus=p.clone().add(V(0,1.3,0))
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

function updateReticle(){
  const reticle=$('reticle')
  activeHook=findBestHook()
  if(!activeHook||phase!=='play'||dialog.open){reticle.hidden=true;return}
  const proj=activeHook.pos.clone().project(camera)
  if(proj.z>1){reticle.hidden=true;return}
  const x=(proj.x*.5+.5)*innerWidth,y=(-proj.y*.5+.5)*innerHeight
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
  if(!dialog.open){
    time+=dt
    if(time>noticeUntil)$('line').hidden=true
    const worldInfo=world.updateWorld(time,dt,pPos())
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
