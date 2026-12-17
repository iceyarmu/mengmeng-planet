import * as T from 'three'
import {box,ball,group,paint} from './art.js'
import {furnishLounge,furnishBedroom} from './home-lounge.js'
import {furnishKitchen,furnishStudy} from './home-studio.js'

export const rooms=[
  {name:'客厅',x:0,z:0,tint:0x85c4b5},
  {name:'卧室',x:12,z:0,tint:0xb6a0cf},
  {name:'厨房',x:0,z:10,tint:0xf0a373},
  {name:'书房',x:12,z:10,tint:0x83b7d0},
]
export function roomOf({x,z}){
  return rooms[(x>6?1:0)+(z>5?2:0)]
}

const trim=0xffebc7,wood=0xb57548
function frontDoor(root){
  const door=group(root,4.32,0,-4.82)
  box(door,wood,0,1.77,0,2.42,3.54,.16,.07)
  box(door,0x187776,0,1.68,.09,2.14,3.36,.15,.07)
  for(const x of [-.44,.44]){
    box(door,0x399888,x,.87,.19,.74,1.31,.08)
    for(const y of [2,2.73]){
      box(door,trim,x,y,.18,.88,.76,.08)
      box(door,0x99dbe0,x,y,.235,.72,.59,.04)
    }
  }
  ball(door,0xffcd49,.8,1.48,.29,.132)
  box(door,0xbb5844,0,.045,1,2.52,.065,1.33)
  for(let i=-4;i<=4;i++)box(door,trim,i*.24,.082,1,.076,.01,1.1)
}
function floorMaterial(style){
  const map=paint(ctx=>{
    if(style>=2){
      ctx.fillStyle='#ffefcf'
      ctx.fillRect(0,0,512,512)
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const colors=style===2?['#fff0d2','#f8c793']:['#ace4ce','#8cd6c1']
        ctx.fillStyle=colors[(i+j)%2]
        ctx.fillRect(i*128+2,j*128+2,124,124)
        if(style===3){
          ctx.fillStyle='#ffefcf'
          ctx.save()
          ctx.translate(i*128+64,j*128+64)
          ctx.rotate(Math.PI/4)
          ctx.fillRect(-12,-12,24,24)
          ctx.restore()
        }
      }
      return
    }
    ctx.fillStyle='#f4bc86'
    ctx.fillRect(0,0,512,512)
    for(let j=0;j<4;j++){
      ctx.fillStyle=(style===0?['#edb079','#f7bf83','#eaaa75','#f8bb82']:['#ae7353','#a36241','#96583f','#ba805a'])[j]
      ctx.fillRect(0,j*128,512,128)
      ctx.fillStyle=style===0?'#b8714e':'#743e30'
      ctx.fillRect(0,j*128,512,1.8)
      ctx.fillRect(j%2*256,j*128,2,128)
    }
    ctx.strokeStyle='#8c4f2820'
    for(let j=0;j<94;j++){
      ctx.beginPath()
      for(let i=0;i<=512;i+=8)ctx.lineTo(i,j*5.5+Math.sin(i*.0245+j*.71)*4)
      ctx.stroke()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(style>=2?3:3.5,style>=2?2.5:3)
  map.anisotropy=4
  return new T.MeshStandardMaterial({map})
}
function paperMaterial(style){
  if(style===0)return new T.MeshStandardMaterial({color:0xffe4b7})
  const map=paint(ctx=>{
    ctx.fillStyle=['','#ffc6d3','#a0e2e8','#6869a5'][style]
    ctx.fillRect(0,0,512,512)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      ctx.save()
      ctx.translate(40+128*i+j%2*48,64+128*j)
      ctx.fillStyle=style===3?'#ffe1a1':'#fff8ecba'
      if(style===1){
        for(let p=0;p<5;p++){
          ctx.rotate(Math.PI*.4)
          ctx.beginPath()
          ctx.ellipse(0,16,9,14,0,0,Math.PI*2)
          ctx.fill()
        }
        ctx.fillStyle='#ed8297'
        ctx.beginPath()
        ctx.arc(0,0,6,0,Math.PI*2)
        ctx.fill()
      }else if(style===2){
        ctx.strokeStyle='#fffbdfb0'
        ctx.lineWidth=6
        for(const y of [-6,9]){
          ctx.beginPath()
          ctx.moveTo(-32,y)
          ctx.bezierCurveTo(0,y-29,0,y+29,32,y)
          ctx.stroke()
        }
      }else{
        ctx.beginPath()
        for(let k=0;k<10;k++){
          const r=(k%2?10:22)*(i%2?.6:1)
          ctx.lineTo(Math.sin(k*Math.PI/5)*r,-Math.cos(k*Math.PI/5)*r)
        }
        ctx.fill()
        ctx.beginPath()
        ctx.arc(34,35,4,0,Math.PI*2)
        ctx.fill()
      }
      ctx.restore()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.MeshStandardMaterial({map})
}
function wall(root,x,z,width,rotation,tint,opening,faces){
  const panel=group(root,x,0,z)
  panel.rotation.y=rotation
  function segment(center,w){
    box(panel,0xffe4b7,center,2.35,0,w,4.7,.17,0)
    for(const {side,room} of faces){
      const geometry=new T.PlaneGeometry(w,3)
      const uv=geometry.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*w/3)
      const face=new T.Mesh(geometry,room.material)
      face.position.set(center,3.1,.086*side)
      face.rotation.y=side===1?0:Math.PI
      face.receiveShadow=true
      room.faces.push(face)
      panel.add(face)
    }
    box(panel,tint,center,.76,0,w,1.52,.204,0)
    for(const y of [.135,1.51,4.65])box(panel,trim,center,y,0,w,.16,.24,.028)
    for(let i=.45;i<w;i+=.75)box(panel,tint,center-w/2+i,.78,0,.045,1.32,.228,0)
  }
  if(opening){
    for(const side of [-1,1]){
      segment(side*(width+3.4)/4,(width-3.4)/2)
      box(panel,wood,side*1.68,1.77,0,.14,3.54,.28)
    }
    box(panel,trim,0,4.11,0,3.42,1.24,.2)
    box(panel,wood,0,3.49,0,3.62,.17,.31)
  }else segment(0,width)
  panel.traverse(mesh=>mesh.castShadow=false)
  return panel
}

export function buildHome(scene){
  const solid=[]
  const places={}
  const walls=[]
  const interiors=[]
  const floors=[0,1,2,3].map(floorMaterial)
  const papers=[0,1,2,3].map(paperMaterial)
  const themes=rooms.map(({x,z})=>({
    faces:[],material:papers[0],ground:box(scene,floors[0],x,-.141,z,12,.28,10,0)
  }))
  function applyDesign(design){
    themes.forEach(({faces,ground},i)=>{
      ground.material=floors[design?.floors?.[i]]??floors[0]
      for(const face of faces)face.material=papers[design?.walls?.[i]]??papers[0]
    })
  }
  for(const [i,room] of rooms.entries()){
    const {x,z,tint}=room
    const root=group(scene,x,0,z)
    interiors.push(root)
    function register(id,target,label,pose){
      const [ax,az]=target.approach
      const item=solid.find(b=>Math.abs(b.x-x-target.x)<b.hw&&Math.abs(b.z-z-target.z)<b.hd)
      const slots=target.slots?target.slots.map(s=>({
        x:x+s.x,y:s.y||0,z:z+s.z,yaw:s.yaw||0,
        approach:new T.Vector3(x+s.approach[0],0,z+s.approach[1])
      })):null
      const lounge=target.lounge?{
        x:x+target.lounge.x,y:target.lounge.y||0,z:z+target.lounge.z,yaw:target.lounge.yaw||0,
        approach:new T.Vector3(x+target.lounge.approach[0],0,z+target.lounge.approach[1])
      }:null
      places[id]={id,label,pose,room,x:x+target.x,z:z+target.z,y:target.y||0,
        bounds:item??{x:x+target.x,z:z+target.z,hw:1.25,hd:.5},
        yaw:target.yaw||0,approach:new T.Vector3(x+ax,0,z+az),slots,lounge}
    }
    function block(dx,dz,w,d){
      solid.push({x:x+dx,z:z+dz,hw:w/2,hd:d/2})
    }
    if(i===0){
      const {sofa,tv}=furnishLounge(root,block)
      register('sofa',sofa,'坐沙发','sit')
      register('tv',tv,'打开电视')
      frontDoor(root)
      register('door',{x:4.32,z:-4.82,approach:[4.32,-3.15]},'开门出发')
    }
    if(i===1){
      const {bed}=furnishBedroom(root,block)
      register('bed',bed,'上床睡觉','sleep')
    }
    if(i===2){
      const {stove,dining}=furnishKitchen(root,block)
      register('stove',stove,'掌勺做饭','cook')
      register('dining',dining,'坐早餐桌','sit')
    }
    if(i===3){
      const {desk,nook}=furnishStudy(root,block)
      register('desk',desk,'读书','read')
      register('nook',nook,'躺阅读角','lounge')
    }
    function addWall(axis,fixed,opening){
      const across=axis==='z'
      const side=fixed<room[axis]?1:-1
      const faces=[{room:themes[i],side}]
      if(opening)faces.push({room:themes[i-(across?2:1)],side:-side})
      const panel=wall(scene,across?x:fixed,across?fixed:z,across?12:10,across?0:Math.PI/2,tint,opening,faces)
      walls.push({axis,fixed,panel})
    }
    addWall('z',z-5,z>0)
    addWall('x',x-6,x>0)
    if(x>0)addWall('x',18,false)
    if(z>0)addWall('z',15,false)
  }
  for(const center of [0,12]){
    for(const side of [-1,1])solid.push({x:center+side*3.8,z:5,hw:2.2,hd:.1})
  }
  for(const center of [0,10]){
    for(const side of [-1,1])solid.push({x:6,z:center+side*3.3,hw:.1,hd:1.7})
  }
  const furniture=new Map()
  function clear(x,z,layout=furniture){
    for(const b of layout.values()){
      if(Math.abs(x-b.x)<b.hw+.405&&Math.abs(z-b.z)<b.hd+.405)return false
    }
    return x>=-5.45&&x<=17.45&&z>=-4.45&&z<=14.45&&
      !solid.some(b=>Math.abs(x-b.x)<b.hw+.405&&Math.abs(z-b.z)<b.hd+.405)
  }
  function relocate(pos){
    if(clear(pos.x,pos.z))return false
    const room=roomOf(pos)
    let best=Infinity,tx,tz
    for(let x=room.x-5.25;x<=room.x+5.25;x+=.25){
      for(let z=room.z-4.25;z<=room.z+4.25;z+=.25){
        const d=(pos.x-x)**2+(pos.z-z)**2
        if(d<best&&clear(x,z)){best=d;tx=x;tz=z}
      }
    }
    if(!Number.isFinite(best))return false
    pos.x=tx
    pos.z=tz
    return true
  }
  function cutaway(camera,focus){
    for(const {axis,fixed,panel} of walls){
      panel.visible=(camera[axis]-fixed)*(focus[axis]-fixed)>0
    }
    interiors.forEach((obj,i)=>{
      const {x,z}=rooms[i]
      const beyondX=x===0 ? focus.x>6.1&&camera.x<6 : focus.x<5.9&&camera.x>6
      const beyondZ=z===0 ? focus.z>5.1&&camera.z<5 : focus.z<4.9&&camera.z>5
      obj.visible=!beyondX&&!beyondZ
    })
  }
  return {places,interiors,cutaway,clear,applyDesign,relocate,furniture,solid}
}

// Cache one walkability grid per layout and smooth paths across open floor.
export function navigatorFor(clear){
  const width=49
  const cells=Array.from({length:width*41},(_,i)=>{
    const x=i%width/2-6,z=Math.floor(i/width)/2-5
    return clear(x,z)?new T.Vector3(x,0,z):null
  })
  function direct(a,b){
    const steps=Math.ceil(a.distanceTo(b)/.09)
    for(let i=1;i<=steps;i++){
      if(!clear(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false
    }
    return true
  }
  function nearest(point){
    let best=-1,dist=Infinity
    cells.forEach((cell,i)=>{
      if(!cell)return
      const d=cell.distanceToSquared(point)
      if(d<dist){best=i;dist=d}
    })
    return best
  }
  function path(a,b){
    if(!clear(b.x,b.z))return []
    if(direct(a,b))return [b]
    const start=nearest(a),end=nearest(b)
    const queue=[start],parents=new Map([[start,null]])
    for(let i=0;i<queue.length&&!parents.has(end);i++){
      const cell=queue[i]
      for(const n of [cell-1,cell+1,cell+width,cell-width]){
        if(!cells[n]||parents.has(n))continue
        queue.push(n)
        parents.set(n,cell)
      }
    }
    if(!parents.has(end))return []
    const route=[b]
    for(let i=end;i!==null;i=parents.get(i))route.unshift(cells[i])
    const result=[]
    let current=a
    for(let i=0;i<route.length;i++){
      if(i+1<route.length&&direct(current,route[i+1]))continue
      result.push(route[i])
      current=route[i]
    }
    return result
  }
  return {direct,path}
}
