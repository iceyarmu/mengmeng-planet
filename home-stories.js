import {balance,buy,comfortBaby,craftChime,displayItems,finishWish,joinTrip,lightLamp,readSave,startWish} from './world-save.js'
import {createScenes} from './home-scenes.js'
import {roomOf} from './home-world.js'
import {MEDIA,createStoryCard,playCinema} from './cinema.js'

const stories={
  lamp:{friend:3,title:'留一颗星星陪我',place:'卧室',prize:'星星夜灯'},
  chime:{friend:2,title:'把海浪带回家',place:'海湾',prize:'彩贝风铃'},
  wheel:{friend:1,title:'摩天轮的约定',place:'游乐场',prize:'黄昏合照'}
}
const shellNames=['珊瑚贝','浪花贝','暮光贝']
const keys=Object.keys(stories)
const ui=id=>document.getElementById(id)
function add(parent,tag,text='',className=''){
  const el=document.createElement(tag)
  el.className=className
  el.textContent=text
  parent.append(el)
  return el
}
function hint(key,save){
  const w=save.wishes
  if(w[key]==='new')return stories[key].place+' · 听听心愿'
  if(w[key]==='done')return '已实现 · '+stories[key].prize
  if(key==='lamp'){
    if(w.lamp==='sleep')return '卧室 · 去看第二天的清晨'
    if(save.furniture.includes('lamp'))return '卧室 · 点亮夜灯'
    return balance(save)?'用 1 ★ 买星星夜灯':'奇妙房间 · 获得一颗星'
  }
  if(key==='wheel')return w.wheel==='photo'?'客厅 · 放好合照':'游乐场 · 一起坐摩天轮'
  if(w.chime==='crafted')return '客厅 · 把风铃挂到窗边'
  return w.special.length===3?'书房 · 串起三枚彩贝':'海湾 · 找彩贝 '+w.special.length+' / 3'
}

