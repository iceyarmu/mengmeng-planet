import * as T from 'three'
import {travelActor,travelParty} from './travel-actors.js'
import {createTravelLiving} from './travel-living.js'
import {actorsReady} from './home-actors.js'
import {readSave,saveBay,recordTrip,names} from './world-save.js'
import {baySound} from './bay-sound.js'
import {bayEffects} from './bay-effects.js'
import {box,group} from './art.js'
import {archipelago,ground,deckAt,islandAt,limit} from './archipelago.js'
import {bayChart} from './bay-chart.js'
import {kit,coast} from './coast.js'
import {family,shells,treasures,updatePals,clues} from './pals.js'
import {weather} from './tide.js'
import {chimeHunt} from './bay-wish.js'
import {createBayInteract} from './bay-interact.js'
import {createBayInteriors,INTERIOR_Y} from './bay-interiors.js'
import {createBayNature} from './bay-nature.js'
import {rememberMoment} from './memories.js'
import {upgradeScene,mountFloatingCinemaBar,MEDIA,createStoryCard,getUnlockState,syncCollectionBadges,isCinemaOverlayOpen} from './cinema.js'

const ui=id=>document.getElementById(id)
const view=ui('view')
const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance'})
let contextLost=false
view.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  contextLost=true
  say('画面正在恢复中，请稍候…',4)
})
view.addEventListener('webglcontextrestored',()=>{
  contextLost=false
  resize()
  say('画面已恢复 ✨',2.4)
})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene()
upgradeScene(renderer,scene,{exposure:.92,envIntensity:.14})
mountFloatingCinemaBar({videoKey:'chime',videoLabel:'🎬 海浪风铃短片',galleryTab:'cinema',position:'top-left'})
function ensureBayCard(){
  const pauseSec=ui('pause')
  if(pauseSec&&!ui('bayHeroArt')&&getUnlockState().worlds.bay){
    const card=createStoryCard({img:MEDIA.worlds.bay.img,caption:MEDIA.worlds.bay.caption,video:'chime'})
    card.id='bayHeroArt'
    pauseSec.prepend(card)
  }
}
ensureBayCard()
const camera=new T.PerspectiveCamera(52,1,.055,160)
const openingYaw=()=>camera.aspect<.85?.38:.102
const openingTilt=()=>camera.aspect<.85?.11:.17
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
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
const islandTick=archipelago(scene,kit,(x,z,w,d,top,kind,axis)=>solids.push({x,z,w,d,top,kind,axis}))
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
  const slope=b.axis==='x'?.52:.44
  const dist=b.axis==='x'?Math.abs(x-b.x):Math.abs(z-b.z)
  return b.top+1.13-slope*dist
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
const travelLiving=createTravelLiving([bear,...party.members])
recordTrip('bay')
const pals=family(scene,floor,save.player,party.members)
const fx=bayEffects(scene,bear,pals,party.members)
const drawShells=treasures(scene,floor)
const met=new Set(save.met)
const gold=new Set(save.shells)
let muted=save.muted
sound.setMuted(muted)
let interact,interiors,nature
function updateScore(){
  ui('met').textContent=met.size+' / '+pals.length
  ui('gold').textContent=gold.size+' / '+shells.length
  if(interact&&ui('wonders')){
    const w=interact.wonderSummary()
    ui('wonders').textContent=w.found.size+'/'+w.total
  }
  ui('audio').textContent=muted?'音效已关':'音效已开'
  ui('mute').setAttribute('aria-pressed',String(muted))
  ui('mute').title=muted?'开启声音':'静音'
  if(met.size===pals.length){
    ui('souvenir').disabled=false
    ui('souvenir').textContent='保存海湾合照'
  }
}
updateScore()
let time=0,until=0,waveUntil=0,mode=0,target,nearby,nearbySpot,nearbyDoor,nearbyIndoor,nearbyNature,speaking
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
    recordTrip('bay',`捡到了第 ${gold.size} 枚金贝壳`)
    const speaker=party.members[0]??bear
    travelLiving.cheer(speaker,'哇！亮晶晶的金贝壳 ✨',{mood:'happy',voice:'happy',fx:'✨',duration:3.0})
    if(!speaking&&gold.size===1)say('金贝壳已放进背包，回家就能摆出来啦！',2.3)
  }else{
    recordTrip('bay',`遇见了${pals[i]?.name??'海湾伙伴'}`)
    const speaker=party.members[0]??bear
    travelLiving.cheer(speaker,`认识新朋友 ${pals[i]?.name??''} 啦 ♥`,{mood:'happy',voice:'greet',fx:'♥',duration:3.0})
  }
  if(set===met&&met.size===pals.length)say('伙伴们到齐啦！打开地图就能保存海湾合照。',5)
  if(met.size===pals.length&&gold.size===shells.length){
    sound.effect('finish')
    say('海湾大团圆！伙伴和贝壳都集齐啦，打开地图保存合照吧！',7)
  }
  saveGame()
  syncCollectionBadges()
  ensureBayCard()
  if(set===met&&met.size===1){
    const firstId=i
    requestAnimationFrame(()=>{
      if(contextLost)return
      try{
        lineup??=arrange()
        postcard(firstId)
        rememberMoment('bay-first','初遇'+pals[firstId].name,ui('card')).catch(()=>{})
      }catch{}
    })
  }
  if(set===met&&met.size===pals.length){
    requestAnimationFrame(()=>{if(!contextLost)try{familyPhoto()}catch{}})
  }
}
function shareCookie(friend){
  return friend.id===0&&!swimming&&!climbing&&vy===0
}
function talk(friend=nearby){
  if(interiors?.inside){
    const ip=interiors.nearestIndoorProp(pos)
    if(ip){ip.action();return}
    say('走到屋里发光的家具或门口地毯旁，按 E 即可互动或出门 🏡',2.4)
    return
  }
  if(interact?.scoping){interact.exitScope();return}
  if(interact?.sailing){interact.leaveBoat();return}
  if(interact?.outdoorPosing){interact.clearOutdoorPose();return}
  if(!friend&&byMailbox()){
    if(met.size)postOffice()
    else say('邮筒里有张便条「去和伙伴打个招呼，再来领你们的合影明信片吧！」')
    return
  }
  if(!friend&&nearbyDoor){
    yaw=0
    pitch=.34
    interiors.enterInterior(nearbyDoor)
    return
  }
  if(!friend&&nearbySpot&&interact?.triggerSpot(nearbySpot,time))return
  if(!friend&&nearbyNature&&nature?.triggerNature(nearbyNature,time))return
  sitting=false
  speaking=friend
  waveUntil=time+1.4
  if(!friend){
    say(playerName+'挥挥手，朝海湾喊了一声「你好呀！」',1.9)
    travelLiving.cheer(bear,'海风吹得好舒服，你好呀！ 🌊',{mood:'happy',voice:'greet',fx:'♪',duration:2.6})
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
  if(interiors?.inside)interiors.exitInterior()
  interact?.reset()
  dialog.close()
}
interact=createBayInteract({
  scene,bear,party,pals,boats,solids,floor,ground,deckAt,limit,
  fx,sound,say,
  onEat(sec){eatUntil=time+sec},
  onSit(v){sitting=v},
  onBounce(v){vy=v;sitting=false},
  onWonderChange(){updateScore()},
  onSurfUi(has,equipped,active){
    const btn=ui('surfBtn')
    if(!btn)return
    btn.hidden=!has
    btn.setAttribute('aria-pressed',String(equipped))
    btn.lastChild.textContent=active?'冲浪中':equipped?'收起板':'冲浪板'
  },
  playerIndex:save.player
})
interiors=createBayInteriors({
  scene,bear,party,ground,fx,sound,say,
  onEat(sec){eatUntil=time+sec},
  onOpenPostOffice(){
    if(met.size)postOffice()
    else say('邮局里还没收到明信片呢！先出门和 1 位伙伴打招呼再来领合影吧 📮',3.5)
  },
  onEquipSurf(on){
    interact.setSurfEquipped(on,true)
    interact.unlockWonder('surfboard','在海湾店里拿到了专属彩色冲浪板，冲向海浪立姿滑行！')
  },
  onBubbles(){interact.blowBubbles(time)},
  onWonder(id,txt){interact.unlockWonder(id,txt)}
})
nature=createBayNature({
  scene,bear,party,floor,ground,fx,sound,say,
  onEat(sec){eatUntil=time+sec},
  onBounce(v){vy=v;sitting=false},
  onWonder(id,txt){interact.unlockWonder(id,txt)},
  onNatureChange(){updateScore()},
  onCheer(text){
    const speaker=party.members[0]??bear
    travelLiving.cheer(speaker,text,{mood:'happy',voice:'happy',fx:'✨',duration:3.2})
  },
  playerIndex:save.player
})
updateScore()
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
  if(!map)ensureBayCard()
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
    const wInfo=interact.wonderSummary()
    if(ui('wonderCount'))ui('wonderCount').textContent=wInfo.found.size+' / '+wInfo.total
    if(ui('wonderList')){
      ui('wonderList').replaceChildren()
      for(const w of wInfo.list){
        const done=wInfo.found.has(w.id)
        const btn=document.createElement('button')
        btn.type='button'
        btn.className=done?'done':''
        btn.textContent=(done?'✓ ':'○ ')+w.icon+' '+w.name
        btn.onclick=()=>{
          ui('chartHint').textContent=w.icon+' '+w.name+'（'+w.place+'）'+(done?' · 已体验！':' · 去那里逛逛按 E 或触碰即可触发！')
        }
        ui('wonderList').append(btn)
      }
    }
    const nInfo=nature.natureSummary()
    if(ui('natureCount'))ui('natureCount').textContent=nInfo.found.size+' / '+nInfo.total
    if(ui('natureList')){
      ui('natureList').replaceChildren()
      for(const item of nInfo.list){
        const done=nInfo.found.has(item.id)
        const btn=document.createElement('button')
        btn.type='button'
        btn.className=done?'done':''
        btn.textContent=(done?'✓ ':'○ ')+item.icon+' '+item.name
        btn.onclick=()=>{
          if(done){
            nature.playMineralNote(item.id)
            if(item.crown){
              nature.wearCrown(item.crown)
              ui('chartHint').textContent=item.icon+' 已换戴「'+nInfo.crowns[item.crown].label+'」！'+item.desc
            }else{
              ui('chartHint').textContent=item.icon+' '+item.name+'（'+item.place+'）· '+item.desc
            }
          }else{
            ui('chartHint').textContent=item.icon+' '+item.name+' · 线索：去「'+item.place+'」逛逛按 E 收集！'
          }
          if(ui('crownBtn'))ui('crownBtn').hidden=!nature.crownStyle
        }
        ui('natureList').append(btn)
      }
    }
    if(ui('crownBtn')){
      ui('crownBtn').hidden=!nature.crownStyle
      ui('crownBtn').onclick=()=>{
        nature.wearCrown('')
        ui('crownBtn').hidden=true
        ui('chartHint').textContent='已摘下头顶花环，点上方已收集的花朵即可重新佩戴！'
      }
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
ui('bubble').onclick=()=>interact.handleFunKey(time)
ui('surfBtn').onclick=()=>{if(interact.hasSurfboard)interact.setSurfEquipped(!interact.surfEquipped)}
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
ui('photo').onclick=async ()=>{
  renderer.render(scene,camera)
  sound.effect('photo')
  const place=location()
  const status=await rememberMoment('snap-'+Date.now(),'萌萌的海湾 · '+place,view)
  if(status==='saved')say('拍照成功！已存入成长相册 📷（回家可看或挂画架）',3.2)
  else if(status==='full')download(view,'萌萌的海湾-'+place)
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
  if(contextLost||renderer.getContext()?.isContextLost?.())return
  const hidden=[bear.root,fx.root,...party.members.map(m=>m.root),...pals.map(f=>f.root)].filter(o=>o.visible)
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
    capture(lens,1080,600,()=>ctx.drawImage(view,30,39,1440,800))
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
    if(interact.scoping)return interact.exitScope()
    if(interiors.inside)return interiors.exitInterior()
    openPanel(false)
  }
  if(e.code==='KeyM'&&!interact.scoping)openPanel(true)
  if(e.code==='KeyP'&&!interact.scoping)ui('photo').click()
  if(e.code==='KeyE')return talk()
  if(e.code==='KeyF'&&!interact.scoping)return interact.handleFunKey(time)
  if(e.code==='KeyR'&&!interact.scoping&&interact.hasSurfboard)return interact.setSurfEquipped(!interact.surfEquipped)
  if(e.code==='KeyC'&&!interact.sailing&&!interact.scoping&&!interiors.inside&&!interact.outdoorPosing)sit()
  if(e.code==='KeyQ'&&!sitting&&!interact.scoping){
    yaw=bear.root.rotation.y+Math.PI
    pitch=.28
    intro=0
  }
  if(e.code==='Space'){
    if(interact.scoping)return interact.exitScope()
    if(interact.sailing)return interact.leaveBoat()
    if(interact.outdoorPosing)return interact.clearOutdoorPose()
    if(interiors.isPosing)return interiors.clearPose()
    jump=true
  }
  keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
let scopeDragX=0,scopeDragY=0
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
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:0}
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
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.moved+=Math.hypot(dx,dy)
  if(interact.scoping){
    scopeDragX+=dx
    scopeDragY+=dy
  }else{
    yaw-=dx*.006
    pitch=clamp(pitch+dy*.005,.025,1.32)
  }
  drag.x=e.clientX
  drag.y=e.clientY
}
view.onpointerup=e=>{
  viewTouches.delete(e.pointerId)
  if(viewTouches.size<2)viewPinch=null
  if(drag?.id===e.pointerId&&drag.moved<9){
    interact.petAt(e.clientX,e.clientY,camera,time)
  }
  if(drag?.id===e.pointerId)drag=null
}
view.onpointercancel=view.onlostpointercapture=e=>{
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
function surfFloor(x,z){
  const f=floor(x,z)
  return interact?.surfEquipped&&f<-.08 ? .14 : f
}
function advance(axis,delta,ground){
  if(!delta)return
  const x=pos.x+(axis==='x'?delta:0),z=pos.z+(axis==='z'?delta:0)
  for(const b of solids){
    if(!overlaps(b,x,z,b.kind==='step'?0:.23))continue
    if(Math.abs(pos[axis]-b[axis])<=Math.abs(pos[axis]+delta-b[axis]))continue
    const top=b.kind==='house'?roof(b,x,z):b.top
    if(top<=pos.y+.32||overlaps(b,pos.x,pos.z))continue
    const onWater=ground===seaLevel||(interact?.surfEquipped&&floor(pos.x,pos.z)<-.08)
    const shore=onWater&&['land','dock','boat'].includes(b.kind)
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
  const rawGround=floor(pos.x,pos.z)
  const surfingWater=interact.surfEquipped&&rawGround<-.08
  const speed=surfingWater?(running?12.2:9.8):swimming?3.9:running?7.6:4.45
  const ground=surfFloor(pos.x,pos.z)
  const grounded=pos.y<=ground+.04&&vy<=0
  if(walking||jump){
    intro=damp(intro,0,4,dt)
    sitting=false
    if(walking||swimming||surfingWater)eatUntil=0
  }
  if(!walking)direction.set(0,0)
  const acceleration=surfingWater?5.5:swimming?7:!grounded?6:walking?14:19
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
      vy=surfingWater?10.6:9.4
      grace=0
      if(surfingWater)interact.triggerSurfFlip()
      else sound.effect('jump')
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
  const surface=surfFloor(pos.x,pos.z)
  const nowOverWater=floor(pos.x,pos.z)<-.08
  pos.y+=vy*dt
  if(pos.y<=surface||(grounded&&vy<0&&pos.y-surface<.14)){
    pos.y=surface
    if(vy<-4.2){
      motion.land=Math.min(1,-vy/9)
      if(nowOverWater&&interact.surfEquipped){
        sound.effect('splash')
        fx.burst('water',pos.x,.08,pos.z,18)
      }else if(surface>=0){
        sound.effect('land')
        fx.burst('dust',pos.x,surface+.06,pos.z,8)
      }
    }
    vy=0
  }
  const nextSwimming=!interact.surfEquipped&&pos.y<-.46
  if(!swimming&&nextSwimming){
    fx.burst('water',pos.x,.06,pos.z,22)
    sound.effect('splash')
  }
  swimming=nextSwimming
  const surfingNow=interact.surfEquipped&&nowOverWater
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
  if(surfingNow)action='surf'
  else if(swimming)action='swim'
  else if(climbing)action='climb'
  else if(sitting)action='sit'
  else if(time<eatUntil)action='eat'
  else if(time<waveUntil)action='wave'
  motion.idle=walking||action||vy!==0?0:motion.idle+dt
  bear.animate(time,dt,walking,!swimming&&!climbing&&!surfingNow&&vy!==0,false,action,motion)
  if(vy===0||swimming){
    stride+=travel
    if(stride>=(surfingNow?2.4:swimming?1.25:running?1.54:1.16)){
      sound.step(surfingNow?'water':surfaceType(),running)
      stride=0
    }
  }
}
function encounters(dt){
  if(time>until)speaking=null
  if(interiors.inside){
    nearby=nearbySpot=nearbyDoor=nearbyNature=null
    nearbyIndoor=interiors.nearestIndoorProp(pos)
    const label=nearbyIndoor?.prompt??''
    ui('talk').hidden=!label
    if(ui('talk').textContent!==label)ui('talk').textContent=label
    ui('speech').hidden=time>until
    ui('pointer').hidden=true
    ui('sit').disabled=true
    return
  }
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
  nearbySpot=interact.nearestSpot(pos)
  nearbyDoor=interiors.nearestDoor(pos)
  nearbyNature=nature.nearestNature(pos,time)
  // Closest target wins between nearby pal, enterable house door, interactive landmark, and nature!
  if(nearby&&nearbySpot&&nearbySpot.x!==undefined){
    const dPal=distance(nearby.x,nearby.z)
    const dSpot=distance(nearbySpot.x,nearbySpot.z)
    if(dSpot+.35<dPal)nearby=null
  }
  if(nearby&&nearbyDoor){
    const dPal=distance(nearby.x,nearby.z)
    const dDoor=distance(nearbyDoor.x,nearbyDoor.z)
    if(dDoor+.25<dPal)nearby=null
  }
  if(nearby&&nearbyNature){
    const dPal=distance(nearby.x,nearby.z)
    const dNat=distance(nearbyNature.x,nearbyNature.z)
    if(dNat+.4<dPal)nearby=null
  }
  if(nearbyDoor&&nearbySpot&&nearbySpot.x!==undefined){
    const dDoor=distance(nearbyDoor.x,nearbyDoor.z)
    const dSpot=distance(nearbySpot.x,nearbySpot.z)
    if(dSpot<dDoor)nearbyDoor=null
    else nearbySpot=null
  }
  if(nearbyNature&&(nearbyDoor||(nearbySpot&&nearbySpot.x!==undefined))){
    const dNat=distance(nearbyNature.x,nearbyNature.z)
    const dOther=nearbyDoor?distance(nearbyDoor.x,nearbyDoor.z):distance(nearbySpot.x,nearbySpot.z)
    if(dNat+.22<dOther){nearbyDoor=null;nearbySpot=null}
    else nearbyNature=null
  }
  if(!nearby&&!byMailbox()&&!nearbySpot&&!nearbyDoor&&!nearbyNature&&motion.speed<1.4){
    nearby=pals.find(f=>f.companion&&!met.has(f.id)&&distance(f.x,f.z)<2.35&&Math.abs(pos.y-f.y)<1.9)
  }
  if(interact.sailing)label='离开小帆船'
  else if(interact.scoping)label=''
  else if(interact.outdoorPosing)label='起身活动'
  else if(nearby)label='和'+nearby.name+(shareCookie(nearby)?'吃饼干':'打招呼')
  else if(byMailbox())label='打开红邮筒'
  else if(nearbyDoor)label='进入'+nearbyDoor.name
  else if(nearbySpot)label=nearbySpot.prompt
  else if(nearbyNature)label=nearbyNature.prompt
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
  // Prevent companions backed against a wall from filling the camera lens.
  for(const m of party.members){
    const mp=m.root.position
    const camDist=Math.hypot(camera.position.x-mp.x,camera.position.y-(mp.y+m.height*.55),camera.position.z-mp.z)
    if(camDist<1.75)m.root.visible=false
    else if(camDist>2.05)m.root.visible=true
  }
}

const indoorAngle=()=>clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.85,.85)
function followIndoor(dt){
  focus.set(pos.x,INTERIOR_Y+1.22,pos.z)
  const angle=indoorAngle()
  const tilt=clamp(pitch,.22,.64)
  const dist=clamp(zoom,3.8,6.2)
  offset.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)).multiplyScalar(dist)
  camera.position.copy(focus).add(offset)
  camera.position.x=clamp(camera.position.x,-4.5,4.5)
  camera.position.z=clamp(camera.position.z,-2.8,7.4)
  camera.lookAt(focus)
}
function location(){
  if(interiors?.inside)return interiors.roomName
  if(interact?.onLighthouseTop)return '灯塔观景台'
  if(interact?.surfing)return '海面冲浪'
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
let last=performance.now(),nextChart=0,wasSwim=false
setTimeout(()=>{
  const pal=party.members[0]??bear
  travelLiving.cheer(pal,'海湾的风好温柔呀，一起去找金贝壳吧 🐚',{mood:'happy',voice:'greet',fx:'✨',duration:3.6})
},1400)
function frame(ms){
  requestAnimationFrame(frame)
  const dt=Math.min(.09,(ms-last)/1000)
  last=ms
  const paused=contextLost||dialog.open||isCinemaOverlayOpen()||document.hidden||dt<=0
  if(paused){
    travelLiving.render(0,camera,true)
    return
  }
  time+=dt
  const steps=Math.ceil(dt/.016)
  scene.fog.density=interiors.inside?.002:.0155
  if(interiors.inside){
    direction.set(stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
      stick.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')).clampLength(0,1)
    interiors.stepIndoor(dt,direction,indoorAngle(),time)
    interact.update(dt,time,false,0,0,false,true)
    encounters(dt)
    fx.update(dt,time,()=>INTERIOR_Y,false,0,eatUntil-time)
    followIndoor(dt)
  }else if(interact.scoping){
    interact.updateScope(dt,keys,scopeDragX,scopeDragY,camera)
    scopeDragX=scopeDragY=0
    interact.update(dt,time,false,0,0,false,false)
    encounters(dt)
    islandTick(time,pos)
    sky.tick(time,pos)
    fx.update(dt,time,floor,false,0,eatUntil-time)
  }else if(interact.sailing){
    direction.set(stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
      stick.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')).clampLength(0,1)
    interact.stepBoat(dt,direction,yaw,time)
    swimming=false
    interact.update(dt,time,false,0,0,false,false)
    encounters(dt)
    islandTick(time,pos)
    sky.tick(time,pos)
    fx.update(dt,time,floor,false,0,eatUntil-time)
  }else if(interact.outdoorPosing){
    direction.set(stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
      stick.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')).clampLength(0,1)
    interact.stepOutdoorPose(dt,direction,time)
    interact.update(dt,time,false,0,0,false,false)
    encounters(dt)
    islandTick(time,pos)
    sky.tick(time,pos)
    fx.update(dt,time,floor,false,0,eatUntil-time)
  }else{
    for(let i=0;i<steps;i++)move(dt/steps)
    if(swimming&&!wasSwim){
      const pal=party.members[0]??bear
      travelLiving.cheer(pal,'扑通！海水凉丝丝的好舒服 🌊',{mood:'happy',voice:'giggle',fx:'✨',duration:2.8})
    }
    wasSwim=swimming
    party.update(time,dt)
    const overWater=floor(pos.x,pos.z)<-.08
    interact.update(dt,time,overWater,motion.speed,motion.turn,vy!==0,false)
    encounters(dt)
    islandTick(time,pos)
    sky.tick(time,pos)
    fx.update(dt,time,surfFloor,swimming,motion.speed,eatUntil-time)
  }
  interiors.updateOutdoorMarkers(time,pos)
  nature.update(dt,time,motion.speed,interiors.inside)
  if(!interact.sailing&&!interiors.inside){
    boats.forEach((boat,i)=>{
      boat.rotation.z=Math.sin(time*1.4+i)*.063
      boat.position.y=.09*Math.sin(time*2+i)
    })
  }
  sound.update(dt,interiors.inside?.08:swimming||interact.sailing||interact.surfing?1:clamp((pos.z+9)/19,.1,.87),mode)
  if(!interact.scoping&&!interiors.inside){
    const wantFov=camera.aspect<.85?65:interact.surfing?58:52
    if(Math.abs(camera.fov-wantFov)>.15){
      camera.fov=damp(camera.fov,wantFov,8,dt)
      camera.updateProjectionMatrix()
    }
    follow(dt)
  }
  const areaNow=location()
  if(ui('area').textContent!==areaNow)ui('area').textContent=areaNow
  if(time>=nextChart){
    chart(false)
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
    rememberMoment('bay-shell','第一枚彩贝 · '+shellPhoto.name,view).catch(()=>{})
    root.visible=false
    shellPhoto=null
  }
  renderer.render(scene,camera)
  travelLiving.render(dt,camera,false)
}
requestAnimationFrame(frame)

