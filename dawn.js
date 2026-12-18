import * as T from 'three'
import {box,disc} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBunnyActor} from './toybox-world.js'
import {buildDawnWorld,buildPenguinActor} from './dawn-world.js'
import {createDawnSound} from './dawn-sound.js'
import './mobile-chapter.js'
import {rememberMoment} from './memories.js'
import {getMuted,setMuted} from './world-save.js'
import {upgradeScene,enhanceChapterIntro,playCinema,openGallery,createStoryCard,MEDIA,isCinemaOverlayOpen} from './cinema.js'

const $=id=>document.getElementById(id)
const dialog=document.querySelector('dialog')
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,damp,smoothstep}=T.MathUtils

// ===== Renderer & Scene =====
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(56,1,.08,155)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
upgradeScene(renderer,scene,{exposure:1.06,envIntensity:.38})
enhanceChapterIntro(7)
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

const world=buildDawnWorld(scene)
const sound=createDawnSound()

// ===== Full 4-Hero Dream Squad (1: 萌萌, 2: 小兔子跳跳, 3: 熊哥哥, 4: 小企鹅企企) =====
const squad=[
  {id:0,name:'萌萌',skill:'帽绳 + 时间暂停',actor:travelActor(scene,0),jump:11.2,speed:6.2},
  {id:1,name:'小兔子跳跳',skill:'超高弹跳',actor:buildBunnyActor(scene),jump:15.4,speed:6.8},
  {id:2,name:'熊哥哥',skill:'沉稳重压机关',actor:travelActor(scene,1),jump:10.5,speed:5.6},
  {id:3,name:'小企鹅企企',skill:'疾速滑步',actor:buildPenguinActor(scene),jump:11.0,speed:8.8}
]
let activeChar=0
squad[0].actor.root.position.set(0,0,21.0)
squad[1].actor.root.position.set(-2.6,0,21.4)
squad[2].actor.root.position.set(2.6,0,21.4)
squad[3].actor.root.position.set(0,0,23.2)
squad.forEach(m=>{m.actor.root.rotation.y=PI})

// Extra reunion buddies appearing in the golden 06:00 sunrise finale!
const reunionPals=[travelActor(scene,2),travelActor(scene,3)]
reunionPals.forEach(r=>{r.root.visible=false})

function playerActor(){return squad[activeChar].actor}
function pPos(){return squad[activeChar].actor.root.position}

// Ground shadow disc
const shade=disc(scene,new T.MeshBasicMaterial({color:0x141028,transparent:true,opacity:.28}),0,0,0,.58,.012)
shade.castShadow=false

// ===== Dual Magic Hoodie Strings =====
function makeCord(){
  const m=disc(scene,new T.MeshBasicMaterial({color:0xffffff}),0,0,0,.032,1)
  m.castShadow=false;m.visible=false
  m.join=(a,b)=>{
    m.visible=true;m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
  }
  return m
}
const cords=[makeCord(),makeCord()]

// ===== Golden Memory Sparkle Particles =====
const particles=Array.from({length:52},(_,i)=>{
  const m=box(scene,[0xffe678,0xffa6c4,0x8ef2ff,0xd4a6ff,0xffffff][i%5],0,0,0,.14,.14,.14,.03)
  m.castShadow=false;m.visible=false
  return {mesh:m,vel:V(),age:99,life:1}
})
function burst(origin,count=20,speed=6.5){
  let spawned=0
  for(const pt of particles){
    if(spawned>=count)break
    pt.mesh.visible=true;pt.mesh.position.copy(origin)
    const a=Math.random()*PI*2,up=.35+Math.random()*.95
    pt.vel.set(cos(a)*speed*(.4+Math.random()*.8),up*speed,sin(a)*speed*(.4+Math.random()*.8))
    pt.age=0;pt.life=.6+Math.random()*.55;spawned++
  }
}
function updateParticles(dt){
  for(const pt of particles){
    if(!pt.mesh.visible)continue
    pt.age+=dt
    if(pt.age>=pt.life){pt.mesh.visible=false;continue}
    pt.vel.y-=10*dt
    pt.mesh.position.addScaledVector(pt.vel,dt)
    pt.mesh.rotation.x+=dt*6;pt.mesh.rotation.y+=dt*6
    pt.mesh.scale.setScalar(1-pt.age/pt.life)
  }
}

// ===== Save State =====
const saveKey='mengmeng.dawn.v1'
let state={
  clues:[],
  coop:[],
  lanterns:[],
  photo:false,
  stars:[],
  finaleDone:false,
  toys:[]
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(state,raw)
}catch{}

function persist(){try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}}

