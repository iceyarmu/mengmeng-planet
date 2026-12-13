import * as T from 'three'
import {windowView} from './home-lounge.js'

const width=640,height=320
const {sin,cos}=Math

function oval(c,x,y,w,h,color){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fill()
}
function triangle(c,x,y,w,h,color){
  c.fillStyle=color
  c.beginPath()
  c.moveTo(x-w,y)
  c.lineTo(x,y-h)
  c.lineTo(x+w,y)
  c.fill()
}
function sky(c,top,bottom,alpha){
  c.globalAlpha=alpha
  const wash=c.createLinearGradient(0,0,0,200)
  wash.addColorStop(0,top)
  wash.addColorStop(1,bottom)
  c.fillStyle=wash
  c.fillRect(0,0,width,height)
  c.globalAlpha=1
}

function landscape(c,time,night,weather,hour){
  const rain=weather==='rain',snow=weather==='snow'
  const warm=Math.max(0,1-Math.min(Math.abs(hour-6),Math.abs(hour-18))/2.5)
  sky(c,'#49b7f6','#ffefc4',1)
  sky(c,'#e5819e','#ffd172',warm)
  if(rain)sky(c,'#4e779d','#b2cdce',.9)
  if(snow)sky(c,'#74b0de','#e6f3ff',.9)
  sky(c,'#142551','#52548f',night)

  for(let i=0;i<46;i++){
    const x=(i*197)%width,y=(i*53)%167,r=1.7+sin(time*2+i)
    c.globalAlpha=night*(rain?.25:1)
    oval(c,x,y,r,r,'#fff5c1')
    if(i%6===0){
      oval(c,x,y,r*.42,r*3,'#fff5c1')
      oval(c,x,y,r*2.4,r*.42,'#fff5c1')
    }
  }
  c.globalAlpha=rain?.17:snow?.5:1
  const y=79+warm*(1-night)*97
  const daylight=T.MathUtils.clamp((hour-6)/12,0,1)
  const sunX=320-150*cos(Math.PI*(1-(1-daylight)**2))
  const x=T.MathUtils.lerp(sunX,470,night)
  const glow=c.createRadialGradient(x,y,31,x,y,94)
  glow.addColorStop(0,'#fff4ae94')
  glow.addColorStop(1,'#ffeba000')
  oval(c,x,y,94,94,glow)
  oval(c,x,y,34,34,'#fff8ca')
  for(const [dx,dy,r] of [[-17,-8,5],[6,17,7],[15,-15,3]]){
    c.globalAlpha=night*.44
    oval(c,x+dx,y+dy,r,r,'#e3c46d')
  }
  c.globalAlpha=1
  for(let i=0;i<6;i++){
    const u=(time*(4+i)+(i*263)%940)%940-150
    const v=(i*47)%138+26
    const size=rain?34:18
    const tint=rain?'#bacfe2':'#fff9ec'
    c.globalAlpha=(.82-.55*night)*(.66+.17*(i%3))
    c.beginPath()
    for(let j=-2;j<=2;j++){
      const r=size*(1.22-.16*Math.abs(j))
      c.moveTo(u+j*size+r,v)
      c.arc(u+j*size,v-6*cos(j*2),r,0,Math.PI*2)
    }
    c.fillStyle=tint
    c.fill()
  }
  c.globalAlpha=1
  oval(c,175,273,248,93,snow?'#b7dae9':'#72b7ba')
  oval(c,555,263,200,103,snow?'#9ac6e2':'#66a8b1')
  oval(c,381,300,198,104,snow?'#c6e3f0':'#92cbd0')
  c.fillStyle=snow?'#d4f3ff':'#80cddc'
  c.fillRect(0,229,width,91)
  for(let i=0;i<12;i++){
    oval(c,302+sin(i*11+time*.55)*97,235+i*6,12+7*sin(i*.5),1.5,'#eaf7dd')
  }
  oval(c,53,347,246,137,snow?'#f1f7ff':'#7abc78')
  oval(c,598,352,271,142,snow?'#edfaff':'#96c865')
  for(const [px,py] of [[86,229],[236,269],[139,249],[508,245],[580,222],[372,280]]){
    c.fillStyle='#754937'
    c.fillRect(px-4,py-20,8,21)
    for(let i=0;i<3;i++){
      triangle(c,px,py-7-16*i,25-i*4,36,'#418976')
      if(snow)triangle(c,px,py-15-16*i,20-i*4,30,'#fafcfe')
    }
  }
  const town=[[176,257],[104,281],[460,256],[536,274]]
  for(const [px,py] of town){
    c.fillStyle='#ffedc0'
    c.fillRect(px-25,py-42,50,42)
    c.fillStyle='#855246'
    c.fillRect(px+10,py-63,9,23)
    c.fillRect(px-5,py-22,10,22)
    triangle(c,px,py-40,33,29,'#d95f46')
    if(snow)triangle(c,px,py-47,29,25,'#fff')
    for(const side of [-1,1]){
      c.fillStyle='#7d94a3'
      c.fillRect(px+side*15-5,py-29,10,12)
    }
  }
  const haze=c.createLinearGradient(0,122,0,211)
  haze.addColorStop(0,'#19265600')
  haze.addColorStop(1,'#192656')
  c.globalAlpha=night*.76+(rain?.24*(1-night):0)
  c.fillStyle=haze
  c.fillRect(0,122,width,height)
  c.globalAlpha=Math.min(1,night+warm+(rain?.65:0))
  c.fillStyle='#ffce63'
  for(const [px,py] of town){
    for(const side of [-1,1])c.fillRect(px+side*15-5,py-29,10,12)
  }
  c.globalAlpha=1
}

