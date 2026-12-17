import * as T from 'three'
import {travelActor,travelParty} from './travel-actors.js'
import {actorsReady} from './home-actors.js'
import {readSave,saveBay,names} from './world-save.js'
import {baySound} from './bay-sound.js'
import {bayEffects} from './bay-effects.js'
import {box,group} from './art.js'
import {archipelago,ground,deckAt,islandAt,limit} from './archipelago.js'
import {bayChart} from './bay-chart.js'
import {kit,coast} from './coast.js'
import {family,shells,treasures,updatePals,clues} from './pals.js'
import {weather} from './tide.js'
import {chimeHunt} from './bay-wish.js'
import {rememberMoment} from './memories.js'
import {upgradeScene,mountFloatingCinemaBar,MEDIA,createStoryCard,getUnlockState} from './cinema.js'

const ui=id=>document.getElementById(id)
const view=ui('view')
const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene()
upgradeScene(renderer,scene,{exposure:.92,envIntensity:.14})
mountFloatingCinemaBar({videoKey:'chime',videoLabel:'🎬 海浪风铃短片',galleryTab:'cinema',position:'top-left'})
{
  const pauseSec=ui('pause')
  if(pauseSec&&!ui('bayHeroArt')&&getUnlockState().worlds.bay){
    const card=createStoryCard({img:MEDIA.worlds.bay.img,caption:MEDIA.worlds.bay.caption,video:'chime'})
    card.id='bayHeroArt'
    pauseSec.prepend(card)
  }
}
const camera=new T.PerspectiveCamera(52,1,.055,160)
const openingYaw=()=>camera.aspect<.85?.38:.102
const openingTilt=()=>camera.aspect<.85?.11:.17
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.fov=camera.aspect<.85?65:52
  camera.updateProjectionMatrix()
}
onresize=resize
addEventListener('orientationchange',()=>{setTimeout(resize,90);setTimeout(resize,280)},{passive:true})
resize()
const clamp=T.MathUtils.clamp
const {solids,lamps,boats}=coast(scene)
const islandTick=archipelago(scene,kit,(x,z,w,d,top,kind)=>solids.push({x,z,w,d,top,kind}))
const sky=weather(scene,lamps)
const save=readSave()
const bear=travelActor(scene,save.player)
const playerName=names[save.player]
ui('face').setAttribute('aria-label',playerName)
if(save.guests.length)ui('chartHint').textContent='点名字看线索，点同行伙伴打招呼。'
const pos=bear.root.position
const sound=baySound()
function portrait(){
  const img=new Image()
  img.onload=()=>{
    const ctx=ui('face').getContext('2d')
    ctx.clearRect(0,0,144,144)
    ctx.drawImage(img,0,0,144,144)
  }
  img.src=MEDIA.portraits[save.player]||MEDIA.portraits[0]
}
portrait()

