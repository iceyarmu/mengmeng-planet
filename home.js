import * as T from 'three'
import {rooms,roomOf,buildHome,navigatorFor} from './home-world.js'
import {createView} from './home-view.js'
import {createActor,actorsReady} from './home-actors.js'
import {box as artBox,group as artGroup} from './art.js'
import bubuSydneyUrl from './bubu-sydney.jpg'
import bubuHomeUrl from './bubu-home.jpg'
import {createDecor} from './home-decor.js'
import {createBag} from './home-bag.js'
import {createStories} from './home-stories.js'
import {createKeepsakes} from './home-keepsakes.js'
import {createEditor} from './home-editor.js'
import {createAlbum} from './home-album.js'
import {createWeather} from './home-weather.js'
import {createLife} from './home-life.js'
import {createCookingStudio} from './home-cooking.js'
import {createLiving} from './home-living.js'
import {createAmbience} from './home-ambience.js'
import {createChat} from './home-chat.js'
import {openDiaryDialog} from './home-diary.js'
import {unlockPlushVoice} from './home-voice.js'
import {remember,readPhotos} from './memories.js'
import {createStoryBgm} from './story-bgm.js'
import {makePostcardDataUrl} from './story-core.js'
import {readSave,saveKey,balance,selectPlayer,invite,saveBubuOutfit,isStoryStarted,getMuted,setMuted,exportAllSaves,importAllSaves,parkStampName} from './world-save.js'
import {MEDIA,playCinema,openGallery,createStoryCard,recordCharacterMet,syncCollectionBadges,getUnlockState,isCinemaOverlayOpen} from './cinema.js'

const ui=id=>document.getElementById(id)
const scene=new T.Scene()
const view=createView(scene)
const {canvas,orbit}=view
const world=buildHome(scene)
const decor=createDecor(world.interiors,world)
const ambience=createAmbience(scene)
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
const portraits=[...MEDIA.portraits]
const actors=[[0,1.05],[-2.62,-.22],[2.4,-.46],[1.47,1.12],[-1.38,-.45],[-1.55,1.62],[2.55,1.45]].map(([x,z],id)=>{
  const actor=createActor(scene,id)
  actor.root.position.set(x,0,z)
  actor.root.rotation.y=[0,.32,-.44,-.31,.22,.28,-.36][id]
  const button=document.createElement('button')
  const image=new Image()
  image.src=portraits[id]
  image.alt=actor.root.name
  button.append(image,actor.root.name)
  button.title='切换到'+actor.root.name+' ('+(id+1)+')'
  button.onclick=()=>select(id)
  ui('family').append(button)
  return {...actor,button,id,name:actor.root.name,pos:actor.root.position,
    pose:['idle','wave','read','play','wave','idle','wave'][id],route:[],arrival:null,
    next:5+id*2,seat:null,seatSlot:null,sofaNap:false,customSeat:null,activity:0,locked:id===4}
})
let save=readSave()
let player=actors[save.player]??actors[0]
const baby=actors[3]
const bubuActor=actors[4]
let bubuFrame=null
function syncBubuHome(){
  const home=save.story?.bubuHome===true
  bubuActor.locked=!home
  bubuActor.button.hidden=!home
  bubuActor.root.visible=home&&!inspecting&&!editor.active
  if(home){
    bubuActor.setOutfit?.(save.story?.bubuOutfit??[])
    if(!bubuFrame){
      // Mount 3D Framed Reunion Photo flush on Living Room north wall so it hides cleanly with wall cutaway!
      bubuFrame=artGroup(world.interiors[0],-1.95,3.32,-4.86)
      artBox(bubuFrame,0xad6039,0,0,0,1.22,1.62,.11,.04)
      artBox(bubuFrame,0xffd778,0,0,.06,1.08,1.46,.025,.01)
      const tex=new T.TextureLoader().load(bubuHomeUrl)
      tex.colorSpace=T.SRGBColorSpace
      const photo=new T.Mesh(new T.PlaneGeometry(.96,1.34),new T.MeshBasicMaterial({map:tex}))
      photo.position.z=.08;bubuFrame.add(photo)
      world.interiors[0].userData.northWallNodes?.push(bubuFrame)
    }
  }
  if(bubuFrame){
    const allowed=home&&!inspecting&&!editor.active
    bubuFrame.userData.wallAllowed=allowed
    bubuFrame.visible=allowed
  }
}
const homeBgm=createStoryBgm('home',{volume:.34})
function syncMuteUi(){
  const m=getMuted()
  homeBgm.setMuted(m)
  const btn=ui('mute')
  if(btn){
    btn.textContent=m?'🔇':'🔊'
    btn.setAttribute('aria-pressed',String(m))
  }
}
syncMuteUi()
ui('mute').onclick=()=>{
  const next=!getMuted()
  setMuted(next)
  syncMuteUi()
  if(!next)homeBgm.start()
  say(next?'已静音（全站生效）':'已开启音乐与音效（全站生效）',1.8)
}
const unlockBgm=()=>{unlockPlushVoice();ambience.unlock();if(!getMuted())homeBgm.start()}
addEventListener('pointerdown',unlockBgm,{once:true})
addEventListener('keydown',unlockBgm,{once:true})

