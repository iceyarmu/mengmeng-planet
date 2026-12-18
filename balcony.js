import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBalconyWorld} from './balcony-world.js'
import {createBalconySound} from './balcony-sound.js'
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
const camera=new T.PerspectiveCamera(56,1,.08,155)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
upgradeScene(renderer,scene,{exposure:1.05,envIntensity:.4})
enhanceChapterIntro(6)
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

const world=buildBalconyWorld(scene)
const sound=createBalconySound()

// ===== Characters =====
const bear=travelActor(scene,0)
const p=bear.root.position
p.set(0,0,20.5)
bear.root.rotation.y=PI

// Fluffy White Dandelion Parachute Umbrella held overhead while gliding!
const dandelionProp=group(scene)
disc(dandelionProp,0x5eb868,0,.45,0,.05,1.3)
const puffMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85})
ball(dandelionProp,puffMat,0,1.25,0,.85,.48,.85).castShadow=false
for(let i=0;i<8;i++){
  const a=i/8*PI*2
  ball(dandelionProp,0xfffdf5,cos(a)*.75,1.15,sin(a)*.75,.28).castShadow=false
}
dandelionProp.visible=false

// Ground shadow disc
const shade=disc(scene,new T.MeshBasicMaterial({color:0x1b3324,transparent:true,opacity:.26}),0,0,0,.56,.012)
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

// ===== Golden Pollen / Petals / Raindrop Splash Particles =====
const particles=Array.from({length:48},(_,i)=>{
  const m=box(scene,[0xffe875,0x8ef5a8,0xffffff,0x9ef2ff,0xffa6c4][i%5],0,0,0,.14,.14,.14,.03)
  m.castShadow=false;m.visible=false
  return {mesh:m,vel:V(),age:99,life:1}
})
function burst(origin,count=18,speed=6.4){
  let spawned=0
  for(const pt of particles){
    if(spawned>=count)break
    pt.mesh.visible=true;pt.mesh.position.copy(origin)
    const a=Math.random()*PI*2,up=.35+Math.random()*.95
    pt.vel.set(cos(a)*speed*(.4+Math.random()*.8),up*speed,sin(a)*speed*(.4+Math.random()*.8))
    pt.age=0;pt.life=.55+Math.random()*.5;spawned++
  }
}
function updateParticles(dt){
  for(const pt of particles){
    if(!pt.mesh.visible)continue
    pt.age+=dt
    if(pt.age>=pt.life){pt.mesh.visible=false;continue}
    pt.vel.y-=11*dt
    pt.mesh.position.addScaledVector(pt.vel,dt)
    pt.mesh.rotation.x+=dt*6;pt.mesh.rotation.y+=dt*6
    pt.mesh.scale.setScalar(1-pt.age/pt.life)
  }
}

// ===== Save State =====
const saveKey='mengmeng.balcony.v1'
let state={
  snailDelivered:false,
  photo:false,
  dewdrops:[],
  knots:[],
  stormCleared:false,
  toys:[]
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(state,raw)
}catch{}

function persist(){try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}}

if(state.snailDelivered)world.setSnailDelivered()
if(state.photo)world.photoFrame.visible=false
state.dewdrops.forEach(i=>{if(world.dewdrops[i])world.dewdrops[i].collected=true})
state.knots.forEach(i=>{if(world.vineKnots[i])world.vineKnots[i].untied=true})
if(state.stormCleared)world.setStormCleared()

function recordToy(id){if(!state.toys.includes(id)){state.toys.push(id);persist()}}

