import {readSave,bondTitle,toggleAccessory} from './world-save.js'

const pad=n=>String(Math.floor(n)).padStart(2,'0')
const ACCESSORY_INFO=[
  {icon:'⭐',name:'小星星发卡',need:20},
  {icon:'👨‍🍳',name:'暖心小厨帽',need:20},
  {icon:'🐚',name:'珊瑚贝发夹',need:20},
  {icon:'🌙',name:'星星小睡帽',need:20},
  null,
  {icon:'🌼',name:'小雏菊发夹',need:20},
  {icon:'🌿',name:'嫩绿小芽帽',need:20}
]

export function openDiaryDialog({actors,panel,collectionEl,closeDialog,onChat,onFeed,onToggleAcc}){
  const save=readSave()
  const {bonds,diary,accessories}=save.social
  panel('📖 毛绒秘密小日记 & 亲密度',[
    ['回到客厅','继续陪伴大家',()=>{},'primary wide']
  ],'摸头、长按揉脑袋、喂零食、抛球和聊天都会提升亲密度；亲密度 ≥ 20 解锁专属 3D 小配饰，高亲密度还会当你的“小尾巴” ♥')

  const bondWrap=document.createElement('div')
  bondWrap.className='mm-diary-bonds'
  for(const a of actors){
    if(a.locked)continue
    const score=bonds[a.id]??12
    const card=document.createElement('div')
    card.className='mm-bond-card'
    const img=a.button?.querySelector('img')?.cloneNode()
    if(img)card.append(img)
    const info=document.createElement('div')
    info.className='mm-bond-info'
    info.innerHTML=`<strong>${a.name}<span class="mm-bond-tag">${bondTitle(score)} · ♥ ${score}</span></strong><div class="mm-bond-bar"><i style="width:${score}%"></i></div>`
    const btns=document.createElement('div')
    btns.className='mm-bond-btns'
    const acc=ACCESSORY_INFO[a.id]
    if(acc){
      const unlocked=score>=acc.need
      const worn=accessories?.[a.id]===true
      const accBtn=document.createElement('button')
      accBtn.textContent=unlocked?(worn?acc.icon+'✓':acc.icon):'🔒'
      accBtn.title=unlocked?`${worn?'摘下':'戴上'}${acc.name}`:`亲密度达到 ${acc.need} 解锁「${acc.name}」`
      accBtn.disabled=!unlocked
      if(worn)accBtn.style.cssText='background:#147c78;color:#fff'
      accBtn.onclick=()=>{
        const next=toggleAccessory(a.id)
        onToggleAcc?.(a,next,acc.name)
        openDiaryDialog({actors,panel,collectionEl,closeDialog,onChat,onFeed,onToggleAcc})
      }
      btns.append(accBtn)
    }
    const chatBtn=document.createElement('button')
    chatBtn.textContent='💬'
    chatBtn.title='和'+a.name+'聊天'
    chatBtn.onclick=()=>{closeDialog();onChat(a)}
    const feedBtn=document.createElement('button')
    feedBtn.textContent='🍪'
    feedBtn.title='喂'+a.name+'吃小零食'
    feedBtn.onclick=()=>{closeDialog();onFeed(a)}
    btns.append(chatBtn,feedBtn)
    card.append(info,btns)
    bondWrap.append(card)
  }
  collectionEl.append(bondWrap)

  const title=document.createElement('div')
  title.style.cssText='font-size:13px;font-weight:800;color:#7a4628;margin:4px 0 6px;text-align:left'
  title.textContent='📝 最近的毛绒小日记'
  collectionEl.append(title)

  const list=document.createElement('div')
  list.className='mm-diary-list'
  if(!diary.length){
    const empty=document.createElement('div')
    empty.className='mm-diary-item'
    empty.textContent='✨ 还没写下第一页呢——摸摸头、喂块小饼干、或者看看窗外雨雪，它们就会悄悄记进小日记里！'
    list.append(empty)
  }else{
    for(const item of diary.slice(0,14)){
      const row=document.createElement('div')
      row.className='mm-diary-item'
      const time=document.createElement('span')
      time.className='mm-diary-time'
      time.textContent=`第${item.day}天 ${pad(item.hour)}:${pad((item.hour*60)%60)}`
      const txt=document.createElement('span')
      txt.textContent=`${item.icon} ${item.text}`
      row.append(time,txt)
      list.append(row)
    }
  }
  collectionEl.append(list)
}
