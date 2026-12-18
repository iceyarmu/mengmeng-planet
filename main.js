import * as T from 'three'
import {cookie,disc,box,ball,group,paint} from './art.js'
import {room} from './room.js'
import {travelActor,travelParty} from './travel-actors.js'
import {balance,readSave,saveStars,recordTrip,getMuted,setMuted} from './world-save.js'
import {createStoryBgm} from './story-bgm.js'
import {rememberMoment} from './memories.js'
import {upgradeScene,mountFloatingCinemaBar,MEDIA,createStoryCard,syncCollectionBadges,isCinemaOverlayOpen} from './cinema.js'

const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const canvas=renderer.domElement
document.body.append(canvas)
const scene=new T.Scene()
scene.background=new T.Color(0xffeac6)
upgradeScene(renderer,scene,{exposure:.9,envIntensity:.12})
mountFloatingCinemaBar({videoKey:'home',videoLabel:'🎬 迎宾动画',galleryTab:'cinema'})
const camera=new T.PerspectiveCamera(46,1,.1,70)
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize=resize
addEventListener('orientationchange',()=>{setTimeout(resize,90);setTimeout(resize,280)},{passive:true})
resize()
scene.add(new T.HemisphereLight(0xfff0d8,0xd99f7c,1.18))
const sun=new T.DirectionalLight(0xffe7bd,2.25)
sun.position.set(-5,9,4)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.022
sun.shadow.bias=-.00025
scene.add(sun)

