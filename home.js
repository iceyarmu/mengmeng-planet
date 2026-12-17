import * as T from 'three'
import {rooms,roomOf,buildHome,navigatorFor} from './home-world.js'
import {createView} from './home-view.js'
import {createActor,actorsReady} from './home-actors.js'
import {buildBubu} from './bubu-actor.js'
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
import {remember} from './memories.js'
import {readSave,saveKey,balance,selectPlayer,invite,saveBubuOutfit,isStoryStarted} from './world-save.js'
import {MEDIA,playCinema,openGallery,createStoryCard,recordCharacterMet,syncCollectionBadges,getUnlockState} from './cinema.js'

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
  image.src=MEDIA.portraits[id]
  image.alt=actor.root.name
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
let bubuResident=null,bubuFrame=null,bubuHugUntil=0
function syncBubuHome(){
  const home=save.story?.bubuHome===true
  if(home&&!bubuResident){
    bubuResident=buildBubu(scene)
    bubuResident.root.scale.setScalar(.92)
    bubuResident.root.position.set(-1.38,0,-.45)
    bubuResident.root.rotation.y=.22
    // Cozy 3D Framed Reunion Photo (bubu-home.jpg, portrait aspect framing Bubu's smiling face!)
    bubuFrame=artGroup(scene,-3.65,3.28,-4.08)
    artBox(bubuFrame,0xad6039,0,0,0,1.22,1.62,.11,.04)
    artBox(bubuFrame,0xffd778,0,0,.06,1.08,1.46,.025,.01)
    const tex=new T.TextureLoader().load(bubuHomeUrl)
    tex.colorSpace=T.SRGBColorSpace
    const photo=new T.Mesh(new T.PlaneGeometry(.96,1.34),new T.MeshBasicMaterial({map:tex}))
    photo.position.z=.08;bubuFrame.add(photo)
  }
  if(bubuResident){
    bubuResident.root.visible=home&&!inspecting&&!editor.active
    bubuResident.setOutfit?.(save.story?.bubuOutfit??[])
  }
  if(bubuFrame)bubuFrame.visible=home&&!inspecting&&!editor.active
}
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
  syncBubuHome()
  finish()
}})
ui('album').onclick=()=>{
  clearInput()
  view.render(world,player,0,night,true)
  album.open()
}
ui('cinema').onclick=()=>{
  clearInput()
  openGallery('cinema')
}
ui('design').onclick=()=>{
  prepare()
  document.body.classList.add('editing')
  actors.forEach(a=>a.root.visible=false)
  if(bubuResident)bubuResident.root.visible=false
  if(bubuFrame)bubuFrame.visible=false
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
  ['sydney','01 · 悉尼夜车 × 午夜电波','双主角跨半球 · 布布×萌萌','./sydney.html','mengmeng.story.sydney.v1',s=>!!s?.completed,'深夜里穿透夜空的一缕微弱信号……'],
  ['ocean','02 · 悉尼港灯塔大航海','灯塔造海潮 · 帆船×浴室','./harbour.html','mengmeng.story.ocean.v1',s=>!!s?.completed,'海雾与浪声交织的未名之夜……'],
  ['book','03 · 世界航海图绘本','2D/3D 改词 · 倾书 · 真画桥','./storybook.html','mengmeng.story.book.v2',s=>!!s?.completed,'书桌上微微发光的一页未知航路……'],
  ['airport','04 · 北京机场行李塔','三人真协作 · 纸飞机 · 接机布布','./airport.html','mengmeng.story.airport.v1',s=>!!s?.completed,'凌晨云层下隐约传来的远方广播……'],
  ['balcony','05 · 北京清晨阳台森林','萌萌×布布并肩 · 蜗牛 · 蒲公英滑翔','./garden.html','mengmeng.story.balcony.v1',s=>!!s?.completed,'黎明前随微风轻响的清脆铜铃……'],
  ['reunion','06 · 凌晨五点大团圆（终章）','怀表时停 · 倒转天花板 · 布布入住','./reunion.html','mengmeng.story.reunion.v1',s=>!!s?.completed,'距离天亮，只剩最后一段未揭晓的秘密……']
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
  backBtn.textContent='返回萌萌的家'
  backBtn.onclick=()=>{grid.className='';map()}
  grid.append(mainBtn,backBtn)
  if(!dialog.open)dialog.showModal()
}
function bubuMainMenu(){
  const {started:mainStarted,done}=bubuCounts()
  const {started:preStarted,done:preDone}=nightmareCounts()
  const list=bubuChapters.map(([id,title,sub,url,key,check,mysterySub],i)=>{
    const cleared=chapterCleared(key,check)
    const revealed=cleared||isStoryStarted(id)
    if(!revealed){
      return [
        '✦ 第 0'+(i+1)+' 章 · ？？？？',
        mysterySub+'（开始游玩后揭晓真名）',
        url,'mystery'
      ]
    }
    return [
      '✨ '+title+(cleared?' ✓':''),
      (cleared?'已通关 · ':'探索中 · ')+sub,
      url,'primary'
    ]
  })
  list.push([
    mainStarted>0||preStarted>0?'📖 布布归途纪念册':'📖 尘封的纪念册 · ？？？',
    mainStarted>0||preStarted>0?'查看已发现的线索、信物与 3D 换装':'踏入未知篇章后，线索与回忆将逐页浮现',
    bubuGallery,mainStarted>0||preStarted>0?'wide':'wide mystery'
  ])
  list.push([
    preStarted>0?'🌑 查看前传：悉尼长夜梦魇（'+preDone+'/3）':'🌑 深夜的未知梦境 · ？？？（3 段）',
    preStarted>0?'已揭晓 '+preStarted+'/3 · 独立微恐潜行前传':'未开始游玩之前，画面与名字都不会显现',
    nightmareMenu,preStarted>0?'wide':'wide mystery'
  ])
  list.push(['返回萌萌的家','回到客厅日常',map,'wide'])
  const headerTitle=mainStarted>0
    ? '✨ 《布布回家记》正篇 · 已揭晓 '+mainStarted+'/6（通关 '+done+'/6）'
    : '✨ 远方的未知线索 · ？？？（0/6）'
  const headerInfo=mainStarted>0
    ? '已踏入的篇章已显露真名；尚未涉足的后续旅程仍笼罩在夜色迷雾之中。'
    : '六段被夜色封存的未知篇章……只有真正开始游玩，每一章的名字与故事才会缓缓展现。'
  panel(headerTitle,list,headerInfo)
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
  backBtn.textContent='返回萌萌的家'
  backBtn.onclick=()=>{grid.className='';map()}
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
  ui('choices').className=''
  const {counts,chaptersCleared}=getUnlockState()
  const {started:preStarted,done:preDone}=nightmareCounts()
  const {started:mainStarted,done:mainDone}=bubuCounts()
  const sideDone=chaptersCleared.filter(Boolean).length
  const choices=['sofa','bed','stove','desk'].map((id,i)=>[
    rooms[i].name,places[id].label,()=>visit(places[id])
  ])
  choices.push(['电视','奇妙房间 · 40 关',()=>visit(places.tv)],['大门','游乐场 · 海湾',()=>visit(places.door)])
  choices.push(mainStarted>0
    ? ['✨ 《布布回家记》正篇（已揭晓 '+mainStarted+'/6）','跨海归途主线 · 已通关 '+mainDone+'/6',bubuMainMenu,'primary wide']
    : ['✨ 神秘线索 · 未知篇章（6 章）','远方传来的微弱信号 · 开始游玩后揭晓真名',bubuMainMenu,'mystery wide']
  )
  choices.push(preStarted>0
    ? ['🌑 悉尼长夜梦魇 · 前传三部曲（已揭晓 '+preStarted+'/3）','独立微恐潜行前传 · 已破梦 '+preDone+'/3',nightmareMenu,'wide']
    : ['🌑 深夜的梦境 · ？？？（3 段）','未踏入之前，画面与名字都不会显现',nightmareMenu,'mystery wide']
  )
  choices.push(['🎠 经典番外篇（8 章）','主题房小冒险 · 通关点亮高清绘本（已通关 '+sideDone+'/8）',sideAdventures,'wide'])
  choices.push(['🎬 毛绒影院 · 绘本典藏','收集进度 '+counts.unlocked+' / '+counts.total+' · 动画短片、绘本与家人档案',()=>openGallery('cinema'),'wide'])
  panel('萌萌的家',choices,'选一个地方，小熊会自己走过去；未知的线索与梦境，将在开始游玩后逐一揭晓。')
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
  if(bubuResident)bubuResident.root.visible=false
  if(bubuFrame)bubuFrame.visible=false
  ui('exhibit').textContent=label
  ui('inspect').hidden=false
  document.body.classList.add('viewing')
}
function stopInspect(){
  inspecting=null
  for(const a of actors)a.root.visible=true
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
    if(a===player)continue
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
    const routes=[['奇妙房间','./challenge.html'],['游乐场','./park.html'],['海湾','./bay.html']]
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
  ]:[['萌萌的奇妙房间','挑战 40 关，赚星星','./challenge.html','primary wide']]
  if(!door){
    const {started:mainStarted}=bubuCounts()
    const {started:preStarted}=nightmareCounts()
    routes.push(mainStarted>0
      ? ['✨ 《布布回家记》正篇（6 章）','跨海归途温暖主线',bubuMainMenu,'primary wide']
      : ['✨ 神秘线索 · 未知篇章（6 章）','远方传来的微弱信号 · 开始游玩后揭晓',bubuMainMenu,'mystery wide']
    )
    routes.push(preStarted>0
      ? ['🌑 悉尼长夜梦魇 · 前传（3 章）','独立微恐潜行三部曲',nightmareMenu,'wide']
      : ['🌑 深夜的梦境 · ？？？（3 段）','未开始游玩之前，画面与名字都不会显现',nightmareMenu,'mystery wide']
    )
    routes.push(['🎠 经典番外篇（8 章）','主题房小冒险 · 通关点亮绘本',sideAdventures,'wide'])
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
  recordCharacterMet(id)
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
  syncBubuHome()
  syncCollectionBadges()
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
      if(bubuResident&&bubuResident.root.visible&&near(bubuResident.root.position,player.pos)<2.5){
        offer('抱抱布布 ♥',()=>{
          bubuHugUntil=time+2.6
          player.root.rotation.y=heading(player.pos,bubuResident.root.position)
          bubuResident.root.rotation.y=player.root.rotation.y+Math.PI
          player.pose='hug'
          say(player.name+'紧紧抱住了从悉尼回来的布布 ♥',2.8)
        })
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
  if(bubuResident&&bubuResident.root.visible){
    const huggingBubu=bubuHugUntil>time
    if(!huggingBubu&&player.pose==='hug'&&!hug)player.pose='idle'
    const close=near(bubuResident.root.position,player.pos)<3.4
    if(close&&!huggingBubu){
      const want=heading(bubuResident.root.position,player.pos)
      const d=want-bubuResident.root.rotation.y
      bubuResident.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*6)
    }
    bubuResident.animate(time,dt,false,false,false,huggingBubu?'hug':close?'wave':'')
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
  const r=Math.max(22,rect.width*.29)
  stick.set(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2).divideScalar(r).clampLength(0,1)
  pad.firstChild.style.transform='translate('+stick.x*r+'px,'+stick.y*r+'px)'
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
  const enterBtn=document.createElement('button')
  enterBtn.textContent='进入温暖客厅'
  enterBtn.onclick=()=>{
    try{localStorage.setItem('mengmeng.welcomeCinema.v1','1')}catch{}
    dialog.close()
  }
  const galBtn=document.createElement('button')
  galBtn.textContent='📖 查看绘本典藏进度'
  galBtn.onclick=()=>{
    try{localStorage.setItem('mengmeng.welcomeCinema.v1','1')}catch{}
    dialog.close()
    openGallery('cinema')
  }
  grid.append(playBtn,enterBtn,galBtn)
  ui('tips').textContent='更多动画短片、绘本插画与家人档案将随着心愿、互动与冒险通关逐步点亮收录！'
  if(!dialog.open)dialog.showModal()
}
night=life.darkness()
if(location.hash==='#shop'){
  bag.open('shop')
  history.replaceState(null,'',location.pathname+location.search)
}else if(location.hash==='#cinema'){
  openGallery('cinema')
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
}else if(!localStorage.getItem('mengmeng.welcomeCinema.v1')){
  showWelcomeCard()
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
