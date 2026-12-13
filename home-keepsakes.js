import * as T from 'three'
import {ball,box,disc,group,paint} from './art.js'

const cream=0xfff1cf, honey=0xffb734, teak=0xad6039
const colors=[0xff7396,0x36cbd8,0xb092ff]
const notes=[659.25,783.99,987.77]
const shots={
  chime:{at:[.64,3.46,-4.04],yaw:.045,pitch:.06,w:2.32,h:3.17},
  wheel:{at:[5.76,2.93,-3.25],yaw:-Math.PI/2,pitch:.054,w:3.23,h:2.98}
}

function makeChime(living){
  const root=group(living,.64,4.46,-4.04)
  root.userData.keepsake='chime'
  box(root,teak,0,0,-.24,.083,.08,.53)
  ball(root,honey,0,0,0,.073)
  // On a phone the gap between the cords is easier to tap than a single shell.
  const hit=new T.Mesh(new T.PlaneGeometry(1.55,1.82),new T.MeshBasicMaterial({visible:false}))
  hit.position.y=-.99
  root.add(hit)
  const mobile=group(root)
  for(const side of [-1,1]){
    box(mobile,cream,side*.235,-.17,0,.019,.58,.019,0).rotation.z=side*.955
    ball(mobile,honey,side*.652,-.343,0,.067)
  }
  box(mobile,teak,0,-.344,0,1.29,.079,.079)
  ball(mobile,honey,0,-.345,.02,.103)
  const cords=[.78,1.11,.63].map((length,i)=>{
    const strand=group(mobile,(i-1)*.487,-.344,0)
    disc(strand,cream,0,-length/2,0,.012,length)
    ball(strand,honey,0,-.113,0,.045)
    ball(strand,honey,0,.171-length,0,.03)
    disc(strand,honey,0,.317-length,0,.035,.24)
    const shell=group(strand,0,-length-.166,0)
    ball(shell,cream,0,-.024,0,.087,.044,.047)
    ball(shell,0xfffcf1,0,.039,.06,.061)
    ball(shell,honey,0,-.109,0,.035)
    return {strand,shell}
  })
  const fans=colors.map(color=>{
    const fan=new T.Group()
    const light=new T.Color(color).lerp(new T.Color(cream),.39)
    const pastel=new T.MeshStandardMaterial({color:light,roughness:.32})
    for(let i=-3;i<=3;i++){
      const a=i*.302
      const rib=ball(fan,i%2?pastel:color,.137*Math.sin(a),.137*Math.cos(a),0,.062,.15,.047)
      rib.rotation.z=-a
    }
    return fan
  })
  function order(ids){
    ids.forEach((id,i)=>cords[i].shell.add(fans[id]))
  }
  function sway(t,elapsed){
    const gust=Math.exp(-elapsed*1.14)
    mobile.rotation.z=.032*Math.sin(t*1.8)+gust*.09*Math.sin(elapsed*6)
    mobile.rotation.y=.152*Math.sin(t*1.03)
    cords.forEach(({strand,shell},i)=>{
      const phase=elapsed-i*.26
      const swing=phase<0?0:Math.exp(-phase*1.45)*Math.sin(phase*9)
      strand.rotation.z=.062*Math.sin(2*t+i*.55)+.154*swing
      shell.rotation.y=.22*Math.cos(2.5*t+i)+.66*swing
    })
  }
  return {root,order,sway}
}

function makeFrame(living){
  const root=group(living,5.786,2.82,-3.25)
  root.rotation.y=-Math.PI/2
  root.userData.keepsake='wheel'
  for(const side of [-1,1]){
    box(root,teak,side*.36,.986,-.044,.038,.84,.038,0).rotation.z=side*1.052
  }
  ball(root,honey,0,1.19,-.034,.066)
  box(root,teak,0,0,0,2.53,1.81,.16,.077)
  box(root,honey,0,0,.084,2.356,1.63,.027,.013)
  box(root,cream,0,0,.104,2.314,1.584,.026,.013)
  const print=new T.MeshBasicMaterial({color:cream})
  const photo=new T.Mesh(new T.PlaneGeometry(2.118,1.412),print)
  photo.position.z=.12
  root.add(photo)
  for(const side of [-1,1]){
    // Tiny bear-shaped brass studs on the wooden rim.
    const stud=group(root,1.11*side,-.817,.082)
    ball(stud,honey,0,0,0,.049,.044,.019)
    for(const x of [-.04,.04])ball(stud,honey,x,.031,0,.021)
  }
  let current
  function load(url){
    if(current===url)return
    current=url
    print.map?.dispose()
    print.map=null
    print.color.set(cream)
    print.needsUpdate=true
    if(!url)return
    new T.TextureLoader().load(url,map=>{
      if(url!==current){
        map.dispose()
        return
      }
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=4
      print.map=map
      print.color.set(0xffffff)
      print.needsUpdate=true
    })
  }
  return {root,load}
}

