import * as T from 'three'
import {group,ball,box,disc} from './art.js'

// Route order: start, numbered lamps, optional gold star, sleeping rabbit.
function route(name,seconds,hint,pads,signals=[]){
  const xy=([x,z])=>[x,z]
  return {name,seconds,hint,pads,signals,theme:'dream',ordered:true,zoom:14,pitch:.72,
    spawn:xy(pads[0]),cookies:pads.slice(1,-2).map(xy),star:xy(pads.at(-2)),goal:xy(pads.at(-1))}
}
const spring='spring',soft='soft'
export const candy=[
  route('棉花糖码头',26,'按号码点灯，让虚线糖砖出现',[
    [-5,3],[-1,3],[2,0,1.5],[5,-3,2],[1,-3,2],[-3,-3,2]]),
  route('奶油回旋梯',25,'转过糖塔，逐层向上跳',[
    [5,3],[5,-1,1.5],[1,-3,2],[-3,-3,2.5],[-5,1,3],[-1,2,3.5]]),
  route('跳跳糖工厂',25,'踩黄色箭头弹上高台',[
    [-5,0],[-2,3,1,spring],[2,3,4],[5,0,3],[2,-3,2],[-2,-3]]),
  route('会融化的草莓',24,'粉色糖砖会融化，落脚后快跳',[
    [-5,3],[-2,0,1,soft],[-5,-3,1.5],[0,-3,2,soft],[4,-3,2],[5,1,2],[1,2]]),
  route('薄荷双峰',25,'连续两次弹上薄荷山',[
    [0,3],[-4,3,1,spring],[-5,-2,4],[-1,-2,2],[3,-3,1,spring],[5,1,4],[2,0,3]]),
  route('巧克力折线',23,'在两排糖砖之间来回穿梭',[
    [-5,-3],[-5,2,1,soft],[-2,-2,2],[0,2,2,soft],[3,-2,2.5],[5,2,3],[5,-1,1]]),
  route('蜂蜜长桥',22,'远跳时等快到最高点再跳一次',[
    [-5,3],[1,3,1,soft],[5,0,2],[0,-3,2,soft],[-5,-3,3],[-3,0,2],[1,0]]),
  route('樱桃滑道',22,'从高处落到粉色砖，接着弹跳',[
    [5,-3,4],[1,-3,3,soft],[-3,-3,1,spring],[-5,2,4],[-1,3,2,soft],[3,3],[2,0]]),
  route('糖霜迷宫',21,'在中央转弯，留意下一盏灯',[
    [0,0],[-4,2,1,soft],[-5,-2,2],[-1,-3,2,spring],[3,-2,4.6],[5,2,3,soft],[1,3,2]]),
  route('云上的生日会',20,'连跳两座糖塔，去叫醒小兔',[
    [-5,3],[-5,-2,1,spring],[0,-3,4],[5,-3,2,soft],[5,2,1,spring],[0,3,4],[0,0,2]])
].map(level=>({...level,land:'candy'}))
Object.assign(candy[9],{signals:[0,1,2],hint:'红幕停，绿灯跳，弹簧也要等绿灯'})

// Each signal runs perpendicular to the specified stretch of track.
export const aurora=[
  route('雪国始发站',21,'红幕封路，绿灯亮起再出发',[
    [-5,3],[0,3],[5,3],[5,-2],[0,-2],[-5,-2]],[0,1,2]),
  route('冰湖弯道',25,'接到小兔后，送回起点金环',[
    [-5,-3],[-5,2],[-1,3,1.5],[3,2,2],[5,-2,2],[1,-3,2]],[0,3]),
  route('北风车厢',24,'先低跳穿过黄杆，再空中补跳',[
    [5,2],[1,-1,1.5],[-3,2,2],[-5,-2,2.5],[0,-3,3],[4,-3,3]],[0,1,3]),
  route('融冰警报',24,'粉色车厢会消失，别停留',[
    [0,3],[-4,2,1,soft],[-5,-3,2],[0,-3,2,soft],[5,-3,2],[5,2],[1,0]],[1,2,4]),
  route('飞越雪松',23,'绿灯弹跳，接到小兔后返回起点',[
    [-5,2],[-1,3,1,spring],[4,2,4],[5,-3,3],[1,-2,2],[-3,-3],[-2,0]],[0,1,3]),
  route('银河换乘',23,'过黄杆再二跳，拿金星开终点',[
    [-5,0],[-2,-3],[2,-3,2],[5,0,2.5],[2,3,2],[-2,3,1,soft],[0,0]],[0,2,4]),
  route('星光急件',22,'从高台俯冲，再跃上终点',[
    [5,-3,3],[1,-3,2,soft],[0,2,1,spring],[-5,3,4],[-5,-2,2],[-2,0,1,spring],[3,2,4]],[0,1,2,4]),
  route('跨夜快线',21,'跨过长轨道，再送小兔回起点',[
    [-5,-3],[1,-3,1,soft],[5,1,2],[0,3,2,soft],[-5,2,3],[-2,-1,2],[1,0]],[0,2,3,4]),
  route('流星隧道',20,'交替穿越黄杆和光幕，收集金星',[
    [5,3],[5,-2,1,spring],[0,-3,4],[-5,-3,2,soft],[-5,2,1,spring],[-1,3,4],[0,0,3]],[0,1,2,3,4]),
  route('极光终点站',19,'点五盏灯、拿星星、带小兔回起点',[
    [-5,3],[-2,0,1,soft],[-5,-3,2],[0,-3,2,spring],[5,-2,4.5],[5,3,2,soft],[0,3,2],[1,0]],[0,1,2,3,4])
].map((level,i)=>({
  ...level,land:'aurora',gated:i>=5,window:1.65-i*.075,
  escort:[1,4,7,9].includes(i),keyStar:[5,8,9].includes(i),
  low:[[],[],[0],[1],[],[0,2],[0],[4],[0,3],[1,4]][i]
}))