// ===== Runtime Variables =====
let phase='title'
let time=0,introTime=0,endingTime=0
let yaw=0,pitch=.28,camDist=7.2
let vx=0,vy=0,vz=0
let ground=true,coyote=0,jumpBuffer=0
let dandelionOpen=false  // Fluffy dandelion glider active!
let ridingSnail=false    // Riding Snail Express!
let climbingVine=null
let porchChimePlaying=false
let catCooldown=0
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
  {id:'pots',name:'31 · 巨大的花盆',sub:'靠近绿色藤蔓自动攀爬 · 踩红点蘑菇弹性跳跃！'},
  {id:'snail',name:'32 · 蜗牛快递',sub:'骑上蜗牛慢慢，把花粉包裹送到北边莲叶邮筒！'},
  {id:'dandelion',name:'33 · 蒲公英的旅行',sub:'按 Shift 打开蒲公英伞，顺着金色风道自由滑翔！'},
  {id:'rain',name:'34 · 突如其来的暴雨',sub:'躲在巨大荷叶伞下避开巨型雨滴，冲向吊桥！'},
  {id:'storm',name:'35 · 风暴之夜',sub:'解开 3 个风暴藤蔓结，敲响太阳风铃召唤雨后彩虹！'}
]

function say(msg,dur=3.2){$('line').textContent=msg;$('line').hidden=false;noticeUntil=time+dur}

function detectZone(){
  if(p.x<2.2&&p.z<-11.0&&p.y>=5.8)return zones[4]
  if(p.x>=2.2&&p.z<-10.2&&p.y>=5.2)return zones[3]
  if(p.x>9.5&&p.z<10.5)return zones[2]
  if(ridingSnail||(p.x>-10.5&&p.x<5.5&&p.z<16.0&&p.z>-5.5))return zones[1]
  return zones[0]
}

function updateHud(){
  const z=detectZone()
  if(z.id!==currentZone){
    currentZone=z.id
    $('zoneName').textContent=z.name
    $('zoneSub').textContent=z.sub
  }
  const untied=world.vineKnots.filter(k=>!k.untied).length
  let goalText=''
  if(state.stormCleared){
    goalText='☀ 雨后彩虹升起啦 · 小猫露露已获救 · 享受阳光森林'
  }else if(untied===0){
    goalText='用帽绳 (F) 敲响太阳风铃，驱散暴雨唤醒彩虹！'
  }else if(z.id==='storm'){
    goalText='解开风暴藤蔓结 '+(3-untied)+'/3（按 F 帽绳扯开！）'
  }else{
    goalText='攀爬花盆、骑蜗牛快递、乘蒲公英穿越暴雨，去凉亭救出小猫露露！'
  }
  $('goal').textContent=goalText
  $('stars').textContent='✦ '+state.dewdrops.length+'/3'+(state.photo?'　♥ 合影':'')
  const inStorm=!state.stormCleared&&p.z<-10.2&&p.y>=5.2
  const modeStr=ridingSnail?'蜗牛快递中':dandelionOpen?'蒲公英滑翔':climbingVine?'藤蔓攀爬中':state.stormCleared?'雨后彩虹':inStorm?'暴雨风暴':'金色晴空'
  $('modeBadge').textContent=modeStr
  $('glideBtn').classList.toggle('active',dandelionOpen)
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

function teleportTo(x,y,z,msg,openGlide=false){
  ridingSnail=false;climbingVine=null;grapple=null
  dandelionOpen=openGlide
  p.set(x,y,z);vx=vy=vz=0
  camPos.set(clamp(x,-25,25),y+4.2,clamp(z+7.2,-24.5,24.8))
  camLook.set(x,y+1.25,z)
  say(msg,2.8)
  checkInteractions()
  updateHud()
}

function openMap(){
  const stars=(state.stormCleared?1:0)+(state.photo?1:0)+(state.dewdrops.length>=3||state.toys.length>=3?1:0)
  const body=
    '当前星级：'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'\n'+
    '透明晨露：'+state.dewdrops.length+' / 3　｜　隐藏合影：'+(state.photo?'已找到 ♥':'从蒲公英悬崖向东滑翔至鸟屋露台')+'\n'+
    '阳台彩蛋：已体验 '+state.toys.length+' / 4（橘猫拍飞 / 洒水壶彩虹 / 红点蘑菇 / 竹风铃）\n\n'+
    'WASD 移动 · 空格 跳跃/攀爬 · Shift 展开蒲公英滑翔伞\n'+
    'F 或右键 魔法帽绳 · E 互动 / 骑乘蜗牛快递'
  popup('第七章 · 阳台上的微型森林',body,[
    ['继续探险',null,true],
    ['回阳光花圃入口',()=>teleportTo(0,0,20.5,'回到了暖洋洋的阳台花圃')],
    ['去蜗牛快递站',()=>teleportTo(-4.0,0,14.2,'来到了蜗牛快递站！按 E 骑上慢慢送花粉吧~')],
    ['去蒲公英起飞悬崖',()=>teleportTo(18.2,10.0,4.5,'登上了蒲公英悬崖！按 Shift 撑开蒲公英顺风滑翔~',true)],
    ['去暴雨荷叶露台',()=>teleportTo(16.5,6.4,-13.5,'进入突如其来的暴雨区！快躲在巨大荷叶伞下~')],
    ['去太阳风铃凉亭',()=>teleportTo(-4.5,7.6,-13.8,'抵达太阳风铃凉亭，解开风暴藤蔓结吧！')],
    ['重玩本章',()=>popup('重新开始第七章？','会清除本章的晨露、快递与合影进度。',[['取消'],['重新开始',resetChapter,true]])]
  ])
}
$('help').onclick=openMap

sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{sound.setMuted(!sound.muted);setMuted(sound.muted);$('mute').textContent=sound.muted?'🔇':'🔊'}

// ===== Start / Resume =====
const hasProgress=state.snailDelivered||state.photo||state.dewdrops.length>0||state.knots.length>0||state.stormCleared
if(hasProgress)$('start').textContent='继续阳台森林冒险'

$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  if(hasProgress){enterPlay();return}
  phase='intro';introTime=0
  sound.chime(2)
  say('推开阳台的玻璃门，金色阳光和绿叶清香扑面而来——原来外面的世界这么大！',3.6)
}

