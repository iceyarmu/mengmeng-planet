import {readSave,saveLife} from './world-save.js'
import {createFamilyTime} from './home-meal.js'
import {remember} from './memories.js'

const ui=id=>document.getElementById(id)
const menus=['蜂蜜松饼','番茄浓汤面','草莓奶油蛋糕','萌萌小熊咖喱饭']
const menuFood=[48,58,38,62]
const menuEnergy=[14,12,20,16]
const weather={sun:'晴天',rain:'下雨',snow:'飘雪',auto:'自然变化'}
const pad=n=>String(Math.floor(n)).padStart(2,'0')

export function createLife({world,actors,panel,player,prepare,finish,say,onClimateChange,onOccasionEnd,onCook}){
  const family=createFamilyTime(world,actors)
  let state=readSave().life
  let lastUpdate=0,occasion=null,needCooldown=18
  function boost(foodDelta=0,energyDelta=0,all=false){
    const targets=all?actors.filter(a=>!a.locked):[player()]
    for(const a of targets){
      state.food[a.id]=Math.max(0,Math.min(100,(state.food[a.id]??68)+foodDelta))
      state.energy[a.id]=Math.max(0,Math.min(100,(state.energy[a.id]??92)+energyDelta))
    }
    updateHud()
    store()
  }
  function store(){
    if(!saveLife(state))say('这次的生活进度只能保留在本页')
    lastUpdate=0
  }
  function sync(){
    state=readSave().life
    updateHud()
  }
  function updateHud(){
    const {day,hour,sky,food,energy}=state
    const id=player().id
    world.hour=hour
    world.sky=sky==='auto'?['sun','rain','sun','snow'][(day-1+Math.floor((hour+4)/6)+2)%4]:sky
    const symbol=world.sky==='rain'?'☂':world.sky==='snow'?'❄':hour>=18||hour<6?'☾':'☀'
    const label=symbol+' '+pad(hour)+':'+pad(hour*60%60)
    if(ui('clock').textContent!==label)ui('clock').textContent=label
    ui('foodBar').style.width=Math.round(food[id])+'%'
    ui('energyBar').style.width=Math.round(energy[id])+'%'
    ui('daily').title=player().name+' · 饱食 '+Math.round(food[id])+' · 精力 '+Math.round(energy[id])
  }
  function tick(dt){
    if(document.hidden)return
    const elapsed=dt/20
    state.hour+=elapsed
    if(state.hour>=24){
      state.day++
      state.hour-=24
    }
    for(const a of actors){
      if(a.locked)continue
      const i=a.id
      state.food[i]=Math.max(0,state.food[i]-elapsed*(a.pose==='sleep'?1:4))
      const rate=a.pose==='sleep'?16:a.pose==='lounge'?11:a.pose==='sit'?4:a.pose==='walk'?-6:-3
      state.energy[i]=Math.max(0,Math.min(100,state.energy[i]+elapsed*rate))
    }
    needCooldown=Math.max(0,needCooldown-dt)
    const cur=player()
    if(needCooldown<=0){
      if(state.food[cur.id]<25){
        needCooldown=48
        say(cur.name+'摸了摸小肚子：有点饿啦，点「日常」一起吃蜂蜜松饼吧~ 🥞',3.6)
      }else if(state.energy[cur.id]<25){
        needCooldown=48
        say(cur.name+'打了个小哈欠：有点困啦，点「日常」一起美美睡一觉吧~ 🌙',3.6)
      }
    }
    lastUpdate+=dt
    if(lastUpdate>10)store()
    updateHud()
  }
  function darkness(){
    const h=state.hour
    return Math.min(1,Math.max(0,7-h,h-17.5))
  }
  function settings(){
    const options=[['早晨',8],['午后',14],['黄昏',18],['夜晚',21]].map(([title,h])=>[
      title,pad(h)+':00',()=>{state.hour=h;updateHud();store();onClimateChange?.('time',h)}
    ])
    for(const [key,name] of Object.entries(weather)){
      options.push([name,state.sky===key?'已选择':'',()=>{
        state.sky=key
        updateHud()
        store()
        say('窗外 · '+weather[world.sky])
        onClimateChange?.('weather',world.sky)
      },state.sky===key?'primary':''])
    }
    panel('第 '+state.day+' 天 · '+weather[world.sky],options,'在家活动 20 秒相当于游戏里 1 小时。')
  }
  function start(kind,recipe=0,stars=2){
    prepare()
    const id=player().id
    family.start(kind,recipe,id)
    occasion={kind,recipe,stars,shotTaken:false}
    if(kind==='meal'){
      const bonus=Math.max(0,stars)*4
      state.food=state.food.map(n=>Math.min(100,n+(menuFood[recipe]??45)+bonus))
      state.energy=state.energy.map(n=>Math.min(100,n+(menuEnergy[recipe]??12)+stars*2))
      const starBadge=stars>=3?' ⭐⭐⭐':stars===2?' ⭐⭐':''
      ui('occasionTitle').textContent=menus[recipe]+starBadge+' · 开饭啦！'
    }else{
      if(state.hour>=7)state.day++
      state.hour=7
      state.energy=state.energy.map(()=>100)
      state.food=state.food.map(n=>Math.max(0,n-12))
      ui('occasionTitle').textContent='第 '+state.day+' 天 · 早安，'+player().name
    }
    ui('occasionExit').textContent='跳过动画'
    document.body.classList.add('family-time')
    ui('occasion').hidden=false
    updateHud()
    store()
  }
  function close(){
    if(!occasion)return
    const finishedKind=occasion.kind
    family.restore()
    const message=finishedKind==='meal'?'大家都吃好啦！':'精力充沛，新的一天开始了！'
    occasion=null
    ui('occasion').hidden=true
    document.body.classList.remove('family-time')
    finish()
    say(message)
    onOccasionEnd?.(finishedKind)
  }
  function render(dt,view,canvas){
    const {shot,progress}=family.tick(dt)
    const wake=occasion.kind==='wake'
    const light=wake?Math.max(0,1-progress*1.8):darkness()
    view.render(world,player(),dt,light,true,shot)
    if(progress>(wake?.75:.38)&&!occasion.shotTaken){
      occasion.shotTaken=true
      const id=wake?'home-morning':'home-meal-'+occasion.recipe
      remember(id,wake?'早安，新的一天':'全家的'+menus[occasion.recipe],canvas)
    }
    if(progress===1)ui('occasionExit').textContent='回到家里'
  }
  function menu(){
    const a=player()
    const icons=['🥞','🍜','🍰','🍛']
    const options=menus.map((name,i)=>[
      `${icons[i]} ${name}`,
      '亲手掌勺 · 全家饱食 +'+(menuFood[i]??45),
      ()=>onCook?onCook(i):start('meal',i)
    ])
    options.push(['🌙 睡到清晨','全家恢复满格精力',()=>start('wake'),'wide'])
    panel(a.name+'的日常',options,'饱食度 '+Math.round(state.food[a.id])+' / 100　精力 '+Math.round(state.energy[a.id])+' / 100 · 选一道菜去厨房掌勺吧！')
  }
  ui('daily').onclick=menu
  ui('clock').onclick=settings
  ui('occasionExit').onclick=close
  addEventListener('pagehide',()=>{if(lastUpdate>0)store()})
  updateHud()
  function stats(id){
    return {
      food:state.food[id]??68,
      energy:state.energy[id]??92,
      day:state.day,
      hour:state.hour,
      sky:world.sky??'sun'
    }
  }
  return {tick,menu,start,sync,boost,stats,darkness,render,close,get active(){return !!occasion},get hour(){return state.hour}}
}
