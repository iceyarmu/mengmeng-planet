// One profile on this origin. Progress is permanent, placement and travelling companions are choices.
export const saveKey='mengmeng.world.v1'
const wheelPhotoKey='mengmeng.wheel.photo.v1'
export const names=['萌萌','熊哥哥','小笨笨','宝宝熊','布布','菜花','胡萝卜']
export function isCharUnlocked(save,id){
  return Number.isInteger(id)&&id>=0&&id<names.length&&(id!==4||save?.story?.bubuHome===true)
}
export const parkNames=['摩天轮','旋转木马','小火车','赛车道','滑梯','蹦床','热气球','城堡','小黄鸭']
export const megaParkNames={12:'高空过山车',13:'水上漂流',14:'奇幻海洋馆',15:'水上游艇',16:'水上滑翔伞'}
export const parkStampEntries=[
  ...parkNames.map((name,id)=>({id,name})),
  {id:12,name:'高空过山车'},
  {id:13,name:'水上漂流'},
  {id:14,name:'奇幻海洋馆'},
  {id:15,name:'水上游艇'},
  {id:16,name:'水上滑翔伞'}
]
export const parkStampIds=new Set(parkStampEntries.map(e=>e.id))
export const parkStampName=id=>parkNames[id]??megaParkNames[id]??''
export const furniture=[
  {id:'lamp',name:'星星夜灯',room:'卧室',cost:1},
  {id:'flowers',name:'向日葵花瓶',room:'厨房',cost:3},
  {id:'rug',name:'鲸鱼地毯',room:'书房',cost:5},
  {id:'clock',name:'小熊挂钟',room:'客厅',cost:8},
  {id:'pouf',name:'草莓坐墩',room:'客厅',cost:2},
  {id:'plant',name:'小橘子树',room:'厨房',cost:3},
  {id:'easel',name:'画架',room:'书房',cost:4},
  {id:'piano',name:'彩虹钢琴',room:'卧室',cost:6},
  {id:'record',name:'留声机点唱机',room:'客厅',cost:10},
  {id:'globe',name:'星光地球仪',room:'书房',cost:12},
  {id:'tent',name:'星星帐篷角',room:'卧室',cost:14},
  {id:'fountain',name:'蜂蜜下午茶架',room:'厨房',cost:16}
]
const ALL_BACKUP_KEYS=[
  saveKey,wheelPhotoKey,'mengmeng.gallery.v1','mengmeng.welcomeCinema.v1',
  'mengmeng.midnight.v1','mengmeng.blanket.v1','mengmeng.fridge.v1','mengmeng.bath.v1',
  'mengmeng.desk.v1','mengmeng.toybox.v1','mengmeng.balcony.v1','mengmeng.dawn.v1',
  'mengmeng.story.sydney.v1','mengmeng.story.ocean.v1','mengmeng.story.book.v2',
  'mengmeng.story.airport.v1','mengmeng.story.balcony.v1','mengmeng.story.reunion.v1',
  'mengmeng.nightmare.garage.v1','mengmeng.nightmare.luna.v1','mengmeng.nightmare.abyss.v1'
]
const ids=(values,limit)=>[...new Set(Array.isArray(values)?values:[])]
  .filter(i=>Number.isInteger(i)&&i>=0&&i<limit)
