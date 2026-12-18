import * as T from 'three'
import {teddy,disc,ball} from './art.js'
import {travelActor} from './travel-actors.js'
import {livingRoom} from './midnight.js'
import {getMuted,setMuted} from './world-save.js'
import {createStoryBgm} from './story-bgm.js'
import {upgradeScene,enhanceChapterIntro,playCinema,createStoryCard,MEDIA,isCinemaOverlayOpen} from './cinema.js'
import './mobile-chapter.js'

const $=id=>document.getElementById(id),dialog=document.querySelector('dialog')
const V=(...args)=>new T.Vector3(...args),{sin,cos,PI,hypot,abs}=Math,{clamp,smoothstep}=T.MathUtils
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.045,90)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
upgradeScene(renderer,scene,{exposure:1.08,envIntensity:.3})
enhanceChapterIntro(0)
const canvas=renderer.domElement
document.body.prepend(canvas)
onresize=()=>{
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.45))
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
onresize()
const room=livingRoom(scene)
const {cube,block,remote,drawer,drawerBox,torch,bot,car,yarn,pin}=room
const bear=teddy(scene),pal=travelActor(scene,2),p=bear.root.position,buddy=pal.root.position
p.set(0,3.35,-7.65);buddy.set(1,.04,-10.4)
pal.root.scale.setScalar(1.35/pal.height)
const shade=disc(scene,new T.MeshBasicMaterial({color:0x30152a,transparent:true,opacity:.32}),0,0,0,.56,.01)
const light=new T.SpotLight(0xffe3a0,38,10,.56,.55,1.45)
scene.add(light,light.target)
const twinkle=ball(scene,new T.MeshBasicMaterial({color:0xffdf79}),0,0,0,.12)
for(const root of [bear.root,pal.root,cube,remote,pin,bot,car,drawer,twinkle])root.traverse(m=>m.castShadow=false)
const saveKey='mengmeng.midnight.v1'
let state={step:0,photo:false,notes:{},box:-8}
try{Object.assign(state,JSON.parse(localStorage.getItem(saveKey)))}catch{}
let {step}=state,phase='title',time=0,intro=0,yaw=PI,pitch=.32,vy=0,ground=true,roll=0,action,pull,crawl=false
let watch=0,sound,until=0,stickX=0,stickY=0,lap=0
const keys=new Set()
function save(){
  state.step=step
  try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}
}
const midBgm=createStoryBgm('midnight',{volume:.28})
function syncMute(){
  const m=getMuted()
  midBgm.setMuted(m)
  const b=$('mute')
  if(b)b.textContent=m?'🔇':'🔊'
}
syncMute()
$('mute')?.addEventListener('click',()=>{
  const next=!getMuted()
  setMuted(next)
  syncMute()
  if(!next)midBgm.start()
})
addEventListener('pointerdown',()=>{if(!getMuted())midBgm.start()},{once:true})
addEventListener('keydown',()=>{if(!getMuted())midBgm.start()},{once:true})
function ping(freq=550,len=.55,delay=0){
  if(!sound||getMuted())return
  const osc=sound.createOscillator(),amp=sound.createGain(),start=sound.currentTime+delay
  osc.frequency.value=freq;osc.connect(amp);amp.connect(sound.destination)
  amp.gain.setValueAtTime(.095,start);amp.gain.exponentialRampToValueAtTime(.0001,start+len)
  osc.start(start);osc.stop(start+len)
}
function say(msg,duration=3){
  $('line').textContent=msg;$('line').hidden=false;until=time+duration
}
const tasks=['找一找遥控器','用遥控器打开电视','破解电视柜的三位密码','拿起手电筒','钻到沙发底，救出小笨笨','一起坐上红色遥控车','绕茶几拉起毛线','天亮之前']
const hints=[
 '书架上有个红灯。站在星星积木旁，连推几次，再跳上积木够遥控器。',
 '从沙发看向对面的电视，走到电视柜前按互动键。',
 '电视上的顺序是盆栽、茶杯、落地灯。从黄脚凳跳回沙发，在坐垫边缘起跳，向前落到茶几上。调查三处标签后回到电视柜。',
 '靠近打开的抽屉，取走里面发光的手电筒。',
 '靠近沙发正面中央，按互动钻进去。用帽绳拉开小笨笨身边的红积木。',
 '红车停在窗户和电视之间。上车前可以找找窗帘后的合影。',
 '车会自动转向行驶方向。依次经过发亮的毛线轴，最后回到第一根。被碰到只重试追逐。',
 '天亮了。']