function enterPlay(){
  phase='play';$('intro').hidden=true;$('hud').hidden=false
  yaw=0;pitch=.28
  camPos.set(p.x,p.y+3.8,min(25.0,p.z+7.0))
  camLook.set(p.x,p.y+1.25,p.z)
  updateHud()
  if(!state.stormCleared)say('按 Shift 撑开蒲公英滑翔伞，靠近藤蔓攀爬，或按 E 骑上蜗牛快递！',4.2)
}

function toggleDandelion(force){
  if(phase!=='play'||grapple||ridingSnail)return
  const next=force===undefined?!dandelionOpen:!!force
  if(next!==dandelionOpen){
    dandelionOpen=next
    sound.jump(dandelionOpen)
    if(dandelionOpen)say('呼——撑开了毛茸茸的蒲公英降落伞！顺着金色风道滑翔吧~',2.4)
    updateHud()
  }
}

function untieKnot(idx){
  const k=world.vineKnots[idx]
  if(!k||k.untied)return
  k.untied=true
  if(!state.knots.includes(idx)){state.knots.push(idx);persist()}
  sound.chime(3)
  burst(k.pos,28,7.5)
  const left=world.vineKnots.filter(j=>!j.untied).length
  if(left>0)say('刷啦！解开了一道风暴藤蔓结，还剩 '+left+' 道！',2.8)
  else{sound.chime(5);say('所有风暴藤蔓结都解开了！快用帽绳 (F) 敲响太阳风铃召唤彩虹！',4.2)}
  updateHud()
}

// ===== Magic Hoodie Strings =====
function findBestHook(){
  if(phase!=='play'||grapple||ridingSnail)return null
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
  if(phase!=='play'||dialog.open||grapple||ridingSnail)return
  const h=findBestHook()
  if(!h){sound.stringShoot();say('附近没有帽绳挂钩，靠近发光圆环再按 F 试试~',2.0);return}
  sound.stringShoot()
  bear.root.rotation.y=Math.atan2(h.pos.x-p.x,h.pos.z-p.z)
  grapple={hook:h,kind:h.kind,start:time,dur:h.kind==='boss'?1.15:h.kind==='swing'?.64:.6,origin:p.clone()}
}