const seaLevel=-.69
function overlaps(b,x,z,padding=0){
  return Math.abs(x-b.x)<b.w/2+padding&&Math.abs(z-b.z)<b.d/2+padding
}
function roof(b,x,z){
  return b.top+1.13-.44*Math.abs(z-b.z)
}
function floor(x,z){
  let top=Math.max(seaLevel,ground(x,z),deckAt(x,z))
  for(const b of solids){
    if(b.kind==='tree'||!overlaps(b,x,z))continue
    top=Math.max(top,b.kind==='house'?roof(b,x,z):b.top)
  }
  return top
}
const party=travelParty(scene,bear,save.guests,floor)
const pals=family(scene,floor,save.player,party.members)
const fx=bayEffects(scene,bear,pals)
const drawShells=treasures(scene,floor)
const met=new Set(save.met)
const gold=new Set(save.shells)
let muted=save.muted
sound.setMuted(muted)
function updateScore(){
  ui('met').textContent=met.size+' / '+pals.length
  ui('gold').textContent=gold.size+' / '+shells.length
  ui('audio').textContent=muted?'音效已关':'音效已开'
  ui('mute').setAttribute('aria-pressed',String(muted))
  ui('mute').title=muted?'开启声音':'静音'
  if(met.size===pals.length){
    ui('souvenir').disabled=false
    ui('souvenir').textContent='保存海湾合照'
  }
}
updateScore()
let time=0,until=0,waveUntil=0,mode=0,target,nearby,speaking
let sitting=false,eatUntil=0
function sit(){
  if(swimming||climbing||vy!==0)return
  sitting=!sitting
  eatUntil=waveUntil=0
}
ui('sit').onclick=sit
function say(text,duration=3.5){
  ui('speech').textContent=text
  until=time+duration
}
function saveGame(audioPreference){
  updateScore()
  if(!saveBay([...met],[...gold],audioPreference))say('本次进度仅保存在当前页面')
}
function earn(set,i){
  if(set.has(i))return
  set.add(i)
  const isShell=set===gold
  const counter=ui(isShell?'gold':'met')
  counter.animate([{transform:'scale(1.45)',color:'#ffd459'},{transform:'scale(1)'}],{duration:460})
  if(isShell){
    sound.effect('shell')
    fx.burst('shell',pos.x,pos.y+1,pos.z,14)
    if(!speaking&&gold.size===1)say('金贝壳已放进背包，回家就能摆出来啦！',2.3)
  }
  if(set===met&&met.size===pals.length)say('伙伴们到齐啦！打开地图就能保存海湾合照。',5)
  if(met.size===pals.length&&gold.size===shells.length){
    sound.effect('finish')
    say('海湾大团圆！伙伴和贝壳都集齐啦，打开地图保存合照吧！',7)
  }
  saveGame()
  if(set===met&&met.size===1){
    lineup??=arrange()
    postcard(i)
    rememberMoment('bay-first','初遇'+pals[i].name,ui('card'))
  }
  if(set===met&&met.size===pals.length)familyPhoto()
}
function shareCookie(friend){
  return friend.id===0&&!swimming&&!climbing&&vy===0
}
function talk(friend=nearby){
  if(!friend&&byMailbox()){
    if(met.size)postOffice()
    else say('邮筒里有张便条「去和伙伴打个招呼，再来领你们的合影明信片吧！」')
    return
  }
  sitting=false
  speaking=friend
  waveUntil=time+1.4
  if(!friend){
    if(byBakery()){
      eatUntil=time+2.2
      say('咔嚓！刚出炉的蜂蜜饼干，里面还有巧克力豆。')
      sound.effect('cookie')
      return
    }
    say(playerName+'挥挥手，朝海湾喊了一声「你好呀！」',1.9)
    sound.effect('wave')
    return
  }
  if(target===friend)target=null
  const snack=shareCookie(friend)
  const message=friend.id===0&&!snack?'我给你留了一块蜂蜜饼干，等会儿一起吃吧！':friend.message
  say(friend.name+'「'+message+'」',4.5)
  eatUntil=snack?time+2.2:0
  sound.effect(snack?'cookie':'hello')
  fx.burst('heart',friend.x,friend.y+friend.size*1.63,friend.z,10)
  earn(met,friend.id)
}