function precipitation(c,t,weather){
  if(weather==='rain'){
    c.beginPath()
    for(let i=0;i<116;i++){
      const x=(i*129)%width,y=(i*101+t*(407+i%8*33))%370-40
      c.moveTo(x,y)
      c.lineTo(x-5,y+14+(i%4)*4)
    }
    c.strokeStyle='#cce9ffbc'
    c.lineWidth=2.5
    c.stroke()
    for(let i=0;i<24;i++){
      const x=(i*241)%width,y=(i*119+t*(4+i%6*4))%340-10
      oval(c,x,y,4,6,'#275a8766')
      oval(c,x-1,y-1,3,5,'#aee0f399')
      oval(c,x-2,y-3,1.3,2,'#ffffff')
    }
  }
  if(weather==='snow'){
    for(let i=0;i<115;i++){
      const r=1.9+(i%6)*.71
      const x=(i*243)%width+11*sin(t*1.4+i)
      const y=(i*117+t*(22+r*9))%340-10
      oval(c,x,y,r,r,'#ffffffe0')
    }
  }
}

// All four windows share one canvas upload, even when several rooms are in view.
export function createWeather(interiors){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  windowView(interiors[2],-5.76,0xe77653,0,Math.PI/2)
  windowView(interiors[3],5.76,0x2c9595,0,-Math.PI/2)
  const windows=interiors.map(room=>{
    const {view,frame}=room.userData.window
    view.color.set(0xffffff)
    view.map=map
    return frame
  })
  let last=-Infinity,previous
  function update(time,night,weather='sun',hour=12,camera){
    if(camera){
      windows[0].visible=windows[1].visible=camera.z>-5
      windows[2].visible=camera.x>-6
      windows[3].visible=camera.x<18
    }
    const interval=weather==='sun'?1/10:1/24
    if(time>=last&&time-last<interval&&previous===weather)return
    previous=weather
    last=time
    landscape(ctx,time,night,weather,hour)
    precipitation(ctx,time,weather)
    map.needsUpdate=true
  }
  update(0,0)
  return {update}
}