import {dreamStage,dreams} from './dream.js'
import {levels as firstChapter,makeStar,makeLava} from './levels.js'
import {playset,covers} from './playset.js'
import {candy,aurora} from './journeys.js'
const chapters=['客厅探险','枕头梦境','糖果云城','极光列车']
const levels=[...firstChapter,...dreams,...candy,...aurora]
const livingRoom=new T.Group()
scene.add(livingRoom)
const furniture=room(livingRoom)
const sets=new Map()
let stage
const lava=makeLava(scene)
const star=makeStar()
scene.add(star)
const checkpoint=new T.Vector3()
const blocks=[]
let platforms,level,index,falls,elapsed,started,won
const profile=readSave()
const bear=travelActor(scene,profile.player)
const xLimit=6.18,zNear=4.24,zFar=-4.75
function companionFloor(x,z){
  if(Math.abs(x)>xLimit||z<zFar||z>zNear)return -Infinity
  return floor(x,z)
}
const party=travelParty(scene,bear,profile.guests,companionFloor)
const pos=bear.root.position
const dizzyStars=Array.from({length:4},()=>{
  const spark=makeStar()
  scene.add(spark)
  return spark
})
let recovery=0,streak=0,reaction=null
const confetti=Array.from({length:36},(_,i)=>{
  const bit=box(scene,[0xffcf29,0xff7262,0x5ed9c8,0xfff0a2][i%4],0,0,0,.087,.145,.035,0)
  bit.castShadow=false
  bit.visible=false
  return bit
})
const burstOrigin=new T.Vector3()
let burstAge=0
function burst(point){
  burstOrigin.copy(point)
  burstAge=0
  confetti.forEach((bit,i)=>bit.visible=won||i<12)
}
function sparkle(dt){
  burstAge+=dt
  const t=burstAge/(won?1.15:.43)
  for(const [i,bit] of confetti.entries()){
    if(!bit.visible)continue
    const a=i*2.4
    const r=(won?2.6:1)*Math.sqrt(t)
    bit.position.copy(burstOrigin)
    bit.position.x+=Math.sin(a)*r
    bit.position.z+=Math.cos(a)*r
    bit.position.y+=(won?3:1)*t*(3+i%5*.4-4*t)
    bit.rotation.set(a+t*9,t*8,a)
    bit.scale.setScalar(Math.max(0,1-t*t))
    if(t>=1)bit.visible=false
  }
}
function playReaction(kind,after){
  reaction={kind,age:0,after}
  bear.root.rotation.y=yaw
}
function restore(){
  recovery=0
  bear.root.scale.setScalar(1)
  bear.pivot.rotation.z=0
  bear.animate(time,0,false,false)
  for(const spark of dizzyStars)spark.visible=false
  landing.visible=false
  shade.visible=true
  vy=buffer=0
  grace=.11
  keys.clear()
  stopStick()
}
function tumble(dt){
  recovery+=dt
  const flip=clamp((recovery-.32)/.65,0,1)
  const fade=clamp((recovery-.82)/.16,0,1)
  const rise=clamp((recovery-1)/.32,0,1)
  const scale=1-fade+rise+.24*Math.sin(Math.PI*rise)
  bear.root.scale.setScalar(scale)
  bear.root.rotation.y=yaw
  bear.pivot.rotation.z=-Math.PI*2*flip-.26*Math.sin(recovery*10)*(1-flip)
  bear.animate(time,0,false,true,recovery<1)
  if(recovery<1){
    pos.y=.1+.42*Math.sin(Math.PI*Math.min(1,recovery/.32))+1.68*Math.sin(Math.PI*flip)
  }else{
    pos.copy(checkpoint)
    pos.y+=.32*Math.sin(Math.PI*rise)
  }
  for(const [i,spark] of dizzyStars.entries()){
    const a=i*Math.PI/2+recovery*8
    spark.visible=recovery<.83
    spark.position.set(pos.x+.8*Math.sin(a),pos.y+2.18+.13*Math.sin(2*a),pos.z+.6*Math.cos(a))
    spark.scale.setScalar(.39*(1-flip))
    spark.rotation.set(-pitch,yaw,a)
  }
  if(rise===1){
    restore()
    party.reset()
    if(falls>=3){
      modal('体力耗尽','本关的三颗心用完了，重新挑战会从起点出发。','再试一次',()=>start(index))
      ui('#again').hidden=true
      return
    }
    if(streak===3)playReaction('rub')
    if(streak===5)playReaction('pat')
    shade.position.copy(pos)
    shade.position.y+=.014
    chime(540)
  }
}
const landing=new T.Mesh(new T.RingGeometry(.38,.44,32),new T.MeshBasicMaterial({color:0xffffac}))
landing.rotation.x=-Math.PI/2
scene.add(landing)
const shade=disc(scene,new T.MeshBasicMaterial({color:0x411910,transparent:true,opacity:.22}),0,0,0,.41,.01)
shade.castShadow=false
const treats=Array.from({length:Math.max(...levels.map(l=>l.cookies.length))},()=>cookie(scene,0,0,0))
const lights=treats.map((_,i)=>{
  const lamp=group(scene)
  ball(lamp,new T.MeshStandardMaterial({color:0xffcc43,emissive:0xf89208}),0,0,0,.29,.36,.29)
  for(const side of [-1,1])disc(lamp,0x994044,0,side*.32,0,.18,.1)
  const map=paint(c=>{
    c.font='bold 440px Arial'
    c.fillStyle='#572450'
    c.textAlign='center'
    c.fillText(i+1,256,410)
  })
  const number=new T.Sprite(new T.SpriteMaterial({map,depthTest:false}))
  number.scale.setScalar(.41)
  lamp.add(number)
  return {lamp,number}
})
let pickups,airJump,shield
const best=profile.stars
const ui=selector=>document.querySelector(selector)
const dialog=ui('dialog')
const keys=new Set()
const stick=new T.Vector2()
const clamp=T.MathUtils.clamp
let count,vy,yaw,pitch,zoom,time,buffer,grace