function updateGrapple(dt){
  if(!grapple)return false
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  const target=grapple.hook.pos
  cords[0].join(p.clone().add(V(-.18,1.05,0)),target)
  cords[1].join(p.clone().add(V(.18,1.05,0)),target)
  if(grapple.kind==='swing'){
    p.lerpVectors(grapple.origin,target.clone().add(V(0,.5,0)),smoothstep(t,0,1))
    p.y+=sin(t*PI)*1.9;vx=vy=vz=0
    if(t>=1){vy=5.5;grapple=null;cords.forEach(c=>c.visible=false);sound.chime(1)}
  }else if(grapple.kind==='knot'){
    const idx=Number(grapple.hook.id.split('-')[1])
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);untieKnot(idx)}
  }else if(grapple.kind==='boss'){
    if(t>=1){grapple=null;cords.forEach(c=>c.visible=false);triggerVictory()}
  }
  return true
}

// ===== Victory & Ending =====
function triggerVictory(){
  state.stormCleared=true
  persist()
  world.setStormCleared()
  burst(V(world.arena.x,world.arena.y+4.2,world.arena.z),48,10)
  sound.sunChime();sound.fanfare()
  phase='ending';endingTime=0;endingShotTaken=false
  dandelionOpen=false;ridingSnail=false
  $('hud').hidden=true;$('reticle').hidden=true
  p.set(world.arena.x-1.6,world.arena.y,world.arena.z+3.6)
  world.miniCat.root.position.set(world.arena.x+1.4,world.arena.y,world.arena.z+3.6)
  bear.root.rotation.y=.35;world.miniCat.root.rotation.y=-.35
  say('叮当——太阳风铃响彻云端！暴雨散去，一道巨大的彩虹跨过了整个阳台！',4.5)
}

function showEndingModal(){
  const stars=1+(state.photo?1:0)+(state.dewdrops.length>=3||state.toys.length>=3?1:0)
  const rating='★'.repeat(stars)+'☆'.repeat(3-stars)
  const summary=
    rating+'\n\n'+
    '雨过天晴，七色彩虹映在每一滴透明露珠里。\n'+
    '小猫露露蹭着萌萌的蓝卫衣，蜗牛快递送来了最甜的花粉饼干。\n'+
    '屋里墙上的钟指向了凌晨五点——天快亮了，储物间里亮起了一盏微弱的灯……\n\n'+
    '⭐ 敲响太阳风铃救出小猫露露　✓\n'+
    (state.photo?'⭐ 隐藏阳台野餐合影（已存入成长相册）　✓\n':'☆ 隐藏阳台野餐合影（从蒲公英悬崖向东滑翔至鸟屋露台）\n')+
    (state.dewdrops.length>=3||state.toys.length>=3
      ?'⭐ 森林探险大师（晨露 '+state.dewdrops.length+'/3 · 彩蛋 '+state.toys.length+'/4）　✓'
      :'☆ 森林探险大师（晨露 '+state.dewdrops.length+'/3 · 彩蛋 '+state.toys.length+'/4）')
  popup('第七章 · 阳台上的微型森林',summary,[
    ['前往第八章 · 凌晨五点的最后冒险',()=>location.href='./dawn.html',true],
    ['继续留在彩虹阳台玩',()=>{phase='play';$('hud').hidden=false;updateHud()}],
    ['回萌萌的家',()=>location.href='./index.html'],
    ['回第六章',()=>location.href='./toybox.html'],
    ['再玩一次',resetChapter]
  ],{img:MEDIA.chapters[6].img,caption:MEDIA.chapters[6].caption})
}

// ===== Context Interactions (E Key) =====
const near2d=(x,z,r)=>hypot(p.x-x,p.z-z)<r

