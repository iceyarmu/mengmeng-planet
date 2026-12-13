// One profile on this origin. Progress is permanent, placement and travelling companions are choices.
export const saveKey='mengmeng.world.v1'
export const names=['萌萌','熊哥哥','小笨笨','宝宝熊']
export const parkNames=['摩天轮','旋转木马','小火车','赛车道','滑梯','蹦床','热气球','城堡','小黄鸭']
export const furniture=[
  {id:'lamp',name:'星星夜灯',room:'卧室',cost:1},
  {id:'flowers',name:'向日葵花瓶',room:'厨房',cost:3},
  {id:'rug',name:'鲸鱼地毯',room:'书房',cost:5},
  {id:'clock',name:'小熊挂钟',room:'客厅',cost:8},
  {id:'pouf',name:'草莓坐墩',room:'客厅',cost:2},
  {id:'plant',name:'小橘子树',room:'厨房',cost:3},
  {id:'easel',name:'画架',room:'书房',cost:4},
  {id:'piano',name:'彩虹钢琴',room:'卧室',cost:6}
]
const ids=(values,limit)=>[...new Set(Array.isArray(values)?values:[])]
  .filter(i=>Number.isInteger(i)&&i>=0&&i<limit)
const starsFor=values=>Array.from({length:20},(_,i)=>[1,2,3].includes(values?.[i])?values[i]:0)
export function balance(save){
  const spent=furniture.reduce((sum,item)=>sum+(save.furniture.includes(item.id)?item.cost:0),0)
  return Math.max(0,save.stars.reduce((sum,n)=>sum+n,0)-spent)
}
function owned(save){
  return [
    ...save.shells.map(i=>'shell-'+i),
    ...save.park.filter(i=>i<parkNames.length).map(i=>'park-'+i),
    ...save.furniture
  ]
}
const stages={
  lamp:['new','active','sleep','done'],
  chime:['new','active','crafted','done'],
  wheel:['new','active','photo','done']
}
function wishesFrom(data={}){
  const state={}
  for(const [key,steps] of Object.entries(stages)){
    state[key]=steps.includes(data?.[key])?data[key]:'new'
  }
  state.special=ids(data?.special,3)
  state.order=ids(data?.order,3)
  if(state.order.length!==3)state.order=[0,1,2]
  state.photo=typeof data?.photo==='string'&&data.photo.startsWith('data:image/jpeg;base64,')?data.photo:''
  if(!state.photo&&['photo','done'].includes(state.wheel))state.wheel='active'
  if(state.special.length!==3&&['crafted','done'].includes(state.chime))state.chime='active'
  state.comforted=data?.comforted===true
  return state
}
const styleIndex=n=>Number.isInteger(n)&&n>=0&&n<4?n:0
function designFrom(design){
  const placements={}
  for(const {id} of furniture){
    const p=design?.placements?.[id]
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)>6||Math.abs(p.z)>5)continue
    placements[id]={room:styleIndex(p.room),x:p.x,z:p.z,r:styleIndex(p.r)}
  }
  const styles=key=>names.map((_,i)=>styleIndex(design?.[key]?.[i]))
  return {walls:styles('walls'),floors:styles('floors'),placements}
}
function lifeFrom(life){
  const meter=(type,initial)=>names.map((_,i)=>{
    const value=life?.[type]?.[i]
    return Number.isFinite(value)?Math.max(0,Math.min(100,value)):initial
  })
  return {
    day:Number.isSafeInteger(life?.day)&&life.day>0?life.day:1,
    hour:life?.hour>=0&&life.hour<24&&Number.isFinite(life.hour)?life.hour:8,
    sky:['sun','rain','snow','auto'].includes(life?.sky)?life.sky:'auto',
    food:meter('food',68),energy:meter('energy',92)
  }
}
function normalize(data){
  const player=ids([data.player],names.length)[0]??0
  const save={
    player,guests:ids(data.guests,names.length).filter(i=>i!==player),
    stars:starsFor(data.stars),
    park:ids(data.park,12),
    met:ids(data.met,12),
    shells:ids(data.shells,20),
    muted:data.muted===true,
    wishes:wishesFrom(data.wishes),
    design:designFrom(data.design),
    life:lifeFrom(data.life),
    furniture:furniture.map(item=>item.id).filter(id=>Array.isArray(data.furniture)&&data.furniture.includes(id))
  }
  save.displayed=owned(save).filter(id=>Array.isArray(data.displayed)&&data.displayed.includes(id))
  return save
}

