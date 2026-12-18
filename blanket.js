import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {travelActor} from './travel-actors.js'
import {buildBlanketWorld} from './blanket-world.js'
import {createBlanketSound} from './blanket-sound.js'
import {rememberMoment} from './memories.js'
import {getMuted,setMuted} from './world-save.js'
import './mobile-chapter.js'
import plushUrl from './plush.jpg'
import {upgradeScene,enhanceChapterIntro,createStoryCard,MEDIA} from './cinema.js'

const $=id=>document.getElementById(id)
const dialog=document.querySelector('dialog')
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,hypot,abs,max,min}=Math
const {clamp,lerp,damp,smoothstep}=T.MathUtils

// ===== Renderer & Scene =====
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(54,1,.08,130)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
upgradeScene(renderer,scene,{exposure:1.06,envIntensity:.34})
enhanceChapterIntro(1)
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

const world=buildBlanketWorld(scene)
const sound=createBlanketSound()

// ===== Characters =====
// 0: 萌萌 (Main player), 1: 熊哥哥 (Helper), 3: 宝宝熊 (Trapped in Nightmare Bubble)
const bear=travelActor(scene,0)
const brother=travelActor(scene,1)
const baby=travelActor(scene,3)

const p=bear.root.position
p.set(0,0,15.6)
bear.root.rotation.y=PI
brother.root.position.set(-3.6,0,13.6)
brother.root.rotation.y=.55
baby.root.position.set(world.arena.x,world.arena.y+1.25,world.arena.z)

// Plush Ball Mesh (shown when Mengmeng curls into a ball!)
const plushMap=new T.TextureLoader().load(plushUrl)
plushMap.colorSpace=T.SRGBColorSpace
plushMap.wrapS=plushMap.wrapT=T.RepeatWrapping
plushMap.repeat.set(3,2)
const ballFur=new T.MeshStandardMaterial({color:0xb88360,map:plushMap,bumpMap:plushMap,bumpScale:.03})
const ballNode=group(scene)
const ballMesh=ball(ballNode,ballFur,0,0,0,.58,.56,.58)
// Blue hoodie band wrapped around the plush ball + cute little bear ears peeking out
const hoodieBand=new T.Mesh(
  new T.TorusGeometry(.53,.13,10,24),
  new T.MeshStandardMaterial({color:0x138ee5})
)
hoodieBand.rotation.x=PI/2
ballNode.add(hoodieBand)
for(const s of [-1,1]){
  ball(ballNode,ballFur,s*.36,.44,0,.17,.17,.11)
  ball(ballNode,0x694131,s*.37,.45,.04,.1,.1,.06)
}
// Little white cord knots on ball
for(const s of [-1,1])ball(ballNode,0xffffff,s*.16,.06,.56,.06)
ballNode.visible=false

// Ground shadow disc
const shade=disc(scene,new T.MeshBasicMaterial({color:0x1b102c,transparent:true,opacity:.28}),0,0,0,.55,.012)
shade.castShadow=false

// ===== Dual Magic Hoodie Strings (魔法帽绳) =====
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