function makeStarlight(bedroom){
  const root=group(bedroom)
  const light=new T.PointLight(0xffbb51,0,5.3,1.5)
  light.position.set(.64,2.17,-3.99)
  root.add(light)
  const map=paint(ctx=>{
    const halo=ctx.createRadialGradient(256,256,5,256,256,256)
    halo.addColorStop(0,'#fffacd')
    halo.addColorStop(.25,'#ffcf5999')
    halo.addColorStop(1,'#ffad2200')
    ctx.fillStyle=halo
    ctx.fillRect(0,0,512,512)
    ctx.fillStyle='#fffbdb'
    ctx.beginPath()
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,r=i%2?31:151
      ctx.lineTo(256+Math.sin(a)*r,256+Math.cos(a)*r)
    }
    ctx.fill()
  })
  const material=new T.SpriteMaterial({map,depthWrite:false,transparent:true})
  const stars=Array.from({length:31},(_,i)=>{
    const star=new T.Sprite(material)
    const x=2.38-i*.203
    star.position.set(x,2.49-.26*x+.36*Math.sin(i*2.4),-3.84+.16*Math.sin(i))
    star.raycast=()=>{}
    root.add(star)
    return star
  })
  function twinkle(t,night){
    light.intensity=night*(2.45+.3*Math.sin(t*1.6))
    material.opacity=night
    stars.forEach((star,i)=>{
      const size=(.22+.1*Math.sin(t*2.11+i*2.7))*(i%3?.68:1.26)
      star.scale.setScalar(size)
    })
  }
  return {root,twinkle}
}

// One short filtered wash of surf under three notes in the player's chosen order.
function playChime(audio,order,volume){
  const t=audio.currentTime
  const mix=audio.createGain()
  mix.gain.value=volume
  mix.connect(audio.destination)
  const surf=audio.createBufferSource()
  const noise=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate)
  const channel=noise.getChannelData(0)
  for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1
  surf.buffer=noise
  const filter=audio.createBiquadFilter()
  filter.frequency.setValueAtTime(320,t)
  filter.frequency.linearRampToValueAtTime(1300,t+1.52)
  filter.frequency.linearRampToValueAtTime(360,t+4)
  const wave=audio.createGain()
  wave.gain.setValueAtTime(0,t)
  wave.gain.linearRampToValueAtTime(.155,t+1.45)
  wave.gain.linearRampToValueAtTime(0,t+4)
  surf.connect(filter).connect(wave).connect(mix)
  surf.start(t)
  order.forEach((id,i)=>{
    const start=t+i*.26
    for(const ratio of [1,2.015,3.76]){
      const bell=audio.createOscillator()
      bell.frequency.value=notes[id]*ratio
      const amp=audio.createGain()
      amp.gain.setValueAtTime(0,start)
      amp.gain.linearRampToValueAtTime(.065/(ratio*ratio),start+.011)
      amp.gain.exponentialRampToValueAtTime(.00001,start+2.56/ratio)
      bell.connect(amp).connect(mix)
      bell.start(start)
      bell.stop(start+2.6/ratio)
    }
  })
  return mix
}

export function createKeepsakes(interiors){
  const [living,bedroom]=interiors
  const chime=makeChime(living)
  const wheel=makeFrame(living)
  const lamp=makeStarlight(bedroom)
  let hung=false,framed=false,lit=false,muted=false,order
  let audio,mix,lastRing=-100,nextBreeze=Infinity
  function hush(){
    mix?.disconnect()
    nextBreeze=Infinity
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)hush()
  })
  function sync(save){
    const {wishes}=save
    hung=wishes.chime==='done'
    framed=wishes.wheel==='done'
    lit=['sleep','done'].includes(wishes.lamp)&&save.displayed.includes('lamp')
    chime.root.visible=hung
    wheel.root.visible=framed
    lamp.root.visible=lit
    order=wishes.order??[0,1,2]
    muted=save.muted
    if(muted||!hung)hush()
    if(hung)chime.order(order)
    wheel.load(framed?wishes.photo:'')
  }
  function sound(t,volume){
    lastRing=t
    nextBreeze=t+32+Math.random()*24
    mix?.disconnect()
    mix=playChime(audio,order,volume)
  }
  function ring(){
    if(!hung||document.hidden)return
    lastRing=performance.now()*.001
    if(muted||!window.AudioContext)return
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    sound(lastRing,1)
  }
  function update(time,night,camera){
    chime.root.visible=hung&&camera.z>-5
    wheel.root.visible=framed&&camera.x<6
    lamp.root.visible=lit&&night>.01
    if(lamp.root.visible)lamp.twinkle(time,night)
    if(chime.root.visible){
      if(time>=nextBreeze&&living.visible&&!document.hidden&&audio?.state==='running')sound(time,.29)
      chime.sway(time,time-lastRing)
    }
  }
  return {sync,update,ring,shots}
}