function checkInteractions(){
  actionFn=null;$('use').hidden=true
  if(phase!=='play'||grapple)return

  function offer(label,fn){$('use').hidden=false;$('use').textContent='E　'+label;actionFn=fn}

  if(ridingSnail){
    return offer('跳下蜗牛快递',()=>{
      ridingSnail=false;vy=5.5;ground=false
      sound.snailBell();updateHud()
    })
  }

  // Mount Snail Express!
  const sp=world.snail.position
  if(near2d(sp.x,sp.z,3.4)&&p.y<2.2){
    return offer('骑上蜗牛快递 · 慢慢！',()=>{
      dandelionOpen=false;ridingSnail=true;vx=vy=vz=0
      sound.snailBell()
      say(state.snailDelivered?'蜗牛慢慢：出发兜风啦~':'蜗牛慢慢：抱稳啦！把我骑到北边的绿色莲叶邮筒送花粉包裹吧！',3.6)
      updateHud()
    })
  }

  // Hidden Family Photo on Birdhouse Ledge!
  if(!state.photo&&near2d(23.2,-2.5,3.2)&&p.y>=6.5){
    return offer('收好阳台阳光野餐合影！',()=>{
      state.photo=true;world.photoFrame.visible=false;persist()
      sound.fanfare();burst(V(23.2,8.7,-2.5),28,6.5)
      renderer.render(scene,camera)
      rememberMoment('balcony-photo','阳台微型森林的阳光野餐合影',canvas)
      popup('♥ 阳台阳光野餐合影','阳光晒得暖暖的相框背面写着：\n「蒲公英飞过阳台的栏杆，\n我们第一次看见外面有这么大一片蓝天！」\n\n（已收录进萌萌的家 · 成长相册）',[['收好照片',null,true]])
      updateHud()
    })
  }

  // Easter Egg 1: Poke Sleepy Orange Cat -> Playful Paw-Boop!!
  if(near2d(8.5,20.2,3.6)&&p.y<2.4){
    return offer('摸摸打盹的橘猫大王',triggerCatBoop)
  }

  // Easter Egg 2: Green Watering Can Rainbow Mist
  if(near2d(15.5,17.5,3.4)&&p.y<2.4){
    return offer('按动绿色洒水壶喷出彩虹水雾',()=>{
      world.triggerWaterCan();recordToy('wateringCan')
      sound.mistSpray();burst(V(12.2,2.0,17.5),24,6)
      say('滋滋——洒水壶喷出了凉丝丝的水雾，阳光下出现了一道小小彩虹！',3.2)
    })
  }

  // Easter Egg 3: Bamboo Porch Windchime
  if(near2d(3.2,22.8,3.2)&&p.y<2.4){
    return offer(porchChimePlaying?'停下竹风铃':'拨动阳台竹风铃',()=>{
      porchChimePlaying=!porchChimePlaying;recordToy('porchChime')
      sound.chime(2)
      say(porchChimePlaying?'叮咚叮咚……清脆的竹风铃在微风里唱起歌来~':'竹风铃轻轻安静了下来。',2.6)
    })
  }

  // Boss Sun Chime direct E shortcut
  const bh=world.hooks.find(h=>h.id==='boss-chime')
  if(bh?.active&&p.distanceTo(bh.pos)<8.5){
    return offer('敲响太阳风铃召唤彩虹！',fireHoodieStrings)
  }
}

function triggerCatBoop(){
  if(catCooldown>0)return
  catCooldown=1.8
  recordToy('catBoop')
  world.orangeCat.triggerBoop()
  sound.catBoop()
  const push=V(p.x-8.5,0,p.z-20.2).normalize()
  vx=push.x*14.5;vz=push.z*14.5;vy=7.2;ground=false
  burst(p.clone().add(V(0,1.0,0)),18,6.5)
  say('喵呜——橘猫大王抬起大肉垫，一巴掌把萌萌拨飞出去啦！',3.0)
}

// ===== Input Handling =====
function handlePress(code){
  sound.unlock()
  if(phase==='intro'){enterPlay();return}
  if(phase!=='play'||dialog.open)return
  idleTime=0
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='ShiftLeft'||code==='ShiftRight'){toggleDandelion();return}
  if(code==='Space'){jumpBuffer=.14}
}

