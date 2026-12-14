import * as T from 'three'
import {rooms,roomOf,buildHome,navigatorFor} from './home-world.js'
import {createView} from './home-view.js'
import {createActor,actorsReady} from './home-actors.js'
import {createDecor} from './home-decor.js'
import {createBag} from './home-bag.js'
import {createStories} from './home-stories.js'
import {createKeepsakes} from './home-keepsakes.js'
import {createEditor} from './home-editor.js'
import {createAlbum} from './home-album.js'
import {createWeather} from './home-weather.js'
import {createLife} from './home-life.js'
import {remember} from './memories.js'
import {readSave,saveKey,balance,selectPlayer,invite} from './world-save.js'

const ui=id=>document.getElementById(id)
const scene=new T.Scene()
const view=createView(scene)
const {canvas,orbit}=view
const world=buildHome(scene)
const decor=createDecor(world.interiors,world)
world.weather=createWeather(world.interiors)
world.keepsakes=createKeepsakes(world.interiors)
let paths,layoutKey
const {places}=world
const dialog=document.querySelector('dialog')
const keys=new Set()
const stick=new T.Vector2()
const clamp=T.MathUtils.clamp
const initialCamera={...orbit}
const point=(x,z)=>new T.Vector3(x,0,z)
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const offset=(p,angle,d)=>point(p.x+Math.sin(angle)*d,p.z+Math.cos(angle)*d)
let time=0,night=0,watching=false,snap=true
let noticeUntil=0,hug=null,carrying=false
const actors=[[0,1.05],[-2.62,-.22],[2.4,-.46],[1.47,1.12]].map(([x,z],id)=>{
  const actor=createActor(scene,id)
  actor.root.position.set(x,0,z)
  actor.root.rotation.y=[0,.32,-.44,-.31][id]
  const button=document.createElement('button')
  const image=new Image()
  actorsReady.then(()=>{image.src=view.portrait(actor)})
  image.alt=''
  button.append(image,actor.root.name)
  button.title='切换到'+actor.root.name+' ('+(id+1)+')'
  button.onclick=()=>select(id)
  ui('family').append(button)
  return {...actor,button,id,name:actor.root.name,pos:actor.root.position,
    pose:['idle','wave','read','play'][id],route:[],arrival:null,
    next:5+id*2,seat:null,activity:0}
})
let save=readSave()
let player=actors[save.player]
const baby=actors[3]
let inspecting=null,redraw=true
const bag=createBag({decor,view,panel,refresh,inspect})
const stories=createStories({actors,world,view,clearInput,refresh})
function prepare(){
  clearInput()
  watch(false)
  release()
  if(player.route.length||player.seat)stop(player)
}
function finish(){
  clearInput()
  snap=redraw=true
}
const life=createLife({world,actors,panel,player:()=>player,prepare,finish,say})
const album=createAlbum({capture:view.capture,close:finish})
const editor=createEditor({world,decor,view,actors,refresh,close:()=>{
  document.body.classList.remove('editing')
  actors.forEach(a=>a.root.visible=true)
  finish()
}})
ui('album').onclick=()=>{
  clearInput()
  view.render(world,player,0,night,true)
  album.open()
}
ui('design').onclick=()=>{
  prepare()
  document.body.classList.add('editing')
  actors.forEach(a=>a.root.visible=false)
  editor.open(rooms.indexOf(roomOf(player.pos)))
}