const keys=new Set(),stick=new T.Vector2()
const dialog=document.querySelector('dialog')
let yaw,pitch,zoom,vy,jump,held,drag,climbing,swimming,intro
const velocity=new T.Vector2()
const motion={speed:0,vertical:0,turn:0,stop:0,land:0,idle:0}
let stride=0,grace=0,buffer=0,windup=0,range=0,viewY=0,back=0
function pauseSound(){
  sound.setPaused(dialog.open||document.hidden)
}
dialog.onclose=pauseSound
document.addEventListener('visibilitychange',pauseSound)
window.addEventListener('keydown',sound.unlock)
window.addEventListener('pointerdown',sound.unlock)
function clear(){
  keys.clear()
  stick.set(0,0)
  ui('stick').firstChild.style.transform=''
  jump=held=false
  drag=null
}
function home(){
  clear()
  pos.set(0,.68,10.9)
  bear.root.rotation.y=-.31
  party.reset()
  yaw=vy=until=waveUntil=eatUntil=stride=buffer=windup=back=0
  velocity.set(0,0)
  for(const key in motion)motion[key]=0
  speaking=nearby=null
  sitting=swimming=climbing=false
  viewY=pos.y
  range=6.15
  pitch=.28
  zoom=6.15
  intro=1
  dialog.close()
}
home()
let shellPhoto
const hunt=chimeHunt({scene,floor,save,say,fx,sound,onCollect(shell,count){
  if(count===1)shellPhoto=shell
}})
const drawChart=bayChart(solids,boats,shells,hunt)
function chart(big){
  drawChart(ui(big?'atlas':'mini'),big,pos,yaw-intro*openingYaw(),gold,pals,met,target)
}
function openPanel(map){
  clear()
  ui('post').hidden=true
  ui('guide').hidden=!map
  ui('pause').hidden=map
  document.querySelector('h2').textContent=map?'海湾寻友图':'萌萌的海湾'
  if(map){
    chart(true)
    hunt?.mapOptions(()=>{
      target=null
      dialog.close()
    })
    ui('list').replaceChildren()
    for(const friend of pals){
      const b=document.createElement('button')
      const done=met.has(friend.id)
      b.className=target===friend?'target':done?'done':''
      b.textContent=(target===friend?'取消 · ':done?'✓ ':'')+friend.name
      if(friend.companion)b.textContent+=' · 同行'
      b.onclick=()=>{
        dialog.close()
        if(friend.companion)talk(friend)
        else target=target===friend?null:friend
      }
      ui('list').append(b)
    }
  }
  dialog.showModal()
  pauseSound()
}
ui('map').onclick=ui('album').onclick=()=>openPanel(true)
ui('menu').onclick=()=>openPanel(false)
ui('resume').onclick=ui('close').onclick=()=>dialog.close()
ui('home').onclick=home
ui('talk').onclick=()=>talk()
ui('mute').onclick=ui('audio').onclick=()=>{
  muted=!muted
  saveGame(muted)
  sound.setMuted(muted)
  sound.effect('hello')
}
ui('light').onclick=()=>{
  mode=(mode+1)%3
  sky.change(mode)
  ui('phase').textContent=['晴天','黄昏','夜晚'][mode]
  ui('light').firstChild.textContent=['☀','◐','☾'][mode]
}
function download(canvas,name){
  sound.effect('photo')
  const link=document.createElement('a')
  link.download=name+'-'+Date.now()+'.png'
  link.href=canvas.toDataURL()
  link.click()
}
ui('photo').onclick=()=>{
  renderer.render(scene,camera)
  download(view,'萌萌的海湾')
}

// Keep the souvenir independent of the player's position, pose and screen orientation.
let lineup
const portraits=[]
let hero
function arrange(){
  const stage=group(scene,0,0,18)
  for(let i=0;i<10;i++)box(stage,i%2?0xd79a58:0xe3aa6a,0,.37,i*.46-2.1,8,.48,.45,0)
  box(stage,0xbb7245,0,.88,-1,8,.56,1.7,0)
  const actor=travelActor(stage,save.player)
  actor.animate(2,0,false,false,false,'wave')
  hero=actor.root
  hero.position.set(0,1.16,-.79)
  const rows=[[6,5,0,4,1,9],[10,2,8,7,3,11]]
  // When Baby Bear leads, the taller Mengmeng needs a back-row spot.
  if(save.player===3){
    rows[0][1]=2
    rows[1][1]=5
  }
  rows.forEach((ids,row)=>{
    ids.forEach((id,col)=>{
      const friend=pals[id].portrait()
      portraits[id]=friend
      const x=row===0?[-3.22,-2.24,-1.17,1.17,2.3,3.31][col]:(col-2.5)*1.04
      friend.position.set(x,row===0?1.16:.61,row===0?-.79:.68)
      friend.rotation.y=-x*.12
      stage.add(friend)
    })
  })
  return stage
}
function capture(lens,width,height,receive){
  const hidden=[bear.root,fx.root,...pals.map(f=>f.root)].filter(o=>o.visible)
  try{
    hidden.forEach(o=>o.visible=false)
    lineup.visible=true
    renderer.setPixelRatio(1)
    renderer.setSize(width,height,false)
    sky.tick(time,lens.position)
    renderer.render(scene,lens)
    receive()
  }finally{
    lineup.visible=false
    hidden.forEach(o=>o.visible=true)
    resize()
    sky.tick(time,pos)
    renderer.render(scene,camera)
  }
}
function familyPhoto(downloadCopy=false){
  lineup??=arrange()
  const lens=new T.PerspectiveCamera(35,1.6,.05,160)
  lens.position.set(0,3.1,26.75)
  lens.lookAt(0,2.47,18)
  capture(lens,1920,1200,()=>{
    rememberMoment('bay-family','海湾大团圆',view)
    if(downloadCopy)download(view,playerName+'和小伙伴们')
  })
}
ui('souvenir').onclick=()=>familyPhoto(true)