onkeydown=e=>{
  if(dialog.open)return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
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
bindDrag(canvas,(dx,dy)=>{if(phase!=='play')return;yaw-=dx*.0075;pitch=clamp(pitch+dy*.005,-.06,1.18)})
bindDrag($('pad'),(_,__,e)=>{
  const rect=$('pad').getBoundingClientRect()
  const cx=e.clientX-rect.left-rect.width/2,cy=e.clientY-rect.top-rect.height/2
  const r=max(40,hypot(cx,cy));stickX=cx/r;stickY=cy/r
  $('pad').firstChild.style.transform=`translate(${38*stickX}px,${38*stickY}px)`
},()=>{stickX=stickY=0;$('pad').firstChild.style.transform=''})

$('jump').onpointerdown=e=>{e.preventDefault();keys.add('Space');handlePress('Space')}
$('jump').onpointerup=()=>keys.delete('Space')
$('jump').onpointercancel=()=>keys.delete('Space')
$('glideBtn').onpointerdown=e=>{e.preventDefault();handlePress('ShiftLeft')}
$('stringBtn').onpointerdown=e=>{e.preventDefault();handlePress('KeyF')}
$('use').onpointerdown=e=>{e.preventDefault();handlePress('KeyE')}

// ===== Physics & Movement =====
function stepPhysics(dt,worldInfo){
  if(catCooldown>0)catCooldown=max(0,catCooldown-dt)
  if(dizzy>0)dizzy=max(0,dizzy-dt)

  if(updateGrapple(dt))return

  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')
  const inputLen=hypot(inX,inZ)
  const moving=inputLen>.12

  // ===== MODE 1: RIDING SNAIL EXPRESS! =====
  if(ridingSnail){
    idleTime=0
    const snailSpd=6.8
    let tx=0,tz=0
    if(moving){
      const ang=yaw+Math.atan2(inX,inZ)
      bear.root.rotation.y=ang
      tx=sin(ang)*snailSpd*min(1,inputLen)
      tz=cos(ang)*snailSpd*min(1,inputLen)
    }
    vx=damp(vx,tx,6.5,dt);vz=damp(vz,tz,6.5,dt)
    const sx=clamp(world.snail.position.x+vx*dt,-11.0,8.5)
    const sz=clamp(world.snail.position.z+vz*dt,-4.5,16.8)
    world.snail.position.set(sx,0,sz)
    world.snail.rotation.y=bear.root.rotation.y
    p.set(sx,2.15,sz)
    shade.position.set(sx,.04,sz)
    dandelionProp.visible=false
    bear.animate(time,dt,false,false,false,'sit')

    // Deliver Pollen Parcel to Lily-Pad Postbox (-5.5, 0, -2.5)!
    if(!state.snailDelivered&&hypot(sx-(-5.5),sz-(-2.5))<3.6){
      state.snailDelivered=true
      world.setSnailDelivered()
      persist()
      sound.fanfare()
      burst(V(-5.5,2.4,-2.5),32,7.5)
      say('叮咚！蜗牛快递送达啦！巨大莲叶桥盛开，可以直接通往太阳风铃凉亭！',4.4)
      updateHud()
    }
    updateCollectibles(dt)
    checkInteractions()
    return
  }

  // ===== MODE 2: ON-FOOT + IVY VINE CLIMBING + DANDELION WIND GLIDE =====
  if(moving||!ground)idleTime=0
  else idleTime+=dt

  // Check if near a climbable Ivy Vine!
  climbingVine=null
  for(const v of world.vines){
    if(hypot(p.x-v.x,p.z-v.z)<1.25&&p.y>=v.minY-.2&&p.y<=v.maxY+.4&&(keys.has('KeyW')||keys.has('ArrowUp')||keys.has('Space')||stickY<-.35)){
      climbingVine=v
      break
    }
  }

  const baseSpeed=dandelionOpen&&!ground?6.8:5.9
  let targetVx=0,targetVz=0
  if(moving){
    const ang=yaw+Math.atan2(inX,inZ)
    bear.root.rotation.y=ang
    targetVx=sin(ang)*baseSpeed*min(1,inputLen)
    targetVz=cos(ang)*baseSpeed*min(1,inputLen)
  }

  if(climbingVine){
    vx=damp(vx,targetVx*.5,10,dt)
    vz=damp(vz,targetVz*.5,10,dt)
    vy=5.4
    ground=false
  }else{
    vx=damp(vx,targetVx,ground?13.5:5.2,dt)
    vz=damp(vz,targetVz,ground?13.5:5.2,dt)

    // Swirling Golden Wind Streams carry Dandelion Parachute!
    let inWind=false
    if(dandelionOpen){
      for(const ws of world.windStreams){
        if(p.distanceTo(V(ws.x,ws.y,ws.z))<ws.r){
          inWind=true
          vx=damp(vx,ws.vx,3.5,dt)
          vy=damp(vy,ws.vy,4.5,dt)
          vz=damp(vz,ws.vz,3.5,dt)
          ground=false
        }
      }
    }

    // Storm Gale Push on Sun Gazebo (unless sheltered or holding F)
    if(worldInfo.gustStrength>0&&p.x<2.0&&p.z<-11.5&&p.y>=6.5){
      vx-=worldInfo.gustStrength*dt
    }

    jumpBuffer=max(0,jumpBuffer-dt)
    coyote=ground?.14:max(0,coyote-dt)
    if(jumpBuffer>0&&coyote>0){
      vy=11.0;ground=false;coyote=0;jumpBuffer=0
      sound.jump(dandelionOpen)
    }

    if(!inWind){
      const grav=dandelionOpen&&vy<0?6.5:24.0
      vy-=grav*dt
      vy=max(vy,dandelionOpen?-2.2:-26)
    }
  }

  const radius=.45,height=1.84
  const hitsBox=b=>
    p.x+radius>b.min.x&&p.x-radius<b.max.x&&
    p.z+radius>b.min.z&&p.z-radius<b.max.z&&
    p.y<b.max.y-.06&&p.y+height>b.min.y+.04

  const oldX=p.x
  p.x=clamp(p.x+vx*dt,-25.8,25.8)
  if(world.solids.some(hitsBox)){p.x=oldX;vx=0}

  const oldZ=p.z
  p.z=clamp(p.z+vz*dt,-24.8,24.8)
  if(world.solids.some(hitsBox)){p.z=oldZ;vz=0}

  let floorY=0
  let hitMushroom=null
  for(const b of world.solids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.35)floorY=max(floorY,b.max.y)
    }
  }
  for(const sp of world.swayPlanks){
    if(abs(p.x-sp.x)<sp.w/2+radius*.5&&abs(p.z-sp.z)<sp.d/2+radius*.5&&p.y>=sp.y-.65){
      floorY=max(floorY,sp.y)
    }
  }
  for(const m of world.mushrooms){
    if(hypot(p.x-m.x,p.z-m.z)<m.r+radius*.4&&p.y>=m.topY-.55){
      if(m.topY>floorY){floorY=m.topY;hitMushroom=m}
    }
  }

  p.y+=vy*dt
  if(p.y<=floorY&&!climbingVine){
    const impact=-vy
    p.y=floorY;vy=0;ground=true
    if(hitMushroom&&(impact>2.0||keys.has('Space')||jumpBuffer>0)){
      vy=hitMushroom.boost;ground=false;jumpBuffer=0
      hitMushroom.squashV=-5.6
      recordToy('mushroom')
      sound.mushroom()
      burst(V(hitMushroom.x,hitMushroom.topY+.2,hitMushroom.z),14,5)
    }
  }else if(!climbingVine)ground=false

  // Auto-boop if player bumps directly into sleepy Orange Cat!
  if(near2d(8.5,20.2,2.2)&&p.y<1.8&&catCooldown<=0)triggerCatBoop()

  // Rainstorm Giant Raindrop dodge check (sheltered under Giant Lotus Leaves!)
  if(!state.stormCleared&&p.z<-10.2&&p.x>4.5&&p.y>=5.5&&dizzy<=0){
    const sheltered=world.leafShelters.some(ls=>hypot(p.x-ls.x,p.z-ls.z)<ls.r)
    if(!sheltered){
      for(const rd of world.raindrops){
        if(hypot(p.x-rd.x,p.z-rd.z)<1.1&&abs(p.y+1.0-rd.y)<1.1){
          dizzy=.7
          vx=(p.x>=rd.x?1:-1)*6.5;vz=5.5;vy=4.8;ground=false
          sound.rainSplash()
          burst(p.clone().add(V(0,1.0,0)),16,5.5)
          say('哗啦！被巨型雨滴淋了一身，快躲进荷叶伞下吧！',2.2)
        }
      }
    }
  }

  // Dandelion Parachute prop transform
  dandelionProp.visible=dandelionOpen
  if(dandelionOpen){
    dandelionProp.position.set(p.x,p.y+1.45,p.z)
    dandelionProp.rotation.set(clamp(vz*.03,-.2,.2),time*.6,clamp(-vx*.03,-.2,.2))
  }

  shade.position.set(p.x,floorY+.035,p.z)
  shade.scale.setScalar(clamp(1-max(0,p.y-floorY)*.07,.35,1))

  const horizSpeed=hypot(vx,vz)
  let action=''
  if(climbingVine)action='climb'
  else if(dandelionOpen&&!ground)action='swim'
  else if(porchChimePlaying&&near2d(3.2,22.8,4.0)&&horizSpeed<.3)action='wave'
  else if(idleTime>7.5)action='sit'
  bear.animate(time,dt,horizSpeed>.25,!ground&&!climbingVine,dizzy>0,action,{speed:horizSpeed,idle:idleTime})
  updateCollectibles(dt)
  checkInteractions()
}