function start(n){
  index=n
  level=levels[n]
  won=started=false
  reaction=null
  streak=0
  confetti.forEach(bit=>bit.visible=false)
  falls=elapsed=count=vy=yaw=time=buffer=0
  restore()
  grace=.1
  pitch=level.pitch??.46
  zoom=level.zoom??(level.theme ? 13 : 10.6)
  livingRoom.visible=!level.theme
  if(stage)stage.root.visible=false
  const dream=level.theme==='dream'
  airJump=false
  shield=0
  if(level.theme && !sets.has(n)){
    sets.set(n,dream ? dreamStage(scene,level) : playset(scene,level))
  }
  stage=sets.get(n)
  if(stage){
    stage.root.visible=true
    stage.reset()
    stage.move(0,new T.Vector3(),0)
    pitch=level.pitch??.57
  }else{
    furniture.arrange(n)
  }
  const night=level.theme==='night'
  scene.background.set(night?0x282053:0xabe3ff)
  sun.color.set(night?0xafbaff:[0xffedcf,0xffdfae,0xffc592,0xfffadb,0xff9064][n]??0xfff2df)
  sun.position.x=n%2===0 ? -5 : 5
  lava.visible=!!level.lava
  for(const block of blocks){
    scene.remove(block)
    block.geometry.dispose()
  }
  blocks.length=0
  platforms=stage ? stage.surfaces : furniture.filter(p=>p.parent.visible)
  const palette=[0x45968a,0xed6860,0xffb436,0x7299ce,0x609e73]
  level.blocks?.forEach(([x,z,h],i)=>{
    blocks.push(box(scene,palette[i],x,h/2,z,1.55,h,1.58,.1))
    platforms.push({x,z,h,w:1.55,d:1.58})
  })
  const [x,z]=level.spawn??[0,2.42]
  pos.set(x,floor(x,z),z)
  checkpoint.copy(pos)
  bear.root.rotation.y=0
  party.reset()
  function place(node,[x,z]){
    node.userData.base=Math.max(stage?1:0,floor(x,z))
    node.position.set(x,node.userData.base+.81,z)
    node.visible=true
  }
  treats.forEach(node=>{
    node.visible=false
    node.scale.setScalar(1)
  })
  pickups=dream ? lights.map(item=>item.lamp) : treats
  for(const {lamp,number} of lights){
    lamp.visible=false
    number.visible=!!level.ordered
  }
  level.cookies.forEach((coords,i)=>place(pickups[i],coords))
  ui('.cookie').hidden=dream
  ui('#objective').textContent=dream?'梦灯 ':''
  ui('#hint').classList.toggle('dream',dream)
  document.body.classList.toggle('journey',!!level.land)
  if(level.theme==='night')treats[level.cookies.length-1].scale.setScalar(1.85)
  place(star,level.star)
  stage?.unlock?.(0)
  ui('#name').textContent='第 '+(n+1)+' 关 · '+level.name
  ui('#score').textContent=0
  ui('#total').textContent=level.cookies.length
  ui('#bonus').textContent='☆'
  ui('#hint').textContent=level.hint+' · '+challenge()
  ui('#attempt').hidden=false
  ui('#lives').hidden=!(stage||level.lava)
  updateAttempt()
  dialog.close()
  keys.clear()
  stopStick()
}
function updateAttempt(){
  if(ui('#attempt').hidden)return
  ui('#lives').textContent='♥'.repeat(3-falls)+'♡'.repeat(falls)
  ui('#timer').textContent=level.lava?'':elapsed.toFixed(1)+' / '+level.seconds+'s'
  ui('#gate').textContent=stage?.gate?.cue()??''
}
function challenge(){
  return level.lava ? '零落地' : (level.signals?.length?'无伤且':'')+level.seconds+' 秒内完成'
}
function rating(n){
  return '★'.repeat(n)+'☆'.repeat(3-n)
}
function modal(title,description,label,action){
  keys.clear()
  stopStick()
  ui('h2').textContent=title
  ui('p').textContent=description
  ui('.chapter')?.remove()
  ui('.mm-story-cg')?.remove()
  ui('#list').replaceChildren()
  ui('#rating').textContent=''
  ui('#again').hidden=false
  ui('#resume').textContent=label
  ui('#resume').onclick=action
  const lamp=readSave().wishes.lamp==='active'
  ui('#shop').href=lamp?'./index.html#lamp':'./index.html#shop'
  ui('#shop').textContent=lamp?'回家陪宝宝熊点夜灯':'回家用星星买家具'
  if(!dialog.open)dialog.showModal()
  ui('#resume').focus()
}
function finish(){
  won=true
  const success=level.lava ? falls===0 : elapsed<=level.seconds&&(!level.signals?.length||falls===0)
  const stars=1+Number(!star.visible)+Number(success)
  const lastLevel=index===levels.length-1
  let summary=(level.escort?'✓ 护送小兔    ':stage?.goal?'✓ 唤醒小兔    ':'✓ 收齐饼干    ')+(star.visible?'○':'✓')+' 找到金星\n'
  summary+=(success?'✓ ':'○ ')+challenge()+' · '+(level.lava?'落地 '+falls+' 次':elapsed.toFixed(1)+' 秒')
  const saved=readSave().stars
  best.forEach((value,i)=>best[i]=Math.max(value,saved[i]))
  const gained=Math.max(0,stars-best[index])
  const firstWin=!best.some(Boolean)
  const firstClear=!best[index]
  best[index]=Math.max(best[index],stars)
  if(saveStars(best)){
    recordTrip('room',level.name+'过关')
    summary+='\n'+(gained?'新得 '+gained+' ★':'已保留最高星数')+' · 可用 '+balance(readSave())+' ★'
    syncCollectionBadges()
  }else summary+='\n当前浏览器仅能临时保存进度'
  burst(pos)
  playReaction('win',()=>{
    modal(lastLevel&&best.every(Boolean)?levels.length+' 关全部完成！':level.name+' · 通关',summary,
      lastLevel?'回到选关':'下一关',lastLevel?showMap:()=>start(index+1))
    ui('#rating').textContent=rating(stars)
  })
  if(firstWin)reaction.photo=['room-first','第一次闯关成功 · '+level.name]
  else if(firstClear&&(index+1)%10===0){
    const chapter=(index+1)/10
    reaction.photo=['room-chapter'+chapter,chapters[chapter-1]+' · 十关通关']
  }
}
function showMap(){
  modal('萌萌的奇妙房间','累计 '+best.reduce((a,b)=>a+b,0)+' / '+levels.length*3+' ★ · 可用 '+balance(readSave())+' ★',
    won||falls>=3?'重玩本关':'继续探索',won||falls>=3?()=>start(index):()=>dialog.close())
  ui('#again').hidden=true
  if(best.some(Boolean))ui('#list').before(createStoryCard({img:MEDIA.worlds.room.img,caption:MEDIA.worlds.room.caption}))
  const tabs=document.createElement('div')
  tabs.className='chapter'
  ui('#list').before(tabs)
  chapters.forEach((name,c)=>{
    const jump=document.createElement('button')
    const offset=best.slice(c*10,c*10+10).findIndex(n=>!n)
    const entry=c*10+Math.max(0,offset)
    jump.textContent=name+' · '+(entry+1)
    jump.onclick=()=>start(entry)
    tabs.append(jump)
  })
  levels.forEach((item,i)=>{
    const button=document.createElement('button')
    if(i%10===0){
      const title=document.createElement('h3')
      title.textContent='第'+ '一二三四'[i/10]+'章 · '+chapters[i/10]
      ui('#list').append(title)
    }
    button.disabled=i%10!==0&&!best[i-1]
    button.setAttribute('aria-current',String(i===index))
    button.textContent=(i+1)+'　'+item.name
    const status=document.createElement('span')
    status.textContent=button.disabled?'未解锁':rating(best[i])
    button.append(status)
    button.onclick=()=>start(i)
    ui('#list').append(button)
  })
  ui('#list [aria-current=true]').scrollIntoView({block:'center'})
}
function pause(){
  let goal=stage?.goal?'点亮梦灯，走近小兔':'收齐饼干解锁下一关'
  if(level.keyStar)goal='依次点灯，拿到金星后找小兔'
  if(level.escort)goal+='，送回起点'
  if(stage||level.lava)goal+='\n失误扣一颗心，三次失误重来'+(level.lava?'':'，每次罚时 5 秒')
  modal(level.name,goal+'\n额外星星 · 找到金星、'+challenge(),'继续探索',()=>dialog.close())
}
ui('#map').onclick=showMap
ui('#again').onclick=ui('#reset').onclick=()=>start(index)
ui('#pause').onclick=pause
dialog.oncancel=e=>{if(won||falls>=3)e.preventDefault()}
const roomBgm=createStoryBgm('room',{volume:.26})
function syncMute(){
  const m=getMuted()
  roomBgm.setMuted(m)
  const b=ui('#mute')
  if(b)b.textContent=m?'🔇':'🔊'
}
syncMute()
ui('#mute')?.addEventListener('click',()=>{
  const next=!getMuted()
  setMuted(next)
  syncMute()
  if(!next)roomBgm.start()
})
let audio
function unlock(){
  const AC=window.AudioContext||window.webkitAudioContext
  if(AC){audio??=new AC();if(audio.state==='suspended')audio.resume().catch(()=>{})}
  if(!getMuted())roomBgm.start()
}
function chime(freq,ratio=1.5){
  if(!audio||getMuted())return
  const osc=audio.createOscillator()
  const amp=audio.createGain()
  osc.connect(amp).connect(audio.destination)
  osc.frequency.value=freq
  osc.frequency.exponentialRampToValueAtTime(freq*ratio,audio.currentTime+.14)
  amp.gain.value=.07
  amp.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.28)
  osc.start()
  osc.stop(audio.currentTime+.3)
}
addEventListener('keydown',e=>{
  if(dialog.open||isCinemaOverlayOpen())return
  if(e.code==='Space')e.preventDefault()
  if(e.repeat)return
  unlock()
  keys.add(e.code)
  if(e.code==='Space')buffer=.16
  if(e.code==='KeyP')pause()
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();stopStick()})
addEventListener('pointerdown',unlock)
const cTouches=new Map()
let cPinch=null
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  cTouches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(cTouches.size===2){
    const [a,b]=[...cTouches.values()]
    cPinch=Math.hypot(a.x-b.x,a.y-b.y)
  }
}
canvas.onpointermove=e=>{
  const prev=cTouches.get(e.pointerId)
  if(!prev)return
  const dx=e.clientX-prev.x,dy=e.clientY-prev.y
  prev.x=e.clientX;prev.y=e.clientY
  if(cTouches.size>=2){
    const [a,b]=[...cTouches.values()]
    const d=Math.hypot(a.x-b.x,a.y-b.y)
    if(cPinch)zoom=clamp(zoom-(d-cPinch)*.03,5,14)
    cPinch=d
    return
  }
  yaw=clamp(yaw-dx*.006,-.85,.85)
  pitch=clamp(pitch+dy*.005,.29,1.23)
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  cTouches.delete(e.pointerId)
  if(cTouches.size<2)cPinch=null
}
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.006,5,14)
ui('#jump').onpointerdown=()=>buffer=.16
const pad=ui('#pad')
function joystick(e){
  const rect=pad.getBoundingClientRect()
  const r=Math.max(24,rect.width*.28)
  stick.set(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2).divideScalar(r).clampLength(0,1)
  pad.firstChild.style.transform='translate('+stick.x*r+'px,'+stick.y*r+'px)'
}
function stopStick(){
  stick.set(0,0)
  pad.firstChild.style.transform=''
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);joystick(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))joystick(e)}
pad.onlostpointercapture=stopStick