function say(text,duration=2.1){
  ui('notice').textContent=text
  noticeUntil=time+duration
}
function clearInput(){
  keys.clear()
  stick.set(0,0)
  ui('stick').firstChild.style.transform=''
}
function panel(title,options,info=''){
  clearInput()
  dialog.className=''
  ui('collection').replaceChildren()
  redraw=true
  ui('tips').textContent=info
  dialog.querySelector('h2').textContent=title
  ui('choices').replaceChildren()
  for(const [name,subtitle,action,style=''] of options){
    const link=typeof action==='string'
    const item=document.createElement(link?'a':'button')
    if(link)item.href=action
    else item.onclick=()=>{
      dialog.close()
      action()
    }
    item.className=style
    item.textContent=name
    if(subtitle){
      const sub=document.createElement('small')
      sub.textContent=subtitle
      item.append(sub)
    }
    ui('choices').append(item)
  }
  if(!dialog.open)dialog.showModal()
}
const adventureChapters=[
  ['01 · 午夜客厅','客厅探险 · 扫地机器人','./adventure.html','mengmeng.midnight.v1',s=>s?.step>=7],
  ['02 · 被子下面的王国','缩球弹跳 · 噩梦泡泡','./blanket.html','mengmeng.blanket.v1',s=>!!s?.rescued],
  ['03 · 冰箱里的秘密大陆','吐司滑雪 · 牛奶瀑布','./fridge.html','mengmeng.fridge.v1',s=>!!s?.bossDefeated],
  ['04 · 浴室大航海','吸水变重 · 小黄鸭号','./bath.html','mengmeng.bath.v1',s=>!!s?.plugged],
  ['05 · 书桌上的魔法世界','画桥变立体 · 2D 画本','./desk.html','mengmeng.desk.v1',s=>!!s?.bossDefeated],
  ['06 · 玩具箱大作战','切换伙伴 · 火车纸飞机','./toybox.html','mengmeng.toybox.v1',s=>!!s?.bossDefeated],
  ['07 · 阳台上的微型森林','蜗牛快递 · 蒲公英滑翔','./balcony.html','mengmeng.balcony.v1',s=>!!s?.stormCleared],
  ['08 · 凌晨五点的最后冒险','时间暂停 · 终章日出','./dawn.html','mengmeng.dawn.v1',s=>!!s?.finaleDone]
]
function chapterCleared(key,check){
  try{return check(JSON.parse(localStorage.getItem(key)))}catch{return false}
}
function adventures(){
  const list=adventureChapters.map(([title,sub,url,key,check],i)=>[
    title+(chapterCleared(key,check)?' ✓':''),
    sub,url,i===adventureChapters.length-1?'primary':''
  ])
  list.push(['返回','回到萌萌的家',map,'wide'])
  panel('萌萌的奇妙冒险',list,'选择章节，开启属于毛绒玩具的午夜故事。')
}
function map(){
  const choices=['sofa','bed','stove','desk'].map((id,i)=>[
    rooms[i].name,places[id].label,()=>visit(places[id])
  ])
  choices.push(['电视','奇妙房间 · 40 关',()=>visit(places.tv)],['大门','游乐场 · 海湾',()=>visit(places.door)])
  choices.push(['奇妙冒险 · 章节目录','全 8 章完整版自由选择',adventures,'primary wide'])
  panel('萌萌的家',choices,'选一个地方，小熊会自己走过去。')
}
ui('map').onclick=map
ui('close').onclick=()=>dialog.close()
ui('reset').onclick=()=>Object.assign(orbit,initialCamera)
ui('bag').onclick=()=>bag.open()
ui('invite').onclick=()=>team()
function inspect(id,label){
  dialog.close()
  clearInput()
  inspecting=id
  for(const a of actors)a.root.visible=false
  ui('exhibit').textContent=label
  ui('inspect').hidden=false
  document.body.classList.add('viewing')
}
function stopInspect(){
  inspecting=null
  for(const a of actors)a.root.visible=true
  ui('inspect').hidden=true
  document.body.classList.remove('viewing')
  snap=true
}
ui('backHome').onclick=stopInspect
ui('backToBag').onclick=()=>{
  stopInspect()
  bag.open()
}
function travelLabel(){
  return [player.id,...save.guests].map(i=>actors[i].name).join('、')
}
function team(destinationId){
  panel(player.name+'带队',[],'点头像邀请伙伴，再点一次取消。')
  dialog.classList.add('team')
  for(const a of actors){
    if(a===player)continue
    const joined=save.guests.includes(a.id)
    const entry=document.createElement('button')
    const state=document.createElement('small')
    state.textContent=joined?'✓ 同行':'邀请'
    entry.setAttribute('aria-pressed',String(joined))
    entry.append(a.button.querySelector('img').cloneNode(),a.name,state)
    entry.onclick=()=>{
      const ok=invite(a.id,!joined)
      refresh()
      team(destinationId)
      if(!ok)ui('tips').textContent='浏览器未能保存同行名单。'
    }
    ui('choices').append(entry)
  }
  if(destinationId){
    const back=document.createElement('button')
    back.className='wide primary'
    back.textContent='选好了'
    back.onclick=()=>destination(destinationId)
    ui('choices').append(back)
  }else{
    const routes=[['奇妙房间','./'],['游乐场','./park.html'],['海湾','./bay.html']]
    for(const [name,url] of routes){
      const link=document.createElement('a')
      link.href=url
      link.textContent='去'+name
      ui('choices').append(link)
    }
  }
}
function destination(id){
  const door=id==='door'
  const routes=door?[
    ['玩具游乐场','盖章领纪念品','./park.html'],
    ['萌萌的海湾','游泳、找金贝壳','./bay.html']
  ]:[['萌萌的奇妙房间','挑战 40 关，赚星星','./','primary wide']]
  if(!door){
    routes.push(['奇妙冒险 · 章节目录','全 8 章完结 · 终章：凌晨五点的最后冒险',adventures,'primary wide'])
  }
  routes.push(['选择同行伙伴',travelLabel(),()=>team(id),'wide'])
  panel(door?'今天去哪儿玩？':'客厅电视',routes)
}

