import * as T from 'three'
import {playPlushVoice,unlockPlushVoice} from './home-voice.js'
import {names} from './world-save.js'
import './home-living.css'

const CHAR_COLOR=['#1688e0','#c93a47','#e8a517','#e64c57','#c91f3b','#4e8d44','#f06c24']
const clamp=T.MathUtils.clamp

export function createTravelLiving(actors){
  const unlock=()=>unlockPlushVoice()
  addEventListener('pointerdown',unlock,{once:true})
  addEventListener('keydown',unlock,{once:true})

  const layer=document.createElement('div')
  layer.id='livingLayer'
  document.body.append(layer)

  const slots=new Map()
  const fxList=[]
  const proj=new T.Vector3()
  let clock=0

  function ensure(actor){
    if(slots.has(actor))return slots.get(actor)
    const id=actor.index??0
    const el=document.createElement('div')
    el.className='mm-bubble'
    const head=document.createElement('span')
    head.className='mm-bubble-head'
    const dot=document.createElement('i')
    dot.className='mm-bubble-dot'
    dot.style.background=CHAR_COLOR[id]??'#d97b43'
    const nameEl=document.createElement('span')
    nameEl.textContent=names[id]??actor.root?.name??'伙伴'
    head.append(dot,nameEl)
    const body=document.createElement('span')
    body.className='mm-bubble-text'
    el.append(head,body)
    layer.append(el)
    const slot={actor,id,el,body,until:0,talkUntil:0,mood:'normal',visible:false}
    slots.set(actor,slot)
    return slot
  }
  for(const a of actors)if(a)ensure(a)

  function spawnFx(actor,symbol,count=1){
    if(!actor?.root)return
    const wp=new T.Vector3()
    actor.root.getWorldPosition(wp)
    for(let i=0;i<count;i++){
      if(fxList.length>14)fxList.shift().el.remove()
      const el=document.createElement('span')
      el.className='mm-fx'+(symbol==='♪'?' music':symbol==='✨'?' spark':'')
      el.textContent=symbol
      layer.append(el)
      fxList.push({
        el,
        pos:wp.clone().add(new T.Vector3((Math.random()-.5)*.4,(actor.height??1.8)+.18+i*.14,(Math.random()-.5)*.3)),
        age:-i*.1,
        life:1.3,
        drift:(Math.random()-.5)*.35
      })
    }
  }

  function cheer(actor,text,{mood='happy',voice='happy',fx='✨',duration=3.2}={}){
    if(!actor)return
    const s=ensure(actor)
    s.body.textContent=text
    s.until=clock+duration
    s.talkUntil=clock+Math.min(1.5,duration*.5)
    s.mood=mood
    s.visible=true
    s.el.classList.add('show')
    actor.live={mood,talk:1}
    if(voice)playPlushVoice(s.id,voice)
    if(fx)spawnFx(actor,fx,1)
  }

  function render(dt,camera,paused=false){
    clock+=dt
    const placed=[]
    for(const s of slots.values()){
      const active=!paused&&clock<s.until&&s.actor.root?.visible!==false
      if(s.actor.live){
        if(active){
          s.actor.live.mood=s.mood
          s.actor.live.talk=clock<s.talkUntil?1:0
        }else{
          s.actor.live.mood='normal'
          s.actor.live.talk=0
        }
      }
      if(!active){
        if(s.visible){s.visible=false;s.el.classList.remove('show')}
        continue
      }
      s.actor.root.getWorldPosition(proj)
      proj.y+=(s.actor.height??1.8)+.42
      proj.project(camera)
      if(proj.z>1||proj.z<-1){
        if(s.visible){s.visible=false;s.el.classList.remove('show')}
        continue
      }
      let x=clamp((1+proj.x)*innerWidth/2,108,innerWidth-108)
      let y=clamp((1-proj.y)*innerHeight/2-8,118,innerHeight-118)
      for(const other of placed){
        if(Math.abs(x-other.x)<180&&Math.abs(y-other.y)<50)y=Math.max(118,other.y-54)
      }
      placed.push({x,y})
      s.el.style.left=Math.round(x)+'px'
      s.el.style.top=Math.round(y)+'px'
      if(!s.visible){s.visible=true;s.el.classList.add('show')}
    }
    for(let i=fxList.length-1;i>=0;i--){
      const f=fxList[i]
      f.age+=dt
      if(f.age>=f.life||paused){f.el.remove();fxList.splice(i,1);continue}
      if(f.age<0){f.el.style.opacity='0';continue}
      const k=f.age/f.life
      proj.copy(f.pos)
      proj.y+=k*.9
      proj.project(camera)
      if(proj.z>1||proj.z<-1){f.el.style.opacity='0';continue}
      f.el.style.left=Math.round((1+proj.x)*innerWidth/2)+'px'
      f.el.style.top=Math.round((1-proj.y)*innerHeight/2)+'px'
      f.el.style.opacity=String(k<.2?k/.2:1-(k-.2)/.8)
    }
  }

  function clear(){
    for(const s of slots.values())s.until=clock
    render(0,null,true)
  }
  return {cheer,spawnFx,render,clear}
}