function closeMoreDrawer(){
  ui('moreTools')?.classList.remove('open')
  ui('moreToolsBtn')?.setAttribute('aria-expanded','false')
}
ui('moreToolsBtn').onclick=e=>{
  e.stopPropagation()
  const open=ui('moreTools').classList.toggle('open')
  ui('moreToolsBtn').setAttribute('aria-expanded',String(open))
}
document.addEventListener('pointerdown',e=>{
  if(!ui('moreTools')?.classList.contains('open'))return
  if(!e.target.closest('#moreTools')&&!e.target.closest('#moreToolsBtn'))closeMoreDrawer()
})
let inspecting=null,redraw=true
const bag=createBag({decor,view,panel,refresh,inspect})
const stories=createStories({actors,world,view,clearInput,refresh})
function prepare(){
  clearInput()
  chat?.close()
  watch(false)
  release()
  living?.clearSocial(player.id)
  if(player.route.length||player.seat||player.customSeat)stop(player)
}
function finish(){
  clearInput()
  snap=redraw=true
}
const cooking=createCookingStudio({
  world,actors,view,canvas,
  onStartMeal:(rid,stars)=>life.start('meal',rid,stars),
  onClose:finish,
  onPhotoSaved:name=>say('📸 「'+name+'」美食照已存入成长相册！',2.8)
})
const life=createLife({
  world,actors,panel,player:()=>player,prepare,finish,say,
  onClimateChange:(kind,val)=>living.onEvent(kind,null,val),
  onOccasionEnd:kind=>living.onEvent(kind),
  onCook:recipeIdx=>{
    prepare()
    cooking.open(recipeIdx,player)
  }
})
const living=createLiving({
  scene,actors,world,view,decor,life,
  getPlayer:()=>player,
  isWatching:()=>watching,
  getSave:()=>save,
  refresh:()=>refresh(),
  go,stop,use,face,freeSide,
  getPaths:()=>paths,
  isBusy:()=>!!(hug||carrying),
  isPaused:()=>!!(dialog.open||stories.dialog.open||inspecting||editor.active||life.active||cooking.active||album.active||album.framing||isCinemaOverlayOpen())
})
const chat=createChat({
  actors,living,life,
  getPlayer:()=>player,
  getSave:()=>save,
  refresh:()=>refresh()
})
ui('diary').onclick=()=>{
  closeMoreDrawer()
  chat.close()
  openDiaryDialog({
    actors,panel,
    collectionEl:ui('collection'),
    closeDialog:()=>dialog.close(),
    onChat:a=>chat.open(a),
    onFeed:a=>living.feedSnack(a),
    onToggleAcc:(a,on,label)=>{
      a.setAccessory?.(on)
      a.poke?.(.15)
      refresh()
      say(on?`帮${a.name}戴上了「${label}」✨`:`帮${a.name}摘下了「${label}」`)
    }
  })
}
ui('beckon').onclick=()=>{
  chat.close()
  living.beckonFamily()
}
let closeUp=false
function toggleCloseUp(next=!closeUp){
  closeUp=next
  ui('closeup')?.classList.toggle('active',closeUp)
  ui('closeup').textContent=closeUp?'🔍 全景':'🔍 贴近'
  view.setCameraGoal(closeUp?{zoom:4.35,pitch:.19}:{zoom:initialCamera.zoom,pitch:initialCamera.pitch})
}
ui('closeup').onclick=()=>toggleCloseUp()
const poseCycle=[['wave','招手微笑'],['sit','乖巧坐下'],['cheer','开心欢呼'],['dance','快乐摇摆'],['shy','害羞比心'],['play','玩小玩具'],['idle','自然站姿']]
let poseIdx=0
const album=createAlbum({
  capture:view.capture,
  close:finish,
  onPose:()=>{
    stop(player)
    const [p,label]=poseCycle[poseIdx++%poseCycle.length]
    player.pose=p
    return label
  }
})
let homeSfxCtx=null
function playFurnitureMelody(notes){
  if(getMuted())return
  const AC=window.AudioContext||window.webkitAudioContext
  if(!AC)return
  homeSfxCtx??=new AC()
  if(homeSfxCtx.state==='suspended')homeSfxCtx.resume().catch(()=>{})
  notes.forEach((f,i)=>{
    const now=homeSfxCtx.currentTime+i*.11
    const osc=homeSfxCtx.createOscillator(),g=homeSfxCtx.createGain()
    osc.type='triangle'
    osc.frequency.setValueAtTime(f,now)
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(.075,now+.02)
    g.gain.exponentialRampToValueAtTime(.0001,now+.45)
    osc.connect(g).connect(homeSfxCtx.destination)
    osc.start(now);osc.stop(now+.48)
  })
}
const BGM_TRACKS=[['home','温馨客厅'],['ocean','海风华尔兹'],['midnight','星光摇篮曲'],['park','欢快游乐场']]
let bgmTrackIdx=0,easelPhotoIdx=0
async function cycleEaselPhoto(){
  try{
    const list=await readPhotos()
    if(!list.length){
      say('画架正展示萌萌的肖像！去相册拍几张照片后，再点画架就能挂上来哦 🎨',3.2)
      return
    }
    const pick=list[easelPhotoIdx++%list.length]
    const url=typeof pick.image==='string'?pick.image:URL.createObjectURL(pick.image)
    const img=new Image()
    img.onload=()=>{
      decor.setEaselImage(img)
      if(typeof pick.image!=='string')URL.revokeObjectURL(url)
      say('画架换上了成长相册照片：「'+pick.title+'」🎨',2.8)
    }
    img.src=url
  }catch{
    say('画架上摆着萌萌亲手画的小画 🎨',2.4)
  }
}
const PIANO_SONGS=[
  ['《小星星》',[523.25,523.25,783.99,783.99,880,880,783.99,698.46,698.46,659.25,659.25,587.33,587.33,523.25]],
  ['《欢乐颂》',[659.25,659.25,698.46,783.99,783.99,698.46,659.25,587.33,523.25,523.25,587.33,659.25,659.25,587.33]],
  ['《晚安摇篮曲》',[659.25,659.25,783.99,659.25,659.25,783.99,659.25,783.99,1046.5,987.77,880,880,783.99]]
]
let pianoSongIdx=0
function sitOnCustomPiece(id,pos,yOffset,pose='sit',msg=''){
  watch(false);release()
  const approach=freeSide({pos},heading(pos,player.pos),1.35)
  go(player,approach,()=>{
    player.customSeat={id,exit:approach.clone()}
    player.pos.set(pos.x,yOffset,pos.z)
    player.root.rotation.y=heading(pos,view.camera.position)
    player.pose=pose
    decor.trigger(id)
    if(msg)say(msg,3.0)
  })
}
function interactFurniture(id){
  decor.trigger(id)
  living.noteUserActivity()
  const pos=decor.positionOf(id)
  if(id==='piano'){
    const [songName,notes]=PIANO_SONGS[pianoSongIdx++%PIANO_SONGS.length]
    playFurnitureMelody(notes)
    say('🎹 叮咚叮咚——'+player.name+'在彩虹钢琴上弹了一曲'+songName+'！',3.2)
    living.onEvent('piano',pos)
  }else if(id==='easel'){
    cycleEaselPhoto()
    living.onEvent('easel',pos)
  }else if(id==='plant'){
    playFurnitureMelody([587.33,783.99,1046.5])
    life.boost(10,0)
    say('🍊 晃了晃小橘子树，一颗圆滚滚的小橘子掉下来啦！（饱食 +10）',3.0)
    living.onEvent('plant',pos)
  }else if(id==='flowers'){
    playFurnitureMelody([659.25,880])
    say('🌻 向日葵迎着窗边阳光晃了晃金灿灿的花瓣~',2.5)
    living.onEvent('flowers',pos)
  }else if(id==='pouf'){
    playFurnitureMelody([440,587.33,783.99])
    if(pos)sitOnCustomPiece('pouf',pos,.62,'sit','🍓 噗通坐上软绵绵草莓坐墩，弹弹的像云朵一样！')
    else say('🍓 草莓坐墩软绵绵弹弹的，踩上去像云朵一样！',2.4)
  }else if(id==='clock'){
    const h=Math.floor(life.hour)
    playFurnitureMelody([523.25,659.25,523.25])
    say('🕰️ 小熊挂钟叮当报时：现在是家里 '+String(h).padStart(2,'0')+' 点整~',2.6)
    living.onEvent('clock',pos)
  }else if(id==='record'){
    bgmTrackIdx=(bgmTrackIdx+1)%BGM_TRACKS.length
    const [tid,label]=BGM_TRACKS[bgmTrackIdx]
    homeBgm.setTrack(tid)
    if(!getMuted())homeBgm.start()
    say('📻 留声机切换唱片：《'+label+'》 🎶',2.8)
    living.onEvent('record',pos)
  }else if(id==='globe'){
    playFurnitureMelody([523.25,659.25,783.99,1046.5])
    say('🌍 悉尼 ⇄ 北京 刚好 9,000 公里 · 跨海电波 FM 98.6 永远在线 ✨',3.2)
    living.onEvent('globe',pos)
  }else if(id==='tent'){
    playFurnitureMelody([392,523.25,659.25,783.99])
    life.boost(0,18)
    if(pos)sitOnCustomPiece('tent',pos,.24,'sit','⛺ 钻进亮晶晶的星星帐篷里窝着，彩灯暖洋洋的！（精力 +18）')
    else say('⛺ 钻进亮晶晶的星星帐篷窝了一会儿，精神满满！（精力 +18）',3.0)
  }else if(id==='fountain'){
    playFurnitureMelody([523.25,659.25,783.99,880])
    life.boost(18,4,true)
    say('🍪 全家共享蜂蜜下午茶！酥脆小饼干配草莓茶点（全员饱食 +18）',3.2)
    living.onEvent('fountain',pos)
  }else if(id==='rug'){
    playFurnitureMelody([587.33,783.99,987.77,1174.66])
    say('🫧 在鲸鱼地毯上吹起一串亮晶晶的海洋泡泡！',2.8)
  }
}
const BOOK_QUOTES=[
  '📖 《海湾寻宝图鉴》：「去风铃码头右边就能踢沙滩球，还能登船出海兜风！」',
  '📖 《毛绒护理手册》：「摸摸脑袋再慢慢揉揉，毛绒伙伴的耳朵会幸福地晃起来哦 ♥」',
  '📖 《午夜电台笔记》：「每晚 FM 98.6 都会为迷路的毛绒留一盏回家的信号灯。」',
  '📖 《游乐场秘籍》：「爬上玩具城堡顶可以发射礼花大炮，坐小火车按 F 还能拉响汽笛！」',
  '📖 《蜜糖烘焙日记》：「松果山篝火烤棉花糖外脆里糯，樱花树下野餐配橘子汽水最绝！」'
]
const FRIDGE_SNACKS=[
  ['🍮 冰镇草莓布丁','冰凉滑嫩，一口甜到心坎里'],
  ['🍨 蜂蜜香草奶昔','绵密顺滑，带着淡淡花香'],
  ['🍊 冻蜜橘果冻','咔哧一口爆出橘子果汁'],
  ['🍓 奶油草莓大福','软糯拉丝，宝宝熊最爱吃']
]
let bookIdx=0,snackIdx=0
function interactFixture(id,node){
  living.noteUserActivity()
  const res=node?.userData?.fixtureAction?.()
  if(id==='tvdial'){
    playFurnitureMelody([440,587.33])
    say('📺 咔哒换台！正在播放：《'+res+'》',2.8)
  }else if(id==='window'){
    const weatherMap={sun:'窗外阳光明媚，云朵像刚打好的奶油 ☀️',rain:'细雨轻轻敲着窗玻璃，家里格外暖和 🌧️',snow:'雪花慢悠悠飘过窗台，像撒了糖霜 ❄️'}
    playFurnitureMelody([587.33,783.99,987.77])
    const curtainTip=res==='drawn'?'拉上了暖暖窗帘 · ':'拉开了窗帘 · '
    say('🪟 '+curtainTip+(weatherMap[world.sky]??weatherMap.sun),3.4)
  }else if(id==='houseplant'){
    playFurnitureMelody([523.25,659.25,783.99,1046.5])
    say(res>=3?'🌸 给小盆栽浇满清水，枝头开出三朵漂亮小花啦！':'💧 给小盆栽浇了清水，嫩叶晃呀晃开出了新花苞（'+res+'/3）',3.0)
  }else if(id==='dresser'){
    playFurnitureMelody([440,523.25])
    say(res?'🧦 拉开了卧室衣柜抽屉，里面整整齐齐叠着大家的围巾与小饰品！（点「日记」可戴专属饰品）':'🧦 轻轻推合了衣柜抽屉~',3.2)
  }else if(id==='clownfish'){
    playFurnitureMelody([659.25,880,1046.5])
    say('🐠 捏了捏床上的小丑鱼抱枕——吱呀！原地翻了个可爱跟头 ♥',2.8)
  }else if(id==='bedlamp'){
    playFurnitureMelody([res?659.25:440])
    say(res?'💡 点亮了床头暖光小台灯，卧室暖洋洋的~':'🌙 调暗了床头小台灯，进入温柔助眠模式~',2.4)
  }else if(id==='alarm'){
    playFurnitureMelody([880,987.77,880,987.77,1046.5])
    let woke=0
    for(const a of actors){
      if(!a.locked&&a.seat===places.bed&&a.pose==='sleep'){
        stop(a);a.pose='yawn';a.poke?.(.18);woke++
      }
    }
    say(woke?'⏰ 叮铃铃——红闹钟响得太欢，把赖床的小毛绒们都叫醒打哈欠啦！':'⏰ 叮铃铃——红闹钟晃着小铃铛：「太阳晒屁股啦，快去厨房煎蜂蜜松饼！」',3.4)
  }else if(id==='mural'){
    playFurnitureMelody([523.25,659.25,783.99,1046.5])
    say('🌙 对着床头星月壁画许了个愿望：「愿全家人永远在一起，每天都有好梦 ✨」',3.2)
  }else if(id==='fridge'){
    const [item,desc]=FRIDGE_SNACKS[snackIdx++%FRIDGE_SNACKS.length]
    playFurnitureMelody([523.25,659.25,783.99])
    life.boost(10,0)
    say(res?'🧊 拉开薄荷绿冰箱门！里面亮晶晶摆满点心，顺手拿了 '+item+'——'+desc+'！（饱食 +10）':'🧊 轻轻关上了薄荷绿冰箱门~',3.4)
  }else if(id==='fruitbowl'){
    playFurnitureMelody([587.33,783.99,1046.5])
    life.boost(6,2,true)
    say('🍎 餐桌水果碗分果果！全家共享香甜小橘子和红苹果（全员饱食 +6）',3.0)
  }else if(id==='bookcase'||id==='deskbook'){
    playFurnitureMelody([523.25,659.25,783.99])
    say(BOOK_QUOTES[bookIdx++%BOOK_QUOTES.length],4.2)
  }else if(id==='painting'){
    playFurnitureMelody([587.33,783.99,1046.5])
    say('🖼️ 换上了书房风景挂画：《'+res+'》 ✨',2.8)
  }else if(id==='deskglobe'){
    playFurnitureMelody([440,554.37,659.25,880])
    say('🌍 拨动书桌小地球仪滴溜溜转：从悉尼海港到北京客厅，每一寸都是冒险航线 ✨',3.2)
  }else if(id==='desklamp'){
    playFurnitureMelody([res?783.99:523.25])
    say(res?'💡 拧亮了书桌金色台灯，整个书桌都暖亮起来啦！':'🕯️ 调柔了书桌台灯亮度，让眼睛歇一会儿~',2.4)
  }else if(id==='pot'){
    playFurnitureMelody([440,523.25,659.25])
    say('🍲 炖锅小盖子咕嘟咕嘟响，靠近灶台按 E 就可以亲手掌勺做大餐啦！',3.2)
  }else if(id==='skillet'){
    playFurnitureMelody([523.25,659.25,880])
    say('🍳 颠了一下平底煎锅！靠近灶台按 E 就可以亲自摊蜂蜜松饼翻面哦！',3.2)
  }else if(id==='cushion'){
    playFurnitureMelody([523.25,659.25,783.99])
    say('🛋️ 拍飞了软绵绵花朵抱枕！坐上沙发还可以随时躺平盖小毯子哦~',2.8)
  }
  const wp=new T.Vector3()
  if(node)node.getWorldPosition(wp)
  else wp.copy(player.pos)
  living.onEvent('fixture',wp,{id,label:typeof res==='string'?res:''})
}
const editor=createEditor({world,decor,view,actors,refresh,close:()=>{
  document.body.classList.remove('editing')
  actors.forEach(a=>a.root.visible=!a.locked)
  syncBubuHome()
  finish()
  living.onEvent('design')
}})
ui('album').onclick=()=>{
  closeMoreDrawer()
  clearInput()
  view.render(world,player,0,night,true)
  album.open()
}
ui('cinema').onclick=()=>{
  closeMoreDrawer()
  clearInput()
  openGallery('cinema')
}
ui('design').onclick=()=>{
  closeMoreDrawer()
  prepare()
  document.body.classList.add('editing')
  actors.forEach(a=>a.root.visible=false)
  if(bubuFrame){bubuFrame.userData.wallAllowed=false;bubuFrame.visible=false}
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
  ui('choices').className=''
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
const nightmareChapters=[
  ['nightmare1','序幕 01 · 雨夜地下车库','逃避 · 躲避巡逻强光，钻车底找暖光手电','./nightmare1.html','mengmeng.nightmare.garage.v1',s=>!!s?.completed,'./nightmare-cover.jpg','🔦 梦境第 1 层','漆黑雨夜里微弱的滴水声……踏入后显现画面与真名'],
  ['nightmare2','序幕 02 · 雾夜月亮公园','遗忘之惧 · 360° 手电定格木偶，逃回黑车','./nightmare2.html','mengmeng.nightmare.luna.v1',s=>!!s?.completed,'./nightmare2-cover.jpg','🎪 梦境第 2 层','海雾深处隐约传来的走音八音盒……踏入后显现画面与真名'],
  ['nightmare3','序幕 03 · 午夜车厢深渊','破梦惊醒 · 现实 FM 98.6 穿破梦境，击碎孤独巨影','./nightmare3.html','mengmeng.nightmare.abyss.v1',s=>!!s?.completed,'./nightmare3-cover.jpg','📻 梦境终章','黑暗尽头微弱震动的频率……踏入后显现画面与真名']
]
const bubuChapters=[
  ['sydney','01 · 悉尼夜车 × 午夜电波','双主角跨半球 · 布布×萌萌','./sydney.html','mengmeng.story.sydney.v1',s=>!!s?.completed,'深夜里穿透夜空的一缕微弱信号……',()=>bubuSydneyUrl],
  ['ocean','02 · 悉尼港灯塔大航海','灯塔造海潮 · 帆船×浴室','./harbour.html','mengmeng.story.ocean.v1',s=>!!s?.completed,'海雾与浪声交织的未名之夜……',()=>makePostcardDataUrl('harbour-sail')],
  ['book','03 · 世界航海图绘本','2D/3D 改词 · 倾书 · 真画桥','./storybook.html','mengmeng.story.book.v2',s=>!!s?.completed,'书桌上微微发光的一页未知航路……',()=>makePostcardDataUrl('boarding-pass')],
  ['airport','04 · 北京机场行李塔','三人真协作 · 纸飞机 · 接机布布','./airport.html','mengmeng.story.airport.v1',s=>!!s?.completed,'凌晨云层下隐约传来的远方广播……',()=>makePostcardDataUrl('airport-reunion')],
  ['balcony','05 · 北京清晨阳台森林','萌萌×布布并肩 · 蜗牛 · 蒲公英滑翔','./garden.html','mengmeng.story.balcony.v1',s=>!!s?.completed,'黎明前随微风轻响的清脆铜铃……',()=>makePostcardDataUrl('balcony-rainbow')],
  ['reunion','06 · 凌晨五点大团圆（终章）','怀表时停 · 倒转天花板 · 布布入住','./reunion.html','mengmeng.story.reunion.v1',s=>!!s?.completed,'距离天亮，只剩最后一段未揭晓的秘密……',cleared=>cleared?bubuHomeUrl:makePostcardDataUrl('dawn-clock')]
]
const sideChapters=[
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
function nightmareCounts(){
  let started=0,done=0
  for(const [id,,,,key,check] of nightmareChapters){
    const c=chapterCleared(key,check)
    if(c)done++
    if(c||isStoryStarted(id))started++
  }
  return {started,done}
}
function bubuCounts(){
  let started=0,done=0
  for(const [id,,,,key,check] of bubuChapters){
    const c=chapterCleared(key,check)
    if(c)done++
    if(c||isStoryStarted(id))started++
  }
  return {started,done}
}
function nightmareMenu(){
  clearInput()
  dialog.className='mm-wide-dialog'
  ui('collection').replaceChildren()
  redraw=true
  const {started:preStarted,done}=nightmareCounts()
  const {started:mainStarted}=bubuCounts()
  dialog.querySelector('h2').textContent=preStarted>0
    ? '🌑 布布的悉尼长夜梦魇 · 前传三部曲（'+done+'/3）'
    : '🌑 深夜的未知梦境 · ？？？（0/3）'
  ui('tips').textContent=preStarted>0
    ? '已揭晓 '+preStarted+'/3 层梦境；尚未踏入的深层梦境，在开始游玩之前不会显现画面与真名。'
    : '三段沉睡在漆黑夜色里的未知记忆……在真正开始游玩之前，画面与名字都不会显现。'
  const grid=ui('choices')
  grid.className='mm-adventure-grid'
  grid.replaceChildren()
  nightmareChapters.forEach(([id,title,sub,url,key,check,cover,tag,mysterySub],i)=>{
    const cleared=chapterCleared(key,check)
    const revealed=cleared||isStoryStarted(id)
    const link=document.createElement('a')
    link.href=url
    if(i===2)link.style.gridColumn='1 / -1'
    if(!revealed)link.className='mm-nm-mystery'
    const box=document.createElement('span')
    box.className='mm-ch-thumb-box'+(revealed?'':' mm-nm-void')
    if(revealed){
      const img=document.createElement('img')
      img.className='mm-ch-thumb'
      img.src=cover
      img.alt=title
      if(i===2)img.style.maxHeight='188px'
      box.append(img)
    }else{
      if(i===2)box.classList.add('wide-void')
      const veil=document.createElement('span')
      veil.className='mm-nm-void-inner'
      veil.innerHTML='<i>?</i><span>未苏醒的梦境 · 0'+(i+1)+'</span>'
      box.append(veil)
    }
    const badge=document.createElement('span')
    badge.className='mm-ch-badge'+(cleared?' done':revealed?'':' mystery')
    badge.textContent=cleared?'✓ 已破梦':revealed?(tag+' · 探索中'):'🌑 未揭晓'
    box.append(badge)
    const meta=document.createElement('span')
    meta.className='mm-ch-meta'
    const strong=document.createElement('strong')
    strong.textContent=revealed?title:('序幕 0'+(i+1)+' · ？？？？')
    const small=document.createElement('small')
    small.textContent=revealed?sub:mysterySub
    meta.append(strong,small)
    link.append(box,meta)
    grid.append(link)
  })
  const mainBtn=document.createElement('button')
  mainBtn.className='wide'
  mainBtn.textContent=mainStarted>0
    ? '✨ 切换：《布布回家记》温暖正篇（6 章）'
    : '✨ 切换：远方的未知线索（6 段未揭晓篇章）'
  mainBtn.onclick=()=>{grid.className='';bubuMainMenu()}
  const backBtn=document.createElement('button')
  backBtn.className='wide'
  backBtn.textContent='返回故事目录'
  backBtn.onclick=()=>{grid.className='';storyHubMenu()}
  grid.append(mainBtn,backBtn)
  if(!dialog.open)dialog.showModal()
}
function bubuMainMenu(){
  clearInput()
  dialog.className='mm-wide-dialog'
  ui('collection').replaceChildren()
  redraw=true
  const {started:mainStarted,done}=bubuCounts()
  const {started:preStarted,done:preDone}=nightmareCounts()
  dialog.querySelector('h2').textContent=mainStarted>0
    ? '✨ 《布布回家记》主线正篇（通关 '+done+'/6）'
    : '✨ 远方的未知线索 · ？？？（0/6）'
  ui('tips').textContent=mainStarted>0
    ? '已踏入的篇章显露明信片与真名；推荐按 01 → 06 顺序体验九千公里归途，也可随时重游任意章节。'
    : '六段被夜色封存的未知篇章……只有真正开始游玩，每一章的画面与名字才会缓缓展现。'
  const grid=ui('choices')
  grid.className='mm-adventure-grid'
  grid.replaceChildren()
  bubuChapters.forEach(([id,title,sub,url,key,check,mysterySub,thumbFn],i)=>{
    const cleared=chapterCleared(key,check)
    const revealed=cleared||isStoryStarted(id)
    const link=document.createElement('a')
    link.href=url
    if(!revealed)link.className='mm-nm-mystery'
    if(id==='reunion'&&!revealed&&done<4){
      link.onclick=e=>{
        if(!confirm('第 06 章包含九千公里归途的最终大结局！确定要直接跳过前面章节进入吗？'))e.preventDefault()
      }
    }
    const box=document.createElement('span')
    box.className='mm-ch-thumb-box'+(revealed?'':' mm-nm-void')
    if(revealed){
      const img=document.createElement('img')
      img.className='mm-ch-thumb'
      img.src=thumbFn(cleared)
      img.alt=title
      box.append(img)
    }else{
      const veil=document.createElement('span')
      veil.className='mm-nm-void-inner'
      veil.innerHTML='<i>✦</i><span>未知篇章 · 0'+(i+1)+'</span>'
      box.append(veil)
    }
    const badge=document.createElement('span')
    badge.className='mm-ch-badge'+(cleared?' done':revealed?'':' mystery')
    badge.textContent=cleared?'✓ 已通关':revealed?'探索中':'✦ 未揭晓'
    box.append(badge)
    const meta=document.createElement('span')
    meta.className='mm-ch-meta'
    const strong=document.createElement('strong')
    strong.textContent=revealed?title:('第 0'+(i+1)+' 章 · ？？？？')
    const small=document.createElement('small')
    small.textContent=revealed?sub:mysterySub
    meta.append(strong,small)
    link.append(box,meta)
    grid.append(link)
  })
  const galBtn=document.createElement('button')
  galBtn.className='wide'
  galBtn.textContent=mainStarted>0||preStarted>0?'📖 布布归途纪念册 & 3D 纽扣换装':'📖 尘封的纪念册 · ？？？'
  galBtn.onclick=()=>{grid.className='';bubuGallery()}
  const preBtn=document.createElement('button')
  preBtn.className='wide'
  preBtn.textContent=preStarted>0?'🌑 切换前传：悉尼长夜梦魇（'+preDone+'/3）':'🌑 切换前传：深夜的梦境 · ？？？（3 段）'
  preBtn.onclick=()=>{nightmareMenu()}
  const backBtn=document.createElement('button')
  backBtn.className='wide'
  backBtn.textContent='返回故事目录'
  backBtn.onclick=()=>{grid.className='';storyHubMenu()}
  grid.append(galBtn,preBtn,backBtn)
  if(!dialog.open)dialog.showModal()
}
function storyHubMenu(){
  closeMoreDrawer()
  const {counts,chaptersCleared}=getUnlockState()
  const {started:preStarted,done:preDone}=nightmareCounts()
  const {started:mainStarted,done:mainDone}=bubuCounts()
  const sideDone=chaptersCleared.filter(Boolean).length
  const totalDone=preDone+mainDone+sideDone
  const options=[
    preStarted>0
      ? ['① 🌑 前传三部曲 · 悉尼长夜梦魇（'+preDone+'/3）','推荐序章 · 悉尼车库、月亮公园与车厢深渊',nightmareMenu,'wide']
      : ['① 🌑 序幕前传 · 深夜的梦境（0/3）','推荐序章 · 开始游玩后逐层显现画面与真名',nightmareMenu,'mystery wide'],
    mainStarted>0
      ? ['② ✨ 主线正篇 · 《布布回家记》（'+mainDone+'/6）','跨越九千公里双主角大冒险 · 收集红丝带纽扣解锁 3D 换装',bubuMainMenu,'primary wide']
      : ['② ✨ 主线正篇 · 远方的未知线索（0/6）','九千公里跨海归途 · 开始游玩后揭晓各章真名',bubuMainMenu,'mystery wide'],
    ['③ 🎠 经典回忆录 · 午夜主题房番外（'+sideDone+'/8）','最初制作的 8 章主题房小冒险 · 通关点亮高清绘本',sideAdventures,'wide'],
    ['📖 布布归途纪念册 & 换装','查看信物、回忆照片与 3D 纽扣衣橱',bubuGallery,''],
    ['🎬 毛绒影院与绘本典藏','总收集 '+counts.unlocked+' / '+counts.total+' · 全部短片与家人档案',()=>openGallery('cinema'),'']
  ]
  panel('✨ 萌萌星球 · 冒险故事书（已通关 '+totalDone+'/17）',options,'推荐游玩顺序：① 梦魇前传 → ② 布布回家记主线 → ③ 经典回忆录番外；任意篇章均可自由体验。')
}
function backupMenu(){
  closeMoreDrawer()
  panel('💾 存档备份与恢复',[
    ['📤 导出全部游戏存档（JSON）','包含家园、星星、心愿、全部 17 章进度与布布装扮',()=>{
      const data=exportAllSaves()
      const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
      const url=URL.createObjectURL(blob)
      const a=document.createElement('a')
      a.href=url
      a.download='mengmeng-save-'+new Date().toISOString().slice(0,10)+'.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(url),4000)
      say('存档备份已导出下载！请妥善保存 JSON 文件 💾',3.2)
    },'primary wide'],
    ['📥 导入存档备份文件','从之前导出的 JSON 恢复全部进度（恢复后自动刷新）',()=>{
      const input=document.createElement('input')
      input.type='file'
      input.accept='application/json,.json'
      input.onchange=async()=>{
        const file=input.files?.[0]
        if(!file)return
        try{
          const parsed=JSON.parse(await file.text())
          const res=importAllSaves(parsed)
          if(res.ok){
            say('已成功恢复 '+res.count+' 项存档记录，正在刷新页面…',2.5)
            setTimeout(()=>location.reload(),700)
          }else{
            say('导入失败：'+res.error,3.5)
          }
        }catch{
          say('无法读取该文件，请确认选择的是导出的 JSON 存档备份。',3.5)
        }
      }
      input.click()
    },'wide'],
    ['返回萌萌的家','继续客厅日常',()=>{},'wide']
  ],'提示：存档保存在当前浏览器本地。更换手机、电脑或清理浏览器缓存前，建议先导出一份备份。')
}
function sideAdventures(){
  clearInput()
  dialog.className='mm-wide-dialog'
  ui('collection').replaceChildren()
  redraw=true
  const {chaptersCleared}=getUnlockState()
  const clearedCount=chaptersCleared.filter(Boolean).length
  dialog.querySelector('h2').textContent='🎠 萌萌的奇妙冒险 · 经典番外篇（'+clearedCount+'/8）'
  ui('tips').textContent='最初制作的 8 章主题房小冒险：每通关一章，就会在目录与「影院典藏」中点亮对应高清绘本插画！'
  const grid=ui('choices')
  grid.className='mm-adventure-grid'
  grid.replaceChildren()
  sideChapters.forEach(([title,sub,url],i)=>{
    const ch=MEDIA.chapters[i]
    const cleared=chaptersCleared[i]
    const link=document.createElement('a')
    link.href=url
    if(!cleared)link.className='mm-ch-locked'
    const box=document.createElement('span')
    box.className='mm-ch-thumb-box'
    const img=document.createElement('img')
    img.className='mm-ch-thumb'
    img.src=ch.img
    img.alt=title
    const badge=document.createElement('span')
    badge.className='mm-ch-badge'+(cleared?' done':'')
    badge.textContent=cleared?'✓ 已点亮':'🔒 待探索'
    box.append(img,badge)
    const meta=document.createElement('span')
    meta.className='mm-ch-meta'
    const strong=document.createElement('strong')
    strong.textContent=title
    const small=document.createElement('small')
    small.textContent=cleared?(sub+(ch.video?' · 🎬 短片已收录':'')):(sub+' · 通关点亮绘本')
    meta.append(strong,small)
    link.append(box,meta)
    grid.append(link)
  })
  const galBtn=document.createElement('button')
  galBtn.className='wide'
  galBtn.textContent='🎬 打开毛绒影院与绘本典藏'
  galBtn.onclick=()=>{dialog.close();openGallery('cinema')}
  const backBtn=document.createElement('button')
  backBtn.className='wide'
  backBtn.textContent='返回故事目录'
  backBtn.onclick=()=>{grid.className='';storyHubMenu()}
  grid.append(galBtn,backBtn)
  if(!dialog.open)dialog.showModal()
}
const BUBU_WARDROBE=[
  ['hat','👒 悉尼小草帽',6],
  ['shades','🕶️ 飞行员墨镜',12],
  ['pack','✈️ 纸飞机背包',20],
  ['crown','👑 归途小皇冠',30]
]
const KEEPSAKE_LIST=[
  ['sydney-ticket','🎫 悉尼停车票','第一章 · 悉尼夜车'],
  ['opera-origami','⛵ 歌剧院折纸','第二章 · 悉尼港大航海'],
  ['flight-boarding-pass','✈️ 星光登机牌','第三章 · 世界航海图绘本'],
  ['pek-tag','🏷️ 北京T3行李牌','第四章 · 北京国际机场'],
  ['heart-rubbing','🔔 阳台铜风铃拓片','第五章 · 清晨阳台森林'],
  ['home-photo','🌅 六点团圆合影','第六章 · 凌晨五点大团圆']
]
function bubuGallery(){
  const st=readSave().story??{}
  const done=(st.chapters??[]).length
  const totalBtns=Object.values(st.buttons??{}).reduce((sum,a)=>sum+(Array.isArray(a)?a.length:0),0)
  const kSet=new Set(st.keepsakes??[])
  const mainKCount=KEEPSAKE_LIST.filter(([id])=>kSet.has(id)).length
  const {started:mainStarted}=bubuCounts()
  const {started:preStarted}=nightmareCounts()
  const anyStarted=mainStarted>0||preStarted>0||done>0
  panel(anyStarted?'📖 布布九千公里归途纪念册':'📖 尘封的纪念册 · ？？？',[
    [mainStarted>0?'返回《布布回家记》正篇':'返回未知篇章目录',mainStarted>0?'回到温暖主线全 6 章':'回到六段未揭晓的线索',bubuMainMenu,'primary wide'],
    ['回到萌萌的家','继续客厅日常生活',()=>{},'wide']
  ],`已通关 ${done}/6 章 · 收集 🎀 ${totalBtns}/36 颗红丝带纽扣 · 🏅 ${mainKCount}/6 件未知信物`)
  const box=ui('collection')
  const grid=document.createElement('div')
  grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0 12px'
  const addCard=(imgUrl,caption,unlocked,lockHint)=>{
    const card=document.createElement('div')
    card.style.cssText='background:#fffaf0;color:#4a332b;padding:7px;border-radius:12px;text-align:center;box-shadow:0 4px 12px #0002'
    if(unlocked){
      const img=document.createElement('img')
      img.src=imgUrl;img.alt=caption
      img.style.cssText='width:100%;aspect-ratio:4/3;object-fit:cover;object-position:center 22%;border-radius:7px;display:block'
      card.append(img)
    }else{
      const lock=document.createElement('div')
      lock.style.cssText='width:100%;aspect-ratio:4/3;border-radius:7px;background:#1e1934;color:#cfc4f2;display:grid;place-items:center;font-size:12px;padding:8px'
      lock.textContent=lockHint
      card.append(lock)
    }
    const sp=document.createElement('div')
    sp.style.cssText='font-size:12px;font-weight:700;margin-top:6px'
    sp.textContent=unlocked?caption:'✦ ？？？'
    card.append(sp);grid.append(card)
  }
  addCard(bubuSydneyUrl,'♥ 起点：悉尼夜车后座',anyStarted,'🔒 开始游玩后解锁起点记忆')
  addCard(bubuHomeUrl,'♥ 终点：北京的家靠在熊哥哥旁',st.bubuHome===true,'🔒 完成最终未知篇章后揭晓')
  box.append(grid)
  const tags=document.createElement('div')
  tags.style.cssText='display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:8px'
  for(const [id,label] of KEEPSAKE_LIST){
    const got=kSet.has(id)
    const el=document.createElement('span')
    el.style.cssText=`padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;background:${got?'#ffe59c':'#e8dfd5'};color:${got?'#5c2818':'#8a7d72'}`
    el.textContent=got?('✓ '+label):'🔒 未知信物'
    tags.append(el)
  }
  const gotTorch=kSet.has('garage-torch')
  const torchTag=document.createElement('span')
  torchTag.style.cssText=`padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;background:${gotTorch?'#c8f5e8':'#e8dfd5'};color:${gotTorch?'#10423a':'#8a7d72'}`
  torchTag.textContent=gotTorch?'✓ 🔦 车库暖光小手电（梦魇前传 01）':'🔒 未知梦境遗物 · 01'
  tags.append(torchTag)
  const gotLuna=kSet.has('luna-ticket')
  const lunaTag=document.createElement('span')
  lunaTag.style.cssText=`padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;background:${gotLuna?'#ffe2c8':'#e8dfd5'};color:${gotLuna?'#5a2210':'#8a7d72'}`
  lunaTag.textContent=gotLuna?'✓ 🎪 月亮公园残票（梦魇前传 02）':'🔒 未知梦境遗物 · 02'
  tags.append(lunaTag)
  const gotDawn=kSet.has('dawn-crystal-986')
  const dawnTag=document.createElement('span')
  dawnTag.style.cssText=`padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;background:${gotDawn?'#d6f8f2':'#e8dfd5'};color:${gotDawn?'#0e423e':'#8a7d72'}`
  dawnTag.textContent=gotDawn?'✓ 📻 98.6 破晓晶体（梦魇前传终章）':'🔒 未知梦境遗物 · 03'
  tags.append(dawnTag)
  box.append(tags)
  // Interactive 3D Bubu Red-Ribbon Button Wardrobe!
  const wTitle=document.createElement('div')
  wTitle.style.cssText='font-size:13px;font-weight:700;color:#6c4532;margin:8px 0 6px;text-align:center'
  wTitle.textContent='🎀 神秘纽扣小衣橱（收集红丝带纽扣解锁装扮）'
  box.append(wTitle)
  const wRow=document.createElement('div')
  wRow.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:8px'
  const worn=new Set(st.bubuOutfit??[])
  for(const [id,label,need] of BUBU_WARDROBE){
    const unlocked=totalBtns>=need
    const active=worn.has(id)
    const btn=document.createElement('button')
    btn.style.cssText=`padding:7px 10px;border-radius:12px;border:2px solid ${active?'#d63654':unlocked?'#f0c472':'#ddd2c4'};background:${active?'#ffe3ea':unlocked?'#fff7e2':'#f2ece4'};color:${unlocked?'#4a2820':'#94877c'};font:700 12px inherit;cursor:${unlocked?'pointer':'not-allowed'}`
    btn.textContent=unlocked?(label+(active?' ✓ 已穿戴':' · 点击穿戴')):`🔒 神秘装扮（需 ${need} 纽扣）`
    btn.onclick=()=>{
      if(!unlocked)return
      const next=worn.has(id)?[...worn].filter(x=>x!==id):[...worn,id]
      saveBubuOutfit(next)
      refresh()
      bubuGallery()
      say(worn.has(id)?'帮布布摘下了'+label:'帮布布戴上了'+label+' ♥')
    }
    wRow.append(btn)
  }
  box.append(wRow)
}
function map(){
  closeMoreDrawer()
  ui('choices').className=''
  const {counts,chaptersCleared}=getUnlockState()
  const {done:preDone}=nightmareCounts()
  const {done:mainDone}=bubuCounts()
  const sideDone=chaptersCleared.filter(Boolean).length
  const choices=[
    ['客厅 · 沙发','坐沙发 / 躺沙发歇会儿',()=>visit(places.sofa)],
    ['卧室 · 双人床','睡觉 / 床上蹦跳',()=>visit(places.bed)],
    ['厨房 · 灶台','🍳 亲手掌勺做大餐',()=>visit(places.stove)],
    ['书房 · 书桌 / 阅读角','读书 / 躺阅读角',()=>visit(places.nook)]
  ]
  choices.push(['电视','奇妙房间 · 40 关',()=>visit(places.tv)],['大门','游乐场 · 海湾',()=>visit(places.door)])
  choices.push(['✨ 冒险故事书（'+(preDone+mainDone+sideDone)+'/17）','梦魇前传 3 章 → 布布主线 6 章 → 经典番外 8 章',storyHubMenu,'primary wide'])
  choices.push(['🎬 毛绒影院 · 绘本典藏','收集进度 '+counts.unlocked+' / '+counts.total+' · 全部短片、绘本与家人档案',()=>openGallery('cinema'),'wide'])
  panel('萌萌的家',choices,'选一个地方，小熊会自己走过去；点顶栏「冒险故事」可随时开启或继续剧情章节。')
}
ui('map').onclick=map
ui('storyHub').onclick=storyHubMenu
ui('backup').onclick=backupMenu
ui('close').onclick=()=>{
  if(dialog.classList.contains('mm-welcome-dialog')){
    try{localStorage.setItem('mengmeng.welcomeCinema.v1','1')}catch{}
  }
  dialog.close()
}
dialog.addEventListener('cancel',()=>{
  if(dialog.classList.contains('mm-welcome-dialog')){
    try{localStorage.setItem('mengmeng.welcomeCinema.v1','1')}catch{}
  }
})
ui('reset').onclick=()=>{
  closeUp=false
  ui('closeup')?.classList.remove('active')
  if(ui('closeup'))ui('closeup').textContent='🔍 贴近'
  view.setCameraGoal(null)
  Object.assign(orbit,initialCamera)
}
ui('bag').onclick=()=>{closeMoreDrawer();bag.open()}
ui('invite').onclick=()=>{closeMoreDrawer();team()}
function inspect(id,label){
  dialog.close()
  clearInput()
  inspecting=id
  for(const a of actors)a.root.visible=false
  if(bubuFrame){bubuFrame.userData.wallAllowed=false;bubuFrame.visible=false}
  ui('exhibit').textContent=label
  ui('inspect').hidden=false
  document.body.classList.add('viewing')
}
function stopInspect(){
  inspecting=null
  for(const a of actors)a.root.visible=!a.locked
  syncBubuHome()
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
    if(a===player||a.locked)continue
    const joined=save.guests.includes(a.id)
    const entry=document.createElement('button')
    const state=document.createElement('small')
    state.textContent=joined?'✓ 同行':'邀请'
    entry.setAttribute('aria-pressed',String(joined))
    entry.append(a.button.querySelector('img').cloneNode(),a.name,state)
    entry.onclick=()=>{
      const ok=invite(a.id,!joined)
      if(!joined)recordCharacterMet(a.id)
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
    const routesRow=document.createElement('div')
    routesRow.className='team-routes'
    const routes=[['奇妙房间','./challenge.html'],['游乐场','./park.html'],['海湾','./bay.html']]
    for(const [name,url] of routes){
      const link=document.createElement('a')
      link.href=url
      link.textContent='去'+name
      routesRow.append(link)
    }
    ui('choices').append(routesRow)
  }
}
function destination(id){
  const door=id==='door'
  const routes=door?[
    ['玩具游乐场','盖章领纪念品','./park.html'],
    ['萌萌的海湾','游泳、找金贝壳','./bay.html']
  ]:[['萌萌的奇妙房间','挑战 40 关，赚星星','./challenge.html','primary wide']]
  if(!door){
    routes.push(['✨ 打开冒险故事书','梦魇前传 → 布布回家记 → 经典番外',storyHubMenu,'wide'])
  }
  routes.push(['选择同行伙伴',travelLabel(),()=>team(id),'wide'])
  panel(door?'今天去哪儿玩？':'客厅电视',routes)
}

function stop(actor){
  living?.clearSocial(actor.id)
  actor.route=[]
  actor.arrival=null
  if(actor.seat){
    const slot=actor.seat.slots?.[actor.seatSlot]
    actor.pos.copy(slot?slot.approach:actor.seat.approach)
  }else if(actor.customSeat){
    actor.pos.copy(actor.customSeat.exit)
  }
  actor.seat=null
  actor.seatSlot=null
  actor.sofaNap=false
  actor.customSeat=null
  actor.pose='idle'
  actor.next=time+3
}
function occupiedSlots(place,exceptActor=null){
  const taken=new Set()
  for(const o of actors){
    if(o===exceptActor||o.locked||o.seat!==place)continue
    if(place===places.sofa&&o.pose==='lounge'){taken.add(0);taken.add(2)}
    else taken.add(o.seatSlot??0)
  }
  return taken
}
function use(actor,place,modeOverride=null){
  if(!place.pose){
    if(actor===player)destination(place.id)
    return
  }
  const desiredPose=modeOverride??place.pose
  if(place===places.stove&&actor===player&&desiredPose==='cook'&&!watching){
    actor.pos.copy(place.approach)
    actor.root.rotation.y=place.yaw
    prepare()
    cooking.open(null,player)
    return
  }
  // Lying down on sofa or cozy study reading nook!
  if(desiredPose==='lounge'&&place.lounge){
    if(place===places.sofa){
      // Gently clear center/right slots (0, 2) so lounging bear stretches comfortably!
      for(const o of actors){
        if(o!==actor&&!o.locked&&o.seat===place&&(o.pose==='lounge'||o.seatSlot===0||o.seatSlot===2)){
          if(actor!==player||watching)return
          stop(o);wander(o)
        }
      }
    }else{
      const occ=actors.find(o=>o!==actor&&!o.locked&&o.seat===place)
      if(occ){
        if(actor!==player||watching)return
        stop(occ);wander(occ)
      }
    }
    actor.seat=place
    actor.seatSlot=0
    actor.sofaNap=false
    actor.pose='lounge'
    actor.pos.set(place.lounge.x,place.lounge.y,place.lounge.z)
    actor.root.rotation.y=place.lounge.yaw
    actor.next=time+10+Math.random()*8
    if(actor===player){
      playFurnitureMelody([523.25,659.25])
      say(place===places.sofa?'🛋️ 舒舒服服躺上薄荷绿大沙发，盖好软毯子歇会儿~':'📖 舒舒服服窝进书房软垫阅读角，靠着大抱枕真惬意~',3.0)
      living.onEvent('lounge',actor.pos,place)
    }
    return
  }
  let slot=place,slotIdx=0
  if(place.slots){
    const taken=occupiedSlots(place,actor)
    const freeIdx=place.slots.findIndex((_,i)=>!taken.has(i))
    if(freeIdx===-1){
      if(actor!==player||watching)return
      const occupant=actors.find(o=>o!==actor&&!o.locked&&o.seat===place)
      if(occupant){
        slotIdx=occupant.seatSlot??0
        stop(occupant)
        wander(occupant)
      }
    }else{
      slotIdx=freeIdx
    }
    slot=place.slots[slotIdx]
  }else{
    const occupant=actors.find(other=>other!==actor&&!other.locked&&other.seat===place)
    if(occupant){
      if(actor!==player||watching)return
      stop(occupant)
      wander(occupant)
    }
  }
  actor.seat=place
  actor.seatSlot=place.slots?slotIdx:null
  actor.sofaNap=false
  actor.pose=desiredPose
  actor.root.rotation.y=slot.yaw
  if(desiredPose==='sit'||desiredPose==='sleep'||desiredPose==='bedJump'){
    actor.pos.set(slot.x,slot.y+(desiredPose==='bedJump'?.05:0),slot.z)
    if(desiredPose==='bedJump'){
      actor.root.rotation.y=0
      if(actor===player){
        playFurnitureMelody([523.25,659.25,783.99,1046.5])
        say('🤸 哇哈哈！在软绵绵的大床上蹦高高！',2.8)
      }
    }
  }else{
    actor.pos.copy(slot.approach)
    if(desiredPose==='read')actor.root.rotation.y=.36
  }
  actor.next=time+9+Math.random()*8
  if(actor===player&&desiredPose==='sit')living.onEvent('sit',actor.pos,place)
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
function visit(place,modeOverride=null){
  watch(false)
  release()
  if(player.seat===place&&(!modeOverride||player.pose===modeOverride))return
  if(player.seat===place&&modeOverride){
    use(player,place,modeOverride)
    return
  }
  let dest=modeOverride==='lounge'&&place.lounge?place.lounge.approach:place.approach
  if(place.slots&&modeOverride!=='lounge'){
    const taken=occupiedSlots(place,player)
    const free=place.slots.find((_,i)=>!taken.has(i))
    if(free)dest=free.approach
  }
  go(player,dest,()=>use(player,place,modeOverride))
}
function wander(actor){
  for(let i=0;i<15;i++){
    const room=roomOf(actor.pos)
    const end=point(room.x+Math.random()*7-3.5,room.z+Math.random()*5-2)
    if(!world.clear(end.x,end.z)||near(end,actor.pos)<1.6||actors.some(a=>!a.locked&&near(a.pos,end)<1.1))continue
    go(actor,end,()=>{
      actor.pose=actor.id===3?'play':'idle'
      actor.next=time+4
    })
    return
  }
}
function routine(actor){
  living.chooseNext(actor)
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
  recordCharacterMet(other.id)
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
    player.poke?.(.14)
    other.poke?.(.14)
    living.onEvent('hug',player.pos,other)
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
  living?.clearSocial(player.id)
  if(!watching)player.next=time+3
  player=actors[id]
  if(player.route.length&&!watching)stop(player)
  snap=true
}
function select(id){
  if(!actors[id]||actors[id].locked)return
  const ok=selectPlayer(id)
  recordCharacterMet(id)
  refresh()
  living.noteUserActivity()
  living.onEvent('select',player.pos,player)
  say(ok?(watching?'正在观察 ':'现在是 ')+player.name:'本页已切换，浏览器未能保存角色。')
}
function refresh(){
  save=readSave()
  syncBubuHome()
  if(player.id!==save.player)switchActor(save.player)
  for(const a of actors){
    a.button.setAttribute('aria-pressed',String(a===player))
    a.button.classList.toggle('invited',save.guests.includes(a.id))
    a.setAccessory?.(save.social?.accessories?.[a.id]===true)
  }
  ui('invite').textContent=save.guests.length?'已邀 '+save.guests.length+' 位':'邀伙伴'
  ui('wallet').textContent='★ '+balance(save)
  decor.sync(save.displayed,save.design,save.story?.keepsakes??[])
  const layout=JSON.stringify([save.design,save.displayed.filter(id=>save.furniture.includes(id))])
  if(layout!==layoutKey){
    if(layoutKey)release()
    for(const a of actors){
      if(a.locked)continue
      if(a.route.length)stop(a)
      if(!a.seat&&!a.customSeat)world.relocate(a.pos)
    }
    layoutKey=layout
    paths=navigatorFor(world.clear)
  }
  world.keepsakes.sync(save)
  stories.sync(save)
  syncMuteUi()
  syncCollectionBadges()
  const badge=ui('storyBadge')
  if(badge){
    const {chaptersCleared}=getUnlockState()
    const totalDone=nightmareCounts().done+bubuCounts().done+chaptersCleared.filter(Boolean).length
    badge.textContent=totalDone+'/17'
  }
  redraw=true
}
function syncFromStorage(){
  if(editor.active||life.active||cooking.active)return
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
    else if(player.customSeat){
      if(player.customSeat.id==='pouf')offer('🍓 弹一弹',()=>{decor.trigger('pouf');player.poke?.(.2);playFurnitureMelody([523.25,783.99])})
      if(player.customSeat.id==='tent')offer('✨ 点亮星灯',()=>{decor.trigger('tent');life.boost(0,8);playFurnitureMelody([523.25,659.25,783.99]);say('⛺ 星星帐篷里的彩灯亮晶晶的~（精力 +8）',2.6)})
      offer('起身',()=>stop(player))
    }
    else if(player.seat){
      if(player.seat===places.sofa){
        if(player.pose==='lounge'){
          offer('🪑 坐起来',()=>use(player,places.sofa,'sit'))
          offer(player.sofaNap?'☀️ 睁眼看电视':'💤 盖毯小憩',()=>{
            player.sofaNap=!player.sofaNap
            world.interiors[0]?.userData?.tuckSofaBlanket?.()
            playFurnitureMelody(player.sofaNap?[523.25,440]:[523.25,659.25])
            say(player.sofaNap?'💤 盖上暖暖针织毯在沙发上小憩一会儿~（精力加速恢复）':'☀️ 伸个懒腰，继续躺着看电视！',2.8)
          })
        }else{
          offer('🛋️ 躺下歇会儿',()=>use(player,places.sofa,'lounge'))
          offer('🍿 吃口零食',()=>living.feedSnack(player))
        }
        offer('📺 换电视频道',()=>{
          const ch=world.interiors[0]?.userData?.nextTvChannel?.()
          if(ch){
            playFurnitureMelody([440,587.33])
            say('📺 窝在沙发上换台：《'+ch+'》',2.8)
            living.onEvent('fixture',places.tv.approach,{id:'tvdial',label:ch})
          }
        })
      }else if(player.seat===places.bed){
        if(player.pose==='bedJump'){
          offer('🌙 盖被睡觉',()=>use(player,places.bed,'sleep'))
        }else{
          offer('🤸 床上蹦跳',()=>use(player,places.bed,'bedJump'))
          offer('全家日常',life.menu)
        }
      }else if(player.seat===places.nook){
        offer('📖 翻翻绘本',()=>{
          playFurnitureMelody([523.25,659.25,783.99])
          say(BOOK_QUOTES[bookIdx++%BOOK_QUOTES.length],4.0)
        })
        offer(player.sofaNap?'☀️ 醒醒看书':'💤 窝着打盹',()=>{
          player.sofaNap=!player.sofaNap
          say(player.sofaNap?'💤 靠着金色大抱枕在阅读角眯一会儿~':'☀️ 精神好啦，继续翻绘本！',2.6)
        })
      }else if(player.seat===places.dining){
        offer('☕ 喝热可可',()=>{
          playFurnitureMelody([587.33,783.99,987.77])
          life.boost(10,8)
          player.poke?.(.15)
          say('☕ 端起薄荷绿马克杯抿了口热可可，暖到爪尖啦！（饱食 +10 · 精力 +8）',3.0)
        })
        offer('🍳 去灶台做饭',()=>{prepare();cooking.open(null,player)})
      }else if(player.pose==='cook'){
        offer('🍳 开始掌勺做饭',()=>{prepare();cooking.open(null,player)})
        offer('全家日常',life.menu)
      }
      offer(player.pose==='sleep'?'起床':'起身',()=>stop(player))
    }
    else if(player.route.length)offer('停下',()=>stop(player))
    else{
      const byDistance=(a,b)=>near(a,player.pos)-near(b,player.pos)
      const place=Object.values(places).filter(p=>near(p.approach,player.pos)<1.95)
        .sort((a,b)=>byDistance(a.approach,b.approach))[0]
      if(place){
        offer(place.label,()=>visit(place))
        if(place===places.sofa)offer('🛋️ 躺沙发歇会儿',()=>visit(places.sofa,'lounge'))
        else if(place===places.bed)offer('🤸 床上蹦跳',()=>visit(places.bed,'bedJump'))
        else if(place===places.tv)offer('📺 开关/换台',()=>{
          const ch=world.interiors[0]?.userData?.nextTvChannel?.()
          if(ch){playFurnitureMelody([440,587.33]);say('📺 咔哒换台：《'+ch+'》',2.8)}
        })
      }
      const rugPos=decor.positionOf('rug')
      if(rugPos&&near(rugPos,player.pos)<2.4)offer('🫧 鲸鱼地毯吹泡泡',()=>interactFurniture('rug'))
      const friends=actors.filter(a=>a!==player&&!a.locked&&!a.seat&&near(a.pos,player.pos)<2.35&&paths.direct(player.pos,a.pos))
        .sort((a,b)=>byDistance(a.pos,b.pos))
      const friend=friends[0]
      if(friend){
        offer('抱抱'+friend.name,()=>together(friend))
        offer('和'+friend.name+'聊两句',()=>chat.open(friend))
        offer('喂'+friend.name+'零食',()=>living.feedSnack(friend))
      }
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
    kbd.textContent=['E','F','G','H'][i]??''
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
  living.clearSocial(player.id)
  if(player.seat||player.customSeat||player.route.length)stop(player)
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
  living.step(time,dt,moving)
  if(carrying){
    baby.pos.copy(offset(player.pos,player.root.rotation.y,.77))
    baby.pos.y=.53+.023*Math.sin(time*8)
    baby.root.rotation.y=player.root.rotation.y
  }
  for(const a of actors){
    if(a.locked)continue
    if(a.pose!=='hug'&&a.pose!=='held'){
      if(a.route.length)advance(a,dt)
      else if((a!==player||watching)&&time>=a.next)routine(a)
    }
  }
  // Dynamic personal-space avoidance & cute mutual bumps!
  for(let i=0;i<actors.length;i++){
    const a=actors[i]
    if(a.locked||a.seat||a.pose==='hug'||a.pose==='held')continue
    for(let j=i+1;j<actors.length;j++){
      const b=actors[j]
      if(b.locked||b.seat||b.pose==='hug'||b.pose==='held')continue
      const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z
      const d=Math.hypot(dx,dz)
      const aMov=(a===player&&moving)||a.route.length>0
      const bMov=(b===player&&moving)||b.route.length>0
      if(!aMov&&!bMov)continue
      if(d>.01&&d<1.06){
        const nx=dx/d,nz=dz/d
        const push=(1.06-d)*Math.min(1,dt*4.5)
        const ax=a.pos.x-nx*push*.5,az=a.pos.z-nz*push*.5
        const bx=b.pos.x+nx*push*.5,bz=b.pos.z+nz*push*.5
        if(aMov&&world.clear(ax,az)){a.pos.x=ax;a.pos.z=az}
        if(bMov&&world.clear(bx,bz)){b.pos.x=bx;b.pos.z=bz}
        if(d<.76&&(aMov&&bMov||(a===player&&moving)||(b===player&&moving))){
          living.onBump(a,b)
        }
      }
    }
  }
  for(const a of actors){
    if(a.locked)continue
    const isMoving=(a===player&&moving)||a.route.length>0
    a.animate(time,dt,a.pose,isMoving,living.liveStateFor(a))
  }
  const s0=actors.some(a=>!a.locked&&a.seat===places.bed&&a.pose==='sleep'&&(a.seatSlot??0)===0)
  const s1=actors.some(a=>!a.locked&&a.seat===places.bed&&a.pose==='sleep'&&a.seatSlot===1)
  world.interiors[1]?.userData?.setBlankets?.(s0,s1)
  const sofaLounging=actors.some(a=>!a.locked&&a.seat===places.sofa&&a.pose==='lounge')
  world.interiors[0]?.userData?.setSofaBlanket?.(sofaLounging)
  const bedJumping=actors.some(a=>!a.locked&&a.seat===places.bed&&a.pose==='bedJump')
  world.interiors[1]?.userData?.tickBed?.(time,bedJumping)
  const someoneCooking=actors.some(a=>!a.locked&&a.seat===places.stove&&a.pose==='cook')
  world.interiors[2]?.userData?.setKitchenCook?.({casualCook:someoneCooking})
  homeBgm.setMood(night>.55?'night':world.sky==='rain'?'rain':'default')
}
addEventListener('keydown',e=>{
  if(isCinemaOverlayOpen()||cooking.active)return
  if(life.active){
    if(e.code==='Escape')life.close()
    return
  }
  if(editor.active||album.active||album.framing)return
  if(document.activeElement?.matches?.('input,textarea'))return
  if(chat.active){
    if(e.code==='Escape')chat.close()
    return
  }
  if(dialog.open||stories.dialog.open||e.repeat)return
  if(inspecting){
    if(e.code==='Escape')stopInspect()
    return
  }
  if(e.code==='KeyB')return bag.open()
  if(e.code==='KeyC')return living.beckonFamily()
  if(e.code==='KeyJ')return stories.book()
  if(e.code==='KeyM')return map()
  if(e.code==='KeyO')return watch(!watching)
  if(e.code==='KeyV')return toggleCloseUp()
  if(/^Digit[1-7]$/.test(e.code))return select(Number(e.code.slice(-1))-1)
  const index=['KeyE','KeyF','KeyG','KeyH'].indexOf(e.code)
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
  const r=Math.max(22,rect.width*.29)
  stick.set(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2).divideScalar(r).clampLength(0,1)
  pad.firstChild.style.transform='translate('+stick.x*r+'px,'+stick.y*r+'px)'
}
pad.onlostpointercapture=clearInput

let drag,pinch,rubTrack
const touches=new Map()
canvas.onpointerdown=e=>{
  if(inspecting||editor.active||life.active||cooking.active)return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
  if(touches.size===2){
    const [a,b]=touches.values()
    pinch={distance:a.distanceTo(b),zoom:orbit.zoom}
    drag=null
    if(rubTrack){living.endRub();rubTrack=null}
    return
  }
  if(touches.size!==1)return
  if(!album.framing){
    const hit=view.pickActor(e.clientX,e.clientY,actors)
    if(hit&&hit.part==='head'){
      rubTrack={actorId:hit.actorId,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,downAt:performance.now(),started:false}
      drag=null
      return
    }
  }
  drag={x:e.clientX,y:e.clientY,yaw:orbit.yaw,pitch:orbit.pitch}
}
let lastHoverCheck=0
canvas.onpointermove=e=>{
  const finger=touches.get(e.pointerId)
  if(!finger){
    if(e.pointerType==='mouse'&&!dialog.open&&!stories.dialog.open&&!inspecting&&!editor.active&&!life.active&&!album.active&&!album.framing){
      const now=performance.now()
      if(now-lastHoverCheck>85){
        lastHoverCheck=now
        const hit=view.pickActor(e.clientX,e.clientY,actors)
        living.setHover(hit?hit.actorId:null)
      }
    }
    return
  }
  living.setHover(null)
  finger.set(e.clientX,e.clientY)
  if(rubTrack){
    const dx=e.clientX-rubTrack.lastX,dy=e.clientY-rubTrack.lastY
    rubTrack.lastX=e.clientX;rubTrack.lastY=e.clientY
    const moved=Math.hypot(e.clientX-rubTrack.startX,e.clientY-rubTrack.startY)
    if(!rubTrack.started&&(moved>4||performance.now()-rubTrack.downAt>160)){
      rubTrack.started=living.startRub(rubTrack.actorId)
    }
    if(rubTrack.started)living.moveRub(dx,dy)
    return
  }
  if(pinch&&touches.size===2){
    const [a,b]=touches.values()
    orbit.zoom=clamp(pinch.zoom*pinch.distance/Math.max(1,a.distanceTo(b)),3.6,17)
  }
  if(!drag)return
  orbit.yaw=drag.yaw-(e.clientX-drag.x)*.008
  orbit.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.006,.18,1.32)
}
canvas.onpointerleave=()=>living.setHover(null)
canvas.onpointerup=e=>{
  touches.delete(e.pointerId)
  pinch=null
  if(rubTrack){
    const rt=rubTrack
    rubTrack=null
    if(rt.started&&living.endRub())return
    living.interactActor(rt.actorId,'head')
    return
  }
  if(!drag||!canvas.hasPointerCapture(e.pointerId))return
  const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7
  drag=null
  if(!tap||album.framing)return
  const {actorId,part,place,end,shelf,keepsake,storyKeepsake,souvenirId,souvenirNode,item,fixture,fixtureNode}=view.pick(e.clientX,e.clientY,world,actors)
  if(Number.isInteger(actorId))return living.interactActor(actorId,part)
  if(watching)return
  if(keepsake){
    if(keepsake==='chime'){
      world.keepsakes.ring()
      living.onEvent('chime',new T.Vector3(-.2,2,-4.3))
    }
    return stories.open(keepsake)
  }
  if(storyKeepsake){
    playFurnitureMelody([659.25,783.99,1046.5])
    return bubuGallery()
  }
  if(Number.isInteger(souvenirId)){
    souvenirNode?.userData?.souvenirPop?.()
    playFurnitureMelody([587.33,783.99,1046.5])
    say('🎡 拨动了游乐场纪念品「'+(parkStampName(souvenirId)||'小摆件')+'」，滴溜溜转起来啦 ✨',2.8)
    return
  }
  if(item)return interactFurniture(item)
  if(fixture)return interactFixture(fixture,fixtureNode)
  if(shelf)return bag.open('travel')
  if(place)return visit(place)
  if(!end)return
  if(hug)release()
  living.noteUserActivity()
  go(player,end)
}
canvas.onpointercancel=e=>{
  touches.delete(e.pointerId)
  if(rubTrack){living.endRub();rubTrack=null}
  pinch=drag=null
}
canvas.onwheel=e=>{
  if(!inspecting&&!editor.active&&!life.active&&!cooking.active){
    view.setCameraGoal(null)
    orbit.zoom=clamp(orbit.zoom+e.deltaY*.007,3.6,17)
  }
}
function showWelcomeCard(){
  clearInput()
  dialog.className='mm-welcome-dialog'
  dialog.querySelector('h2').textContent='欢迎回到 · 萌萌的家'
  const col=ui('collection')
  col.replaceChildren(createStoryCard({
    img:MEDIA.worlds.home.img,
    caption:MEDIA.worlds.home.caption
  }))
  const grid=ui('choices')
  grid.className=''
  grid.replaceChildren()
  const playBtn=document.createElement('button')
  playBtn.className='primary wide'
  playBtn.textContent='🎬 播放《回到萌萌的家》迎宾短片'
  playBtn.onclick=()=>{
    try{localStorage.setItem('mengmeng.welcomeCinema.v1','1')}catch{}
    dialog.close()
    playCinema('home',()=>finish())
  }
  const storyBtn=document.createElement('button')
  storyBtn.textContent='✨ 开启冒险故事书'
  storyBtn.onclick=()=>{
    try{localStorage.setItem('mengmeng.welcomeCinema.v1','1')}catch{}
    dialog.close()
    storyHubMenu()
  }
  const enterBtn=document.createElement('button')
  enterBtn.textContent='进入温暖客厅'
  enterBtn.onclick=()=>{
    try{localStorage.setItem('mengmeng.welcomeCinema.v1','1')}catch{}
    dialog.close()
  }
  const galBtn=document.createElement('button')
  galBtn.className='wide'
  galBtn.textContent='📖 查看毛绒影院与绘本典藏'
  galBtn.onclick=()=>{
    try{localStorage.setItem('mengmeng.welcomeCinema.v1','1')}catch{}
    dialog.close()
    openGallery('cinema')
  }
  grid.append(playBtn,storyBtn,enterBtn,galBtn)
  ui('tips').textContent='更多动画短片、绘本插画与家人档案将随着心愿、互动与冒险通关逐步点亮收录！'
  if(!dialog.open)dialog.showModal()
}
night=life.darkness()
function handleHash(isInitial=false){
  if(location.hash==='#shop'){
    bag.open('shop')
    history.replaceState(null,'',location.pathname+location.search)
  }else if(location.hash==='#cinema'){
    openGallery('cinema')
    history.replaceState(null,'',location.pathname+location.search)
  }else if(location.hash==='#stories'){
    storyHubMenu()
    history.replaceState(null,'',location.pathname+location.search)
  }else if(location.hash==='#bubu'){
    bubuMainMenu()
    history.replaceState(null,'',location.pathname+location.search)
  }else if(location.hash==='#nightmare'){
    nightmareMenu()
    history.replaceState(null,'',location.pathname+location.search)
  }else if(location.hash){
    const page=location.hash.slice(1)
    if(page==='wishes')stories.book()
    else if(['design','album','daily'].includes(page))ui(page).click()
    else stories.open(page)
    if(stories.dialog.open||album.active||editor.active||dialog.open)history.replaceState(null,'',location.pathname+location.search)
  }else if(isInitial){
    let welcomed=false
    try{welcomed=!!localStorage.getItem('mengmeng.welcomeCinema.v1')}catch{}
    if(!welcomed)showWelcomeCard()
  }
}
handleHash(true)
addEventListener('hashchange',()=>handleHash(false))
actorsReady.then(()=>{
  stories.resume()
  redraw=true
})
addEventListener('resize',()=>{redraw=true})
let last=performance.now()
function frame(now){
  const dt=Math.min(.1,(now-last)/1000)
  last=now
  if(isCinemaOverlayOpen()){
    requestAnimationFrame(frame)
    return
  }
  if(cooking.active){
    const shot=cooking.tick(dt)
    decor.update(now*.001)
    view.render(world,player,dt,Math.min(night,.26),false,shot)
    requestAnimationFrame(frame)
    return
  }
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
    ambience.update(now*.001,night,world.sky)
    view.render(world,player,dt,night,snap,decor.shot?.(inspecting)??inspecting)
    stories.markers(player,watching||inspecting)
    living.renderOverlay(dt)
    snap=false
    redraw=false
  }else{
    living.renderOverlay(dt)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