export function landscape(root,level){
  const snow=level.land==='aurora'
  const glow=new T.MeshBasicMaterial({color:snow?0x92ffe5:0xfff2b0})
  box(root,snow?0x142254:0x89d8ff,0,4,-8,48,24,.4)
  box(root,snow?0x223469:0xffb9ce,0,-.58,0,48,.5,45)
  ball(root,glow,4,4,-7.6,1.25,1.25,.2)
  for(let i=0;i<25;i++){
    const x=i-12
    if(snow){
      const h=2.7+Math.sin(i*.47)
      for(let j=0;j<2;j++)ball(root,j?0x559cda:0x47dcca,x,h+j*.55,-7,.9,.44,.2)
    }else{
      ball(root,0xfffafa,x,1+Math.sin(i*.9),-6.7,1.55,1.14,1)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const x=side*(7.9+i%2),z=i*2-6
      const h=2+i%3*.74
      if(snow){
        for(let k=0;k<3;k++){
          const tree=new T.Mesh(new T.ConeGeometry(1.15-k*.24,h*.55,9),new T.MeshStandardMaterial({color:k===2?0xeaffff:0x257a87}))
          root.add(tree)
          tree.position.set(x,.7+k*h*.27,z)
        }
      }else{
        disc(root,0xfff6dd,x,h/2,z,.085,h)
        for(let k=0;k<12;k++){
          const a=k*Math.PI/6
          ball(root,k%2?0xff7198:0xfff4da,x+.45*Math.cos(a),h+.45*Math.sin(a),z,.25)
        }
        ball(root,0xffbc40,x,h,z,.38)
      }
    }
  }
  if(!snow)return
  for(const z of [-5.7,-5])box(root,0x83ccdd,0,.25,z,35,.09,.12)
  const train=group(root)
  for(let i=0;i<5;i++){
    const x=i*2
    box(train,i?0x317ab6:0xd84c53,x,1,-5.35,1.92,1,.9,.15)
    box(train,0xe2ffff,x,1.55,-5.35,2,.16,1.08)
    for(const s of [-1,1]){
      box(train,glow,x+s*.43,1.1,-4.88,.56,.39,.05)
      ball(train,0x323756,x+s*.52,.47,-4.96,.21,.21,.09)
    }
  }
  return train
}

// The current lamp activates the next crossing. A low arch allows one jump
// until the player clears it. The second jump remains available on the far side.
export function signalsFor(root,level){
  const gate=group(root)
  gate.visible=false
  const lamp=new T.MeshBasicMaterial({color:0xff2749})
  const screen=new T.MeshBasicMaterial({color:0xff1746,transparent:true,opacity:.22,depthWrite:false})
  const curtain=group(gate)
  const roof=group(gate)
  const half=1.85
  for(const side of [-1,1]){
    const x=half*side
    box(gate,0x363659,x,1.55,0,.12,3.1,.12)
    ball(gate,lamp,x,3.15,0,.22)
    for(let i=0;i<4;i++)box(gate,lamp,x,.48+i*.68,0,.16,.18,.16)
  }
  box(curtain,screen,0,3,0,half*2,6,.03,0)
  for(let i=0;i<8;i++)box(curtain,lamp,0,.45+i*.73,0,half*2,.039,.045,0)
  box(roof,0xffb625,0,3.55,0,half*2,.25,.38)
  for(let i=-4;i<=4;i++)box(roof,0x372b58,i*.39,3.55,0,.18,.27,.4,0).rotation.z=.42
  let edge,activated,low,open,remaining
  const center=new T.Vector3()
  const axis=new T.Vector3()
  function select(i,time){
    gate.visible=level.signals.includes(i)
    edge=i
    activated=time
    if(!gate.visible)return
    const [x,z,h=1]=level.pads[i]
    const [u,v,k=1]=level.pads[i+1]
    axis.set(u-x,0,v-z).normalize()
    low=level.low?.includes(i)
    center.set((x+u)/2,(low?h:Math.min(h,k))-.15,(z+v)/2)
    gate.position.copy(center)
    gate.rotation.y=Math.atan2(axis.x,axis.z)
    roof.visible=!!low
    move(time)
  }
  function move(time){
    if(!gate.visible)return
    const red=level.pads[edge][3]==='soft'?.67:1.15+(edge%3)*.23
    const green=level.window??1.55
    const phase=(time-activated)%(red+green)
    open=low||phase>=red
    remaining=open?red+green-phase:red-phase
    curtain.visible=!open
    lamp.color.set(low?0xffb625:!open?0xff244d:remaining<.3?0xffac25:0x16f683)
  }
  function hit(pos){
    if(!gate.visible)return false
    const x=pos.x-center.x,z=pos.z-center.z
    if(Math.abs(x*axis.z-z*axis.x)>half+.2||Math.abs(x*axis.x+z*axis.z)>.21)return false
    return low?pos.y-center.y>2.14:!open
  }
  function cue(){
    if(!gate.visible)return ''
    if(low)return '限高 · 过黄杆后再二跳'
    return (open?'通行 ':'等待 ')+remaining.toFixed(1)+'s'
  }
  return {select,move,hit,cue}
}