// Restore saved world state
state.clues.forEach(i=>{if(world.clues[i])world.clues[i].found=true})
state.coop.forEach(i=>{
  const cs=world.coopSwitches[i]
  if(cs){cs.done=true;cs.mat.color.set(0x7ce8a8);cs.mat.emissive.set(0x28b86c)}
})
if(state.coop.length>=3)world.setGateOpen()
state.lanterns.forEach(i=>{
  const l=world.lanterns[i]
  if(l){l.lit=true;l.mat.color.set(0xfff5a8);l.mat.emissive.set(0xffb824)}
})
if(state.photo)world.photoFrame.visible=false
state.stars.forEach(i=>{if(world.stars[i])world.stars[i].collected=true})
if(state.finaleDone)world.setFinaleDone()

function recordToy(id){if(!state.toys.includes(id)){state.toys.push(id);persist()}}

// ===== Runtime Variables =====
let phase='title'
let time=0,introTime=0,endingTime=0
let yaw=0,pitch=.28,camDist=7.2
let vx=0,vy=0,vz=0
let ground=true,coyote=0,jumpBuffer=0
let gravityDir=1         // 1 = normal floor, -1 = INVERTED CEILING WALKING!!
let camRoll=0            // Smooth 0 <-> PI camera roll when walking upside down!
let freezeTimer=0        // Pocket Watch Time-Freeze remaining seconds!
let waltzPlaying=false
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
  {id:'clues',name:'36 · 消失的玩具们',sub:'调查发光的金色线头线索，寻找储物间深处的秘密'},
  {id:'invert',name:'37 · 倒转的房间',sub:'触碰洋红重力水晶 (E)，翻转重力在天花板上行走！'},
  {id:'freeze',name:'38 · 时间停止的家',sub:'按 Shift 暂停时间 (7.5秒)，稳稳走过飞转的时钟齿轮与快门！'},
  {id:'coop',name:'39 · 大家一起上',sub:'切换 1/2/3/4 四位伙伴，齐心打开储物间圣殿大门！'},
  {id:'dawn',name:'40 · 天亮之前',sub:'点亮 3 盏回忆灯笼，向孤独的旧玩具阿旧伸出手吧 ♥'}
]

function say(msg,dur=3.4){$('line').textContent=msg;$('line').hidden=false;noticeUntil=time+dur}

function detectZone(){
  const p=pPos()
  if(p.z<-12.0&&p.y>=6.2)return zones[4]
  if(abs(p.x)<=11.2&&p.z<-2.0&&p.z>=-12.2&&p.y>=3.6)return zones[3]
  if(p.x>8.2&&p.z<12.0)return zones[2]
  if(gravityDir<0||(p.x<-8.2&&p.z<12.0&&p.z>-6.0))return zones[1]
  return zones[0]
}

function progressFraction(){
  const parts=(state.clues.length/3)+(state.coop.length/3)+(state.lanterns.length/3)+(state.finaleDone?1:0)
  return clamp(parts/3.4,0,1)
}

function updateHud(){
  const z=detectZone()
  if(z.id!==currentZone){
    currentZone=z.id
    $('zoneName').textContent=z.name
    $('zoneSub').textContent=z.sub
  }
  const lit=world.lanterns.filter(l=>l.lit).length
  const coopDone=world.coopSwitches.filter(c=>c.done).length
  let goalText=''
  if(state.finaleDone){
    goalText='☀ 06:00 天亮了 · 阿旧成为萌萌身边的新伙伴 ♥'
  }else if(lit>=3){
    goalText='向旋转木马里的旧玩具「阿旧」伸出手，带它一起回家 ♥'
  }else if(z.id==='dawn'){
    goalText='点亮回忆灯笼 '+lit+'/3（按 Shift 暂停时间，再用 F 帽绳点亮！）'
  }else if(z.id==='coop'&&coopDone<3){
    goalText='伙伴合作机关 '+coopDone+'/3（1/2/3/4 切换伙伴，或靠近按 E 协力启动！）'
  }else{
    goalText='调查线索、探索倒转房间与时停高塔，天亮前找到神秘的旧玩具！'
  }
  $('goal').textContent=goalText
  $('stars').textContent='★ '+state.stars.length+'/3'+(state.photo?'　♥ 合影':'')
  const mins=state.finaleDone?'06:00':'05:'+String(Math.floor(progressFraction()*55)).padStart(2,'0')
  const modeStr=freezeTimer>0?'时间暂停 '+Math.ceil(freezeTimer)+'s':gravityDir<0?'倒转天花板':squad[activeChar].name
  $('modeBadge').textContent=modeStr+' · '+mins
  $('freezeBtn').classList.toggle('active',freezeTimer>0)
  for(let i=0;i<4;i++){
    const b=$('char'+i)
    if(b)b.classList.toggle('active',activeChar===i)
  }
}