function popup(title,body,buttons,art){
  keys.clear();stickX=stickY=0
  dialog.querySelector('h2').textContent=title
  dialog.querySelector('.mm-story-cg')?.remove()
  if(art)dialog.querySelector('h2').after(createStoryCard({...art,dark:true}))
  dialog.querySelector('p').textContent=body
  const row=dialog.querySelector('div');row.replaceChildren()
  for(const [label,fn] of buttons){
    const b=document.createElement('button')
    b.textContent=label;b.onclick=()=>{dialog.close();fn?.()};row.append(b)
  }
  dialog.showModal()
}
function reset(){
  try{localStorage.removeItem(saveKey)}catch{}
  location.reload()
}
function help(){
  popup(tasks[step],hints[step]+'\n\n拖动转视角 · 摇杆或 WASD 移动\n空格跳跃 · Shift 翻滚 · E 互动\n'+Object.entries(state.notes).map(([k,v])=>k+' '+v).join('　')+(state.photo?'\n♥ 找到了家庭合影':''),
    [['继续'],['回到检查点',resume],['重玩',()=>popup('重新开始？','清除此章的进度和合影记录。',[['取消'],['重新开始',reset]])]])
}
$('help').onclick=help
function advance(msg){
  step++;save();ping(660);ping(880,.6,.14);if(msg)say(msg,4)
}
function resume(){
  phase='play';$('intro').hidden=true;$('hud').hidden=false
  crawl=false;roll=vy=0;ground=true;pull=null;pitch=.32;yaw=PI
  p.set(0,3.35,-7.65)
  if(step>0)p.set(0,0,6.5)
  if(step===4){p.set(0,0,-4);yaw=0}
  if(step===5){p.set(2,0,-5);buddy.set(1,0,-5)}
  if(step===6)startRace()
  if(step===7)ending()
}
if(step||state.box!==-8||state.photo)$('start').textContent='继续冒险'
$('start').onclick=()=>{
  unlockSound()
  $('intro').hidden=true
  if(step||state.box!==-8||state.photo)return resume()
  const beginIntro=()=>{
    phase='intro';ping(220,3);ping(330,2,.1);ping(220,3,1.7)
    say('十二点了。客厅里，谁还没睡？',2.7)
    action=null
  }
  playCinema('ch1',beginIntro)
}
function lock(code=''){
  if(code==='472'){
    if(p.z>7.05)p.z=7.05
    tug(V(0,1.5,9.65),()=>advance('咔哒！白帽绳把抽屉拉开了。'))
    return
  }
  if(code.length===3){ping(150);say('锁轻轻响了一下，又弹回来了。');return}
  popup('电视柜 · 小铜锁','叶　　杯　　灯\n'+code.padEnd(3,'＿').split('').join('　')+'\n'+Object.entries(state.notes).map(([k,v])=>k+v).join('　'),
    [...'1234567890'].map(n=>[n,()=>lock(code+n)]).concat([['清空',()=>lock()],['离开']]))
}
function cord(color,r){
  const m=disc(scene,color,0,0,0,r,1);m.castShadow=false;m.visible=false
  m.join=(a,b)=>{
    m.visible=true;m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
  }
  return m
}
const strings=[cord(0xffffff,.029),cord(0xffffff,.029)]
function tug(target,done){
  bear.root.rotation.y=Math.atan2(target.x-p.x,target.z-p.z)
  pull={target,done,start:time};ping(370)
}
const near=(x,z,r)=>hypot(p.x-x,p.z-z)<r
function interact(){
  action=null;$('use').hidden=true
  if(pull||step>=6)return
  function offer(title,fn){
    $('use').hidden=false;$('use').textContent='E　'+title;action=fn
  }
  if(crawl){
    if(near(2,-10,2.35))return offer('拉开红积木',()=>tug(V(2,.55,-10),()=>{
      crawl=false;p.set(2,0,-5.65);buddy.set(.7,0,-5.6);yaw=PI
      advance('小笨笨：谢谢你！糟了，扫地机器人醒了！')
    }))
    return offer('退出沙发底',()=>{crawl=false;p.set(0,0,-5.6)})
  }
  if(!state.photo&&near(13,-11.8,2.1))return offer('翻看相框',()=>{
    state.photo=true;save();ping()
    popup('♥　遗落的全家福','背面有一行小字。\n「萌萌、熊哥哥、小笨笨、宝宝熊。\n第一张大家都没眨眼的照片！」',[['收好照片']],{img:MEDIA.worlds.home.img,caption:'萌萌一家四口的第一张全家福 ♥',video:'home'})
  })
  if(step===0&&near(cube.position.x,1,2.6)&&state.box>-11.5)return offer('推向书架',()=>{
    state.box=Math.max(-11.5,state.box-1.2);save();ping(210)
    if(state.box===-11.5)say('站在星星上，应该就够得到了。')
  })
  if(step===0&&near(-13,1,2.65))return offer('够遥控器',()=>{
    if(state.box>-11.5||p.y<1.93)return say('还差一点……把星星积木推过来垫脚吧。')
    advance('拿到了！红灯一闪，电视也跟着响了一声。')
  })
  if(near(0,9.6,step===1?6:3.8)){
    if(step===1)return offer('打开电视',()=>{watch=time+3;advance('午夜频道 · 叶、杯、灯。好像是个暗号。')})
    if(step===2&&time>=watch)return offer('试试密码锁',()=>{watch=0;lock()})
    if(step===3)return offer('拿手电筒',()=>advance('灯亮了。沙发下传来熟悉的声音。'))
    if(step===0)return offer('查看电视柜',()=>say('贴纸上写着「遥控器放回书架」'))
  }
  if(p.y<.4&&near(0,-6.6,4)&&step<=4)return offer('俯身听一听',()=>{
    if(step!==4)return say('“萌萌……我在这里！” 得先找到电视柜里的手电筒。')
    bear.root.rotation.y=0;crawl=true;p.set(0,0,-7.2);yaw=0;pitch=.12;ping()
  })
  if(near(10,6,2.65))return offer('坐上遥控车',()=>{
    if(step!==5)return say('两张座位，等救出伙伴再一起玩吧。')
    advance();startRace()
  })
  for(const [x,z,k,v] of [[11,-9,'叶',4],[2,1,'杯',7],[-9.5,-9,'灯',2]]){
    if(near(x,z,3.45))return offer('查看金色标签',()=>{
      if(k==='杯'&&p.y<3.2)return say('看不清……从黄脚凳跳上沙发，再弹到茶几上吧。',4)
      state.notes[k]=v;save();ping();say('标签上刻着「'+k+' · '+v+'」')
    })
  }
}
function press(code){
  if(phase==='intro'){intro=9;return}
  if(phase!=='play'||dialog.open||pull)return
  if(code==='KeyE')action?.()
  if(!ground||crawl||step>=6)return
  if(code==='Space'){
    vy=p.y===3.35?14:10.4;ground=false;ping(410,.22)
  }
  if(code.startsWith('Shift')&&!roll)roll=.46
}
onkeydown=e=>{
  if(dialog.open)return
  if(e.code==='Space')e.preventDefault()
  keys.add(e.code)
  if(!e.repeat)press(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();stickX=stickY=0}
function unlockSound(){
  const Ctx=window.AudioContext||window.webkitAudioContext
  if(!sound&&Ctx)sound=new Ctx()
  if(sound?.state==='suspended')sound.resume().catch(()=>{})
}
addEventListener('pointerdown',unlockSound,{passive:true})
for(const [id,key] of [['jump','Space'],['roll','Shift'],['use','KeyE']])$(id).onpointerdown=e=>{e.preventDefault();unlockSound();press(key)}
function drag(el,move,end){
  el.onpointerdown=e=>{
    unlockSound()
    el.setPointerCapture(e.pointerId)
    let x=e.clientX,y=e.clientY
    el.onpointermove=a=>{
      if(a.pointerId!==e.pointerId)return
      move(a.clientX-x,a.clientY-y,a);x=a.clientX;y=a.clientY
    }
    el.onlostpointercapture=()=>{el.onpointermove=null;end?.()}
  }
}
drag(canvas,(dx,dy)=>{if(phase==='play'&&step<6){yaw-=dx*.008;pitch=clamp(pitch+dy*.005,-.12,1.2)}})
drag($('pad'),(_,__,e)=>{
  const rect=$('pad').getBoundingClientRect(),cx=rect.width/2,cy=rect.height/2,x=e.clientX-rect.left-cx,y=e.clientY-rect.top-cy
  const lim=Math.max(24,cx*.74),r=Math.max(lim,hypot(x,y));stickX=x/r;stickY=y/r
  $('pad').firstChild.style.transform='translate('+lim*stickX+'px,'+lim*stickY+'px)'
},()=>{stickX=stickY=0;$('pad').firstChild.style.transform=''})
const loops=Array.from({length:7},(_,i)=>{
  const loop=new T.Mesh(new T.TorusGeometry(1.49,.09,8,48),new T.MeshStandardMaterial({color:0xff427d}))
  bot.add(loop);loop.position.y=.21+i*.117;loop.rotation.x=1.57+.25*sin(i*2);loop.visible=false
  return loop
})
const thread=yarn.map(()=>cord(0xff427d,.075))
function startRace(){
  watch=0;lap=0;yaw=0;ground=true;vy=roll=0
  p.set(9,0,6);bot.position.set(13,0,10)
  say('小笨笨：你来开车，我拉线！先去左边的 1 号。',3)
}
dialog.oncancel=e=>{if(phase==='end')e.preventDefault()}
function ending(){
  phase='end';$('hud').hidden=true;$('line').hidden=true
  popup('第一章　午夜客厅','毛线把小家伙缠成了一个蝴蝶结。\n小笨笨打了个哈欠，靠着萌萌睡着了。\n被窝里，悄悄亮起一颗星。\n\n'+(state.photo?'♥ 收藏了全家福':'还有一张照片藏在窗边'),[['前往第二章 · 被子下面的王国',()=>location.href='./blanket.html'],['🎬 重播第一章短片',()=>playCinema('ch1',ending)],['再玩一次',reset],['回家',()=>location.href='./index.html']],{img:MEDIA.chapters[0].img,caption:MEDIA.chapters[0].caption,video:'ch1'})
}
function race(dt,moving){
  const b=bot.position
  b.addScaledVector(p.clone().sub(b).normalize(),dt*4.15)
  bot.rotation.y+=dt*6
  if(near(b.x,b.z,1.8)){
    startRace();say('差一点！小笨笨重新接好了线，再试试。',2)
  }
  const target=yarn[lap%4].position
  if(near(target.x,target.z,2.15)){
    lap++;ping(480+lap*90)
    if(lap===5){
      advance();phase='win';until=time+2.6
      b.set(5.9,0,3.9);say('小笨笨：收线！抓住啦！',2.6)
    }
  }
  thread.forEach((m,i)=>{
    m.visible=lap>i
    if(m.visible)m.join(yarn[i].position.clone().setY(.6),(lap===i+1?p:yarn[(i+1)%4].position).clone().setY(.6))
  })
  car.position.copy(p);car.rotation.y=bear.root.rotation.y
  buddy.copy(p).addScaledVector(V(sin(car.rotation.y),0,cos(car.rotation.y)),-.79)
  buddy.y=1;pal.root.rotation.y=car.rotation.y
  bear.root.position.y=.82
}
function physics(dt){
  const drive=step===6
  if(drive)p.y=0
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  let x=stickX+axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft')
  let z=stickY+axis('KeyS','KeyW')+axis('ArrowDown','ArrowUp')
  const moving=time>=watch&&!pull&&hypot(x,z)>.12
  if(moving)bear.root.rotation.y=yaw+Math.atan2(x,z)
  const angle=bear.root.rotation.y,distance=dt*(roll?9:moving?(drive?8:crawl?2.7:5.2):0)
  const radius=drive?.77:.43,height=crawl?1.15:1.84
  const overlaps=({min,max})=>p.x>min.x-radius&&p.x<max.x+radius&&p.z>min.z-radius&&p.z<max.z+radius
  for(const [key,amount,limit] of [['x',sin(angle),15.7],['z',cos(angle),12.7]]){
    const old=p[key]
    p[key]=clamp(old+amount*distance,-limit+radius,limit-radius)
    if(crawl)p[key]=key==='x'?clamp(p.x,-5,5):clamp(p.z,-12,-7)
    if(room.solids.some(b=>overlaps(b)&&p.y<b.max.y-.001&&p.y+height>b.min.y))p[key]=old
  }
  let floor=0
  for(const b of room.solids)if(overlaps(b)){
    if(p.y>=b.max.y-.001)floor=Math.max(floor,b.max.y)
    else if(p.y+height<=b.min.y+.001&&p.y+height+vy*dt>b.min.y)vy=0
  }
  if(!drive){
    vy-=21*dt;p.y+=vy*dt
    ground=p.y<=floor
    if(ground){p.y=floor;vy=0}
  }
  shade.position.set(p.x,floor+.032,p.z)
  bear.animate(time,dt,moving&&!drive,!ground)
  roll=Math.max(0,roll-dt)
  bear.pivot.rotation.x=-roll/.46*PI*2
  bear.root.scale.setScalar(crawl?.61:drive?.69:1)
  if(pull){
    const t=clamp((time-pull.start)/1.05,0,1)
    bear.pivot.rotation.x=-.34*sin(t*PI)
    strings.forEach((m,i)=>m.join(bear.root.localToWorld(V(i?.12:-.12,.94,.34)),pull.target))
    if(step===2)drawer.position.z=1.5+t*1.95
    else pin.position.z=-10+t*2.3
    if(t===1){pull.done();pull=null;strings.forEach(m=>m.visible=false)}
  }else strings.forEach(m=>m.visible=false)
  const follow=step===5&&p.distanceTo(buddy)>1.75
  if(follow){
    buddy.lerp(p,1-Math.exp(-dt*4));pal.root.rotation.y=Math.atan2(p.x-buddy.x,p.z-buddy.z)
  }
  pal.animate(time,dt,follow,false,false,drive?'sit':'')
  if(drive)race(dt,moving)
  interact()
}
function view(){
  bear.root.visible=true
  if(watch>time&&step===2){
    camera.position.set(0,6,11-Math.min(21,Math.max(10,10/camera.aspect)));camera.lookAt(0,7,11);return
  }
  if(phase==='win'){
    camera.position.set(7,4.7,9);camera.lookAt(bot.position);return
  }
  if(step>=6){
    camera.position.set(0,Math.max(19,20/camera.aspect),4)
    camera.lookAt(0,0,1);return
  }
  const target=p.clone().add(V(0,crawl?.63:1.22,0))
  const dir=V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
  let dist=crawl?3.3:camera.aspect<1?6.6:5.45
  if(p.y>=3.34&&abs(p.x)<5.6&&p.z<-6.2&&dir.z<-.4)dir.y=Math.max(dir.y,1.12)
  dir.normalize()
  const ray=new T.Ray(target,dir)
  for(const b of room.solids){
    const hit=ray.intersectBox(b,V())
    if(hit)dist=Math.min(dist,Math.max(.27,hit.distanceTo(target)-.17))
  }
  camera.position.copy(target).addScaledVector(dir,dist)
  const c=camera.position
  c.x=clamp(c.x,-15.5,15.5);c.z=clamp(c.z,-12.55,12.55);c.y=Math.max(.25,c.y)
  bear.root.visible=c.distanceTo(target)>.85
  camera.lookAt(target)
}
function opening(dt){
  const t=phase==='title'?0:intro+=dt
  const a=smoothstep(t,0,4.8),b=smoothstep(t,4.8,8.2)
  const from=V(4,6.5,2).lerp(V(-2,5.6,-3.6),a)
  const at=V(13,6,-6).lerp(V(0,4.15,-7.65),a)
  bear.animate(time,dt,false,false)
  bear.pivot.rotation.z=1.42*(1-smoothstep(t,3.3,5))
  bear.pivot.position.y=.94-.35*(1-smoothstep(t,3.3,5))
  from.x+=sin(b*PI)*5
  camera.position.copy(from.lerp(V(0,8.62,-11.27),b))
  camera.lookAt(at.lerp(V(0,4.57,-7.65),b))
  if(t>3&&t-dt<=3){say('「萌萌……帮帮我……」',2);ping(700)}
  if(t>5.1&&t-dt<=5.1)say('沙发下面，好像有什么东西……',3.8)
  if(t>=8.2)resume()
}
let previous=performance.now(),label=''
function frame(now){
  const dt=Math.min(.06,(now-previous)/1000)
  previous=now
  if(!dialog.open&&!isCinemaOverlayOpen()){
    time+=dt
    if(time>until)$('line').hidden=true
    cube.position.x=T.MathUtils.damp(cube.position.x,state.box,10,dt)
    block.min.x=cube.position.x-1;block.max.x=cube.position.x+1
    remote.visible=step===0
    if(step>=2&&room.screen.material.map!==room.signal)room.screen.material.map=room.signal
    if(!pull)drawer.position.z=step>=3?3.45:1.5
    drawerBox.min.z=11.24-drawer.position.z
    torch.visible=step<4;pin.visible=step<5;room.photo.visible=!state.photo
    if(phase==='play')physics(dt)
    if(phase==='title'||phase==='intro')opening(dt)
    else view()
    if(phase==='win'){
      bot.rotation.y+=dt*5
      loops.forEach((loop,i)=>loop.visible=until-time<2.6-i*.22)
      if(time>until)ending()
    }
    const next=tasks[step]+(step===6?'　'+Math.min(lap,4)+'/4 '+(lap===4?'回起点':''):'')
    if(next!==label){
      label=next;$('task').innerHTML='<small>01　午夜客厅</small>'+next
      $('moves').hidden=step>=6
    }
    light.visible=step===4
    light.position.copy(p).add(V(0,crawl?.72:1.2,0))
    light.target.position.copy(light.position).add(V(-sin(yaw),-.12,-cos(yaw)))
    twinkle.visible=step!==2&&step<7
    const point=[[-13,5.5,1],[0,4,10],null,[0,1.65,8.7],[1,.8,-7],[10,1.7,6],yarn[lap%4].position.toArray()][step]
    if(point){
      twinkle.position.set(...point);twinkle.position.y+=.15*sin(time*4)+(step===6?1.7:0)
      twinkle.scale.setScalar((step===6?.49:.13)*(1+.25*sin(time*5)))
    }
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