const starsFor=values=>Array.from({length:40},(_,i)=>[1,2,3].includes(values?.[i])?values[i]:0)
export function balance(save){
  const spent=furniture.reduce((sum,item)=>sum+(save.furniture.includes(item.id)?item.cost:0),0)
  return Math.max(0,save.stars.reduce((sum,n)=>sum+n,0)-spent)
}
function owned(save){
  return [
    ...save.shells.map(i=>'shell-'+i),
    ...save.park.filter(i=>parkStampIds.has(i)).map(i=>'park-'+i),
    ...save.furniture
  ]
}
const stages={
  lamp:['new','active','sleep','done'],
  chime:['new','active','crafted','done'],
  wheel:['new','active','photo','done']
}
function readWheelPhoto(){
  try{
    const raw=localStorage.getItem(wheelPhotoKey)
    return typeof raw==='string'&&raw.startsWith('data:image/jpeg;base64,')?raw:''
  }catch{return ''}
}
function writeWheelPhoto(dataUrl){
  if(!dataUrl?.startsWith('data:image/jpeg;base64,'))return false
  try{
    localStorage.setItem(wheelPhotoKey,dataUrl)
    return true
  }catch{return false}
}
function wishesFrom(data={}){
  const state={}
  for(const [key,steps] of Object.entries(stages)){
    state[key]=steps.includes(data?.[key])?data[key]:'new'
  }
  state.special=ids(data?.special,3)
  state.order=ids(data?.order,3)
  if(state.order.length!==3)state.order=[0,1,2]
  if(typeof data?.photo==='string'&&data.photo.startsWith('data:image/jpeg;base64,')){
    // Migrate legacy inline base64 out of mengmeng.world.v1 into dedicated key
    writeWheelPhoto(data.photo)
    state.photo=data.photo
  }else if(data?.photo==='stored'||['photo','done'].includes(state.wheel)){
    state.photo=readWheelPhoto()
  }else{
    state.photo=''
  }
  if(!state.photo&&state.wheel==='photo')state.wheel='active'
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
  const styles=key=>Array.from({length:4},(_,i)=>styleIndex(design?.[key]?.[i]))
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
const NIGHTMARE_KEYS={
  nightmare1:'mengmeng.nightmare.garage.v1',
  nightmare2:'mengmeng.nightmare.luna.v1',
  nightmare3:'mengmeng.nightmare.abyss.v1'
}
function storyFrom(story){
  const validIds=['sydney','ocean','book','airport','balcony','reunion']
  const validNightmares=['nightmare1','nightmare2','nightmare3']
  const validStarted=[...validNightmares,...validIds]
  const validOutfits=['hat','shades','pack','crown']
  const chapters=[...new Set(Array.isArray(story?.chapters)?story.chapters:[])].filter(id=>validIds.includes(id))
  const nightmares=[...new Set(Array.isArray(story?.nightmares)?story.nightmares:[])].filter(id=>validNightmares.includes(id))
  for(const nid of validNightmares){
    if(nightmares.includes(nid))continue
    try{
      if(JSON.parse(localStorage.getItem(NIGHTMARE_KEYS[nid]))?.completed)nightmares.push(nid)
    }catch{}
  }
  const started=[...new Set([...(Array.isArray(story?.started)?story.started:[]),...chapters,...nightmares])].filter(id=>validStarted.includes(id))
  const keepsakes=[...new Set(Array.isArray(story?.keepsakes)?story.keepsakes:[])].filter(s=>typeof s==='string'&&s.length<40)
  const bubuOutfit=[...new Set(Array.isArray(story?.bubuOutfit)?story.bubuOutfit:[])].filter(id=>validOutfits.includes(id))
  const buttons={}
  if(story?.buttons&&typeof story.buttons==='object'){
    for(const id of validIds){
      if(Array.isArray(story.buttons[id]))buttons[id]=ids(story.buttons[id],12)
    }
  }
  return {chapters,nightmares,started,keepsakes,buttons,bubuOutfit,bubuHome:story?.bubuHome===true}
}
function socialFrom(social){
  const defaults=[15,12,12,16,12,14,14]
  const bonds=names.map((_,i)=>{
    const v=social?.bonds?.[i]
    return Number.isFinite(v)?Math.max(0,Math.min(100,Math.round(v))):defaults[i]
  })
  const diary=Array.isArray(social?.diary)
    ? social.diary.filter(e=>e&&typeof e.text==='string').slice(0,28).map(e=>({
      day:Number.isSafeInteger(e.day)&&e.day>0?e.day:1,
      hour:Number.isFinite(e.hour)?e.hour:8,
      icon:typeof e.icon==='string'?e.icon.slice(0,4):'♥',
      actorId:Number.isInteger(e.actorId)&&e.actorId>=0&&e.actorId<names.length?e.actorId:0,
      text:e.text.slice(0,120)
    }))
    : []
  const memories=Array.isArray(social?.memories)
    ? [...new Set(social.memories.filter(s=>typeof s==='string'&&s.trim()).map(s=>s.trim().slice(0,48)))].slice(0,12)
    : []
  const accessories=names.map((_,i)=>social?.accessories?.[i]===true)
  const rt=social?.recentTrip
  const recentTrip=rt&&typeof rt.place==='string'&&Number.isFinite(rt.at)
    ? {place:rt.place.slice(0,32),detail:typeof rt.detail==='string'?rt.detail.slice(0,60):'',at:rt.at}
    : null
  const lastVisitAt=Number.isFinite(social?.lastVisitAt)?social.lastVisitAt:0
  return {bonds,diary,memories,accessories,recentTrip,lastVisitAt}
}
function normalize(data){
  const story=storyFrom(data.story)
  const unlocked=id=>Number.isInteger(id)&&id>=0&&id<names.length&&(id!==4||story.bubuHome)
  const player=unlocked(data.player)?data.player:0
  const save={
    player,guests:ids(data.guests,names.length).filter(i=>i!==player&&unlocked(i)),
    stars:starsFor(data.stars),
    park:ids(data.park,17),
    met:ids(data.met,12),
    shells:ids(data.shells,20),
    bayWonders:[...new Set(Array.isArray(data.bayWonders)?data.bayWonders:[])].filter(s=>typeof s==='string'&&s.length<32).slice(0,24),
    bayNature:[...new Set(Array.isArray(data.bayNature)?data.bayNature:[])].filter(s=>typeof s==='string'&&s.length<32).slice(0,16),
    parkFun:[...new Set(Array.isArray(data.parkFun)?data.parkFun:[])].filter(s=>typeof s==='string'&&s.length<32).slice(0,32),
    muted:data.muted===true,
    wishes:wishesFrom(data.wishes),
    design:designFrom(data.design),
    life:lifeFrom(data.life),
    story,
    social:socialFrom(data.social),
    furniture:furniture.map(item=>item.id).filter(id=>Array.isArray(data.furniture)&&data.furniture.includes(id))
  }
  save.displayed=owned(save).filter(id=>Array.isArray(data.displayed)&&data.displayed.includes(id))
  return save
}

let temporary
function load(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function serializeForDisk(data){
  return {
    ...data,
    wishes:{
      ...data.wishes,
      photo:data.wishes?.photo?'stored':''
    }
  }
}
function persist(data){
  try{
    localStorage.setItem(saveKey,JSON.stringify(serializeForDisk(data)))
    temporary=null
    return true
  }catch{
    // Keep lightweight in-memory fallback only if storage is completely unavailable (do not poison with large blobs)
    if(!load(saveKey))temporary=data
    return false
  }
}
export function readSave(){
  const existing=load(saveKey)??temporary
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
  save.park=ids([...save.park,...found],17)
  return persist(save)
}
export function saveBay(met,shells,muted){
  const save=readSave()
  save.met=ids([...save.met,...met],12)
  save.shells=ids([...save.shells,...shells],20)
  if(typeof muted==='boolean')save.muted=muted
  return persist(save)
}
export function recordBayWonder(id){
  if(typeof id!=='string'||!id)return false
  const save=readSave()
  if(save.bayWonders.includes(id))return false
  save.bayWonders.push(id)
  return persist(save)
}
export function recordBayNature(id){
  if(typeof id!=='string'||!id)return false
  const save=readSave()
  if(save.bayNature.includes(id))return false
  save.bayNature.push(id)
  return persist(save)
}
export function recordParkFun(id){
  if(typeof id!=='string'||!id)return false
  const save=readSave()
  if(save.parkFun.includes(id))return false
  save.parkFun.push(id)
  return persist(save)
}
export function getMuted(){
  return readSave().muted===true
}
export function setMuted(muted){
  const save=readSave()
  save.muted=!!muted
  return persist(save)
}
export function selectPlayer(id){
  const save=readSave()
  if(!isCharUnlocked(save,id))return false
  save.guests=save.guests.map(i=>i===id?save.player:i)
  save.player=id
  return persist(save)
}
export function invite(id,include){
  const save=readSave()
  if(!isCharUnlocked(save,id))return false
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
  if(!writeWheelPhoto(dataUrl))return false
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
const BUBU_STARTED_CHECKS={
  nightmare1:['mengmeng.nightmare.garage.v1',s=>!!(s?.started||s?.completed||s?.bankedFuses?.length||s?.fuses?.length||s?.memories?.length||s?.lastSafe>0)],
  nightmare2:['mengmeng.nightmare.luna.v1',s=>!!(s?.started||s?.completed||s?.room>1)],
  nightmare3:['mengmeng.nightmare.abyss.v1',s=>!!(s?.started||s?.completed||s?.room>1)],
  sydney:['mengmeng.story.sydney.v1',s=>!!(s?.started||s?.completed||s?.gloveOpen||s?.radioLinked||s?.buttons?.length)],
  ocean:['mengmeng.story.ocean.v1',s=>!!(s?.started||s?.completed||s?.cranePulled||s?.hasLens||s?.tideLevel>0||s?.buttons?.length)],
  book:['mengmeng.story.book.v2',s=>!!(s?.started||s?.completed||s?.inkErased||s?.page>0||s?.buttons?.length)],
  airport:['mengmeng.story.airport.v1',s=>!!(s?.started||s?.completed||s?.gateOpen||s?.skybridgeOpen||s?.buttons?.length)],
  balcony:['mengmeng.story.balcony.v1',s=>!!(s?.started||s?.completed||s?.watered||s?.buttons?.length)],
  reunion:['mengmeng.story.reunion.v1',s=>!!(s?.started||s?.completed||s?.dawnKey1||s?.dawnKey2||s?.buttons?.length)]
}
export function isStoryStarted(chapterId){
  const save=readSave()
  if(save.story.started.includes(chapterId)||save.story.chapters.includes(chapterId)||save.story.nightmares.includes(chapterId))return true
  const entry=BUBU_STARTED_CHECKS[chapterId]
  if(!entry)return false
  const [key,check]=entry
  try{return check(JSON.parse(localStorage.getItem(key)))}catch{return false}
}
export function markStoryStarted(chapterId){
  if(!BUBU_STARTED_CHECKS[chapterId])return false
  const save=readSave()
  if(save.story.started.includes(chapterId))return true
  save.story.started.push(chapterId)
  return persist(save)
}
export function saveStoryProgress(chapterId,patch={}){
  const save=readSave()
  const st=save.story
  const isNightmare=chapterId in NIGHTMARE_KEYS
  if(patch.started&&BUBU_STARTED_CHECKS[chapterId]&&!st.started.includes(chapterId))st.started.push(chapterId)
  if(patch.completed){
    if(isNightmare){
      if(!st.nightmares.includes(chapterId))st.nightmares.push(chapterId)
    }else if(!st.chapters.includes(chapterId)){
      st.chapters.push(chapterId)
    }
    if(BUBU_STARTED_CHECKS[chapterId]&&!st.started.includes(chapterId))st.started.push(chapterId)
  }
  if(Array.isArray(patch.buttons)&&!isNightmare){
    const prev=st.buttons[chapterId]??[]
    st.buttons[chapterId]=ids([...prev,...patch.buttons],12)
  }
  if(Array.isArray(patch.keepsakes)){
    for(const k of patch.keepsakes){
      if(typeof k==='string'&&!st.keepsakes.includes(k))st.keepsakes.push(k)
    }
  }
  if(patch.bubuHome===true)st.bubuHome=true
  return persist(save)
}
export function saveBubuOutfit(list){
  const save=readSave()
  const valid=['hat','shades','pack','crown']
  save.story.bubuOutfit=[...new Set(Array.isArray(list)?list:[])].filter(id=>valid.includes(id))
  return persist(save)
}
export function bondTitle(score){
  if(score>=90)return '灵魂毛绒挚友'
  if(score>=60)return '粘人小尾巴'
  if(score>=30)return '贴心好伙伴'
  return '温暖一家人'
}
export function addBond(id,delta=1){
  if(!Number.isInteger(id)||id<0||id>=names.length)return {bond:0,leveledUp:false}
  const save=readSave()
  const prev=save.social.bonds[id]??12
  const next=Math.max(0,Math.min(100,Math.round(prev+delta)))
  save.social.bonds[id]=next
  persist(save)
  return {bond:next,leveledUp:bondTitle(prev)!==bondTitle(next),title:bondTitle(next)}
}
export function addDiaryEntry({day,hour,icon='♥',actorId=0,text}){
  if(!text)return false
  const save=readSave()
  const d=save.social.diary
  if(d[0]&&d[0].text===text)return false
  d.unshift({
    day:day??save.life.day,
    hour:hour??save.life.hour,
    icon,
    actorId,
    text:String(text).slice(0,120)
  })
  if(d.length>28)d.length=28
  return persist(save)
}
export function addPlushMemory(fact){
  const clean=String(fact||'').trim().replace(/\s+/g,' ').slice(0,48)
  if(clean.length<2)return false
  const save=readSave()
  const list=save.social.memories.filter(s=>s!==clean)
  list.unshift(clean)
  save.social.memories=list.slice(0,12)
  return persist(save)
}
export function clearPlushMemories(){
  const save=readSave()
  save.social.memories=[]
  return persist(save)
}
export function toggleAccessory(id){
  if(!Number.isInteger(id)||id<0||id>=names.length)return false
  const save=readSave()
  save.social.accessories[id]=!save.social.accessories[id]
  persist(save)
  return save.social.accessories[id]
}
export function recordTrip(place,detail=''){
  if(!place)return false
  const save=readSave()
  save.social.recentTrip={place,detail,at:Date.now()}
  return persist(save)
}
export function consumeTrip(){
  const save=readSave()
  const trip=save.social.recentTrip
  const prevVisit=save.social.lastVisitAt??0
  const now=Date.now()
  save.social.recentTrip=null
  save.social.lastVisitAt=now
  persist(save)
  const validTrip=trip&&now-trip.at<45*60*1000?trip:null
  return {trip:validTrip,awayMs:prevVisit?now-prevVisit:0}
}

export function exportAllSaves(){
  const storage={}
  for(const key of ALL_BACKUP_KEYS){
    try{
      const raw=localStorage.getItem(key)
      if(raw!==null)storage[key]=raw
    }catch{}
  }
  return {
    format:'mengmeng-backup-v1',
    exportedAt:new Date().toISOString(),
    storage
  }
}
export function importAllSaves(payload){
  if(!payload||payload.format!=='mengmeng-backup-v1'||!payload.storage||typeof payload.storage!=='object'){
    return {ok:false,error:'不是有效的《萌萌星球》存档备份文件'}
  }
  let count=0
  try{
    for(const key of ALL_BACKUP_KEYS){
      if(typeof payload.storage[key]==='string'){
        localStorage.setItem(key,payload.storage[key])
        count++
      }
    }
    temporary=null
    return {ok:true,count}
  }catch{
    return {ok:false,error:'浏览器存储空间不足或已禁用本地存储'}
  }
}
