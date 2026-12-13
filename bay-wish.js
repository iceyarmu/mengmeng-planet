import {group} from './art.js'
import {kit} from './coast.js'
import {collectSpecial,readSave,saveKey} from './world-save.js'

const locations=[
  {name:'珊瑚贝',color:'#ff7396',x:1.05,z:1.55,place:'风铃码头',line:'听，咚、咚！像小爪子踩在木板上。'},
  {name:'浪花贝',color:'#36cbd8',x:8.15,z:1.6,place:'浅水湾',line:'嘘，里面藏着一小朵浪花，哗啦啦……'},
  {name:'暮光贝',color:'#b092ff',x:7.5,z:-7.45,place:'灯塔脚下',line:'灯塔一闪，贝壳也亮了一下。它们在打招呼呢！'}
]

function scallop(scene,shell,ground){
  const {x,z,color}=shell
  const root=group(scene,x,ground+.06,z)
  const fan=group(root)
  const {part,orb,finish}=kit(fan)
  for(let i=-4;i<=4;i++){
    const angle=.27*i
    part('orb',i%2?color:'#ffefd8',.29*Math.sin(angle),.29*Math.cos(angle),0,.104,.37,.084,0,0,-angle)
    part('orb',color,.29*Math.sin(angle),.29*Math.cos(angle),.047,.084,.34,.057,0,0,-angle)
  }
  orb(0xffc464,0,0,0,.203,.099,.115)
  orb(0xfff9ea,0,.098,.133,.116)
  orb(0xffffff,-.043,.151,.23,.029)
  for(const side of [-1,1]){
    const u=side*.39,v=side<0?.77:.61
    orb(0xfff6bb,u,v,0,.034,.12,.033)
    orb(0xfff6bb,u,v,0,.091,.031,.033)
  }
  finish()
  const ring=kit(root)
  ring.part('loop',color,0,0,0,.49,.49,.23,Math.PI/2)
  ring.finish()
  function animate(t,yaw){
    fan.position.y=.48+.11*Math.sin(t*2.7+x)
    fan.rotation.set(-.17,yaw+.46*Math.sin(t*1.8+z),.095*Math.sin(t*2),'YXZ')
  }
  return {root,animate}
}

export function chimeHunt({scene,floor,save,say,fx,sound,onCollect}){
  if(save.wishes.chime!=='active')return
  const together=save.player===2||save.guests.includes(2)
  const home=document.getElementById('chimeHome')
  const options=document.getElementById('chimeRoute')
  const progress=document.getElementById('chimeCount')
  const shells=locations.map((shell,id)=>{
    const y=floor(shell.x,shell.z)
    const model=together?scallop(scene,shell,Math.max(0,y)):null
    return {...shell,id,y,model}
  })
  let goal,active,complete
  function sync({wishes,player,guests}){
    active=wishes.chime==='active'
    complete=wishes.special.length===shells.length
    const canSearch=active&&together&&(player===2||guests.includes(2))
    for(const shell of shells){
      shell.done=wishes.special.includes(shell.id)
      if(shell.model)shell.model.root.visible=canSearch&&!shell.done
    }
    if(!canSearch)goal=null
    else if(!goal||goal.done)goal=shells.find(shell=>!shell.done)
    progress.textContent='彩贝 '+wishes.special.length+'/3'
    if(active&&!goal)home.textContent=complete?'彩贝集齐 · 回书房做风铃 ↗':'回家邀请小笨笨 ↗'
  }
  sync(save)
  addEventListener('storage',e=>{if(e.key===saveKey)sync(readSave())})
  addEventListener('pageshow',e=>{if(e.persisted)sync(readSave())})
  if(goal)say('小笨笨「'+goal.place+'有一枚'+goal.name+'！跟着箭头，靠近就能捡起来。」',4.8)

  function chart(dot){
    if(!goal)return
    for(const shell of shells){
      if(shell.done)continue
      const {x,z,color}=shell
      dot(x,z,shell===goal?1.57:1.24,color,'#204752')
      dot(x,z,.46,'#fff7e2')
    }
  }
  function mapOptions(track){
    options.replaceChildren()
    if(!active)return
    if(!goal){
      const link=document.createElement('a')
      link.href=home.href
      link.textContent=home.textContent
      options.append(link)
      return
    }
    for(const shell of shells){
      const button=document.createElement('button')
      button.textContent=(shell.done?'✓ ':'')+shell.name
      button.title=shell.place
      button.style.setProperty('--tint',shell.color)
      button.disabled=shell.done
      button.onclick=()=>{
        goal=shell
        track()
        say('小笨笨「去'+shell.place+'找'+shell.name+'吧！」')
      }
      options.append(button)
    }
  }
  function update(time,pos,yaw,trackingFriend){
    if(goal){
      for(const shell of shells){
        if(shell.done)continue
        const {x,y,z,id,model}=shell
        model.animate(time,yaw)
        if(Math.hypot(x-pos.x,z-pos.z)>1.22||Math.abs(pos.y-y)>1.65)continue
        const ok=collectSpecial(id)
        const updated=readSave()
        sync(updated)
        if(!ok){
          say('彩贝进度保存失败，请检查浏览器存储权限。')
          break
        }
        fx.burst('heart',x,Math.max(y,0)+.64,z,24)
        onCollect?.(shell,updated.wishes.special.length)
        sound.effect(complete?'finish':'shell')
        const line=complete?'三枚都在唱歌！快回书房，把它们串成风铃吧。':shell.line+'下一枚在'+goal.place+'！'
        say('小笨笨「'+line+'」',4)
        break
      }
    }
    home.hidden=!active||!!goal||trackingFriend
    progress.hidden=!goal||trackingFriend
    return goal
  }
  return {chart,mapOptions,update}
}
