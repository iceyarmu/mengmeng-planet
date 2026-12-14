import './home-album.css'
import {names,readSave} from './world-save.js'
import {remember,readPhotos,setFavorite,removeSnap,personalLimit} from './memories.js'

const date=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'short',day:'numeric',year:'numeric'})
const storageError='相册保存受限，请检查浏览器的存储权限和剩余空间。'
function add(parent,tag,text='',style=''){
  const node=document.createElement(tag)
  node.className=style
  node.textContent=text
  parent.append(node)
  return node
}
function action(parent,label,run,style){
  const node=add(parent,'button',label,style)
  node.onclick=run
  return node
}
function milestones(list,save){
  const {wishes,stars,met,shells,park,furniture}=save
  const wishesList=[
    ['lamp','宝宝熊的夜灯','一颗小星星，守了一整夜。'],
    ['chime','小笨笨的风铃','客厅的风里有了海浪声。'],
    ['wheel','熊哥哥的约定','我们在最高处留住了晚霞。']
  ]
  for(const [key,title,line] of wishesList){
    const done=wishes[key]==='done'
    const row=add(list,'div','','album-record')
    const portrait=document.querySelectorAll('#family img')[{lamp:3,chime:2,wheel:1}[key]]
    if(portrait)row.append(portrait.cloneNode())
    const body=add(row,'div')
    add(body,'strong',title)
    add(body,'small',done?line:wishes[key]==='new'?'打开心愿手册听听故事':'心愿进行中')
    add(row,'span',done?'♥':'♡')
  }
  const badges=[
    ['奇妙房间',stars.filter(Boolean).length,stars.length,'关'],
    ['星星收藏',stars.reduce((a,b)=>a+b,0),stars.length*3,'颗'],
    ['游乐场印章',park.filter(id=>id<9).length,9,'枚'],
    ['海湾好朋友',met.length,12,'位'],
    ['海边拾贝',shells.length,20,'枚'],
    ['第一件家具',Math.min(1,furniture.length),1,'件']
  ]
  for(const [label,total,max,unit] of badges){
    const card=add(list,'div','','album-badge')
    add(card,'strong',label)
    add(card,'small',total+' / '+max+' '+unit+(total===max?' ✓':''))
    const bar=add(card,'progress')
    bar.max=max
    bar.value=total
  }
}

