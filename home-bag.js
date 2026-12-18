import {balance,buy,displayItems,furniture,parkStampEntries,parkStampIds,readSave} from './world-save.js'
import {rooms} from './home-world.js'

function element(parent,tag,label='',className=''){
  const node=document.createElement(tag)
  node.className=className
  node.textContent=label
  parent.append(node)
  return node
}
function button(parent,label,action,style){
  const node=element(parent,'button',label,style)
  node.onclick=action
  return node
}
function link(parent,label,href){
  element(parent,'a',label).href=href
}

export function createBag({decor,view,panel,refresh,inspect}){
  const list=document.getElementById('collection')
  const thumbnails=new Map()
  function picture(parent,id){
    if(!thumbnails.has(id))thumbnails.set(id,view.thumbnail(decor.model(id),id))
    const image=element(parent,'img')
    image.alt=''
    image.src=thumbnails.get(id)
  }
  let tab='travel'
  function open(section=tab,message=''){
    tab=section
    const save=readSave()
    const available=balance(save)
    const shop=tab==='shop'
    panel('我的背包',[],message||(shop?'提高每关的最高星数，就能赚到更多星星。':'收集金贝壳和游乐场印章，装点客厅的旅行展架。'))
    list.closest('dialog').classList.add('bag')
    const tabs=element(list,'div','','bag-tabs')
    for(const [id,label] of [['travel','旅行收藏'],['shop','星星商店']]){
      const choice=button(tabs,label,()=>open(id))
      choice.setAttribute('aria-pressed',String(tab===id))
    }
    element(tabs,'strong','★ '+available,'coins').title='可用星星'
    function change(ok,description){
      refresh()
      open(tab,ok?description:'保存受限，请检查浏览器的存储权限。')
    }
    function place(ids,show){
      change(displayItems(ids,show),show?'已经摆好啦！':'已收回背包。')
    }
    if(shop){
      const grid=element(list,'div','','shop-grid')
      for(const {id,name,room,cost} of furniture){
        const placedRoom=rooms[decor.placement(id)?.room]?.name??room
        const card=element(grid,'div','','product')
        picture(card,id)
        element(card,'strong',name)
        element(card,'small',save.furniture.includes(id)?placedRoom:room)
        const row=element(card,'div','','product-actions')
        if(save.furniture.includes(id)){
          const on=save.displayed.includes(id)
          button(row,on?'收起':'摆放',()=>place([id],!on),on?'':'accent')
          if(on)button(row,'看看',()=>inspect(id,placedRoom+' · '+name),'accent')
        }else{
          const pay=button(row,'购买  ★ '+cost,()=>{
            change(buy(id),name+'已摆在'+room+'，点家具即可互动体验！')
          },'accent')
          pay.disabled=cost>available
        }
      }
      const footer=element(list,'div','','inventory-row')
      element(footer,'span','已拥有 '+save.furniture.length+' / '+furniture.length)
      link(footer,'去奇妙房间赚星星 ↗','./challenge.html')
      return
    }
    const shells=save.shells.map(i=>'shell-'+i)
    const models=save.park.filter(i=>parkStampIds.has(i)).map(i=>'park-'+i)
    const shellRow=element(list,'div','','inventory-row shell-row')
    picture(shellRow,'shell-0')
    const shellLabel=element(shellRow,'div')
    element(shellLabel,'strong','金贝壳 '+shells.length+' / 20')
    link(shellLabel,'去海湾寻找 ↗','./bay.html')
    const allShells=shells.every(id=>save.displayed.includes(id))
    if(shells.length)button(shellRow,allShells?'收起贝壳':'摆放贝壳',()=>place(shells,!allShells),'accent')
    const heading=element(list,'div','','inventory-row')
    element(heading,'strong','纪念品 '+models.length+' / '+parkStampEntries.length)
    link(heading,'去游乐场盖章 ↗','./park.html')
    const grid=element(list,'div','','souvenirs')
    parkStampEntries.forEach(({id:stampId,name})=>{
      const id='park-'+stampId
      const on=save.displayed.includes(id)
      const entry=button(grid,'',()=>place([id],!on))
      entry.disabled=!models.includes(id)
      entry.setAttribute('aria-pressed',String(on))
      picture(entry,id)
      element(entry,'span',name)
      element(entry,'small',entry.disabled?'待收集':on?'收起':'摆放')
    })
    const row=element(list,'div','','inventory-row')
    const items=[...shells,...models]
    const all=items.every(id=>save.displayed.includes(id))
    if(items.length)button(row,all?'全部收起':'全部摆放',()=>place(items,!all))
    button(row,'看看展架',()=>inspect('shelf','客厅 · 旅行展架'),'accent')
  }
  return {open}
}