// ===== Character Switching (1/2/3/4 or Tab) =====
function switchCharacter(idx){
  if(phase!=='play'||grapple)return
  if(idx===activeChar)return
  const oldP=pPos().clone()
  const oldRot=playerActor().root.rotation.y
  activeChar=idx%4
  const newP=pPos()
  const prevPartnerPos=newP.clone()
  newP.copy(oldP)
  playerActor().root.rotation.y=oldRot
  squad.forEach((m,i)=>{
    if(i!==activeChar&&m.actor.root.position.distanceTo(oldP)<1.2){
      m.actor.root.position.copy(prevPartnerPos)
    }
  })
  sound.switchChar()
  burst(oldP.clone().add(V(0,1.0,0)),14,4.8)
  say('切换到「'+squad[activeChar].name+'」——特技：'+squad[activeChar].skill+'！',2.6)
  updateHud()
}

// ===== Gravity Flip (Upside-Down Room!) =====
function setGravityFlip(inverted){
  if((inverted?-1:1)===gravityDir)return
  gravityDir=inverted?-1:1
  vy=inverted?6.5:-4.5
  ground=false
  sound.gravityFlip(inverted)
  burst(pPos().clone().add(V(0,1.0,0)),24,6.5)
  if(inverted){
    recordToy('chandelier')
    say('哇！！重力倒转啦——萌萌稳稳踩在天花板上行走！',3.2)
  }else{
    say('重力恢复正常，轻盈落回地面！',2.4)
  }
  updateHud()
}

// ===== Pocket Watch Time-Freeze (Shift) =====
function triggerTimeFreeze(){
  if(phase!=='play'||grapple)return
  if(freezeTimer>0){
    freezeTimer=0
    sound.timeFreeze(false)
    say('时间恢复流动啦！',1.8)
  }else{
    freezeTimer=7.5
    sound.timeFreeze(true)
    burst(pPos().clone().add(V(0,1.2,0)),22,6.0)
    say('咔嗒——怀表暂停了整个家的时间！(7.5秒) 飞转的齿轮和快门全都静止啦！',3.6)
  }
  updateHud()
}

// ===== Cooperative Switch Activation =====
function activateCoopSwitch(idx){
  const cs=world.coopSwitches[idx]
  if(!cs||cs.done)return
  cs.done=true
  cs.mat.color.set(0x7ce8a8)
  cs.mat.emissive.set(0x28b86c)
  if(!state.coop.includes(idx)){state.coop.push(idx);persist()}
  sound.clueChime()
  burst(V(cs.x,cs.y+.6,cs.z),26,7.0)
  const left=world.coopSwitches.filter(c=>!c.done).length
  if(left>0){
    say('太棒了！「'+cs.label+'」启动成功！还差 '+left+' 处伙伴机关！',3.2)
  }else{
    world.setGateOpen()
    sound.sunriseFinale()
    say('轰隆——伙伴齐心协力，通往阁楼圣殿的金色大门打开啦！',4.2)
  }
  updateHud()
}

// ===== Light Memory Lantern around 阿旧 =====
function lightLantern(idx){
  const l=world.lanterns[idx]
  if(!l||l.lit)return
  l.lit=true
  l.mat.color.set(0xfff5a8)
  l.mat.emissive.set(0xffb824)
  if(!state.lanterns.includes(idx)){state.lanterns.push(idx);persist()}
  sound.clueChime()
  burst(l.pos,28,7.2)
  const msgs=[
    '第一盏回忆灯笼亮了：客厅午夜与被子王国的欢笑浮现出来……',
    '第二盏回忆灯笼亮了：冰箱滑雪、浴室小黄鸭与书桌彩虹桥在发光……',
    '第三盏回忆灯笼亮了：玩具箱与阳台彩虹！阿旧抬起了头——快向它伸出手吧 ♥'
  ]
  say(msgs[min(2,world.lanterns.filter(k=>k.lit).length-1)],4.0)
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

function resetChapter(){try{localStorage.removeItem(saveKey)}catch{};location.reload()}

function teleportTo(x,y,z,msg,inverted=false){
  grapple=null
  gravityDir=inverted?-1:1
  camRoll=inverted?PI:0
  const p=pPos()
  p.set(x,y,z);vx=vy=vz=0
  camPos.set(clamp(x,-25,25),y+(inverted?-3.8:4.2),clamp(z+7.2,-24.5,24.8))
  camLook.set(x,y+(inverted?-1.2:1.25),z)
  say(msg,2.8)
  checkInteractions()
  updateHud()
}

function openMap(){
  const stars=(state.finaleDone?1:0)+(state.photo?1:0)+(state.stars.length>=3||state.toys.length>=3?1:0)
  const body=
    '当前星级：'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'\n'+
    '回忆星光：'+state.stars.length+' / 3　｜　隐藏合影：'+(state.photo?'已找到 ♥':'时停穿过东侧时钟快门')+'\n'+
    '线索调查：'+state.clues.length+'/3　｜　合作机关：'+state.coop.length+'/3\n'+
    '阁楼彩蛋：已体验 '+state.toys.length+' / 4（落地钟 / 留声机华尔兹 / 童年相册 / 天花板漫步）\n\n'+
    '1/2/3/4 或 Tab 切换四位伙伴 · Shift 暂停时间 (7.5秒)\n'+
    'F 魔法帽绳 · E 互动 / 翻转重力 / 向阿旧伸出手'
  popup('第八章 · 凌晨五点的最后冒险',body,[
    ['继续冒险',null,true],
    ['回阁楼大厅',()=>teleportTo(0,0,21.0,'回到了凌晨五点的阁楼大厅')],
    ['去倒转的房间',()=>teleportTo(-16.0,10.2,8.5,'重力倒转！现在正踩在天花板上行走！',true)],
    ['去时间停止高塔',()=>teleportTo(12.2,.2,10.5,'来到了时钟齿轮塔！按 Shift 暂停时间走上去吧~')],
    ['去伙伴合作大门',()=>teleportTo(0,4.8,-4.0,'来到了伙伴合作大门！切换 1/2/3/4 一起开锁~')],
    ['去旋转木马见阿旧',()=>teleportTo(-8.5,7.6,-13.8,'抵达阁楼圣殿，准备点亮回忆灯笼见阿旧 ♥')],
    ['重玩本章',()=>popup('重新开始第八章？','会清除本章的线索、灯笼与结局进度。',[['取消'],['重新开始',resetChapter,true]])]
  ])
}
$('help').onclick=openMap

sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{sound.setMuted(!sound.muted);setMuted(sound.muted);$('mute').textContent=sound.muted?'🔇':'🔊'}
for(let i=0;i<4;i++){const b=$('char'+i);if(b)b.onclick=()=>switchCharacter(i)}

// ===== Start / Resume =====
const hasProgress=state.clues.length>0||state.coop.length>0||state.lanterns.length>0||state.photo||state.finaleDone
if(hasProgress)$('start').textContent='继续凌晨五点的冒险'

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  if(hasProgress){enterPlay();return}
  phase='intro';introTime=0
  sound.clockGong()
  say('铛——铛——凌晨五点了！天快亮了，所有线索都指向储物间阁楼……',3.6)
}

