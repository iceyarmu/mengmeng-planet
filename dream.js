import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {covers} from './playset.js'
import {landscape,signalsFor} from './journeys.js'

// Each cushion uses [x,z,height,type,width,depth]. Types change the landing behavior.
export const dreams=[
  {
    name:'会飞的小熊',hint:'跳起后再按跳跃，空中还能跳一次',seconds:23,
    spawn:[-5,1],cookies:[[0,1],[5,1]],star:[0,-3],goal:[5,-2],
    pads:[[-5,1],[0,1,3],[0,-3,3],[5,1,2],[5,-2,2]]
  },
  {
    name:'弹簧床',hint:'在黄色箭头上起跳，飞上高床',seconds:22,
    spawn:[-5,2],cookies:[[-2,2],[3,2],[3,-2]],star:[-.6,-2],goal:[-5,-2],
    pads:[[-5,2],[-2,2,1,'spring'],[3,2,4.45],[3,-2,3.3],[-.6,-2,2.5],[-5,-2]]
  },
  {
    name:'棉花糖快跑',hint:'粉色枕头踩过就塌，连续跳过去',seconds:19,
    spawn:[-5,2.6],cookies:[[-2,0],[1,2.6],[4,0]],goal:[1,-3],star:[5,-3],
    pads:[[-5,2.6],[-2,0,1,'soft'],[1,2.6,1,'soft'],[4,0,1,'soft'],[5,-3],[1,-3,2]]
  },
  {
    name:'床底秘密通道',hint:'走进紫色圆环，穿越到对面的床',seconds:24,
    spawn:[-5,2],cookies:[[-5,-2.5],[5,2.5],[5,-2.5]],star:[1,-2.5],goal:[1,2.5],
    portals:[[-5,-2.5],[5,2.5]],
    pads:[[-5,2],[-5,-2.5,2],[5,2.5],[5,-2.5,2],[1,-2.5,3],[1,2.5,2]]
  },
  {
    name:'闹钟大作战',hint:'跳过红色时针，两边的灯都要拿',seconds:20,
    spawn:[0,3],cookies:[[-4,0],[4,0]],star:[0,0],goal:[0,-3],
    clock:1.32,pads:[[0,0,1,'bed',10,8]]
  },
  {
    name:'星光八音盒',hint:'按数字顺序点灯，听完这段旋律',seconds:24,
    ordered:true,spawn:[0,0],cookies:[[-4,-2],[0,2.6],[4,-2],[0,-3]],goal:[0,0],star:[4,2.5],
    pads:[[0,0],[-4,-2,2],[0,2.6,1.4],[4,-2,2],[0,-3,2],[4,2.5]]
  },
  {
    name:'两条回家路',hint:'先拿两侧的灯，黄色床能弹到对岸',seconds:22,
    spawn:[0,3],cookies:[[-4,2],[4,2],[-4,-2],[4,-2]],star:[0,0],goal:[0,-3],
    pads:[[0,3],[-4,2,1,'spring'],[4,2,1,'spring'],[-4,-2,4.25],[4,-2,4.25],[0,0,2,'soft'],[0,-3,2]]
  },
  {
    name:'倒计时列车',hint:'穿过圆环后连续跳，别在粉色床上停',seconds:18,
    spawn:[-5,2.5],cookies:[[-1,2.5],[3,2.5],[5,-2.5],[1,-2.5]],star:[-2,-2.5],goal:[-5,-2.5],
    portals:[[3,2.5],[5,-2.5]],
    pads:[[-5,2.5],[-1,2.5,2,'soft'],[3,2.5,3],[5,-2.5],[1,-2.5,2,'soft'],[-2,-2.5,2,'soft'],[-5,-2.5,3]]
  },
  {
    name:'午夜的钟声',hint:'按顺序点灯，时针靠近就跳',seconds:22,
    clock:-1.7,ordered:true,spawn:[-4,2.5],cookies:[[4,2.5],[-4,-2.5],[4,-2.5]],star:[0,0],goal:[-4,2.5],
    pads:[[0,0,1,'bed',11,8]]
  },
  {
    name:'天亮前的约定',hint:'弹上高床，穿过星门，再跨过碎枕头',seconds:21,pitch:.96,
    ordered:true,spawn:[-5,2.5],cookies:[[-2,2.5],[3,2.5],[5.95,-2.5],[1,-2.5],[-2,-2.5]],
    star:[5.4,2.5],goal:[-5,-2.5],portals:[[3,2.5],[5.95,-2.5]],
    pads:[[-5,2.5],[-2,2.5,1,'spring'],[3,2.5,4.5],[5.4,2.5,4.5],[5.95,-2.5],[1,-2.5,2,'soft'],[-2,-2.5,3,'soft'],[-5,-2.5,4]]
  }
].map(level=>({theme:'dream',zoom:14.2,pitch:.76,...level}))