function stop(actor){
  actor.route=[]
  actor.arrival=null
  if(actor.seat)actor.pos.copy(actor.seat.approach)
  actor.seat=null
  actor.pose='idle'
  actor.next=time+3
}
function use(actor,place){
  if(!place.pose){
    if(actor===player)destination(place.id)
    return
  }
  const occupant=actors.find(other=>other.seat===place)
  if(occupant){
    if(actor!==player||watching)return
    stop(occupant)
    wander(occupant)
  }
  actor.seat=place
  actor.pose=place.pose
  actor.root.rotation.y=place.yaw
  if(place.pose==='sit'||place.pose==='sleep'){
    actor.pos.set(place.x,place.y,place.z)
  }else{
    actor.pos.copy(place.approach)
    if(place.pose==='read')actor.root.rotation.y=.36
  }
  actor.next=time+9+Math.random()*8
}
function go(actor,end,arrival){
  stop(actor)
  if(actor===player&&carrying)actor.pose='carry'
  actor.route=paths.path(actor.pos,end)
  if(!actor.route.length){
    if(actor===player)say('这里放着家具，试试旁边的地板')
    return
  }
  actor.arrival=arrival
}
function visit(place){
  watch(false)
  release()
  if(player.seat===place)return
  go(player,place.approach,()=>use(player,place))
}
function wander(actor){
  for(let i=0;i<15;i++){
    const room=roomOf(actor.pos)
    const end=point(room.x+Math.random()*7-3.5,room.z+Math.random()*5-2)
    if(!world.clear(end.x,end.z)||near(end,actor.pos)<1.6||actors.some(a=>near(a.pos,end)<1.1))continue
    go(actor,end,()=>{
      actor.pose=actor.id===3?'play':'wave'
      actor.next=time+4
    })
    return
  }
}
function routine(actor){
  const plans=[
    ['sofa','play','bed','desk'],
    ['stove','wave','desk','sofa'],
    ['desk','play','sofa','stove'],
    ['play','bed','wave','sofa']
  ]
  stop(actor)
  const plan=plans[actor.id]
  const place=places[plan[actor.activity++%plan.length]]
  if(!place||actors.some(a=>a.seat===place)){
    wander(actor)
    return
  }
  go(actor,place.approach,()=>use(actor,place))
}
function advance(actor,dt){
  const end=actor.route[0]
  if(!end)return
  const dist=near(end,actor.pos)
  const holding=actor===player&&carrying
  const step=dt*(actor===player&&!watching?4.4:1.65)
  actor.pose=holding?'carry':'walk'
  face(actor,heading(actor.pos,end),dt)
  if(dist>step){
    actor.pos.lerp(end,step/dist)
    return
  }
  actor.pos.copy(end)
  actor.route.shift()
  if(actor.route.length)return
  const arrive=actor.arrival
  actor.arrival=null
  actor.pose=holding?'carry':'idle'
  actor.next=time+3
  arrive?.()
}
function face(actor,yaw,dt){
  const delta=yaw-actor.root.rotation.y
  actor.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*18)
}
function freeSide(actor,angle,d){
  for(const delta of [0,.8,-.8,1.6,-1.6,2.4,-2.4,Math.PI]){
    const p=offset(actor.pos,angle+delta,d)
    if(paths.direct(actor.pos,p))return p
  }
  return point(actor.pos.x,actor.pos.z)
}
function release(){
  if(hug){
    stop(hug.other)
    stop(player)
    hug=null
  }
  if(carrying){
    carrying=false
    stop(baby)
    baby.pos.copy(freeSide(player,player.root.rotation.y,1.23))
    player.pose='idle'
  }
}
function together(other,hold=false){
  if(carrying||hug||near(player.pos,other.pos)>2.6)return
  stop(player)
  stop(other)
  const d=.9*(player.height+other.height)/3.76
  const side=freeSide(player,heading(player.pos,other.pos),d)
  player.root.rotation.y=heading(player.pos,side)
  other.pos.copy(side)
  if(hold){
    carrying=true
    player.pose='carry'
    baby.pose='held'
    say('抱着宝宝熊，一起去逛逛')
  }else{
    hug={other,until:time+2.35}
    other.root.rotation.y=player.root.rotation.y+Math.PI
    player.pose=other.pose='hug'
    say(player.name+'和'+other.name+'抱抱 ♥')
  }
}
function watch(enabled){
  if(watching===enabled)return
  clearInput()
  release()
  watching=enabled
  ui('watch').classList.toggle('active',enabled)
  ui('watch').textContent=enabled?'接管角色':'观察模式'
  if(enabled)player.next=time+1
  else if(player.route.length)stop(player)
}
function switchActor(id){
  clearInput()
  release()
  if(!watching)player.next=time+3
  player=actors[id]
  if(player.route.length&&!watching)stop(player)
  snap=true
}
function select(id){
  const ok=selectPlayer(id)
  refresh()
  say(ok?(watching?'正在观察 ':'现在是 ')+player.name:'本页已切换，浏览器未能保存角色。')
}
function refresh(){
  save=readSave()
  if(player.id!==save.player)switchActor(save.player)
  for(const a of actors){
    a.button.setAttribute('aria-pressed',String(a===player))
    a.button.classList.toggle('invited',save.guests.includes(a.id))
  }
  ui('invite').textContent=save.guests.length?'已邀 '+save.guests.length+' 位':'邀伙伴'
  ui('wallet').textContent='★ '+balance(save)
  decor.sync(save.displayed,save.design)
  const layout=JSON.stringify([save.design,save.displayed.filter(id=>save.furniture.includes(id))])
  if(layout!==layoutKey){
    if(layoutKey)release()
    for(const a of actors){
      if(a.route.length)stop(a)
      if(!a.seat)world.relocate(a.pos)
    }
    layoutKey=layout
    paths=navigatorFor(world.clear)
  }
  world.keepsakes.sync(save)
  stories.sync(save)
  redraw=true
}
function syncFromStorage(){
  if(editor.active||life.active)return
  refresh()
  life.sync()
  stories.resume()
  if(!dialog.open)return
  if(dialog.classList.contains('bag'))bag.open()
  else if(dialog.classList.contains('team'))team()
}
addEventListener('storage',e=>{if(e.key===saveKey)syncFromStorage()})
addEventListener('pageshow',e=>{if(e.persisted)syncFromStorage()})
ui('watch').onclick=()=>watch(!watching)
refresh()