function enterPlay(){
  phase='play';$('intro').hidden=true;$('hud').hidden=false
  yaw=0;pitch=.28
  const p=pPos()
  camPos.set(p.x,p.y+3.8,min(25.0,p.z+7.0))
  camLook.set(p.x,p.y+1.25,p.z)
  updateHud()
  if(!state.finaleDone)say('按 1/2/3/4 集结四位伙伴！按 Shift 暂停时间，寻找失踪玩具的真正秘密吧！',4.4)
}

// ===== Magic Hoodie Strings =====
function findBestHook(){
  if(phase!=='play'||grapple)return null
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
  if(phase!=='play'||dialog.open||grapple)return
  const h=findBestHook()
  if(!h){sound.stringShoot();say('附近没有帽绳挂钩，靠近发光圆环再按 F 试试~',2.0);return}
  sound.stringShoot()
  const p=pPos()
  playerActor().root.rotation.y=Math.atan2(h.pos.x-p.x,h.pos.z-p.z)
  grapple={hook:h,kind:h.kind,start:time,dur:h.kind==='boss'?1.2:h.kind==='swing'?.64:.6,origin:p.clone()}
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
  }else if(grapple.kind==='coop0'){
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);activateCoopSwitch(0)}
  }else if(grapple.kind==='lantern'){
    const idx=Number(grapple.hook.id.split('-')[1])
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);lightLantern(idx)}
  }else if(grapple.kind==='boss'){
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);triggerSunriseFinale()}
  }
  return true
}

// ===== Heartfelt 06:00 AM Sunrise Finale =====
let endingCinemaPlayed=false
function triggerSunriseFinale(){
  state.finaleDone=true
  persist()
  world.setFinaleDone()
  freezeTimer=0;gravityDir=1
  burst(V(world.arena.x,world.arena.y+2.2,world.arena.z),52,9.5)
  sound.sunriseFinale()
  phase='ending';endingTime=0;endingShotTaken=false;endingCinemaPlayed=false
  $('hud').hidden=true;$('reticle').hidden=true
  // Arrange the whole family + brand-new friend 阿旧 right beside Mengmeng in the golden sunrise!!
  squad[0].actor.root.position.set(world.arena.x-.75,world.arena.y+.4,world.arena.z+1.4)
  world.oldToy.root.position.set(world.arena.x+.75,world.arena.y+.4,world.arena.z+1.4)
  squad[1].actor.root.position.set(world.arena.x-2.4,world.arena.y+.4,world.arena.z+2.2)
  squad[2].actor.root.position.set(world.arena.x+2.4,world.arena.y+.4,world.arena.z+2.2)
  squad[3].actor.root.position.set(world.arena.x-3.5,world.arena.y+.4,world.arena.z+3.2)
  reunionPals[0].root.visible=true
  reunionPals[0].root.position.set(world.arena.x+3.5,world.arena.y+.4,world.arena.z+3.2)
  reunionPals[1].root.visible=true
  reunionPals[1].root.position.set(world.arena.x,world.arena.y+.4,world.arena.z+3.2)
  squad.forEach(m=>{m.actor.root.rotation.set(0,0,0)})
  reunionPals.forEach(r=>{r.root.rotation.set(0,0,0)})
  world.oldToy.root.rotation.set(0,0,0)
  say('阿旧轻轻握住了萌萌的手：「我真的……也能住在阳光照得到的地方吗？」',4.8)
}