let temporary
function load(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function persist(data){
  try{
    localStorage.setItem(saveKey,JSON.stringify(data))
    temporary=null
    return true
  }catch{
    temporary=data
    return false
  }
}
export function readSave(){
  const existing=temporary??load(saveKey)
  if(existing&&typeof existing==='object'&&!Array.isArray(existing))return normalize(existing)
  const bay=load('mengmeng.bay.v1')
  const migrated=normalize({
    stars:load('mengmeng.room.stars.v1'),park:load('mengmeng.park.v1'),
    met:bay?.met,shells:bay?.gold,muted:bay?.muted
  })
  persist(migrated)
  return migrated
}

// Read at the time of the action. A game left open in a tab must not roll back another game's rewards.
export function saveStars(values){
  const save=readSave()
  save.stars=starsFor(values).map((n,i)=>Math.max(n,save.stars[i]))
  return persist(save)
}
export function saveLife(life){
  const save=readSave()
  save.life=lifeFrom(life)
  return persist(save)
}
export function savePark(found){
  const save=readSave()
  save.park=ids([...save.park,...found],12)
  return persist(save)
}
export function saveBay(met,shells,muted){
  const save=readSave()
  save.met=ids([...save.met,...met],12)
  save.shells=ids([...save.shells,...shells],20)
  if(typeof muted==='boolean')save.muted=muted
  return persist(save)
}
export function selectPlayer(id){
  const save=readSave()
  save.guests=save.guests.map(i=>i===id?save.player:i)
  save.player=id
  return persist(save)
}
export function invite(id,include){
  const save=readSave()
  save.guests=save.guests.filter(i=>i!==id)
  if(include&&id!==save.player)save.guests.push(id)
  return persist(save)
}
export function buy(id){
  const save=readSave()
  const item=furniture.find(item=>item.id===id)
  if(!item||save.furniture.includes(id)||balance(save)<item.cost)return false
  save.furniture.push(id)
  save.displayed.push(id)
  return persist(save)
}
export function displayItems(items,visible){
  const save=readSave()
  const selected=new Set(items)
  save.displayed=owned(save).filter(id=>selected.has(id)?visible:save.displayed.includes(id))
  return persist(save)
}
export function saveDesign(design,displayedFurniture,purchased=[]){
  const save=readSave()
  const added=furniture.filter(f=>purchased.includes(f.id)&&!save.furniture.includes(f.id))
  if(added.reduce((sum,f)=>sum+f.cost,0)>balance(save))return false
  save.furniture.push(...added.map(f=>f.id))
  if(displayedFurniture){
    const souvenirs=save.displayed.filter(id=>!save.furniture.includes(id))
    save.displayed=[...souvenirs,...save.furniture.filter(id=>displayedFurniture.includes(id))]
  }
  save.design=designFrom(design)
  return persist(save)
}

export function startWish(key){
  const save=readSave()
  if(save.wishes[key]!=='new')return false
  save.wishes[key]='active'
  return persist(save)
}
export function joinTrip(key){
  const save=readSave()
  if(save.wishes[key]!=='active')return false
  const friend=key==='wheel'?1:2
  const companion=save.player===friend?0:friend
  if(!save.guests.includes(companion))save.guests.push(companion)
  return persist(save)
}
export function collectSpecial(id){
  const save=readSave()
  const {wishes,player,guests}=save
  if(wishes.chime!=='active'||(player!==2&&!guests.includes(2)))return false
  wishes.special=ids([...wishes.special,id],3)
  return persist(save)
}
export function saveWheelPhoto(dataUrl){
  const save=readSave()
  const {wishes,player,guests}=save
  if(wishes.wheel!=='active'||(player!==1&&!guests.includes(1)))return false
  if(!dataUrl?.startsWith('data:image/jpeg;base64,'))return false
  wishes.photo=dataUrl
  wishes.wheel='photo'
  return persist(save)
}
export function comfortBaby(){
  const save=readSave()
  if(save.wishes.lamp!=='active')return false
  save.wishes.comforted=true
  return persist(save)
}
export function lightLamp(){
  const save=readSave()
  if(save.wishes.lamp!=='active'||!save.furniture.includes('lamp'))return false
  if(!save.displayed.includes('lamp'))save.displayed.push('lamp')
  save.wishes.lamp='sleep'
  return persist(save)
}
export function craftChime(order){
  const save=readSave()
  const {wishes}=save
  const sorted=ids(order,3)
  if(wishes.chime!=='active'||wishes.special.length!==3||sorted.length!==3)return false
  wishes.chime='crafted'
  wishes.order=sorted
  return persist(save)
}
export function finishWish(key){
  const save=readSave()
  if(save.wishes[key]!==stages[key]?.at(-2))return false
  save.wishes[key]='done'
  return persist(save)
}