// ===== Confetti / Bubble Pop Burst Particles =====
const particles=Array.from({length:44},(_,i)=>{
  const m=box(scene,[0xffe478,0xff94c2,0x8aefff,0xd39bff,0xffffff][i%5],0,0,0,.13,.13,.13,.03)
  m.castShadow=false
  m.visible=false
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
    pt.age=0
    pt.life=.65+Math.random()*.55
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

// ===== Save State =====
const saveKey='mengmeng.blanket.v1'
let state={
  curtain:false,
  photo:false,
  starfires:[],
  anchors:[],
  rescued:false,
  toys:[]
}
try{
  const raw=JSON.parse(localStorage.getItem(saveKey))
  if(raw&&typeof raw==='object')Object.assign(state,raw)
}catch{}

function persist(){
  try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}
}

// Apply saved world state
if(state.curtain)world.openCurtain()
if(state.photo)world.photoFrame.visible=false
state.starfires.forEach(i=>{if(world.starfires[i])world.starfires[i].collected=true})
state.anchors.forEach(i=>{
  if(world.anchors[i]){
    world.anchors[i].popped=true
    const h=world.hooks.find(k=>k.id==='anchor-'+i)
    if(h)h.active=false
  }
})
if(state.anchors.length>=3&&!state.rescued){
  const bh=world.hooks.find(k=>k.id==='boss-bubble')
  if(bh)bh.active=true
}
if(state.rescued){
  world.setNightMode(2)
  baby.root.position.set(-1.5,0,14.8)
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
let yaw=0,pitch=.3,camDist=6.8
let vx=0,vy=0,vz=0
let ground=true,coyote=0,jumpBuffer=0
let ballMode=false
let wearingSlipper=false
let musicPlaying=false
let onScale=false
let idleTime=0
let dizzy=0
let gliding=false
let activeHook=null       // currently targeted hook for HUD reticle
let grapple=null          // active grapple action {hook,start,dur,origin,kind}
let tossArc=null          // bear brother toss arc {t,dur,from,to}
let currentZone=''
let noticeUntil=0
let actionFn=null
let stickX=0,stickY=0
let endingShotTaken=false
const keys=new Set()

const zones=[
  {id:'bedside',name:'暖灯床边',sub:'自由探索 · 试试缩成毛绒球或找熊哥哥'},
  {id:'pillows',name:'06 · 枕头山脉',sub:'踩枕头高跳 · 缩球弹性更高'},
  {id:'tunnel',name:'07 · 被窝隧道',sub:'缩成毛绒球钻过低矮被浪 · 留意暗格'},
  {id:'bed',name:'08 · 巨人的翻身',sub:'床铺会周期倾斜 · 抓星锚或躲抱枕后'},
  {id:'sky',name:'09 · 漂浮的梦',sub:'低重力区 · 长按空格滑翔 · F 帽绳摆荡'},
  {id:'arena',name:'10 · 噩梦泡泡',sub:'打破 3 枚噩梦锚点，拉破大泡泡救出宝宝熊！'}
]

function say(msg,dur=3.2){
  $('line').textContent=msg
  $('line').hidden=false
  noticeUntil=time+dur
}

function detectZone(){
  if(p.y>=13.0&&hypot(p.x-world.arena.x,p.z-world.arena.z)<10.5)return zones[5]
  if(p.y>=8.8)return zones[4]
  if(p.x>4.8&&p.z>-13.5&&p.z<5.2&&p.y>=2.5)return zones[3]
  if(p.x>-12.0&&p.x<5.6&&p.z<-9.5)return zones[2]
  if(p.x<-7.5&&p.z>-10.0)return zones[1]
  return zones[0]
}

function updateHud(){
  const z=detectZone()
  if(z.id!==currentZone){
    currentZone=z.id
    $('zoneName').textContent=z.name
    $('zoneSub').textContent=z.sub
  }
  const anchorsPopped=world.anchors.filter(a=>a.popped).length
  let goalText=''
  if(state.rescued){
    goalText='♥ 宝宝熊已获救 · 自由游玩中'
  }else if(anchorsPopped>=3){
    goalText='拉破中央巨型噩梦泡泡救出宝宝熊！'
  }else if(z.id==='arena'){
    goalText='打破噩梦锚点 '+anchorsPopped+'/3（用 F 帽绳或缩球撞破）'
  }else{
    goalText='寻找并救出被泡泡困住的宝宝熊'
  }
  $('goal').textContent=goalText
  $('stars').textContent='★ '+state.starfires.length+'/3'+(state.photo?'　♥ 合影':'')
  $('ballBtn').classList.toggle('active',ballMode)
  $('ballBadge').textContent=ballMode?'毛绒球':'小熊'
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
  p.set(x,y,z)
  vx=vy=vz=0
  grapple=null
  tossArc=null
  wearingSlipper=false
  say(msg,2.6)
}

function openMap(){
  const stars=(state.rescued?1:0)+(state.photo?1:0)+(state.starfires.length>=3||state.toys.length>=3?1:0)
  const body=
    '当前星级：'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'\n'+
    '梦境星火：'+state.starfires.length+' / 3　｜　隐藏合影：'+(state.photo?'已找到 ♥':'藏在被窝隧道暗格里')+'\n'+
    '卧室小玩具彩蛋：已体验 '+state.toys.length+' / 4（音乐盒 / 体重秤 / 巨型拖鞋 / 星星夜灯）\n\n'+
    'WASD 移动 · 空格跳跃 / 空中滑翔\n'+
    'Shift 缩成毛绒球（更高弹跳 / 钻矮缝 / 找熊哥哥抛球）\n'+
    'F 或右键 发射魔法帽绳 · E 互动'
  const btns=[
    ['继续冒险',null,true],
    ['回床边地毯',()=>teleportTo(0,0,15.6,'回到了温暖的床边地毯')],
    ['去枕头山顶',()=>teleportTo(-10.2,10.3,-4.4,'跳到了枕头山顶！')],
    ['去巨人床铺',()=>teleportTo(11.5,4.5,-8.5,'来到了大床中央，小心翻身！')],
    ['去噩梦云床',()=>teleportTo(0,15.2,.3,'飞到了高空月亮云床！')],
    ['重玩本章',()=>popup('重新开始第二章？','会清除本章的探索进度与星火记录。',[['取消'],['重新开始',resetChapter,true]])]
  ]
  popup('第二章 · 被子下面的王国',body,btns)
}
$('help').onclick=openMap

sound.setMuted(getMuted());$('mute').textContent=sound.muted?'🔇':'🔊'
$('mute').onclick=()=>{
  sound.setMuted(!sound.muted)
  setMuted(sound.muted)
  $('mute').textContent=sound.muted?'🔇':'🔊'
}

// ===== Start / Resume =====
if(state.curtain||state.starfires.length||state.photo||state.rescued){
  $('start').textContent='继续梦境冒险'
}
$('start').onclick=()=>{
  sound.unlock()
  $('intro').hidden=true
  if(state.curtain||state.starfires.length||state.photo||state.rescued){
    enterPlay()
    return
  }
  phase='intro'
  introTime=0
  sound.chime(0)
  say('深夜卧室里，柔软的被子轻轻鼓了起来……',3.0)
}

function enterPlay(){
  phase='play'
  $('intro').hidden=true
  $('hud').hidden=false
  yaw=0
  pitch=.28
  camPos.set(p.x,p.y+3.3,min(21.0,p.z+6.4))
  camLook.set(p.x,p.y+1.25,p.z)
  updateHud()
  if(!state.rescued)say('按 Shift 可以缩成毛绒球，按 F 随时使用魔法帽绳！',3.8)
}

// ===== Plush Ball Toggle =====
function canStandUp(){
  // Check low ceiling inside Blanket Tunnel
  for(const g of world.tunnelGates){
    if(abs(p.x-g.x)<g.w/2+.48&&abs(p.z-g.z)<g.d/2+.48&&p.y>=2.5&&p.y<4.5){
      return false
    }
  }
  return true
}

function toggleBall(force){
  if(phase!=='play'||grapple||tossArc)return
  if(wearingSlipper){
    wearingSlipper=false
    say('从巨型拖鞋里钻出来啦！',1.8)
  }
  const next=force===undefined?!ballMode:!!force
  if(!next&&!canStandUp()){
    say('头顶的被子太矮啦，先滚出去再站起来吧~',2.0)
    return
  }
  if(next!==ballMode){
    ballMode=next
    sound.ball(ballMode)
    if(ballMode){
      ballNode.scale.set(1.25,.72,1.25)
    }else{
      vy=max(vy,4.5)
    }
    updateHud()
  }
}

// ===== Magic Hoodie Strings Targeting & Execution =====
function findBestHook(){
  if(phase!=='play'||grapple||tossArc)return null
  const forward=V(-sin(yaw),0,-cos(yaw))
  let best=null,bestScore=Infinity
  for(const h of world.hooks){
    if(!h.active)continue
    const dist=p.distanceTo(h.pos)
    if(dist>h.radius||dist<1.2)continue
    const dir=h.pos.clone().sub(p).normalize()
    const align=forward.dot(V(dir.x,0,dir.z).normalize())
    // Prefer hooks in front of camera, but still allow close all-around locks
    const score=dist-(align>0?align*3.2:-2.2)
    if(score<bestScore){
      bestScore=score
      best=h
    }
  }
  return best
}

function popAnchor(anchorIndex){
  const a=world.anchors[anchorIndex]
  if(!a||a.popped)return
  a.popped=true
  if(!state.anchors.includes(anchorIndex)){
    state.anchors.push(anchorIndex)
    persist()
  }
  const h=world.hooks.find(k=>k.id==='anchor-'+anchorIndex)
  if(h)h.active=false
  burst(a.pos,24,7.5)
  sound.pop(false)
  const left=world.anchors.filter(k=>!k.popped).length
  if(left>0){
    say('啵！打破了一枚噩梦锚点，还剩 '+left+' 枚！',2.8)
  }else{
    const bh=world.hooks.find(k=>k.id==='boss-bubble')
    if(bh)bh.active=true
    say('所有噩梦锁链都断了！用帽绳（F）拉破中央的大泡泡！',4.2)
    sound.chime(3)
  }
  updateHud()
}

function fireHoodieStrings(){
  if(phase!=='play'||dialog.open||grapple||tossArc)return
  const h=findBestHook()
  if(!h){
    sound.stringShoot()
    say('附近没有帽绳挂钩，靠近发光圆环再按 F 试试~',2.0)
    return
  }
  wearingSlipper=false
  sound.stringShoot()
  bear.root.rotation.y=Math.atan2(h.pos.x-p.x,h.pos.z-p.z)
  grapple={
    hook:h,
    kind:h.kind,
    start:time,
    dur:h.kind==='boss'?1.15:h.kind==='pull'?.95:h.kind==='anchor'?.55:.62,
    origin:p.clone()
  }
}

function updateGrapple(dt){
  if(!grapple)return false
  const t=clamp((time-grapple.start)/grapple.dur,0,1)
  const target=grapple.hook.pos
  const chestL=p.clone().add(V(-.18,ballMode?.55:1.05,0))
  const chestR=p.clone().add(V(.18,ballMode?.55:1.05,0))
  cords[0].join(chestL,target)
  cords[1].join(chestR,target)

  if(grapple.kind==='swing'){
    // Exhilarating arc pull up & slightly above the hook!
    const dest=target.clone().add(V(0,.55,0))
    p.lerpVectors(grapple.origin,dest,smoothstep(t,0,1))
    p.y+=sin(t*PI)*1.7
    vx=vy=vz=0
    if(t>=1){
      vy=5.8
      grapple=null
      cords.forEach(c=>c.visible=false)
      sound.chime(1)
    }
  }else if(grapple.kind==='pull'){
    bear.pivot.rotation.x=-.35*sin(t*PI)
    if(t>=1){
      world.openCurtain()
      state.curtain=true
      persist()
      sound.stringPull()
      burst(target,16,5)
      say('呼啦！白帽绳拉开了温暖的被角，被窝隧道打开啦！',3.6)
      grapple=null
      cords.forEach(c=>c.visible=false)
    }
  }else if(grapple.kind==='anchor'){
    bear.pivot.rotation.x=-.3*sin(t*PI)
    const idx=Number(grapple.hook.id.split('-')[1])
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      popAnchor(idx)
    }
  }else if(grapple.kind==='boss'){
    bear.pivot.rotation.x=-.42*sin(t*PI)
    world.bossBubble.scale.setScalar(1+.28*sin(t*PI*4))
    if(t>=1){
      grapple=null
      cords.forEach(c=>c.visible=false)
      triggerVictory()
    }
  }
  return true
}

// ===== Victory & Ending Sequence =====
function triggerVictory(){
  state.rescued=true
  persist()
  const bh=world.hooks.find(k=>k.id==='boss-bubble')
  if(bh)bh.active=false
  burst(world.bossBubble.position,42,9.5)
  sound.pop(true)
  sound.fanfare()
  world.setNightMode(2) // Warm pastel dawn!
  phase='ending'
  endingTime=0
  endingShotTaken=false
  ballMode=false
  wearingSlipper=false
  $('hud').hidden=true
  $('reticle').hidden=true
  // Position Mengmeng, Baby Bear, and Bear Brother together on the glowing Moon Cloud Deck!
  p.set(world.arena.x-1.2,world.arena.y+.1,world.arena.z+5.5)
  baby.root.position.set(world.arena.x+1.1,world.arena.y+.1,world.arena.z+5.5)
  brother.root.position.set(world.arena.x,world.arena.y+.1,world.arena.z+4.1)
  bear.root.rotation.y=.5
  baby.root.rotation.y=-.5
  brother.root.rotation.y=0
  say('宝宝熊：萌萌！你真的从被子下面飞上来救我啦！',4.2)
}

function showEndingModal(){
  const stars=1+(state.photo?1:0)+(state.starfires.length>=3||state.toys.length>=3?1:0)
  const rating='★'.repeat(stars)+'☆'.repeat(3-stars)
  const summary=
    rating+'\n\n'+
    '天边泛起了淡粉色的晨光，噩梦泡泡化作了满屋星屑。\n'+
    '宝宝熊紧紧抱住萌萌，熊哥哥端来最软的云朵枕头。\n'+
    '被子下面的王国，安静地藏好了今晚的秘密。\n\n'+
    '⭐ 救出宝宝熊　✓\n'+
    (state.photo?'⭐ 隐藏全家福（已存入成长相册）　✓\n':'☆ 隐藏全家福（藏在被窝隧道暗格里）\n')+
    (state.starfires.length>=3||state.toys.length>=3
      ?'⭐ 梦境探索大师（星火 '+state.starfires.length+'/3 · 彩蛋 '+state.toys.length+'/4）　✓'
      :'☆ 梦境探索大师（星火 '+state.starfires.length+'/3 · 彩蛋 '+state.toys.length+'/4）')
  popup('第二章 · 被子下面的王国',summary,[
    ['前往第三章 · 冰箱里的秘密大陆',()=>location.href='./fridge.html',true],
    ['继续留在卧室玩',()=>{
      phase='play'
      $('hud').hidden=false
      updateHud()
    }],
    ['回萌萌的家',()=>location.href='./index.html'],
    ['重玩第一章',()=>location.href='./adventure.html'],
    ['再玩一次',resetChapter]
  ],{img:MEDIA.chapters[1].img,caption:MEDIA.chapters[1].caption})
}

// ===== Context Interactions (E Key) =====
const near2d=(x,z,r)=>hypot(p.x-x,p.z-z)<r

function checkInteractions(){
  actionFn=null
  $('use').hidden=true
  if(phase!=='play'||grapple||tossArc)return

  function offer(label,fn){
    $('use').hidden=false
    $('use').textContent='E　'+label
    actionFn=fn
  }

  // 1) Hidden Family Photo in Blanket Tunnel secret alcove
  if(!state.photo&&near2d(-3.2,-18.2,2.4)&&p.y>=2.0){
    return offer('收好隐藏全家福',()=>{
      state.photo=true
      world.photoFrame.visible=false
      persist()
      sound.fanfare()
      burst(V(-3.2,3.6,-18.2),24,6)
      renderer.render(scene,camera)
      rememberMoment('blanket-photo','被窝里的枕头大战合影',canvas)
      popup('♥ 遗落的枕头大战合影','照片背面写着：\n「那天晚上棉花飞得满屋都是，\n宝宝熊笑得滚进了被窝里。」\n\n（已收录进萌萌的家 · 成长相册）',[['收好照片',null,true]])
      updateHud()
    })
  }

  // 2) Bear Brother Toss (extra fun when in Plush Ball mode!)
  if(near2d(brother.root.position.x,brother.root.position.z,3.0)&&p.y<1.5){
    if(ballMode){
      return offer('请熊哥哥把我抛上枕头山！',()=>{
        sound.bounce(1.5)
        tossArc={t:0,dur:1.05,from:p.clone(),to:V(-10.5,3.2,8.0)}
        say('熊哥哥：嘿咻——毛绒球发射！',2.4)
      })
    }
    return offer('和熊哥哥说话',()=>{
      say('熊哥哥：宝宝熊梦游钻进被子王国了！你按 Shift 缩成毛绒球，我就能把你抛上枕头山哦！',4.2)
      sound.chime(1)
    })
  }

  // 3) Bedside Music Box (Easter Egg)
  if(near2d(3.8,15.2,2.5)&&p.y<1.8){
    return offer(musicPlaying?'停下音乐盒':'拧动床头音乐盒',()=>{
      musicPlaying=!musicPlaying
      recordToy('music')
      sound.chime(2)
      say(musicPlaying?'叮咚叮咚……萌萌跟着八音盒轻轻摇摆起来~':'八音盒安静下来了。',2.6)
    })
  }

  // 4) Bedside Star Nightlight (Easter Egg)
  if(near2d(6.5,16.5,3.0)&&p.y<2.5){
    return offer('切换星星夜灯色彩',()=>{
      recordToy('lamp')
      const next=world.nightMode===0?1:0
      world.setNightMode(next)
      sound.chime(next?3:0)
      say(next?'星星夜灯切成了极光海蓝色！':'星星夜灯回到了暖暖的蜂蜜黄。',2.4)
    })
  }

  // 5) Giant Plush Slipper (Easter Egg)
  const sp=world.slipper.position
  if(!wearingSlipper&&near2d(sp.x,sp.z,2.3)&&p.y<1.2){
    return offer('钻进巨型兔耳拖鞋',()=>{
      if(ballMode)toggleBall(false)
      wearingSlipper=true
      recordToy('slipper')
      p.set(sp.x,0,sp.z)
      sound.bounce(.6)
      say('哇，好大一只毛绒拖鞋！一步一步摇摇晃晃地走~（按空格跳出）',3.6)
    })
  }

  // 6) Quilt Curtain pull shortcut with E if very close
  if(!state.curtain&&near2d(-11.4,-13.4,3.2)&&p.y>=2.0){
    return offer('用帽绳拉开被角',fireHoodieStrings)
  }

  // 7) Boss Bubble pull shortcut with E if close and unlocked
  const bh=world.hooks.find(h=>h.id==='boss-bubble')
  if(bh?.active&&p.distanceTo(bh.pos)<6.8){
    return offer('拉破巨型噩梦泡泡！',fireHoodieStrings)
  }
}

// ===== Input Handling =====
function handlePress(code){
  sound.unlock()
  if(phase==='intro'){introTime=99;return}
  if(phase!=='play'||dialog.open)return
  idleTime=0
  if(code==='KeyE'){actionFn?.();return}
  if(code==='KeyF'){fireHoodieStrings();return}
  if(code==='ShiftLeft'||code==='ShiftRight'){toggleBall();return}
  if(code==='Space'){
    if(wearingSlipper){
      wearingSlipper=false
      vy=9.5
      ground=false
      sound.jump(false)
      say('从拖鞋里蹦出来啦！',1.5)
      return
    }
    jumpBuffer=.14
  }
}

onkeydown=e=>{
  if(dialog.open)return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  keys.add(e.code)
  if(!e.repeat)handlePress(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();stickX=stickY=0}

// Right-click on canvas fires Magic Hoodie Strings!
canvas.oncontextmenu=e=>{
  e.preventDefault()
  fireHoodieStrings()
}

// Pointer drag for camera & virtual joystick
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
  if(phase!=='play')return
  yaw-=dx*.0075
  pitch=clamp(pitch+dy*.005,-.08,1.18)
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
$('ballBtn').onpointerdown=e=>{e.preventDefault();handlePress('ShiftLeft')}
$('stringBtn').onpointerdown=e=>{e.preventDefault();handlePress('KeyF')}
$('use').onpointerdown=e=>{e.preventDefault();handlePress('KeyE')}

// ===== Physics & Movement =====
function stepPhysics(dt,bedInfo){
  // Bear Brother toss arc overrides regular physics temporarily
  if(tossArc){
    tossArc.t+=dt/tossArc.dur
    const t=clamp(tossArc.t,0,1)
    p.lerpVectors(tossArc.from,tossArc.to,t)
    p.y+=sin(t*PI)*5.8
    ballNode.position.set(p.x,p.y+.56,p.z)
    ballNode.rotation.x+=dt*14
    if(t>=1){
      tossArc=null
      vy=-2
      sound.bounce(1.2)
    }
    return
  }

  if(updateGrapple(dt))return

  const lowGrav=p.y>=8.6
  const gravity=lowGrav?7.6:24.5

  // Movement input
  const ax=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const inX=stickX+ax('KeyD','KeyA')+ax('ArrowRight','ArrowLeft')
  const inZ=stickY+ax('KeyS','KeyW')+ax('ArrowDown','ArrowUp')
  const inputLen=hypot(inX,inZ)
  const moving=inputLen>.12

  if(moving||!ground)idleTime=0
  else idleTime+=dt

  // Target horizontal velocity
  const baseSpeed=wearingSlipper?2.6:ballMode?7.0:5.5
  let targetVx=0,targetVz=0
  if(moving){
    const moveAngle=yaw+Math.atan2(inX,inZ)
    bear.root.rotation.y=moveAngle
    targetVx=sin(moveAngle)*baseSpeed*min(1,inputLen)
    targetVz=cos(moveAngle)*baseSpeed*min(1,inputLen)
  }

  // Smooth inertia (more roll inertia in Ball Mode & Low Gravity)
  const accel=ground?(ballMode?6.5:13.0):4.8
  vx=damp(vx,targetVx,accel,dt)
  vz=damp(vz,targetVz,accel,dt)

  // Check if standing on the Tilting Giant's Bed
  const bedHit=world.bedSurfaceAt(p.x,p.z)
  const onBed=bedHit&&abs(p.y-bedHit.y)<.45&&ground
  if(onBed&&abs(bedHit.tilt)>.025){
    // Apply slope acceleration along X when bed tilts!
    const slopePush=-sin(bedHit.tilt)*(ballMode?26:16.5)
    vx+=slopePush*dt
  }

  // Updraft lift columns
  let inUpdraft=false
  for(const u of world.updrafts){
    if(hypot(p.x-u.x,p.z-u.z)<u.r&&p.y>=u.minY-.4&&p.y<=u.maxY){
      inUpdraft=true
      vy=damp(vy,u.force*.52,4.5,dt)
      ground=false
    }
  }

  // Jump buffering + Coyote time + Low-gravity Glide
  jumpBuffer=max(0,jumpBuffer-dt)
  coyote=ground?.13:max(0,coyote-dt)
  if(jumpBuffer>0&&coyote>0){
    vy=lowGrav?7.9:(ballMode?11.2:10.4)
    ground=false
    coyote=0
    jumpBuffer=0
    sound.jump(lowGrav)
  }

  gliding=!ground&&lowGrav&&vy<0&&keys.has('Space')
  if(!inUpdraft){
    vy-=gravity*dt
    if(gliding)vy=max(vy,-2.15)
    else vy=max(vy,-24)
  }

  // Horizontal movement with solid + bolster + tunnel-gate collisions
  const radius=ballMode?.48:.44
  const height=ballMode?.84:1.82
  const hitsBox=b=>
    p.x+radius>b.min.x&&p.x-radius<b.max.x&&
    p.z+radius>b.min.z&&p.z-radius<b.max.z&&
    p.y<b.max.y-.04&&p.y+height>b.min.y+.04

  function blockedHoriz(){
    for(const b of world.solids)if(hitsBox(b))return true
    // Tunnel low-clearance gates block standing Mengmeng (height 1.82 > ~1.08), let Plush Ball roll through!
    for(const g of world.tunnelGates){
      if(abs(p.x-g.x)<g.w/2+radius&&abs(p.z-g.z)<g.d/2+radius){
        if(p.y>=2.5&&p.y<6.5&&height>g.clearance){
          if(time>noticeUntil-1)say('被子太矮啦！按 Shift 缩成毛绒球就能钻过去~',2.0)
          return true
        }
      }
    }
    // Bed bolsters act as protective shelters on Giant's Bed!
    if(bedHit&&p.y>=world.bedCenter.y-.8&&p.y<world.bedCenter.y+2.2){
      for(const bol of world.bedBolsters){
        const bx=world.bedCenter.x+bol.lx,bz=world.bedCenter.z+bol.lz
        if(abs(p.x-bx)<bol.w/2+radius&&abs(p.z-bz)<bol.d/2+radius&&p.y<bedHit.y+bol.h-.15){
          return true
        }
      }
    }
    return false
  }

  const oldX=p.x
  p.x=clamp(p.x+vx*dt,-23.2,23.2)
  if(blockedHoriz()){p.x=oldX;vx=0}

  const oldZ=p.z
  p.z=clamp(p.z+vz*dt,-21.2,21.2)
  if(blockedHoriz()){p.z=oldZ;vz=0}

  // Vertical floor & platform detection
  let floorY=0
  let landedPillow=null
  let landedBubble=null

  for(const b of world.solids){
    if(p.x+radius>b.min.x&&p.x-radius<b.max.x&&p.z+radius>b.min.z&&p.z-radius<b.max.z){
      if(p.y>=b.max.y-.28)floorY=max(floorY,b.max.y)
    }
  }
  for(const pil of world.pillows){
    if(abs(p.x-pil.x)<pil.w/2+radius*.5&&abs(p.z-pil.z)<pil.d/2+radius*.5){
      if(p.y>=pil.topY-.45){
        if(pil.topY>floorY){floorY=pil.topY;landedPillow=pil}
      }
    }
  }
  if(bedHit&&p.y>=bedHit.y-.65){
    if(bedHit.y>floorY){floorY=bedHit.y;landedPillow=null}
  }
  for(const cl of world.clouds){
    if(abs(p.x-cl.x)<cl.w/2+radius*.4&&abs(p.z-cl.z)<cl.d/2+radius*.4){
      if(p.y>=cl.y-.55&&cl.y>floorY){floorY=cl.y;landedPillow=null}
    }
  }
  for(const bp of world.bubblePads){
    if(bp.state==='popped')continue
    if(hypot(p.x-bp.x,p.z-bp.z)<bp.r+radius*.3){
      if(p.y>=bp.y-.55&&bp.y>floorY){floorY=bp.y;landedPillow=null;landedBubble=bp}
    }
  }

  const prevY=p.y
  p.y+=vy*dt
  if(p.y<=floorY){
    const impactVy=-vy
    p.y=floorY
    vy=0
    ground=true

    // Bouncy Pillow reaction!
    if(landedPillow&&(impactVy>3.2||keys.has('Space')||jumpBuffer>0)){
      const ballBonus=ballMode?1.22:1.0
      const boost=landedPillow.boost*ballBonus
      vy=boost
      ground=false
      jumpBuffer=0
      world.triggerPillowSquash(landedPillow,ballMode?1.35:1.0)
      sound.bounce(landedPillow.isSuper?1.4:.9)
      burst(V(p.x,p.y+.2,p.z),8,3.6)
    }else if(landedPillow&&prevY>floorY+.05){
      world.triggerPillowSquash(landedPillow,.55)
      sound.bounce(.4)
    }

    // Fragile Dream Bubble platform trigger!
    if(landedBubble&&landedBubble.state==='ready'){
      landedBubble.state='shaking'
      landedBubble.timer=2.3
      sound.bounce(.5)
    }
  }else{
    ground=false
  }

  // Shadow placement
  shade.position.set(p.x,floorY+.035,p.z)
  const heightAbove=max(0,p.y-floorY)
  shade.scale.setScalar(clamp(1-heightAbove*.07,.35,1))

  // Wearing giant slipper sync
  if(wearingSlipper){
    world.slipper.position.set(p.x,p.y,p.z)
    world.slipper.rotation.y=bear.root.rotation.y
  }

  // Electronic Scale Easter Egg check
  const standingScale=near2d(-1.2,12.2,.95)&&p.y<.35
  if(standingScale&&!onScale){
    onScale=true
    recordToy('scale')
    sound.scaleBeep()
    world.setScaleDisplay(ballMode?'0.38 ●':'0.38 kg')
    say(ballMode?'电子秤：0.38 kg · 一颗圆滚滚的毛绒球！':'电子秤：0.38 kg · 里面全是软绵绵的棉花~',2.8)
  }else if(!standingScale&&onScale){
    onScale=false
    world.setScaleDisplay('0.00 kg')
  }

  // Collect Dream Starfires
  for(const sf of world.starfires){
    if(!sf.collected&&p.distanceTo(V(sf.x,sf.y,sf.z))<1.55){
      sf.collected=true
      if(!state.starfires.includes(sf.id)){
        state.starfires.push(sf.id)
        persist()
      }
      burst(V(sf.x,sf.y,sf.z),20,6.5)
      sound.chime(state.starfires.length)
      say('收集到「'+sf.label+'」！('+state.starfires.length+'/3)',3.0)
      updateHud()
    }
  }

  // Ball-mode bash on Nightmare Anchor Bubbles!
  if(ballMode){
    for(const a of world.anchors){
      if(!a.popped&&p.distanceTo(a.pos)<1.9){
        vy=6.5
        popAnchor(a.id)
      }
    }
  }

  // Patrolling Nightmare Orbs gentle playful boing
  if(!state.rescued){
    for(const orb of world.patrollers){
      if(p.distanceTo(orb.pos)<1.25&&dizzy<=0){
        dizzy=.75
        const push=p.clone().sub(orb.pos).setY(0).normalize()
        vx=push.x*8.5;vz=push.z*8.5;vy=5.5
        ground=false
        sound.boing()
        say('哎呀！被淘气的梦境泡泡弹了一下~',1.8)
      }
    }
  }
  dizzy=max(0,dizzy-dt)

  // Bed rumble warning text when near Giant's Bed
  if(bedInfo.rumbleNow&&p.x>3&&p.y<9&&p.z>-14&&p.z<7){
    sound.rumble()
    say('呼噜……大床要翻身啦！快抓星锚（F）或躲到抱枕后！',2.6)
  }

  // Animate Mengmeng (Normal vs Plush Ball vs Dance vs Glide vs Idle)
  bear.root.visible=!ballMode
  ballNode.visible=ballMode
  const horizSpeed=hypot(vx,vz)
  if(ballMode){
    ballNode.position.set(p.x,p.y+.56,p.z)
    ballNode.rotation.y=bear.root.rotation.y
    ballNode.rotation.x+=horizSpeed*dt*2.1
    ballNode.scale.lerp(V(1,1,1),1-Math.exp(-12*dt))
  }else{
    let action=''
    if(gliding)action='swim'
    else if(musicPlaying&&near2d(3.8,15.2,3.4)&&horizSpeed<.3)action='wave'
    else if(idleTime>7.5)action='sit'
    bear.animate(time,dt,horizSpeed>.25,!ground,dizzy>0,action,{speed:horizSpeed,idle:idleTime})
    if(wearingSlipper)bear.pivot.position.y+=.22
    if(wearingSlipper&&horizSpeed>.2){
      bear.pivot.rotation.z=sin(time*10)*.22
    }else if(musicPlaying&&near2d(3.8,15.2,3.4)&&horizSpeed<.3){
      bear.pivot.rotation.z=sin(time*6.2)*.18
    }else{
      bear.pivot.rotation.z=0
    }
  }

  // Animate Brother & Baby Bear
  brother.animate(time,dt,false,false,false,near2d(brother.root.position.x,brother.root.position.z,5)?'wave':'')
  if(!state.rescued){
    baby.root.position.set(world.arena.x,world.arena.y+1.2+sin(time*2)*.22,world.arena.z)
    baby.root.rotation.y=Math.atan2(p.x-baby.root.position.x,p.z-baby.root.position.z)
    baby.animate(time,dt,false,true,false,'wave')
  }else{
    baby.animate(time,dt,false,false,false,'wave')
  }

  checkInteractions()
}

// ===== Dynamic Camera State Machine =====
const camPos=V(0,8,21)
const camLook=V(0,3,10)

function updateCamera(dt){
  if(phase==='title'||phase==='intro'){
    const t=phase==='title'?0:(introTime+=dt)
    const a=smoothstep(t,0,4.2)
    const b=smoothstep(t,4.2,7.6)
    const from=V(9.5,8.2,20.2).lerp(V(3.2,5.6,19.4),a)
    const look=V(-1.5,7.2,-3.5).lerp(V(0,1.5,14.5),a)
    const endPos=V(0,3.6,21.0)
    camera.position.copy(from.lerp(endPos,b))
    camera.lookAt(look)
    if(t>1.4&&t-dt<=1.4){
      say('「萌萌……我在被子最上面，被紫色的泡泡裹住啦……」',3.0)
      sound.chime(2)
    }
    if(t>4.8&&t-dt<=4.8){
      say('原来晚上大家睡着后，卧室真的变成了软绵绵的王国！',3.0)
    }
    if(t>=7.6)enterPlay()
    return
  }

  if(phase==='ending'){
    endingTime+=dt
    const ang=endingTime*.45
    const center=V(world.arena.x,world.arena.y+1.2,world.arena.z+5.0)
    const desired=V(center.x+sin(ang)*7.8,center.y+2.6,center.z+cos(ang)*7.8)
    camera.position.lerp(desired,1-Math.exp(-3.5*dt))
    camera.lookAt(center)
    // Celebratory hopping animation
    bear.animate(time,dt,false,sin(time*8)>.4,false,'wave')
    baby.animate(time+.4,dt,false,sin(time*8+1)>.4,false,'wave')
    brother.animate(time+.8,dt,false,false,false,'wave')
    if(endingTime>1.8&&!endingShotTaken){
      endingShotTaken=true
      renderer.render(scene,camera)
      rememberMoment('blanket-reunion','被子王国的晨光重逢',canvas)
    }
    if(endingTime>4.2&&!dialog.open)showEndingModal()
    return
  }

  // Adaptive camera distance, FOV, height, and subtle roll by zone!
  const inTunnel=currentZone==='tunnel'
  const onBed=currentZone==='bed'
  const inSky=currentZone==='sky'||currentZone==='arena'

  const targetFov=inSky?62:onBed?58:54
  if(abs(camera.fov-targetFov)>.05){
    camera.fov=damp(camera.fov,targetFov,4,dt)
    camera.updateProjectionMatrix()
  }

  const targetDist=inTunnel?4.4:inSky?8.6:onBed?8.2:(camera.aspect<1?7.8:6.6)
  camDist=damp(camDist,targetDist,5,dt)

  const effPitch=inTunnel?clamp(pitch,-.02,.28):pitch
  const focus=p.clone().add(V(0,ballMode?.75:1.25,0))
  const dir=V(sin(yaw)*cos(effPitch),sin(effPitch),cos(yaw)*cos(effPitch))
  const desiredPos=focus.clone().addScaledVector(dir,camDist)
  desiredPos.x=clamp(desiredPos.x,-23.1,23.1)
  desiredPos.z=clamp(desiredPos.z,-21.1,21.1)
  desiredPos.y=max(inTunnel?3.4:.65,desiredPos.y)

  camPos.lerp(desiredPos,1-Math.exp(-9*dt))
  camLook.lerp(focus,1-Math.exp(-11*dt))
  camera.position.copy(camPos)
  camera.lookAt(camLook)
  if(onBed){
    camera.rotation.z+=world.bedTilt*.25
  }
}

// ===== Update 3D-to-2D Grapple Reticle =====
function updateReticle(){
  const reticle=$('reticle')
  activeHook=findBestHook()
  if(!activeHook||phase!=='play'||dialog.open){
    reticle.hidden=true
    return
  }
  const proj=activeHook.pos.clone().project(camera)
  if(proj.z>1){
    reticle.hidden=true
    return
  }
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
  if(!dialog.open){
    time+=dt
    if(time>noticeUntil)$('line').hidden=true
    const bedInfo=world.updateWorld(time,dt,p,musicPlaying,state.rescued)
    sound.tickLullaby(dt,musicPlaying&&near2d(3.8,15.2,9))
    if(phase==='play')stepPhysics(dt,bedInfo)
    updateParticles(dt)
    updateCamera(dt)
    updateReticle()
    if(phase==='play')updateHud()
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