function showEndingModal(){
  const stars=1+(state.photo?1:0)+(state.stars.length>=3||state.toys.length>=3?1:0)
  const rating='★'.repeat(stars)+'☆'.repeat(3-stars)
  const summary=
    rating+'\n\n'+
    '六点的金色晨光漫进屋子，家人们快要醒来了。\n'+
    '所有玩具赶在天亮之前轻轻回到了属于自己的位置。\n'+
    '阳光洒在沙发上——萌萌身边，从此多了一位微笑着的新伙伴「阿旧」。\n\n'+
    '✨ 感谢游玩《萌萌的奇妙冒险》全 8 章！✨\n\n'+
    '⭐ 牵起阿旧的手迎接日出　✓\n'+
    (state.photo?'⭐ 隐藏阁楼大合影（已存入成长相册）　✓\n':'☆ 隐藏阁楼大合影（按 Shift 时停穿过东侧时钟快门）\n')+
    (state.stars.length>=3||state.toys.length>=3
      ?'⭐ 黎明守护大师（回忆星 '+state.stars.length+'/3 · 彩蛋 '+state.toys.length+'/4）　✓'
      :'☆ 黎明守护大师（回忆星 '+state.stars.length+'/3 · 彩蛋 '+state.toys.length+'/4）')
  popup('终章 · 天亮之前 ♥',summary,[
    ['回到萌萌的家（看新相册）',()=>location.href='./index.html',true],
    ['🎬 重播终章日出短片',()=>playCinema('ch8',showEndingModal)],
    ['📖 完整绘本画廊',()=>openGallery('cinema',showEndingModal)],
    ['继续留在日出阁楼玩',()=>{phase='play';$('hud').hidden=false;updateHud()}],
    ['回第七章',()=>location.href='./balcony.html'],
    ['重玩终章',resetChapter]
  ],{img:MEDIA.chapters[7].img,caption:MEDIA.chapters[7].caption,video:'ch8'})
}
dialog.addEventListener('cancel',()=>{
  if(phase==='ending'){
    phase='play';$('hud').hidden=false;updateHud()
  }
})

// ===== Context Interactions (E Key) =====
const near2d=(x,z,r)=>hypot(pPos().x-x,pPos().z-z)<r