let actions=[],previous=''
function updateActions(){
  actions=[]
  function offer(label,run){actions.push({label,run})}
  if(!watching){
    if(hug)offer('松开',release)
    else if(carrying)offer('放下宝宝熊',release)
    else if(player.seat){
      if(player.pose==='cook'||player.pose==='sleep')offer('全家日常',life.menu)
      offer(player.pose==='sleep'?'起床':'起身',()=>stop(player))
    }
    else if(player.route.length)offer('停下',()=>stop(player))
    else{
      const byDistance=(a,b)=>near(a,player.pos)-near(b,player.pos)
      const place=Object.values(places).filter(p=>near(p.approach,player.pos)<1.83)
        .sort((a,b)=>byDistance(a.approach,b.approach))[0]
      if(place)offer(place.label,()=>visit(place))
      const friends=actors.filter(a=>a!==player&&!a.seat&&near(a.pos,player.pos)<2.35&&paths.direct(player.pos,a.pos))
        .sort((a,b)=>byDistance(a.pos,b.pos))
      const friend=friends[0]
      if(friend)offer('抱抱'+friend.name,()=>together(friend))
      if(friends.includes(baby)&&player.id<2)offer('抱起宝宝熊',()=>together(baby,true))
    }
  }
  const text=actions.map(a=>a.label).join()
  if(previous===text)return
  previous=text
  ui('actions').replaceChildren()
  actions.forEach(({label,run},i)=>{
    const button=document.createElement('button')
    const kbd=document.createElement('kbd')
    kbd.textContent=['E','F','G'][i]
    button.append(kbd,label)
    button.onclick=run
    ui('actions').append(button)
  })
}