function floor(x,z){
  let h=.055
  for(const p of platforms){
    if(covers(p,x,z))h=Math.max(h,p.h)
  }
  return h
}
function pressed(a,b){return Number(keys.has(a)||keys.has(b))}
function step(dt){
  sparkle(dt)
  if(reaction){
    const {kind,age,after}=reaction
    reaction.age+=dt
    const t=Math.min(1,reaction.age/1.2)
    bear.react(kind,t)
    if(kind==='win'){
      for(const guest of party.members)guest.react('win',t)
      if(Math.floor(age/.4)!==Math.floor(reaction.age/.4))chime(500+t*510)
    }
    if(t>=1 || (!won && (keys.size||stick.length()||buffer>0))){
      reaction=null
      bear.animate(time,0,false,false)
      after?.()
    }
    return
  }
  if(recovery){
    tumble(dt)
    return
  }
  time+=dt
  const dir=new T.Vector2(stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
    stick.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp'))
  dir.clampLength(0,1).rotateAround(new T.Vector2(),-yaw)
  const running=dir.length()>.05
  if(running||buffer>0)started=true
  if(started)elapsed+=dt
  if(running){
    const angle=Math.atan2(dir.x,dir.y)-bear.root.rotation.y
    bear.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*dt*18
  }
  if(stage?.move(time,pos,dir.x*4.55*dt)){
    chime(800)
    ui('#hint').textContent='木桥已架好，向右走！'
  }
  shield=Math.max(0,shield-dt)
  if(buffer>0 && (grace>0||airJump)){
    const second=grace<=0
    const spring=!second && platforms.some(p=>p.type==='spring'&&covers(p,pos.x,pos.z)&&Math.abs(pos.y-p.h)<=.25)
    vy=spring?12.6:7.65
    airJump=!!stage?.goal&&!second
    if(second||spring)burst(pos)
    grace=buffer=0
    chime(second?510:spring?395:250)
  }
  grace-=dt
  buffer-=dt
  vy-=18*dt
  pos.y+=vy*dt
  const x=clamp(pos.x+dir.x*4.55*dt,-xLimit,xLimit)
  const z=clamp(pos.z+dir.y*4.55*dt,zFar,zNear)
  if(floor(x,pos.z)<=pos.y+.04)pos.x=x
  if(floor(pos.x,z)<=pos.y+.04)pos.z=z
  let h=floor(pos.x,pos.z)
  const swept=(stage?.gate||shield===0)&&stage?.hit?.(pos)
  if(swept || ((level.lava||stage) && pos.y<=.08 && h<.1)){
    airJump=false
    shield=1.25
    falls++
    elapsed+=5
    updateAttempt()
    streak++
    chime(300,.25)
    landing.visible=false
    shade.visible=false
    ui('#hint').textContent=(swept?'撞上障碍':'跌落')+' −1 ♥'+(level.lava?'':' · +5 秒')+' · '+level.hint
    tumble(dt)
    return
  }
  if(level.lava)lava.material.map.offset.x=time*.045
  let vehicle
  if(pos.y<=h){
    vy=0
    pos.y=h
    grace=.11
    airJump=false
    const unstable=platforms.some(p=>p.type==='soft'&&covers(p,pos.x,pos.z))
    vehicle=stage?.rides.find(ride=>covers(ride,pos.x,pos.z))
    if(!unstable && !level.clock && (level.lava||stage) && !vehicle && floor(pos.x-.42,pos.z-.42)===h && floor(pos.x+.42,pos.z+.42)===h){
      checkpoint.copy(pos)
    }
  }
  shade.position.set(pos.x,h+.014,pos.z)
  landing.visible=!!stage?.goal && pos.y>h+.1 && h>.1
  landing.position.set(pos.x,h+.065,pos.z)
  shade.scale.z=.68
  bear.animate(time,dt,running,pos.y>h+.02)
  party.update(time,dt,vehicle)
  if(stage?.goal && count===level.cookies.length && (!level.keyStar||!star.visible)
      && pos.distanceTo(stage.escorting?stage.home:stage.goal)<.92){
    if(level.escort&&!stage.escorting){
      stage.escort()
      ui('#hint').textContent='小兔跟上了！返回起点的金色圆环'
      burst(pos)
    }else finish()
    return
  }
  for(const [i,node] of [star,...pickups].entries()){
    if(!node.visible)continue
    const waiting=level.ordered && i>0 && i!==count+1
    if(level.ordered && i>0)node.scale.setScalar(waiting ? .69 : 1.18)
    const p=node.position
    const base=node.userData.base
    p.y=base+.81+.105*Math.sin(time*3+i)
    node.rotation.y=.65*Math.sin(time*2+i)
    if(Math.hypot(pos.x-p.x,pos.z-p.z)>.72 || Math.abs(pos.y-base)>.55)continue
    if(waiting)continue
    if(node!==star && stage){
      const ride=stage.rides[level.rideCookies?.[i-1]]
      if(ride && (!covers(ride,pos.x,pos.z)||pos.y!==ride.h))continue
      if(stage.bridge && !stage.bridge.enabled && p.x>=stage.bridge.x-stage.bridge.w/2)continue
    }
    streak=0
    burst(p)
    node.visible=false
    if(node===star){
      if(level.keyStar&&count===level.cookies.length)ui('#hint').textContent='金星到手！去找小兔'
      ui('#bonus').textContent='★'
      chime(1250)
    }else{
      ui('#score').textContent=++count
      stage?.unlock?.(count,time)
      chime(level.ordered?[392,494,587,784,988][count-1]:480+count*100)
      if(count===level.cookies.length){
        if(stage?.goal){
          stage.wake(true)
          ui('#hint').textContent=level.keyStar&&star.visible?'先拿金星，再找小兔！':'梦灯亮齐了，去找小兔！'
        }
        else finish()
      }
    }
  }
  const exit=stage?.contact?.(pos,time)
  if(exit){
    burst(pos)
    pos.copy(exit)
    checkpoint.copy(exit)
    party.reset()
    chime(720)
  }
}
const latest=best.findLastIndex(Boolean)
const next=latest>=0&&latest+1<levels.length?latest+1:best.findIndex(value=>!value)
start(next<0 ? levels.length-1 : next)
if(location.hash==='#lamp'){
  ui('#hint').textContent='★ 为宝宝熊赢 1 颗星星，就能回萌萌的家点亮星星夜灯啦 ♥'
  history.replaceState(null,'',location.pathname+location.search)
}
const target=new T.Vector3()
let last=performance.now()
function frame(now){
  let dt=Math.min(.1,(now-last)/1000)
  last=now
  if(!dialog.open&&!isCinemaOverlayOpen()){
    while(dt>0 && !dialog.open && !isCinemaOverlayOpen()){
      const slice=Math.min(dt,1/100)
      step(slice)
      dt-=slice
    }
    updateAttempt()
    const follow=clamp(1.5-camera.aspect*.64,.52,1)
    const focus=recovery ? new T.Vector3(pos.x,1,pos.z) : pos
    target.set(focus.x*(stage && camera.aspect>1.2 ? .22 : follow),(level.focusHeight??1.33)+focus.y*.68,focus.z*(level.lava ? .36 : .68))
    if(stage?.goal){
      target.y=(level.land?2.65:1.85)+Math.min(3,focus.y)*.24
      target.z=focus.z*.28
    }
    const distance=zoom*(camera.aspect<1 ? 1.1 : 1)
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(target)
    camera.lookAt(target)
    renderer.render(scene,camera)
    // Wait for the first victory jump and confetti before copying the WebGL buffer.
    if(reaction?.photo&&reaction.age>=.18){
      rememberMoment(...reaction.photo,canvas)
      reaction.photo=null
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