function updateCollectibles(dt){
  for(const dd of world.dewdrops){
    if(!dd.collected&&p.distanceTo(V(dd.x,dd.y,dd.z))<2.0){
      dd.collected=true
      if(!state.dewdrops.includes(dd.id)){state.dewdrops.push(dd.id);persist()}
      burst(V(dd.x,dd.y,dd.z),22,6.5)
      sound.chime(state.dewdrops.length)
      say('收集到「'+dd.label+'」！('+state.dewdrops.length+'/3)',3.0)
      updateHud()
    }
  }
}

// ===== Dynamic Camera =====
const camPos=V(0,9,25)
const camLook=V(0,3,10)

function updateCamera(dt){
  if(phase==='title'||phase==='intro'){
    const t=phase==='title'?0:(introTime+=dt)
    const a=smoothstep(t,0,4.2),b=smoothstep(t,4.2,7.6)
    const from=V(11.5,11.5,24).lerp(V(-3,6.8,22),a)
    const look=V(-2,6.5,-8).lerp(V(0,1.6,18.0),a)
    camera.position.copy(from.lerp(V(0,3.8,25.2),b))
    camera.lookAt(look)
    if(t>1.4&&t-dt<=1.4){say('绿油油的巨大花盆、闪亮晨露和蓝色远山……原来家外面的世界这么大！',3.2);sound.chime(3)}
    if(t>4.8&&t-dt<=4.8)say('「喵呜——北边突然下起大暴雨，太阳风铃被藤蔓缠住啦！」',3.0)
    if(t>=7.6)enterPlay()
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    const ang=endingTime*.38
    const center=V(world.arena.x,world.arena.y+2.2,world.arena.z+1.5)
    camera.position.lerp(V(center.x+sin(ang)*10.5,center.y+3.2,center.z+cos(ang)*10.5),1-Math.exp(-3.4*dt))
    camera.lookAt(center)
    bear.animate(time,dt,false,sin(time*8)>.4,false,'wave')
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(scene,camera)
      rememberMoment('balcony-reunion','阳台微型森林的雨后彩虹',canvas)
    }
    if(endingTime>4.4&&!dialog.open)showEndingModal()
    return
  }

  const gliding=dandelionOpen&&!ground
  const inStorm=currentZone==='storm'
  const targetFov=gliding?64:inStorm?61:56
  if(abs(camera.fov-targetFov)>.05){camera.fov=damp(camera.fov,targetFov,4,dt);camera.updateProjectionMatrix()}

  const targetDist=gliding?8.8:inStorm?9.4:ridingSnail?8.4:(camera.aspect<1?8.0:7.0)
  camDist=damp(camDist,targetDist,5,dt)

  const focus=p.clone().add(V(0,1.3,0))
  const dir=V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
  const desiredPos=focus.clone().addScaledVector(dir,camDist)
  desiredPos.x=clamp(desiredPos.x,-25.8,25.8)
  desiredPos.z=clamp(desiredPos.z,-24.8,24.8)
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
    const worldInfo=world.updateWorld(time,dt,p,porchChimePlaying)
    sound.tickPorchChime(dt,porchChimePlaying&&near2d(3.2,22.8,12))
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