function manual(dt){
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b))
  const dir=new T.Vector2(stick.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),
    stick.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp'))
  if(dir.length()<.05){
    if(player.pose==='walk'&&!player.route.length)player.pose='idle'
    return false
  }
  if(hug)release()
  if(player.seat||player.route.length)stop(player)
  dir.clampLength(0,1).rotateAround(new T.Vector2(),-orbit.yaw)
  face(player,Math.atan2(dir.x,dir.y),dt)
  const speed=carrying?3.3:4.65
  const x=player.pos.x+dir.x*speed*dt,z=player.pos.z+dir.y*speed*dt
  if(world.clear(x,player.pos.z))player.pos.x=x
  if(world.clear(player.pos.x,z))player.pos.z=z
  player.pose=carrying?'carry':'walk'
  return true
}
function step(dt){
  time+=dt
  if(hug&&time>=hug.until)release()
  const moving=!watching&&manual(dt)
  if(carrying){
    baby.pos.copy(offset(player.pos,player.root.rotation.y,.77))
    baby.pos.y=.53+.023*Math.sin(time*8)
    baby.root.rotation.y=player.root.rotation.y
  }
  for(const a of actors){
    if(a.pose!=='hug'&&a.pose!=='held'){
      if(a.route.length)advance(a,dt)
      else if((a!==player||watching)&&time>=a.next)routine(a)
    }
    a.animate(time,dt,a.pose,moving||a.route.length>0)
  }
}
addEventListener('keydown',e=>{
  if(life.active){
    if(e.code==='Escape')life.close()
    return
  }
  if(editor.active||album.active)return
  if(dialog.open||stories.dialog.open||e.repeat)return
  if(inspecting){
    if(e.code==='Escape')stopInspect()
    return
  }
  if(e.code==='KeyB')return bag.open()
  if(e.code==='KeyJ')return stories.book()
  if(e.code==='KeyM')return map()
  if(e.code==='KeyO')return watch(!watching)
  if(/^Digit[1-4]$/.test(e.code))return select(Number(e.code.slice(-1))-1)
  const index=['KeyE','KeyF','KeyG'].indexOf(e.code)
  if(index!==-1){actions[index]?.run();return}
  if(watching&&/^(Key[WASD]|Arrow)/.test(e.code))watch(false)
  keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',clearInput)
const pad=ui('stick')
pad.onpointerdown=e=>{
  if(watching)watch(false)
  pad.setPointerCapture(e.pointerId)
  pad.onpointermove(e)
}
pad.onpointermove=e=>{
  if(!pad.hasPointerCapture(e.pointerId))return
  const rect=pad.getBoundingClientRect()
  stick.set(e.clientX-rect.left-51,e.clientY-rect.top-51).divideScalar(30).clampLength(0,1)
  pad.firstChild.style.transform='translate('+stick.x*30+'px,'+stick.y*30+'px)'
}
pad.onlostpointercapture=clearInput

let drag,pinch
const touches=new Map()
canvas.onpointerdown=e=>{
  if(inspecting||editor.active||life.active)return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
  if(touches.size===2){
    const [a,b]=touches.values()
    pinch={distance:a.distanceTo(b),zoom:orbit.zoom}
    drag=null
    return
  }
  if(touches.size!==1)return
  drag={x:e.clientX,y:e.clientY,yaw:orbit.yaw,pitch:orbit.pitch}
}
canvas.onpointermove=e=>{
  const finger=touches.get(e.pointerId)
  if(!finger)return
  finger.set(e.clientX,e.clientY)
  if(pinch&&touches.size===2){
    const [a,b]=touches.values()
    orbit.zoom=clamp(pinch.zoom*pinch.distance/Math.max(1,a.distanceTo(b)),3.6,17)
  }
  if(!drag)return
  orbit.yaw=drag.yaw-(e.clientX-drag.x)*.008
  orbit.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.006,.18,1.32)
}
canvas.onpointerup=e=>{
  touches.delete(e.pointerId)
  pinch=null
  if(!drag||!canvas.hasPointerCapture(e.pointerId))return
  const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7
  drag=null
  if(!tap||watching)return
  const {place,end,shelf,keepsake}=view.pick(e.clientX,e.clientY,world)
  if(keepsake){
    if(keepsake==='chime')world.keepsakes.ring()
    return stories.open(keepsake)
  }
  if(shelf)return bag.open('travel')
  if(place)return visit(place)
  if(!end)return
  if(hug)release()
  go(player,end)
}
canvas.onpointercancel=e=>{
  touches.delete(e.pointerId)
  pinch=drag=null
}
canvas.onwheel=e=>{
  if(!inspecting&&!editor.active&&!life.active)orbit.zoom=clamp(orbit.zoom+e.deltaY*.007,3.6,17)
}
night=life.darkness()
if(location.hash==='#shop'){
  bag.open('shop')
  history.replaceState(null,'',location.pathname+location.search)
}else if(location.hash){
  const page=location.hash.slice(1)
  if(page==='wishes')stories.book()
  else if(['design','album','daily'].includes(page))ui(page).click()
  else stories.open(page)
  if(stories.dialog.open||album.active||editor.active||dialog.open)history.replaceState(null,'',location.pathname+location.search)
}
actorsReady.then(()=>{
  stories.resume()
  redraw=true
})
addEventListener('resize',()=>{redraw=true})
let last=performance.now()
function frame(now){
  const dt=Math.min(.1,(now-last)/1000)
  last=now
  if(editor.active||life.active||album.active){
    if(editor.active)view.render(world,player,dt,0,true,editor.tick(dt))
    if(life.active)life.render(dt,view,canvas)
    requestAnimationFrame(frame)
    return
  }
  if(stories.dialog.open){
    const cut=stories.tick(dt)
    decor.update(now*.001)
    view.render(world,player,dt,cut?.light??night,true,cut?.shot)
    if(cut?.memory)remember(...cut.memory,canvas)
    snap=true
    requestAnimationFrame(frame)
    return
  }
  if(!dialog.open&&!inspecting){
    let remaining=dt
    while(remaining>0&&!dialog.open){
      const slice=Math.min(1/60,remaining)
      step(slice)
      remaining-=slice
    }
    updateActions()
    if(time>=noticeUntil)ui('notice').textContent=''
    const name=roomOf(player.pos).name
    if(ui('room').textContent!==name)ui('room').textContent=name
    life.tick(dt)
    night+=(life.darkness()-night)*(1-Math.exp(-dt*3.5))
  }
  if(!dialog.open||redraw){
    decor.update(now*.001)
    view.render(world,player,dt,night,snap,decor.shot?.(inspecting)??inspecting)
    stories.markers(player,watching||inspecting)
    snap=false
    redraw=false
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