function checkInteractions(){
  actionFn=null;$('use').hidden=true
  if(phase!=='play'||grapple)return
  const p=pPos()

  function offer(label,fn){$('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn}

  // 1) Reach out a hand to 阿旧 once all 3 lanterns are lit!
  const unlit=world.lanterns.filter(l=>!l.lit).length
  if(!state.finaleDone&&unlit===0&&near2d(world.arena.x,world.arena.z,4.8)&&p.y>=6.5){
    return offer('向阿旧伸出手，邀请它一起回家 ♥',triggerSunriseFinale)
  }
  if(!state.finaleDone&&unlit>0&&near2d(world.arena.x,world.arena.z,4.2)&&p.y>=6.5){
    return offer('轻声安慰角落里的阿旧',()=>{
      sound.chime(0)
      say('阿旧低着头：「大家都把我忘在储物间了……」先用 F 点亮周围 3 盏回忆灯笼给它看吧！',4.0)
    })
  }

  // 2) Gravity Flip Crystals in Upside-Down Room!
  for(const gc of world.gravCrystals){
    if(p.distanceTo(V(gc.x,gc.y,gc.z))<3.2){
      return offer(gc.toInverted?'触碰重力水晶——倒转上天花板！':'触碰重力水晶——恢复地面重力！',()=>{
        setGravityFlip(gc.toInverted)
      })
    }
  }

  // 3) 3 Glowing Memory Clues in Attic Hall
  for(const cl of world.clues){
    if(!cl.found&&near2d(cl.x,cl.z,2.8)&&p.y<2.0){
      return offer('调查线索：'+cl.title,()=>{
        cl.found=true
        if(!state.clues.includes(cl.id)){state.clues.push(cl.id);persist()}
        sound.clueChime()
        burst(V(cl.x,1.0,cl.z),20,5.5)
        say(cl.msg,4.2)
        updateHud()
      })
    }
  }

  // 4) Cooperative Gate Switches (direct E assist with matching partner!)
  for(const cs of world.coopSwitches){
    if(!cs.done&&near2d(cs.x,cs.z,3.4)&&p.y>=4.0){
      return offer('请 '+cs.charName+' '+cs.label,()=>{
        if(activeChar!==cs.charReq)switchCharacter(cs.charReq)
        activateCoopSwitch(cs.id)
      })
    }
  }

  // 5) Hidden Family Photo behind Clock Shutter
  if(!state.photo&&near2d(23.4,4.2,3.4)&&p.y>=3.8){
    return offer('收好阿旧与大家的第一张合影！',()=>{
      state.photo=true;world.photoFrame.visible=false;persist()
      sound.sunriseFinale();burst(V(23.4,5.6,4.2),28,6.5)
      renderer.render(scene,camera)
      rememberMoment('dawn-photo','阁楼储物间的珍藏老合影',canvas)
      popup('♥ 储物间的珍藏合影','相片虽然泛黄，背面却工工整整写着：\n「每个毛绒伙伴，都不会被忘记，\n我们永远是一家人。」\n\n（已收录进萌萌的家 · 成长相册）',[['收好照片',null,true]])
      updateHud()
    })
  }

  // 6) Easter Egg 1: Vintage Grandfather Clock Chime
  if(near2d(0,12.2,3.4)&&p.y<2.2){
    return offer('敲响复古落地大摆钟',()=>{
      recordToy('clock');sound.clockGong()
      say('铛——铛——铛——凌晨五点的钟声在温柔地催促：天快亮啦！',3.2)
    })
  }

  // 7) Easter Egg 2: Gramophone Waltz
  if(near2d(-11.5,18.8,3.4)&&p.y<2.2){
    return offer(waltzPlaying?'停下老留声机':'摇响老留声机华尔兹',()=>{
      waltzPlaying=!waltzPlaying;recordToy('gramophone')
      sound.chime(2)
      say(waltzPlaying?'悠扬的八音盒华尔兹响起，小伙伴们轻轻跟着转起圈来~':'留声机停了下来。',3.0)
    })
  }

  // 8) Easter Egg 3: Childhood Photo Albums
  if(near2d(11.8,18.8,3.4)&&p.y<2.2){
    return offer('翻开七章冒险回忆录',()=>{
      recordToy('albums');sound.clueChime()
      popup('七夜奇妙冒险回忆录','第一章 午夜客厅 · 击败扫地机器人救出小笨笨\n第二章 被子王国 · 缩成毛绒球救出宝宝熊\n第三章 冰箱大陆 · 踩黄油吐司滑雪温暖霜霜\n第四章 浴室航海 · 乘小黄鸭号堵住大漩涡\n第五章 魔法书桌 · 亲手画立体纸桥穿越 2D 画本\n第六章 玩具大战 · 开火车飞纸飞机安抚积木巨人\n第七章 阳台森林 · 骑蜗牛乘蒲公英召唤彩虹\n\n今晚的最后一步，是牵起阿旧的手！',[['出发！',null,true]])
    })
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
  if(code==='Digit4'){switchCharacter(3);return}
  if(code==='Tab'){switchCharacter((activeChar+1)%4);return}
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='ShiftLeft'||code==='ShiftRight'){triggerTimeFreeze();return}
  if(code==='Space'){jumpBuffer=.14}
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
bindDrag(canvas,(dx,dy)=>{if(phase!=='play')return;yaw-=dx*.0075*gravityDir;pitch=clamp(pitch+dy*.005,-.06,1.18)})
bindDrag($('pad'),(_,__,e)=>{
  const rect=$('pad').getBoundingClientRect()
  const cx=e.clientX-rect.left-rect.width/2,cy=e.clientY-rect.top-rect.height/2
  const r=max(40,hypot(cx,cy));stickX=cx/r;stickY=cy/r
  $('pad').firstChild.style.transform=`translate(${38*stickX}px,${38*stickY}px)`
},()=>{stickX=stickY=0;$('pad').firstChild.style.transform=''})

$('jump').onpointerdown=e=>{e.preventDefault();keys.add('Space');handlePress('Space')}
$('jump').onpointerup=()=>keys.delete('Space')
$('jump').onpointercancel=()=>keys.delete('Space')
$('freezeBtn').onpointerdown=e=>{e.preventDefault();handlePress('ShiftLeft')}
$('stringBtn').onpointerdown=e=>{e.preventDefault();handlePress('KeyF')}
$('use').onpointerdown=e=>{e.preventDefault();handlePress('KeyE')}

// ===== Physics & Movement (Supporting Normal + Upside-Down Ceiling Walking + Moving Frozen Gears!) =====
function stepPhysics(dt){
  if(freezeTimer>0){
    freezeTimer=max(0,freezeTimer-dt)
    if(freezeTimer===0)sound.timeFreeze(false)
  }

  const p=pPos()
  const actor=playerActor()

  if(updateGrapple(dt))return

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=(stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft'))*gravityDir
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')
  const inputLen=hypot(inX,inZ)
  const moving=inputLen>.12
  if(moving||!ground)idleTime=0
  else idleTime+=dt

  const charSpec=squad[activeChar]
  let targetVx=0,targetVz=0
  if(moving){
    const ang=yaw+Math.atan2(inX,inZ)
    actor.root.rotation.y=ang
    targetVx=sin(ang)*charSpec.speed*min(1,inputLen)
    targetVz=cos(ang)*charSpec.speed*min(1,inputLen)
  }
  vx=damp(vx,targetVx,ground?13.5:5.2,dt)
  vz=damp(vz,targetVz,ground?13.5:5.2,dt)

  jumpBuffer=max(0,jumpBuffer-dt)
  coyote=ground?.14:max(0,coyote-dt)
  if(jumpBuffer>0&&coyote>0){
    vy=charSpec.jump*gravityDir
    ground=false;coyote=0;jumpBuffer=0
    sound.jump(activeChar===1)
  }

  vy-=24.2*gravityDir*dt
  vy=clamp(vy,-26,26)

  const radius=.45,height=1.84
  const hitsBox=b=>
    p.x+radius>b.min.x&&p.x-radius<b.max.x&&
    p.z+radius>b.min.z&&p.z-radius<b.max.z&&
    p.y<b.max.y-.06&&p.y+height>b.min.y+.04

  const oldX=p.x
  p.x=clamp(p.x+vx*dt,-26.0,26.0)
  if(gravityDir>0&&world.solids.some(hitsBox)){p.x=oldX;vx=0}

  const oldZ=p.z
  p.z=clamp(p.z+vz*dt,-25.0,25.0)
  if(gravityDir>0&&world.solids.some(hitsBox)){p.z=oldZ;vz=0}

  // Auto-restore gravity if walking out of the West Ceiling Hall bounds
  if(gravityDir<0&&(p.x>-7.6||p.z<-5.6||p.z>11.6)){
    setGravityFlip(false)
  }

  if(gravityDir<0){
    // INVERTED CEILING PHYSICS! Floor is the underside of the ceiling at y = ceilY!
    const ceilFootY=world.ceilY-.05
    p.y+=vy*dt
    if(p.y>=ceilFootY){
      p.y=ceilFootY;vy=0;ground=true
    }else ground=false
    shade.position.set(p.x,world.ceilY-.06,p.z)
  }else{
    let floorY=0
    for(const b of world.solids){
      if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
        if(p.y>=b.max.y-.35)floorY=max(floorY,b.max.y)
      }
    }
    // Moving Clockwork Gear platforms!
    for(const mg of world.movingGears){
      if(hypot(p.x-mg.x,p.z-mg.z)<mg.r+radius*.45&&p.y>=mg.y-.65){
        floorY=max(floorY,mg.y)
      }
    }
    p.y+=vy*dt
    if(p.y<=floorY){p.y=floorY;vy=0;ground=true}
    else ground=false
    shade.position.set(p.x,floorY+.035,p.z)
  }

  // Smooth upside-down orientation of active actor!
  actor.root.rotation.z=damp(actor.root.rotation.z,gravityDir<0?PI:0,10,dt)

  // Cooperative Switch physical touch triggers!
  for(const cs of world.coopSwitches){
    if(cs.done)continue
    if(cs.id===0&&p.distanceTo(V(cs.x,cs.y,cs.z))<1.8){
      activateCoopSwitch(0) // Bunny jumps up to ring high bell!
    }else if(cs.id===1&&activeChar===2&&near2d(cs.x,cs.z,1.55)&&abs(p.y-cs.y)<.7){
      activateCoopSwitch(1) // Bear Brother weighs down heavy brass plate!
    }else if(cs.id===2&&activeChar===3&&near2d(cs.x,cs.z,1.55)&&abs(p.y-cs.y)<.7){
      activateCoopSwitch(2) // Penguin tags speed mirror!
    }
  }

  const horizSpeed=hypot(vx,vz)
  const act=waltzPlaying&&near2d(-11.5,18.8,5.0)&&horizSpeed<.3?'wave':idleTime>7.5?'sit':''
  actor.animate(time,dt,horizSpeed>.25,!ground,false,act,{speed:horizSpeed,idle:idleTime})
  updateFollowersAndCollectibles(dt)
  checkInteractions()
}

function updateFollowersAndCollectibles(dt){
  const p=pPos()
  const leadYaw=playerActor().root.rotation.y
  let slot=0
  for(const m of squad){
    if(m.id===activeChar)continue
    const mp=m.actor.root.position
    const side=(slot%2?1:-1)*(1.8+Math.floor(slot/2)*.8)
    const back=2.0+Math.floor(slot/2)*1.5
    slot++
    const target=p.clone().add(V(-sin(leadYaw)*back+cos(leadYaw)*side,0,-cos(leadYaw)*back-sin(leadYaw)*side))
    const dist=mp.distanceTo(target)
    const shouldMove=gravityDir>0&&dist>1.5&&dist<26&&abs(p.y-mp.y)<4.0
    if(shouldMove){
      mp.lerp(target,1-Math.exp(-3.4*dt))
      m.actor.root.rotation.y=Math.atan2(target.x-mp.x,target.z-mp.z)
    }
    m.actor.root.rotation.z=0
    m.actor.animate(time+m.id*.5,dt,shouldMove,false,false,waltzPlaying||shouldMove?'':'wave')
  }

  // Collect Memory Stars
  for(const st of world.stars){
    if(!st.collected&&p.distanceTo(V(st.x,st.y,st.z))<2.0){
      st.collected=true
      if(!state.stars.includes(st.id)){state.stars.push(st.id);persist()}
      burst(V(st.x,st.y,st.z),24,7)
      sound.chime(state.stars.length)
      say('收集到「'+st.label+'」！('+state.stars.length+'/3)',3.0)
      updateHud()
    }
  }
}

// ===== Dynamic Camera (With 180° Upside-Down Roll & Emotional Sunrise Final Shot!) =====
const camPos=V(0,9,25)
const camLook=V(0,3,10)

function updateCamera(dt){
  if(phase==='title'||phase==='intro'){
    const t=phase==='title'?0:(introTime+=dt)
    const a=smoothstep(t,0,4.2),b=smoothstep(t,4.2,7.6)
    const from=V(11,11.5,24).lerp(V(-3,7.0,22),a)
    const look=V(-2,6.5,-8).lerp(V(0,1.6,18.0),a)
    camera.position.copy(from.lerp(V(0,3.8,25.2),b))
    camera.lookAt(look)
    if(t>1.4&&t-dt<=1.4){say('凌晨五点……为什么家里的玩具们会接连消失呢？',3.2);sound.clueChime()}
    if(t>4.8&&t-dt<=4.8)say('跟着发光的金色丝线，去储物间最深处找出真相吧！',3.0)
    if(t>=7.6)enterPlay()
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    // Emotional final shot zooming softly onto Mengmeng sitting with brand-new friend 阿旧 in golden sunrise!
    const zIn=smoothstep(endingTime,0,4.5)
    const targetPos=V(world.arena.x,world.arena.y+3.2,world.arena.z+10.5)
      .lerp(V(world.arena.x,world.arena.y+2.2,world.arena.z+6.2),zIn)
    const lookAtPos=V(world.arena.x,world.arena.y+1.4,world.arena.z+1.4)
    camera.position.lerp(targetPos,1-Math.exp(-3.2*dt))
    camera.up.set(0,1,0)
    camera.lookAt(lookAtPos)
    squad.forEach((m,i)=>m.actor.animate(time+i*.3,dt,false,sin(time*7+i)>.5,false,'wave'))
    reunionPals.forEach((r,i)=>r.animate(time+i*.4,dt,false,false,false,'wave'))
    if(endingTime>2.4&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(scene,camera)
      rememberMoment('dawn-finale','天亮之前 · 萌萌身边的新伙伴阿旧',canvas)
    }
    if(endingTime>5.2&&!endingCinemaPlayed){
      endingCinemaPlayed=true
      playCinema('ch8',showEndingModal)
    }
    return
  }

  const p=pPos()
  const targetFov=freezeTimer>0?62:gravityDir<0?60:56
  if(abs(camera.fov-targetFov)>.05){camera.fov=damp(camera.fov,targetFov,4,dt);camera.updateProjectionMatrix()}

  const targetDist=currentZone==='dawn'?9.5:(camera.aspect<1?8.2:7.0)
  camDist=damp(camDist,targetDist,5,dt)

  const focus=p.clone().add(V(0,1.25*gravityDir,0))
  const dir=V(sin(yaw)*cos(pitch),sin(pitch)*gravityDir,cos(yaw)*cos(pitch))
  const desiredPos=focus.clone().addScaledVector(dir,camDist)
  desiredPos.x=clamp(desiredPos.x,-26.0,26.0)
  desiredPos.z=clamp(desiredPos.z,-25.0,25.0)
  desiredPos.y=clamp(desiredPos.y,.8,22.0)

  camPos.lerp(desiredPos,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camRoll=damp(camRoll,gravityDir<0?PI:0,5.5,dt)
  camera.up.set(sin(camRoll),cos(camRoll),0)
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
  if(!dialog.open&&!isCinemaOverlayOpen()){
    time+=dt
    if(time>noticeUntil)$('line').hidden=true
    world.updateWorld(time,dt,freezeTimer>0,waltzPlaying,progressFraction())
    sound.tickWaltz(dt,waltzPlaying&&near2d(-11.5,18.8,14))
    if(phase==='play')stepPhysics(dt)
    updateParticles(dt)
    updateCamera(dt)
    updateReticle()
    if(phase==='play')updateHud()
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