export function createAlbum({capture,close}){
  const dialog=add(document.body,'dialog','','photo-book')
  dialog.setAttribute('aria-label','成长相册')
  const bar=add(dialog,'div','','album-bar')
  add(bar,'h2','成长相册')
  const shutter=action(bar,'拍一张',snap,'album-primary')
  action(bar,'×',()=>dialog.close(),'album-close').setAttribute('aria-label','关闭相册')
  const tabs=add(dialog,'div','','album-tabs')
  const info=add(dialog,'p')
  info.setAttribute('role','status')
  const page=add(dialog,'div','','album-page')
  let records=[],section='全部',focus=null,version=0,save
  const urls=[]
  function src(data){
    if(typeof data==='string')return data
    const url=URL.createObjectURL(data)
    urls.push(url)
    return url
  }
  function release(){
    for(const url of urls)URL.revokeObjectURL(url)
    urls.length=0
    page.replaceChildren()
  }
  dialog.onclose=()=>{
    version++
    focus=null
    release()
    close()
  }
  dialog.oncancel=event=>{
    if(!focus)return
    event.preventDefault()
    show()
  }
  dialog.onkeydown=event=>{
    if(focus&&['ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault()
      move(event.key==='ArrowLeft'?-1:1)
    }
  }
  async function load(message=''){
    const stamp=++version
    let next=[]
    const photo=save.wishes.photo
    try{
      next=await readPhotos()
      if(photo&&!next.some(p=>p.id==='wish-wheel')){
        const status=await remember('wish-wheel','摩天轮的约定',photo,0)
        if(status==='saved'||status==='duplicate')next=await readPhotos()
        else message=storageError
      }
    }catch{message=storageError}
    if(stamp!==version)return
    if(photo&&!next.some(p=>p.id==='wish-wheel')){
      next.push({id:'wish-wheel',image:photo,thumb:photo,title:'摩天轮的约定',temporary:true})
    }
    records=next
    info.textContent=message
    show()
  }
  function open(){
    save=readSave()
    section='全部'
    info.textContent='正在翻开相册…'
    dialog.showModal()
    load()
  }
  async function snap(){
    if(shutter.disabled)return
    const stamp=version
    shutter.disabled=true
    try{
      const result=await remember('snap-'+Date.now(),names[save.player]+'在家里 · 第 '+save.life.day+' 天',await capture())
      if(stamp!==version)return
      if(result==='full'){
        info.textContent='随手拍最多保存 '+personalLimit+' 张，请先整理照片或释放存储空间。'
      }else if(result==='saved'){
        section='全部'
        await load('已收进相册')
      }else info.textContent=storageError
    }catch{info.textContent=storageError}
    finally{shutter.disabled=false}
  }
  function filtered(){
    return section==='收藏'?records.filter(p=>p.favorite):records
  }
  function move(delta){
    const list=filtered()
    if(list.length<2)return
    const index=list.indexOf(focus)
    view(list[(index+delta+list.length)%list.length])
  }
  function show(){
    focus=null
    release()
    tabs.replaceChildren()
    tabs.hidden=false
    page.className='album-page'
    shutter.hidden=false
    for(const label of ['全部','收藏','里程碑']){
      const count=label==='全部'?records.length:records.filter(p=>p.favorite).length
      const button=action(tabs,label+(label==='里程碑'?'':' '+count),()=>{
        section=label
        info.textContent=''
        show()
      })
      button.setAttribute('aria-pressed',String(label===section))
    }
    if(section==='里程碑'){
      page.classList.add('album-records')
      milestones(page,save)
      return
    }
    const list=filtered()
    if(!list.length){
      const empty=add(page,'div','','album-empty')
      const faces=add(empty,'div')
      for(const img of document.querySelectorAll('#family img'))faces.append(img.cloneNode())
      add(empty,'strong',section==='全部'?'一起拍张照片吧！':'喜欢哪张，就点一下爱心。')
      if(section==='全部')add(empty,'small','第一次通关、寻贝和游玩时的照片也会收进这里。')
      return
    }
    for(const photo of list){
      const tile=action(page,'',()=>view(photo),'album-tile')
      const picture=add(tile,'img')
      picture.src=src(photo.thumb)
      picture.alt=''
      add(tile,'strong',photo.title)
      add(tile,'small',photo.taken?date.format(photo.taken):'旧相册')
      if(photo.favorite)add(tile,'b','♥')
    }
  }
  function view(photo){
    focus=photo
    release()
    tabs.hidden=shutter.hidden=true
    page.className='album-view'
    const frame=add(page,'img')
    frame.src=src(photo.image)
    frame.alt=photo.title
    const caption=add(page,'div','','album-caption')
    if(filtered().length>1)action(caption,'‹',()=>move(-1)).setAttribute('aria-label','上一张')
    add(caption,'strong',photo.title)
    if(filtered().length>1)action(caption,'›',()=>move(1)).setAttribute('aria-label','下一张')
    const controls=add(page,'div','','album-controls')
    const back=action(controls,'返回',()=>{info.textContent='';show()})
    back.focus({preventScroll:true})
    const favorite=action(controls,photo.favorite?'♥ 已收藏':'♡ 收藏',async()=>{
      favorite.disabled=true
      const ok=await setFavorite(photo.id,!photo.favorite).catch(()=>false)
      if(ok)photo.favorite=!photo.favorite
      if(focus!==photo)return
      info.textContent=ok?'':storageError
      if(section==='收藏'&&!photo.favorite)show()
      else view(photo)
    })
    favorite.disabled=!!photo.temporary
    const download=add(controls,'a','下载','album-primary')
    download.href=frame.src
    download.download=photo.title+'.jpg'
    if(photo.id.startsWith('snap-')){
      action(controls,'删除',()=>{
        controls.replaceChildren()
        action(controls,'取消',()=>view(photo))
        action(controls,'确认删除这张随手拍',async()=>{
          const ok=await removeSnap(photo.id).catch(()=>false)
          if(focus===photo)load(ok?'已删除':storageError)
        })
      })
    }
  }
  return {open,get active(){return dialog.open}}
}