function bunny(parent){
  const toy=group(parent)
  const cream=0xfff3dc
  ball(toy,cream,0,.39,0,.36,.43,.3)
  ball(toy,cream,0,.94,0,.48,.44,.39)
  const eyes=[]
  for(const s of [-1,1]){
    ball(toy,cream,s*.2,1.43,0,.13,.39,.12).rotation.z=-s*.21
    ball(toy,0xf29ba2,s*.2,1.46,.063,.077,.27,.074).rotation.z=-s*.21
    eyes.push(ball(toy,0x462937,s*.18,.97,.36,.054,.012,.04))
    ball(toy,0xffa7a2,s*.28,.86,.31,.075,.038,.034)
    ball(toy,cream,s*.23,.13,.17,.165,.14,.2)
  }
  ball(toy,0xbc5972,0,.88,.4,.064,.04,.04)
  disc(toy,0xf84e75,0,.61,0,.365,.12)
  toy.userData.eyes=eyes
  return toy
}

export function dreamStage(scene,level){
  const root=group(scene)
  const surfaces=[]
  const train=level.land?landscape(root,level):null
  const gate=level.signals?.length?signalsFor(root,level):null
  if(!level.land){
    const dark=!!level.clock
    const glow=new T.MeshBasicMaterial({color:0xffe79d})
    const wall=dark?0x33326e:level.portals?0x3a7498:level.ordered?0x9a537f:0x786abb
    box(root,wall,0,4,-6.5,42,18,.4)
    box(root,dark?0x242251:0x524697,0,-.48,0,44,.6,44)
    ball(root,glow,-2,3.6,-6,.99,.99,.12)
    ball(root,wall,-1.66,3.84,-5.9,.88,.88,.12)
    for(let i=0;i<53;i++)ball(root,glow,10*Math.sin(i*13),.3+(i*17%53)*.13,-6.18,.027+i%4*.014)
    for(const s of [-1,1]){
      for(let i=0;i<6;i++)box(root,i%2?0x644795:0x9864bd,s*(5.8+i*.5),3,-5.97,.7,8,.73,.3)
      for(let j=0;j<7;j++)ball(root,0xbcb4ed,s*(7.6+.4*Math.cos(j)),.05,j*1.6-4.5,1.25,.77,1.33)
    }
    for(let i=0;i<17;i++){
      const x=i*.74-5.92
      const length=.6+1.32*Math.abs(Math.sin(i*.76))
      disc(root,0xd6acc9,x,6-length/2,-5.8,.012,length)
      ball(root,glow,x,6-length,-5.8,.095)
    }
    if(level.clock){
      disc(root,0xf3be61,0,1.01,0,3.89,.034)
      disc(root,0x34618d,0,1.03,0,3.69,.035)
    }
  }
  const colors={spring:0xffb532,soft:0xfa7199,bed:level.land==='aurora'?0x589ee1:level.land==='candy'?0x97d956:0x52c7c6}
  for(const [x,z,h=1,type='bed',w=2.4,d=2.35] of level.pads){
    const node=group(root,x,h,z)
    box(node,0x684b8d,0,-.7,0,w-.1,.53,d-.1,.23)
    box(node,colors[type],0,-.27,0,w,.54,d,.24)
    box(node,0xffe9bc,0,-.43,0,w+.01,.066,d+.01)
    if(!level.clock){
      for(let i=-3;i<=3;i++){
        for(const side of [-1,1]){
          box(node,0xfff4df,i*.27,.006,side*.89,.15,.018,.038)
        }
      }
    }
    if(type==='spring'){
      for(const side of [-1,1])box(node,0xfff9df,side*.27,0,0,.82,.055,.19).rotation.y=-side*.62
    }
    if(type==='soft'){
      for(const side of [-1,1])box(node,0xffefc4,0,0,0,1.3,.05,.17).rotation.y=side*.72
    }
    surfaces.push({x,z,h,w,d,type,node})
  }
  function point([x,z]){
    return new T.Vector3(x,surfaces.find(p=>covers(p,x,z)).h,z)
  }
  const goal=point(level.goal)
  const toy=bunny(root)
  toy.position.copy(goal)
  const halo=disc(root,0xfcd456,goal.x,goal.y+.03,goal.z,.72,.06)
  const doors=(level.portals??[]).map(coords=>{
    const center=point(coords)
    const gate=group(root,center.x,center.y+1.03,center.z)
    for(const [r,color] of [[.99,0x951bfe],[.88,0xffceff]]){
      gate.add(new T.Mesh(new T.TorusGeometry(r,.078,8,40),new T.MeshBasicMaterial({color})))
    }
    return center
  })
  const clock=group(root,0,1.21,0)
  if(level.clock){
    box(clock,0xf5383d,2.32,0,0,4.65,.28,.28,.1)
    ball(clock,0xffbb33,0,0,0,.32)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      box(root,0xfff4ce,3.75*Math.sin(a),1.02,3.75*Math.cos(a),.14,.045,.38).rotation.y=a
    }
  }
  let locked=false
  const gated=level.land==='candy'||level.gated
  function unlock(count,time=0){
    gate?.select(count,time)
    if(!gated)return
    surfaces.forEach((p,i)=>{
      if(i<2)return
      const active=i<=count+1||count===level.cookies.length
      if(active===p.enabled||p.until)return
      p.enabled=p.node.visible=active
      p.outline.visible=!active
    })
  }
  if(gated)for(const p of surfaces.slice(2)){
    const outline=group(root,p.x,p.h,p.z)
    for(const side of [-1,1])for(let i=-2;i<=2;i++){
      box(outline,0xffefa4,i*.44,0,side, .26,.07,.07)
      box(outline,0xffefa4,side,0,i*.44,.07,.07,.26)
    }
    p.outline=outline
  }
  function wake(awake){
    for(const eye of toy.userData.eyes)eye.scale.y=awake ? .068 : .012
    toy.rotation.x=awake?0:.24
  }
  const home=point(level.spawn)
  let escorting=false
  function escort(){
    escorting=true
    halo.position.copy(home)
    halo.position.y+=.04
    toy.scale.setScalar(.68)
    gate?.select(-1,0)
  }
  function reset(){
    escorting=false
    toy.scale.setScalar(1)
    toy.position.copy(goal)
    halo.position.copy(goal)
    halo.position.y+=.03
    wake(false)
    locked=false
    for(const p of surfaces){
      p.enabled=p.node.visible=true
      p.until=0
      p.node.rotation.z=0
      if(p.outline)p.outline.visible=false
    }
  }
  function move(time,pos){
    if(escorting)toy.position.set(pos.x+.62,pos.y+1.22+.13*Math.sin(time*6),pos.z)
    if(train)train.position.x=15-time*2.4%38
    gate?.move(time)
    clock.rotation.y=-time*(level.clock??0)
    toy.rotation.z=Math.sin(time*2)*.08
    halo.scale.setScalar(1+.09*Math.sin(time*5))
    for(const p of surfaces){
      if(!p.until)continue
      if(time>=p.until){
        p.enabled=p.node.visible=true
        p.until=0
      }else{
        p.enabled=p.node.visible=p.until-time>1.8
        p.node.rotation.z=.055*Math.sin(time*40)
      }
    }
  }
  function contact(pos,time){
    const padIndex=surfaces.findIndex(p=>p.h===pos.y&&covers(p,pos.x,pos.z))
    const pad=surfaces[padIndex]
    if(pad?.type==='soft'&&!pad.until){
      const gatedRed=level.signals?.includes(padIndex)&&!level.low?.includes(padIndex)
      pad.until=time+(gatedRed?3.25:2.85)
    }
    const i=doors.findIndex(p=>p.distanceTo(pos)<.66)
    if(i<0||!pad)locked=false
    if(i>=0&&pad&&!locked){
      locked=true
      return doors[1-i]
    }
  }
  function hit(pos){
    if(gate?.hit(pos))return true
    if(!level.clock||pos.y>1.48)return false
    const a=-clock.rotation.y
    const along=pos.x*Math.cos(a)+pos.z*Math.sin(a)
    return along>.42&&along<4.85&&Math.abs(pos.z*Math.cos(a)-pos.x*Math.sin(a))<.35
  }
  return {root,goal,surfaces,rides:[],reset,move,contact,hit,wake,unlock,gate,home,escort,get escorting(){return escorting}}
}
