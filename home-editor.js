import * as T from 'three'
import {rooms} from './home-world.js'
import {pieces} from './home-furniture.js'
import {readSave,saveDesign,furniture,balance} from './world-save.js'
import './home-editor.css'

const choices={
  walls:[['原色','#ffe4b7'],['樱花','#ffc6d3'],['海风','#a0e2e8'],['星夜','#6869a5']],
  floors:[['蜂蜜木','#efb77b'],['胡桃木','#ac7355'],['奶油格','#ffeac9'],['薄荷砖','#7bc1b0']]
}
const movable=Object.keys(pieces)
const sorted=[...furniture].sort((a,b)=>Number(movable.includes(b.id))-Number(movable.includes(a.id)))
function add(parent,tag,style='',text=''){
  const node=document.createElement(tag)
  node.className=style
  node.textContent=text
  parent.append(node)
  return node
}
function button(parent,text,run,style=''){
  const node=add(parent,'button',style,text)
  node.onclick=run
  return node
}
function pressed(node,on){
  node.setAttribute('aria-pressed',String(on))
}
export function createEditor({world,decor,view,refresh,close}){
  const root=add(document.body,'div')
  root.id='editor'
  root.hidden=true
  const top=add(root,'div','top strip paper')
  add(top,'b','','装修')
  const roomButtons=rooms.map(({name},i)=>button(top,name,()=>{room=i;render()}))
  const wallet=add(top,'strong')
  button(top,'取消',exit)
  const confirm=button(top,'保存',commit,'confirm')
  const panel=add(root,'div','panel paper')
  const tabs=add(panel,'div','tabs strip')
  const categories={items:'家具',walls:'墙纸',floors:'地板'}
  const tabButtons=Object.entries(categories).map(([id,name])=>button(tabs,name,()=>{
    category=id
    selected=null
    render()
  }))
  const undo=button(tabs,'撤销',()=>{
    if(history.length)draft=history.pop()
    render()
  },'undo')
  button(tabs,'还原',()=>{
    remember()
    draft.design={placements:{},walls:[0,0,0,0],floors:[0,0,0,0]}
    render()
    message('全屋已恢复默认布局，可撤销')
  })
  const tiles=add(panel,'div','tiles')
  const actions=add(panel,'div','actions strip')
  const status=add(actions,'div','status')
  const thumbs=new Map()
  const history=[]
  let profile,draft,room,category,selected,drag,available
  const marker=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    transparent:true,opacity:.52,depthWrite:false,depthTest:false
  }))
  marker.rotation.x=-Math.PI/2
  marker.renderOrder=10
  function open(index=0){
    profile=readSave()
    draft={design:structuredClone(profile.design),displayed:[...profile.displayed]}
    history.length=0
    category='items'
    room=index
    selected=null
    root.hidden=false
    render()
  }
  function exit(){
    drag=null
    marker.removeFromParent()
    root.hidden=true
    refresh()
    close()
  }
  function commit(){
    const current=readSave()
    const shownFurniture=save=>save.furniture.filter(id=>save.displayed.includes(id))
    if(JSON.stringify(current.design)!==JSON.stringify(profile.design)||
      shownFurniture(current).join()!==shownFurniture(profile).join()){
      message('其他页面已经重新装修，请取消后再打开',true)
      return
    }
    if(saveDesign(draft.design,draft.displayed,purchases()))exit()
    else message('未保存，请检查星星余额和浏览器存储',true)
  }
  function remember(){
    history.push(structuredClone(draft))
    if(history.length>80)history.shift()
  }
  function purchases(){
    return furniture.filter(f=>shown(f.id)&&!owned(f.id)).map(f=>f.id)
  }
  function owned(id){return profile.furniture.includes(id)}
  function shown(id){return draft.displayed.includes(id)}
  function message(text,bad=false){
    status.textContent=text
    status.classList.toggle('bad',bad)
  }
  function highlight(pos,valid=true){
    const {w,d}=decor.size(selected.id,pos.r)
    marker.position.set(pos.x,.09,pos.z)
    marker.scale.set(w,d,1)
    marker.material.color.set(valid?0x43efbd:0xff4f4b)
    world.interiors[pos.room].add(marker)
  }
  function applyPosition(pos){
    if(!decor.canPlace(selected.id,pos)){
      highlight(pos,false)
      message('这里放不下，请避开门口和家具',true)
      return
    }
    remember()
    draft.design.placements[selected.id]=pos
    if(!shown(selected.id))draft.displayed.push(selected.id)
    render()
  }
  function showSelection(available){
    const {id,name,cost}=selected
    const canMove=movable.includes(id)
    const pos=canMove?decor.placement(id):null
    const here=canMove?pos.room===room:rooms[room].name===selected.room
    if(shown(id)){
      if(here&&canMove){
        highlight(pos)
        message(name+' · 点地板或拖动')
        button(actions,'旋转',()=>applyPosition({...pos,r:(pos.r+1)%4}))
      }else{
        message(name+' · '+(canMove?'点地板移到这里':'固定位置'))
        button(actions,'查看',()=>{
          room=canMove?pos.room:rooms.findIndex(r=>r.name===selected.room)
          render()
        })
      }
      button(actions,owned(id)?'收起':'取消购买',()=>{
        remember()
        draft.displayed=draft.displayed.filter(item=>item!==id)
        render()
      })
      return
    }
    const affordable=owned(id)||available>=cost
    message(!affordable?'星星不足，去奇妙房间赚星星':canMove?'点地板摆放，保存时结算':selected.room+' · 固定摆放',!affordable)
    button(actions,owned(id)?'摆放':'购买 ★ '+cost,()=>{
      if(canMove){
        if(here&&decor.canPlace(id,pos))return applyPosition(pos)
        for(let z=2;z>=-3;z--){
          for(const x of [0,-2,2,-4,4]){
            const spot={room,x,z,r:0}
            if(decor.canPlace(id,spot))return applyPosition(spot)
          }
        }
        message('请点选空地摆放',true)
      }else{
        remember()
        draft.displayed.push(id)
        room=rooms.findIndex(r=>r.name===selected.room)
        render()
      }
    },'confirm').disabled=!affordable
  }
  function render(){
    drag=null
    marker.removeFromParent()
    decor.sync(draft.displayed,draft.design)
    roomButtons.forEach((node,i)=>pressed(node,i===room))
    tabButtons.forEach((node,i)=>pressed(node,Object.keys(categories)[i]===category))
    undo.disabled=!history.length
    const pending=purchases()
    const total=furniture.reduce((sum,f)=>sum+(pending.includes(f.id)?f.cost:0),0)
    available=balance(profile)-total
    wallet.textContent='★ '+available
    confirm.textContent=total?'保存 −'+total:'保存'
    const {scrollLeft,scrollTop}=tiles
    tiles.replaceChildren()
    actions.replaceChildren(status)
    message('选择家具，点地板摆放或拖动已摆好的家具')
    if(category==='items'){
      for(const item of sorted){
        const {id,name,cost}=item
        const tile=button(tiles,'',()=>{selected=item;render()})
        pressed(tile,selected===item)
        if(!thumbs.has(id))thumbs.set(id,view.thumbnail(decor.model(id),id))
        const img=add(tile,'img','stamp')
        img.src=thumbs.get(id)
        img.alt=''
        add(tile,'span','',name)
        const location=movable.includes(id)?rooms[decor.placement(id).room].name:item.room
        add(tile,'small','',shown(id)?location:owned(id)?'已收起':'★ '+cost)
      }
      if(selected)showSelection(available)
    }else{
      const styles=draft.design[category]
      choices[category].forEach(([name,tint],i)=>{
        const tile=button(tiles,'',()=>{
          if(styles[room]===i)return
          remember()
          styles[room]=i
          render()
        },'sample '+(category==='walls'?'wall':i<2?'wood':'tile'))
        pressed(tile,styles[room]===i)
        add(tile,'span','stamp').style.setProperty('--tint',tint)
        add(tile,'span','',name)
      })
      message(rooms[room].name+' · '+choices[category][styles[room]][0]+'　切换房间可以分别搭配')
    }
    tiles.scrollLeft=scrollLeft
    tiles.scrollTop=scrollTop
  }
  function spot(e){
    const p=view.ground(e.clientX,e.clientY)
    if(!p)return null
    const local=rooms[room]
    const snap=n=>Math.round(n*4)/4
    return {room,x:snap(p.x-local.x),z:snap(p.z-local.z),r:decor.placement(selected.id).r}
  }
  const canvas=view.canvas
  canvas.addEventListener('pointerdown',e=>{
    if(root.hidden||drag||category!=='items'||e.button!==0)return
    const hit=view.hitItem(e.clientX,e.clientY)
    const item=furniture.find(f=>f.id===hit)
    if(item){selected=item;render()}
    if(!selected||!movable.includes(selected.id))return
    if(!owned(selected.id)&&!shown(selected.id)&&selected.cost>available)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,hit:item}
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
    const pos=spot(e)
    if(!pos)return
    const valid=decor.canPlace(selected.id,pos)
    highlight(pos,valid)
    message(valid?'松开摆放':'这里放不下',!valid)
  })
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id)return
    const tap=drag.hit&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5
    drag=null
    if(tap)return
    if(document.elementFromPoint(e.clientX,e.clientY)!==canvas)return render()
    const pos=spot(e)
    if(pos)applyPosition(pos)
  })
  canvas.addEventListener('lostpointercapture',e=>{
    if(drag?.id!==e.pointerId)return
    drag=null
    render()
  })
  window.addEventListener('keydown',e=>{
    if(!root.hidden&&e.key==='Escape')exit()
  })
  function tick(){
    const side=matchMedia('(max-height:540px) and (orientation:landscape)').matches
    const topSpace=top.offsetHeight+20
    const bottom=side?0:panel.offsetHeight+18
    const right=side?245:0
    const center=rooms[room]
    return {at:[center.x,.88,center.z],yaw:0,pitch:1.06,
      w:16*innerWidth/(innerWidth-right),h:14*innerHeight/Math.max(125,innerHeight-bottom-topSpace),
      lift:(bottom-topSpace)/2,shift:right/2}
  }
  return {open,tick,get active(){return !root.hidden}}
}