function postOffice(){
  clear()
  ui('guide').hidden=ui('pause').hidden=true
  ui('post').hidden=false
  document.querySelector('h2').textContent='贝壳邮局'
  const list=ui('stamps')
  list.replaceChildren()
  lineup??=arrange()
  for(const id of [...met].reverse()){
    const button=document.createElement('button')
    button.textContent=pals[id].name
    button.onclick=()=>{
      for(const b of list.children)b.setAttribute('aria-pressed',String(b===button))
      postcard(id)
      ui('keep').onclick=()=>download(ui('card'),playerName+'和'+pals[id].name)
    }
    list.append(button)
  }
  list.firstChild.click()
  dialog.showModal()
  pauseSound()
}

function postcard(id){
  const card=ui('card'),ctx=card.getContext('2d')
  const lens=new T.PerspectiveCamera(37,1.8,.05,160)
  lens.position.set(0,2.65,22.8)
  lens.lookAt(0,2.46,17.21)
  const guest=portraits[id]
  const place=guest.position.clone(),angle=guest.rotation.y
  try{
    for(const f of portraits)f.visible=f===guest
    hero.position.x=.61
    guest.position.set(-.61,1.16+(id===7?.17:0),-.79)
    guest.rotation.y=.16
    ctx.fillStyle='#fff7e4'
    ctx.fillRect(0,0,1500,1040)
    for(let x=0;x<1500;x+=70){
      ctx.fillStyle=x%140?'#25959f':'#ed6549'
      ctx.fillRect(x,0,54,12)
      ctx.fillRect(x,1028,54,12)
    }
    capture(lens,1440,800,()=>ctx.drawImage(view,30,39))
    ctx.fillStyle='#1e4e56'
    ctx.font='bold 50px Microsoft YaHei, sans-serif'
    ctx.fillText(playerName+'和'+pals[id].name,48,920)
    ctx.font='36px Microsoft YaHei, sans-serif'
    ctx.fillText(pals[id].message,48,985,1360)
    ctx.font='bold 34px Microsoft YaHei, sans-serif'
    ctx.fillStyle='#b44d39'
    ctx.fillText('风铃码头   ·   贝壳邮局',1075,914)
  }finally{
    hero.position.x=0
    guest.position.copy(place)
    guest.rotation.y=angle
    for(const f of portraits)f.visible=true
  }
}
onblur=clear
onkeydown=e=>{
  if(dialog.open||e.repeat)return
  if(e.code==='Space')e.preventDefault()
  if(e.code==='Escape'){
    e.preventDefault()
    openPanel(false)
  }
  if(e.code==='KeyM')openPanel(true)
  if(e.code==='KeyP')ui('photo').click()
  if(e.code==='KeyE')return talk()
  if(e.code==='KeyC')sit()
  if(e.code==='KeyQ'&&!sitting){
    yaw=bear.root.rotation.y+Math.PI
    pitch=.28
    intro=0
  }
  if(e.code==='Space')jump=true
  keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
const viewTouches=new Map()
let viewPinch=null
view.onpointerdown=e=>{
  yaw-=intro*openingYaw()
  pitch-=intro*openingTilt()
  intro=0
  view.setPointerCapture(e.pointerId)
  viewTouches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(viewTouches.size===2){
    const [a,b]=[...viewTouches.values()]
    viewPinch=Math.hypot(a.x-b.x,a.y-b.y)
    drag=null
  }else{
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
}
view.onpointermove=e=>{
  const pt=viewTouches.get(e.pointerId)
  if(pt){pt.x=e.clientX;pt.y=e.clientY}
  if(viewTouches.size>=2){
    const [a,b]=[...viewTouches.values()]
    const d=Math.hypot(a.x-b.x,a.y-b.y)
    if(viewPinch)zoom=clamp(zoom-(d-viewPinch)*.025,3.3,12)
    viewPinch=d
    return
  }
  if(drag?.id!==e.pointerId)return
  yaw-=(e.clientX-drag.x)*.006
  pitch=clamp(pitch+(e.clientY-drag.y)*.005,.025,1.32)
  drag.x=e.clientX
  drag.y=e.clientY
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
  viewTouches.delete(e.pointerId)
  if(viewTouches.size<2)viewPinch=null
  if(drag?.id===e.pointerId)drag=null
}
view.onwheel=e=>zoom=clamp(zoom+e.deltaY*.004,3.3,12)
const pad=ui('stick')
function steer(e){
  if(!pad.hasPointerCapture(e.pointerId))return
  const r=pad.getBoundingClientRect()
  stick.set(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2).divideScalar(39).clampLength(0,1)
  pad.firstChild.style.transform='translate('+stick.x*32+'px,'+stick.y*32+'px)'
}
pad.onpointerdown=e=>{
  pad.setPointerCapture(e.pointerId)
  steer(e)
}
pad.onpointermove=steer
pad.onlostpointercapture=()=>{
  stick.set(0,0)
  pad.firstChild.style.transform=''
}
ui('jump').onpointerdown=e=>{
  e.currentTarget.setPointerCapture(e.pointerId)
  jump=held=true
}
ui('jump').onlostpointercapture=()=>held=false


const direction=new T.Vector2()
const pressed=(...codes)=>Number(codes.some(code=>keys.has(code)))
const distance=(x,z)=>Math.hypot(pos.x-x,pos.z-z)
const byMailbox=()=>pos.y<1.7&&distance(1.14,-8.69)<2.12
const byBakery=()=>pos.y<1.7&&distance(-4.9,-1.55)<2.35

const {damp}=T.MathUtils
function surfaceType(){
  if(swimming)return 'water'
  if(Math.abs(pos.x)<2.3&&pos.z>=0&&pos.z<=16)return 'wood'
  if(deckAt(pos.x,pos.z)>0)return 'wood'
  if(islandAt(pos.x,pos.z))return 'grass'
  if(pos.y>3)return 'stone'
  if(pos.z<-16||pos.x>5||pos.x<-16&&pos.z>-4)return 'grass'
  return 'stone'
}
function advance(axis,delta,ground){
  if(!delta)return
  const x=pos.x+(axis==='x'?delta:0),z=pos.z+(axis==='z'?delta:0)
  for(const b of solids){
    if(!overlaps(b,x,z,b.kind==='step'?0:.23))continue
    if(Math.abs(pos[axis]-b[axis])<=Math.abs(pos[axis]+delta-b[axis]))continue
    const top=b.kind==='house'?roof(b,x,z):b.top
    if(top<=pos.y+.32||overlaps(b,pos.x,pos.z))continue
    const shore=ground===seaLevel&&['land','dock','boat'].includes(b.kind)
    if(b.kind!=='tree'&&(held||keys.has('Space')||shore))climbing=true
    return
  }
  pos[axis]=clamp(pos[axis]+delta,-limit,limit)
}
function move(dt){
  direction.set(stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
    stick.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')).clampLength(0,1)
  const walking=direction.length()>.08
  const running=pressed('ShiftLeft','ShiftRight')||stick.length()>.92
  const speed=swimming?3.9:running?7.6:4.45
  const ground=floor(pos.x,pos.z)
  const grounded=pos.y<=ground+.025&&vy<=0
  if(walking||jump){
    intro=damp(intro,0,4,dt)
    sitting=false
    if(walking||swimming)eatUntil=0
  }
  if(!walking)direction.set(0,0)
  const acceleration=swimming?7:!grounded?6:walking?14:19
  const dx=(direction.x*Math.cos(yaw)+direction.y*Math.sin(yaw))*speed
  const dz=(direction.y*Math.cos(yaw)-direction.x*Math.sin(yaw))*speed
  if(!walking&&velocity.length()>3)motion.stop=Math.max(motion.stop,velocity.length()/8)
  velocity.x=damp(velocity.x,dx,acceleration,dt)
  velocity.y=damp(velocity.y,dz,acceleration,dt)
  if(velocity.length()<.025)velocity.set(0,0)

  // A short input buffer and grace period let a jump straddle a roof edge.
  grace=grounded?.11:grace-dt
  buffer=jump?.15:buffer-dt
  jump=false
  if(windup>0){
    windup-=dt
    if(windup<=0){
      vy=9.4
      grace=0
      sound.effect('jump')
    }
  }else if(grace>0&&buffer>0){
    buffer=0
    windup=.058
    motion.land=.84
  }
  const oldX=pos.x,oldZ=pos.z
  climbing=false
  advance('x',velocity.x*dt,ground)
  advance('z',velocity.y*dt,ground)
  if(climbing)vy=Math.max(4.8,vy)
  else vy-=22*dt
  const surface=floor(pos.x,pos.z)
  pos.y+=vy*dt
  if(pos.y<=surface||(grounded&&vy<0&&pos.y-surface<.14)){
    pos.y=surface
    if(vy<-4.2&&surface>=0){
      motion.land=Math.min(1,-vy/9)
      sound.effect('land')
      fx.burst('dust',pos.x,surface+.06,pos.z,8)
    }
    vy=0
  }
  if(!swimming&&pos.y<-.46){
    fx.burst('water',pos.x,.06,pos.z,22)
    sound.effect('splash')
  }
  swimming=pos.y<-.46
  const travel=Math.hypot(pos.x-oldX,pos.z-oldZ)
  motion.speed=climbing?3.9:travel/dt
  motion.vertical=vy
  motion.stop=damp(motion.stop,0,9,dt)
  motion.land=damp(motion.land,0,10,dt)
  motion.turn=0
  let facing=bear.root.rotation.y
  if(walking)facing=Math.atan2(dx,dz)
  else if(time<eatUntil)facing=yaw-(speaking ? .39 : 0)
  else if(speaking&&time<until)facing=Math.atan2(speaking.x-pos.x,speaking.z-pos.z)
  else if(sitting)facing=yaw-intro*openingYaw()
  const turn=facing-bear.root.rotation.y
  motion.turn=Math.atan2(Math.sin(turn),Math.cos(turn))
  bear.root.rotation.y+=motion.turn*(1-Math.exp(-dt*(walking?15:7)))
  let action=''
  if(swimming)action='swim'
  else if(climbing)action='climb'
  else if(sitting)action='sit'
  else if(time<eatUntil)action='eat'
  else if(time<waveUntil)action='wave'
  motion.idle=walking||action||vy!==0?0:motion.idle+dt
  bear.animate(time,dt,walking,!swimming&&!climbing&&vy!==0,false,action,motion)
  if(vy===0||swimming){
    stride+=travel
    if(stride>=(swimming?1.25:running?1.54:1.16)){
      sound.step(surfaceType(),running)
      stride=0
    }
  }
}
function encounters(dt){
  if(time>until)speaking=null
  updatePals(pals,pos,time,dt,speaking,floor)
  let closest=2.35
  nearby=null
  for(const f of pals){
    if(f.companion)continue
    const r=distance(f.x,f.z)
    if(r<closest&&Math.abs(pos.y-f.y)<1.9){
      closest=r
      nearby=f
    }
  }
  let label=''
  if(!nearby&&!byBakery()&&!byMailbox()){
    nearby=pals.find(f=>f.companion&&!met.has(f.id)&&distance(f.x,f.z)<2.35&&Math.abs(pos.y-f.y)<1.9)
  }
  if(nearby)label='和'+nearby.name+(shareCookie(nearby)?'吃饼干':'打招呼')
  else if(byBakery())label='尝一块蜂蜜饼干'
  else if(byMailbox())label='打开红邮筒'
  ui('talk').hidden=!label||time<Math.max(waveUntil,eatUntil)
  if(ui('talk').textContent!==label)ui('talk').textContent=label
  shells.forEach(([x,z],i)=>{
    if(!gold.has(i)&&distance(x,z)<1.09&&Math.abs(pos.y-floor(x,z))<1.9)earn(gold,i)
  })
  drawShells(time,gold)
  const shell=hunt?.update(time,pos,yaw,!!target)
  const destination=target??shell
  ui('pointer').hidden=!destination
  if(target&&!met.has(target.id)){
    ui('arrow').textContent='✦'
    ui('arrow').style.transform=''
    ui('arrow').style.color=''
    ui('pointer').lastChild.textContent=target.name+' · '+clues[target.id]
  }else if(destination){
    ui('arrow').textContent='➤'
    const {x,z,name}=destination
    const angle=Math.atan2(z-pos.z,x-pos.x)+yaw-intro*openingYaw()
    ui('arrow').style.transform='rotate('+angle+'rad)'
    ui('arrow').style.color=destination.color??''
    ui('pointer').lastChild.textContent=name+' '+Math.ceil(distance(x,z))+' m'
  }
  ui('speech').hidden=time>until
  ui('sit').disabled=swimming||climbing||vy!==0
  if(ui('sit').getAttribute('aria-pressed')!==String(sitting)){
    ui('sit').setAttribute('aria-pressed',String(sitting))
    ui('sit').title=sitting?'站起来 (C)':'坐下休息 (C)'
    ui('sit').lastChild.textContent=sitting?'起身':'坐下'
  }
}
const focus=new T.Vector3(),offset=new T.Vector3()
function follow(dt){
  viewY=damp(viewY,pos.y,vy>0?12:17,dt)
  focus.set(pos.x,Math.max(pos.y-.45,viewY)+1.16,pos.z)
  const angle=yaw-intro*openingYaw()
  const tilt=pitch-intro*openingTilt()
  offset.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt))
  back=damp(back,clamp((motion.speed-4.5)*.26,0,.8),4,dt)
  let limit=zoom+back
  for(let r=.45;r<limit;r+=.14){
    const x=focus.x+offset.x*r,z=focus.z+offset.z*r
    const obstructed=solids.some(b=>{
      const tree=b.kind==='tree'
      const canopy=tree&&(Math.abs(b.x)>23||Math.abs(b.z)>25)
      if(canopy||!overlaps(b,x,z,tree?.46:.15))return false
      const top=b.kind==='house'?roof(b,x,z):b.top
      return top>focus.y+offset.y*r
    })
    if(obstructed||ground(x,z)+.34>focus.y+offset.y*r){
      limit=Math.max(.28,r-.2)
      break
    }
  }
  range=Math.min(limit,damp(range,limit,6,dt))
  offset.multiplyScalar(range)
  offset.y+=Math.max(0,4.35-range)*.94
  camera.position.copy(focus).add(offset)
  camera.lookAt(focus)
}

function location(){
  const island=islandAt(pos.x,pos.z)
  if(island)return island.name
  if(deckAt(pos.x,pos.z)>0)return '跨海木桥'
  if(swimming)return '浅水湾'
  if(pos.y>3)return '红瓦屋顶'
  if(pos.x>11&&pos.z>4)return '贝壳岛'
  if(pos.x>5)return '灯塔岬'
  if(pos.z<-15)return '山顶花园'
  if(pos.x<-5&&pos.z>0)return '面包店街角'
  return pos.z>0?'风铃码头':'海风小镇'
}
let last=performance.now(),nextChart=0
function frame(ms){
  requestAnimationFrame(frame)
  const dt=Math.min(.09,(ms-last)/1000)
  last=ms
  if(dialog.open||document.hidden||dt<=0)return
  time+=dt
  const steps=Math.ceil(dt/.016)
  for(let i=0;i<steps;i++)move(dt/steps)
  party.update(time,dt)
  encounters(dt)
  islandTick(time,pos)
  sky.tick(time,pos)
  boats.forEach((boat,i)=>{
    boat.rotation.z=Math.sin(time*1.4+i)*.063
    boat.position.y=.09*Math.sin(time*2+i)
  })
  fx.update(dt,time,floor,swimming,motion.speed,eatUntil-time)
  sound.update(dt,swimming?1:clamp((pos.z+9)/19,.1,.87),mode)
  follow(dt)
  if(time>=nextChart){
    chart(false)
    ui('area').textContent=location()
    nextChart=time+.075
  }
  if(shellPhoto){
    // Lift the keepsake above the player's shoulder just for the souvenir shot.
    const {root}=shellPhoto.model
    root.position.copy(pos)
    root.position.y+=bear.height-.08
    root.position.x+=Math.cos(yaw)*.77
    root.position.z-=Math.sin(yaw)*.77
    root.visible=true
    renderer.render(scene,camera)
    rememberMoment('bay-shell','第一枚彩贝 · '+shellPhoto.name,view)
    root.visible=false
    shellPhoto=null
  }
  renderer.render(scene,camera)
}
requestAnimationFrame(frame)