export function createStories({actors,world,view,clearInput,refresh}){
  const scenes=createScenes(world,actors)
  const dialog=ui('story'),pages=ui('pages'),answers=ui('answers')
  const count=save=>keys.filter(key=>save.wishes[key]==='done').length
  let current,save,order=[]
  const thoughts=keys.map(key=>{
    const {friend,title}=stories[key]
    const badge=add(ui('thoughts'),'button','♥')
    badge.title=actors[friend].name+' · '+title
    badge.setAttribute('aria-label',badge.title)
    badge.hidden=true
    badge.onclick=()=>open(key)
    return {key,actor:actors[friend],badge}
  })
  function sync(data){
    save=data
    ui('wishCount').textContent=count(save)+'/3'
    for(const {key,badge} of thoughts){
      badge.textContent=save.wishes[key]==='new'?'♥':'★'
    }
  }
  function markers(player,watching){
    const occupied=[]
    for(const {key,actor,badge} of thoughts){
      badge.hidden=true
      if(watching||actor===player||save.wishes[key]==='done'||actor.pose==='held'||actor.pose==='hug')continue
      if(roomOf(player.pos)!==roomOf(actor.pos))continue
      const p=view.project(actor)
      if(!p||p.y<(innerWidth<=920?154:114)||p.y>innerHeight-140||p.x<26||p.x>innerWidth-26)continue
      if(occupied.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<47))continue
      occupied.push(p)
      badge.style.left=Math.round(p.x)+'px'
      badge.style.top=Math.round(p.y)+'px'
      badge.hidden=false
    }
  }
  function clear(){
    clearInput()
    ui('wishStatus').textContent=''
    pages.replaceChildren()
    answers.replaceChildren()
    if(!dialog.open)dialog.showModal()
    document.body.classList.add('telling')
    dialog.scrollTop=0
  }
  function close(){
    scenes.restore()
    document.body.classList.remove('telling')
    dialog.close()
    clearInput()
    refresh()
  }
  dialog.oncancel=e=>{e.preventDefault();close()}
  ui('exitStory').onclick=close
  function portrait(parent,friend){
    const image=actors[friend].button.querySelector('img').cloneNode()
    parent.append(image)
    return image
  }
  function book(){
    scenes.restore()
    current=null
    save=readSave()
    clear()
    dialog.className='journal'
    ui('storyTitle').textContent='心愿手册'
    const line=add(pages,'div','','book-progress')
    add(line,'span','已实现 '+count(save)+' / 3')
    const hearts=add(line,'span','','hearts')
    for(let i=0;i<3;i++)add(hearts,'i','♥',i<count(save)?'filled':'')
    for(const key of keys){
      const {friend,title}=stories[key]
      const entry=add(pages,'button','','wish-entry '+key)
      entry.dataset.story=key
      entry.onclick=()=>open(key)
      portrait(entry,friend)
      const body=add(entry,'span')
      add(body,'small',actors[friend].name)
      add(body,'strong',title)
      add(body,'span',hint(key,save))
      add(entry,'b',save.wishes[key]==='done'?'✓':'›')
    }
  }
  ui('wishes').onclick=book
  function answer(label,action,style='primary'){
    const button=add(answers,'button',label,style)
    button.onclick=action
    return button
  }
  function speak(place,text,action='talk'){
    clear()
    const {friend,title}=stories[current]
    dialog.className='conversation'
    ui('storyTitle').textContent=title
    const phase=save.wishes[current]
    const revealArt=(current==='lamp'&&(phase==='sleep'||phase==='done'))
      ||(current==='chime'&&(phase==='crafted'||phase==='done'))
      ||(current==='wheel'&&(phase==='photo'||phase==='done'))
    const wishArt=MEDIA.wishes[current]
    if(wishArt&&revealArt){
      pages.append(createStoryCard({
        img:wishArt.img,
        caption:wishArt.tag+' · '+wishArt.title,
        video:phase==='done'?wishArt.video:undefined
      }))
    }
    const row=add(pages,'div','','line')
    portrait(row,friend)
    const body=add(row,'div')
    add(body,'strong',actors[friend].name)
    add(body,'p',text)
    scenes.stage(place,friend,save.player,action)
  }
  function write(ok,next){
    refresh()
    if(ok)next()
    else ui('wishStatus').textContent='进度有变化或保存受限，请从心愿手册重新打开。'
  }
  function depart(){
    write(joinTrip(current),()=>{
      location.href=current==='wheel'?'./park.html#wheel':'./bay.html#chime'
    })
  }
  function start(next){
    if(save.wishes[current]==='new')write(startWish(current),next)
    else next()
  }
  function earned(){
    add(pages,'div','♥  心愿达成 · '+stories[current].prize,'earned')
    answer('心愿手册',book,'')
    answer('回到家里',close)
  }
  function hug(){
    speak('hug','你的怀里好暖和。要是有颗小星星，等你走了，它还可以陪着我。')
    answer('给你找颗星星',lamp)
  }
  function morning(){
    speak('hug','早安！昨晚我梦见自己睡在月亮上。今天换我来抱抱你。','morning')
    earned()
  }
  function lamp(){
    const phase=save.wishes.lamp
    if(phase==='done'){
      speak('bedside','它一亮，我就知道该说晚安啦。还记得我送给你的早安抱抱吗？','sleep')
      if(!save.displayed.includes('lamp'))answer('把灯摆回来',()=>write(displayItems(['lamp'],true),lamp),'')
      answer('重温早安抱抱',morning)
      answer('心愿手册',book,'')
      return
    }
    if(phase==='sleep'){
      speak('bedside','小星星，帮我看着门口吧。晚安……呼……','sleep')
      answer('轻轻关门，来到清晨',()=>write(finishWish('lamp'),()=>playCinema('lamp',morning)))
      return
    }
    const first=phase==='new'
    speak('bedside',first?'今晚屋里有点黑。可以再陪我一会儿吗？我想留一颗小星星在床边。':'我给小星星腾好位置了。你能帮我把它点亮吗？')
    if(!save.wishes.comforted)answer('先抱抱宝宝熊',()=>start(()=>write(comfortBaby(),hug)),'')
    if(first){
      answer('我来找夜灯',()=>start(lamp))
    }else if(save.furniture.includes('lamp')){
      answer('点亮夜灯',()=>write(lightLamp(),lamp))
    }else if(balance(save)>0){
      answer('用 1 ★ 买夜灯',()=>write(buy('lamp'),lamp))
    }else{
      answer('去奇妙房间赚星星',()=>{location.href='./challenge.html#lamp'})
    }
  }
  function workshop(){
    speak('desk','彩贝都到齐了！你来决定从左到右的顺序，我来系绳结。')
    const bench=add(pages,'div','','stringing')
    function update(){
      bench.replaceChildren()
      const rope=add(bench,'div','','rope')
      for(let i=0;i<3;i++){
        const id=order[i]
        const spot=add(rope,'span',id===undefined?'·':'',id===undefined?'empty':'shell tint'+id)
        if(id!==undefined)spot.title=shellNames[id]
      }
      const pool=add(bench,'div','','pool')
      shellNames.forEach((name,id)=>{
        const part=add(pool,'button',name,'tint'+id)
        part.disabled=order.includes(id)
        part.onclick=()=>{order.push(id);update()}
      })
      answers.replaceChildren()
      answer('重新穿',()=>{order=[];update()},'').disabled=!order.length
      answer('系好绳结',()=>write(craftChime(order),chime)).disabled=order.length<3
    }
    update()
  }
  function chime(){
    const {chime:phase,special}=save.wishes
    if(phase==='done'){
      speak('chime','嘘，你听……浪花从窗户跑进来了。')
      answer('轻轻拨一下',()=>{
        world.keepsakes.ring()
        if(save.muted)ui('wishStatus').textContent='当前已静音，点击顶栏 🔇 开启声音后就能听见风铃。'
      },'sound')
      earned()
    }else if(phase==='crafted'){
      speak('window','绳结打好啦。把它挂在这里，窗帘一动，海浪就会来敲门。')
      answer('挂在客厅窗边',()=>write(finishWish('chime'),()=>{
        world.keepsakes.ring()
        playCinema('chime',chime)
      }))
    }else if(special.length===3){
      order=[]
      workshop()
    }else if(phase==='new'){
      speak('window','上回从海湾回来，我把耳朵贴在枕头上，可是一点儿浪声都没有。你说，海浪能带回家吗？')
      answer('一起做个贝壳风铃吧',()=>start(chime))
    }else{
      speak('window','我们去海湾找三枚特别的彩贝，带到书房串起来。每一枚都藏着不一样的声音。')
      const row=add(pages,'div','','shell-list')
      shellNames.forEach((name,i)=>add(row,'span',(special.includes(i)?'✓ ':'')+name,'tint'+i))
      answer('一起去海湾 · '+special.length+'/3',depart)
    }
  }
  function wheel(){
    const {wheel:phase,photo}=save.wishes
    if(phase==='done'){
      speak('wheel','看，我们把那天的晚霞也一起带回家了。')
      const link=add(answers,'a','保存合照','sound')
      link.href=photo
      link.download='摩天轮的约定.jpg'
      earned()
    }else if(phase==='photo'){
      speak('door','到最高处的时候，我只顾着看你笑了。把照片摆在门边吧，每次出门都能看到。')
      const print=add(pages,'img','','souvenir')
      print.src=photo
      print.alt='摩天轮上的黄昏合照'
      answer('摆进客厅相框',()=>write(finishWish('wheel'),()=>playCinema('wheel',wheel)))
    }else if(phase==='new'){
      speak('door','听说从摩天轮最高处，可以看见整个世界。今天太阳落山之前，陪我去试试吗？')
      answer('约好了，一起去',()=>start(wheel))
    }else{
      speak('door','去游乐场坐摩天轮吧！等我们升到最高处，相机就会按下快门。')
      answer('一起去游乐场',depart)
    }
  }
  function open(key){
    if(!keys.includes(key))return
    save=readSave()
    current=key
    if(key==='lamp')lamp()
    if(key==='wheel')wheel()
    if(key==='chime')chime()
  }
  function tick(dt){
    return scenes.tick(dt,dialog.offsetHeight)
  }
  function resume(){
    if(!dialog.open)return
    if(current)open(current)
    else book()
  }
  return {book,open,sync,tick,markers,resume,dialog}
}
