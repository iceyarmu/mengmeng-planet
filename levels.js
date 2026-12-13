import * as T from 'three'
import {box,paint} from './art.js'

// Coordinates are [x,z]. The top surface determines the pickup height.
export const levels=[
  {
    name:'第一块小饼干', hint:'走近饼干就能收集', seconds:30,
    cookies:[[-2.6,2.2],[-.9,-.5],[2.5,2.2]], star:[-3.5,-1.8]
  },
  {
    name:'我会跳啦', hint:'边移动边跳上书和靠垫', seconds:40,
    cookies:[[-2,2.2],[-2.44,-1.44],[.6,-.55],[2.34,.42]], star:[3.5,2.7]
  },
  {
    name:'沙发探险', hint:'踩着书上茶几，从侧面跳上积木', seconds:60,
    cookies:[[.86,-.45],[-2.44,-1.44],[0,-3.1],[-4.78,.75],[4.4,.46]], star:[3.12,-3.4]
  },
  {
    name:'积木小山', hint:'从左往右，逐级跳上彩色积木', seconds:45,
    spawn:[-5,3.2], star:[.2,2.95], zoom:13, focusHeight:2.15,
    cookies:[[-3.6,2.95],[-1.7,2.95],[2.1,2.95],[4,2.95]],
    blocks:[[-3.6,2.95,.76],[-1.7,2.95,1.7],[.2,2.95,2.72],[2.1,2.95,3.78],[4,2.95,4.82]]
  },
  {
    name:'地板是岩浆', hint:'踩家具过岩浆，落地回到安全点', lava:true,
    spawn:[0,-3.1], star:[-4.78,.75], zoom:13, pitch:.83,
    cookies:[[-2.44,-1.44],[-2.1,2],[.1,2.9],[2.34,.42],[4.4,.46]],
    blocks:[[-2.1,2,1.14],[.1,2.9,1.44]]
  },
  {
    name:'扫地车小镇', theme:'town', hint:'跳上扫地机，搭车收集沿途饼干', seconds:35,
    spawn:[-5,0], star:[5,-1.55], cookies:[[-2,0],[0,0],[2,0],[5,0]], rideCookies:[0,0,0],
    islands:[[-5,0,3,5],[5,0,3,5]],
    rides:[{robot:true,x:-2.55,to:2.55,z:0,period:7}]
  },
  {
    name:'云端顺风车', theme:'sky', hint:'等云朵靠近，跳上去站稳再出发', seconds:55,
    spawn:[-5,0],star:[5,1.65],cookies:[[-1.7,0],[1.7,0],[5,0]],rideCookies:[0,1],
    islands:[[-5,0,2.8,4.8],[5,0,2.8,4.8]],
    rides:[{x:-1.7,z:-1.6,to:1.6,period:6},{x:1.7,z:1.6,to:-1.6,period:6}]
  },
  {
    name:'积木货运站',theme:'train',hint:'向右顶住木箱推到底，踩箱跳上高台',seconds:45,
    spawn:[-5,0],star:[4.2,-1.6],cookies:[[-3.7,0],[3.4,0],[5.5,1.45]],
    islands:[[0,0,13,6],[4.5,0,4,5,3.5]], crate:[-2,1.68]
  },
  {
    name:'城堡吊桥',theme:'castle',hint:'把木箱推上红按钮，沿木桥过河',seconds:50,
    spawn:[-5.8,0],star:[5,-1.8],cookies:[[-4.3,0],[0,0],[5,0]],
    islands:[[-4.6,0,4.6,5.6],[4.6,0,4.6,5.6]], crate:[-4.3,-3.1], bridge:[-2.3,2.3]
  },
  {
    name:'月光饼干宴',theme:'night',hint:'推箱架桥，走过桥再搭扫地机拿大饼干',seconds:55,
    spawn:[-6,0],star:[-5.8,-1.9],cookies:[[-2,0],[.1,0],[2.7,0],[5.5,0]],rideCookies:[null,null,0],
    islands:[[-5,0,3.8,5.6],[0,0,1.5,2.4],[5.6,0,2.8,4.4]],
    crate:[-4.75,-3.9], bridge:[-3.1,-.75],
    rides:[{robot:true,x:1.7,to:3.45,z:0,period:4}]
  }
]

export function makeStar(){
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
    const r=i%2 ? .165 : .36
    const a=i*Math.PI/5
    const x=r*Math.sin(a),y=r*Math.cos(a)
    if(i===0)shape.moveTo(x,y)
    else shape.lineTo(x,y)
  }
  shape.closePath()
  const geometry=new T.ExtrudeGeometry(shape,{depth:.06,bevelThickness:.035,bevelSize:.03,bevelSegments:3})
  return new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xffd625,emissive:0x995000}))
}

export function makeLava(scene){
  const map=paint(c=>{
    c.fillStyle='#ef4931'
    c.fillRect(0,0,512,512)
    for(let i=0;i<45;i++){
      const x=25+(i*73)%460, y=25+(i*91)%460
      c.beginPath()
      c.arc(x,y,4+(i%5)*3,0,Math.PI*2)
      c.fillStyle=i%2?'#ff892d':'#ffbb3c'
      c.fill()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(6,3)
  const lava=box(scene,new T.MeshBasicMaterial({map}),0,.06,1,38,.04,16,0)
  lava.castShadow=false
  return lava
}
