import * as T from 'three'
import {ball,box,disc,group,paint} from './art.js'
import {names,readSave,recordBayWonder,addBond,addDiaryEntry,recordTrip} from './world-save.js'

const {sin,cos,PI,hypot,atan2,abs,max,min}=Math
const clamp=T.MathUtils.clamp

// All 24 discoverable interactive wonders across Mengmeng Bay's 9 zones.
export const BAY_WONDERS=[
  {id:'bell',name:'敲响码头铜铃',place:'风铃码头',icon:'🔔',x:1.74,z:4.28,r:2.75,prompt:'敲响码头铜铃'},
  {id:'boat',name:'乘帆船海上兜风',place:'风铃码头',icon:'⛵',x:6.3,z:5.5,r:3.6,prompt:'乘帆船兜风'},
  {id:'interior',name:'推门探访海湾小屋',place:'小镇/椰风岛/农舍',icon:'🏡',x:-4.9,z:-1.6,r:0,prompt:''},
  {id:'shop',name:'逛海风杂货铺',place:'海风小镇',icon:'🛍️',x:-9.5,z:6.7,r:0,prompt:''},
  {id:'lighthouse',name:'登灯塔开光束鸣雾笛',place:'灯塔岬',icon:'🚨',x:9.6,z:-8.6,r:2.85,prompt:'登上灯塔观景台'},
  {id:'windmill',name:'风车露台与上升气流',place:'风车花田',icon:'🌀',x:-7,z:-58.8,r:3.2,prompt:'启动风车气流 / 上露台'},
  {id:'hives',name:'品尝野花蜂蜜',place:'风车花田',icon:'🍯',x:-21.1,z:-65.0,r:2.8,prompt:'品尝野花蜂蜜'},
  {id:'haycart',name:'干草车弹跳打滚',place:'风车花田',icon:'🌾',x:16.65,z:-49.6,r:2.8,prompt:'跳进干草车'},
  {id:'picnic',name:'樱花树下围坐野餐',place:'樱花岛',icon:'🧺',x:47.5,z:-5.8,r:3.1,prompt:'坐上樱花野餐毯'},
  {id:'pavilion',name:'摇响樱花亭风铃',place:'樱花岛',icon:'🌸',x:62,z:-31,r:4.2,prompt:'摇响樱花亭风铃'},
  {id:'lantern',name:'点亮樱花石灯笼',place:'樱花岛',icon:'🏮',x:45,z:-10,r:0,prompt:''},
  {id:'campfire',name:'松果山围炉烤棉花糖',place:'松果山',icon:'🔥',x:-66,z:-10,r:3.3,prompt:'坐木桩烤棉花糖'},
  {id:'tent',name:'钻进松果山露营帐篷',place:'松果山',icon:'⛺',x:-69.8,z:-10.2,r:0,prompt:''},
  {id:'telescope',name:'望远镜眺望全湾',place:'松果山',icon:'🔭',x:-64,z:-39,r:2.65,prompt:'用望远镜眺望海湾'},
  {id:'sandcastle',name:'放响沙堡礼花',place:'蜜糖沙洲',icon:'🏰',x:-56,z:42.8,r:3.3,prompt:'放响沙堡礼花'},
  {id:'lounger',name:'躺上沙滩椅晒太阳',place:'蜜糖沙洲/椰风岛',icon:'⛱️',x:-58,z:54,r:0,prompt:''},
  {id:'surfboard',name:'脚踩冲浪板踏浪飞跃',place:'椰风岛/码头/杂货铺',icon:'🏄',x:48.0,z:49.3,r:3.0,prompt:'领取冲浪板去踏浪'},
  {id:'grotto',name:'向珊瑚石窟许愿',place:'珊瑚湾',icon:'🪸',x:-7,z:73.45,r:3.5,prompt:'向珊瑚石窟许愿'},
  {id:'beachball',name:'沙滩踢飞充气球',place:'蜜糖沙洲/贝壳岛',icon:'🏖️',x:14.8,z:9.2,r:0,prompt:''},
  {id:'treeShake',name:'摇树摘橘子与椰子',place:'小镇/椰风岛',icon:'🥥',x:-6.85,z:7.7,r:0,prompt:''},
  {id:'flower',name:'采鲜花编织3D花环',place:'码头/花田/樱花岛',icon:'🌼',x:-1.87,z:12.64,r:0,prompt:''},
  {id:'dandelion',name:'吹蒲公英与拨草寻四叶草',place:'灯塔岬/全湾草坡',icon:'🍀',x:7.2,z:-10.2,r:0,prompt:''},
  {id:'mushroom',name:'踩松果山弹性大蘑菇',place:'松果山/山顶花园',icon:'🍄',x:-50.5,z:-13.8,r:0,prompt:''},
  {id:'ore',name:'敲采海湾闪亮矿石晶簇',place:'海礁/拱门/石窟',icon:'💎',x:6.4,z:-6.05,r:0,prompt:''}
]

// All 5 parasol clusters -> 10 actual striped beach loungers across Sugar Sandbar & Coconut Island!
const PARASOLS=[
  [-58,54],[-52,56],[-34,53], // 蜜糖沙洲
  [35,53],[55,37]             // 椰风岛
]
const BEACH_LOUNGERS=[]
for(const [px,pz] of PARASOLS){
  for(const side of [-1,1]){
    BEACH_LOUNGERS.push({px,pz,side,x:px+side*.72,z:pz,twinX:px-side*.72,twinZ:pz})
  }
}

// 2 Pine Mountain camping tents (crawl in to nap!)
const CAMP_TENTS=[
  {id:'tent-0',x:-69.8,z:-10.2,lieX:-69.8,lieZ:-12.0,name:'暖橘露营帐篷'},
  {id:'tent-1',x:-64.86,z:-14.2,lieX:-64.86,lieZ:-15.8,name:'松绿露营帐篷'}
]

// 11 Stone lanterns on Cherry Blossom Island
const STONE_LANTERNS=[
  [42,-16],[45,-10],[49,-21],[55,-26],[60,-25],[65,-26],
  [57,-34],[53,-37],[57,-10],[62,-9],[67,-32]
]

// 3 Vermilion Torii Gates on Cherry Blossom Island
const TORII_GATES=[[38,-11],[47,-39],[54,-4]]

// Shakeable fruit trees (citrus in town + palms on beaches)
const FRUIT_TREES=[
  [-6.85,7.7,'orange'],[-11,8.1,'orange'],[3.52,-1.5,'orange'],[-12,-7,'orange'],[15.4,7.7,'orange'],
  [-50,29,'coconut'],[-32,34,'coconut'],[-26,52,'coconut'],
  [22,37,'coconut'],[26,53,'coconut'],[37,28,'coconut'],[50,29,'coconut'],[47,61,'coconut'],
  [-11,62,'coconut'],[9,72,'coconut'],[7,61,'coconut']
]

// Pier barrels
const PIER_BARRELS=[[-1.72,9.2],[1.71,3.0]]

const GROTTO_WISHES=[
  '珊瑚石窟传来温柔回声：「愿每一次出海，都有晴朗的风与等你回家的灯。」',
  '粉红珊瑚闪了闪光：「你今天捡到的快乐，海浪已经替你悄悄记下来啦！」',
  '石窟里荡起一阵浪花旋律：「和毛绒伙伴并肩看过的风景，永远不会褪色 ♥」',
  '贝壳般的回音轻轻回应：「站上冲浪板跃过浪花，整个海湾都在为你喝彩！」'
]

const PET_BAY_LINES=[
  ['海风把帽子吹得鼓鼓的，牵着我一起逛遍每个小岛吧！','哈哈，被摸头更有力气去冲浪啦 ♥'],
  ['别担心，这片海湾的每一座桥我都陪你稳稳走过去。','嗯~海风暖呼呼的，谢谢你的摸摸。'],
  ['汪呜！闻到沙滩球和蜂蜜面包的味道啦！','耳朵被海风吹得飘起来了，好开心 ♥'],
  ['嘻嘻，宝宝熊也想一起躺沙滩椅晒太阳！','软乎乎的摸摸~再陪我多玩一会儿嘛！'],
  ['这里的阳光和浪声，比悉尼港还要温柔呢 ♥','红丝带被海风吹得飘呀飘，回到大家身边真好~']
]

const SCOPE_LANDMARKS=[
  {name:'风车花田 · 大风车',x:-7,z:-62},
  {name:'樱花岛 · 樱花亭',x:62,z:-31},
  {name:'灯塔岬 · 红白灯塔',x:9.6,z:-11},
  {name:'风铃码头与海风小镇',x:-2,z:2},
  {name:'蜜糖沙洲 · 黄金沙堡',x:-56,z:40},
  {name:'椰风岛 · 彩色小屋',x:45,z:44},
  {name:'珊瑚湾 · 玫瑰石窟',x:-7,z:73}
]

function beachBallTexture(){
  const tex=paint(c=>{
    const stripes=['#ff5975','#fff8e6','#2ec4d6','#ffbf36','#fff8e6','#5d8bf4']
    const w=512/stripes.length
    stripes.forEach((col,i)=>{
      c.fillStyle=col
      c.fillRect(i*w,0,w+1,512)
    })
    c.fillStyle='#fffaf0'
    c.fillRect(0,0,512,56)
    c.fillRect(0,456,512,56)
    c.strokeStyle='#ffffffaa'
    c.lineWidth=6
    c.beginPath();c.moveTo(0,256);c.lineTo(512,256);c.stroke()
  })
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

function buildSurfboardMesh(){
  const board=new T.Group()
  // Sleek striped surfboard with nose stripe & dorsal fin!
  const deck=ball(board,0x17b9cb,0,0,0,.44,.075,1.28)
  deck.castShadow=false
  ball(board,0xfff6d8,0,.045,0,.15,.045,1.12).castShadow=false
  ball(board,0xff5f7c,0,.048,.58,.24,.042,.26).castShadow=false
  ball(board,0xffcb45,0,.048,-.56,.22,.042,.24).castShadow=false
  // Tail fin underneath
  box(board,0xff5f7c,0,-.1,-.72,.04,.18,.24,0).castShadow=false
  return board
}

export function createBayInteract({
  scene,bear,party,pals,boats,solids,floor,ground,deckAt,limit,
  fx,sound,say,onEat,onSit,onBounce,onWonderChange,onSurfUi,playerIndex
}){
  const root=group(scene)
  const discovered=new Set(readSave().bayWonders??[])
  const seaLevel=-.69

  function unlockWonder(id,diaryText){
    const isNew=!discovered.has(id)
    if(isNew){
      discovered.add(id)
      recordBayWonder(id)
      const meta=BAY_WONDERS.find(w=>w.id===id)
      if(meta){
        addDiaryEntry({icon:meta.icon,actorId:playerIndex,text:diaryText||`在海湾的${meta.place}体验了「${meta.name}」！`})
        recordTrip('bay',meta.name)
      }
      onWonderChange?.(discovered)
    }else{
      const meta=BAY_WONDERS.find(w=>w.id===id)
      if(meta)recordTrip('bay',meta.name)
    }
    return isNew
  }

  // ===== 1. Glowing interactive landmark markers =====
  const markerGeo=new T.OctahedronGeometry(.22,0)
  const ringGeo=new T.TorusGeometry(.36,.038,8,24)
  const markers=[]
  for(const spot of BAY_WONDERS){
    if(!spot.prompt||spot.id==='boat')continue
    const y=Math.max(0,floor(spot.x,spot.z))
    const m=group(root,spot.x,y+1.85,spot.z)
    const mat=new T.MeshBasicMaterial({color:discovered.has(spot.id)?0x8ef5da:0xffd85e,transparent:true,opacity:.9})
    const gem=new T.Mesh(markerGeo,mat)
    const halo=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55}))
    halo.rotation.x=PI/2
    halo.position.y=-.26
    m.add(gem,halo)
    markers.push({spot,node:m,gem,mat,baseY:y+1.75})
  }

  for(const [px,pz] of PARASOLS){
    const y=ground(px,pz)
    const m=group(root,px,y+3.35,pz)
    const mat=new T.MeshBasicMaterial({color:discovered.has('lounger')?0x8ef5da:0xffd85e,transparent:true,opacity:.9})
    const gem=new T.Mesh(markerGeo,mat)
    const halo=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55}))
    halo.rotation.x=PI/2
    halo.position.y=-.24
    m.add(gem,halo)
    markers.push({spot:{id:'lounger',x:px,z:pz},node:m,gem,mat,baseY:y+3.35})
  }
  const beaconPivot=group(root,9.6,9.7,-11)
  const beamGeo=new T.ConeGeometry(4.2,36,24,1,true)
  beamGeo.translate(0,-18,0)
  beamGeo.rotateX(-PI/2)
  const beamMat=new T.MeshBasicMaterial({
    color:0xffe48a,transparent:true,opacity:.24,
    side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
  })
  const beamA=new T.Mesh(beamGeo,beamMat)
  const beamB=new T.Mesh(beamGeo,beamMat)
  beamB.rotation.y=PI
  beaconPivot.add(beamA,beamB)
  let beaconOn=false
  beaconPivot.visible=false
  let onLighthouseTop=false

  // ===== 3. Windmill updraft vortex =====
  const vortex=group(root,-7,ground(-7,-58)+.2,-58)
  const vortexRings=[]
  for(let i=0;i<4;i++){
    const r=new T.Mesh(
      new T.TorusGeometry(.9+i*.26,.045,8,28),
      new T.MeshBasicMaterial({color:i%2?0xfff6c4:0x7ff5df,transparent:true,opacity:.62,depthWrite:false})
    )
    r.rotation.x=PI/2
    r.position.y=.3+i*.95
    vortex.add(r)
    vortexRings.push(r)
  }
  vortex.visible=false
  let windUntil=0

  // ===== 4. TRUE ABOVE-WATER SURFBOARD SYSTEM =====
  // Carried on back on land; flips under feet ABOVE water surface (y = 0.08) with carving & 360° wave-jump flips!
  const surfBack=buildSurfboardMesh()
  surfBack.scale.setScalar(.72)
  surfBack.position.set(0,.28,-.58)
  surfBack.rotation.set(PI/2,0,.28)
  surfBack.visible=false
  bear.body.add(surfBack)

  const surfUnder=buildSurfboardMesh()
  surfUnder.visible=false
  root.add(surfUnder)

  // Soft V-shaped foam wake behind surfboard!
  const wakeTex=paint(c=>{
    c.clearRect(0,0,512,512)
    const g=c.createRadialGradient(256,60,12,256,280,250)
    g.addColorStop(0,'rgba(255,255,255,0.88)')
    g.addColorStop(.45,'rgba(232,253,255,0.45)')
    g.addColorStop(1,'rgba(232,253,255,0)')
    c.fillStyle=g
    c.beginPath()
    c.moveTo(256,16)
    c.quadraticCurveTo(385,220,492,495)
    c.quadraticCurveTo(256,375,20,495)
    c.quadraticCurveTo(127,220,256,16)
    c.fill()
    c.strokeStyle='rgba(255,255,255,0.85)'
    c.lineWidth=18
    c.lineCap='round'
    c.beginPath();c.moveTo(240,36);c.quadraticCurveTo(155,215,65,445);c.stroke()
    c.beginPath();c.moveTo(272,36);c.quadraticCurveTo(357,215,447,445);c.stroke()
  })
  const wakeMat=new T.MeshBasicMaterial({map:wakeTex,transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide})
  const wakeMesh=new T.Mesh(new T.PlaneGeometry(1.75,2.7),wakeMat)
  wakeMesh.rotation.set(-PI/2,0,PI)
  wakeMesh.position.set(0,.03,-1.45)
  surfUnder.add(wakeMesh)

  // Visible Pier-Side Surfboard Rental Rack right on Wind Chime Pier (1.55, 14.35) clear of all flower pots!
  const townRack=group(root,1.55,.68,14.35)
  townRack.rotation.y=-PI/2
  box(townRack,0xa95e36,0,.78,0,1.7,.14,.14,.02)
  box(townRack,0xa95e36,-.76,.42,0,.12,.84,.48,.02)
  box(townRack,0xa95e36,.76,.42,0,.12,.84,.48,.02)
  for(let i=-1;i<=1;i++){
    const b=ball(townRack,[0x17b9cb,0xff627a,0xffc344][i+1],i*.46,.95,.1,.2,.94,.07)
    b.rotation.x=-.14
  }

  let hasSurfboard=discovered.has('surfboard')
  let surfEquipped=false
  let isSurfingNow=false
  let surfFlip=0 // 0..1 360-degree air trick spin when jumping off waves!

  function setSurfEquipped(on,silent=false){
    hasSurfboard=true
    surfEquipped=!!on
    surfBack.visible=surfEquipped&&!isSurfingNow
    if(!surfEquipped){
      isSurfingNow=false
      surfUnder.visible=false
    }
    onSurfUi?.(hasSurfboard,surfEquipped,isSurfingNow)
    if(!silent){
      sound.effect(surfEquipped?'surf':'wave')
      say(surfEquipped?'冲浪板已背好！快跑进海里体验立姿冲浪，空格还能浪尖 360° 翻转 🏄':'已收起冲浪板（点右下角 🏄 按钮随时再拿出来）',3.8)
    }
  }
  onSurfUi?.(hasSurfboard,surfEquipped,false)

  // ===== 5. True Outdoor Seated / Lying State (Loungers, Tents, Campfire Logs, Picnic) =====
  // outdoorPose: null | {kind:'lounger'|'tent'|'campfire'|'picnic', mode:'lie'|'sit', x,y,z,yaw, exitX,exitY,exitZ, companions:[{x,y,z,yaw,mode}]}
  let outdoorPose=null
  function clearOutdoorPose(silent=false){
    if(!outdoorPose)return
    const ex=outdoorPose.exitX,ey=outdoorPose.exitY,ez=outdoorPose.exitZ
    outdoorPose=null
    skewer.visible=false
    bear.root.position.set(ex,ey+.04,ez)
    if(!silent)say('起身活动一下筋骨！',1.4)
  }

  // ===== 6. Campfire Marshmallow Skewer =====
  const skewer=group(bear.body,.24,.22,.56)
  box(skewer,0x9e6336,0,0,.22,.03,.03,.68,0).castShadow=false
  const mallow=ball(skewer,0xfffbf0,0,0,.58,.11,.1,.1)
  mallow.castShadow=false
  skewer.visible=false
  let roastStart=0

  // ===== 7. Cherry Stone Lanterns (11 ignitable flames!) =====
  const litLanterns=new Set()
  const lanternFlames=STONE_LANTERNS.map(([lx,lz],idx)=>{
    const ly=ground(lx,lz)+1.25
    const orb=new T.Mesh(
      new T.SphereGeometry(.26,10,8),
      new T.MeshBasicMaterial({color:0xffdd78,transparent:true,opacity:.92})
    )
    orb.position.set(lx,ly,lz)
    orb.visible=false
    root.add(orb)
    return {idx,x:lx,z:lz,y:ly,orb}
  })
  const toriiCooldown=[0,0,0]

  // ===== 8. Falling Fruit Pool (shake citrus & coconut trees!) =====
  const fallingFruits=[]
  const fruitGeo=new T.SphereGeometry(.24,12,10)
  const orangeMat=new T.MeshStandardMaterial({color:0xff9526,roughness:.5})
  const cocoMat=new T.MeshStandardMaterial({color:0x784423,roughness:.75})
  function dropFruit(tx,tz,kind){
    const ty=Math.max(0,floor(tx,tz))
    const a=Math.random()*PI*2
    const m=new T.Mesh(fruitGeo,kind==='orange'?orangeMat:cocoMat)
    m.castShadow=true
    m.position.set(tx+cos(a)*.8,ty+3.2,tz+sin(a)*.8)
    root.add(m)
    fallingFruits.push({mesh:m,kind,vx:cos(a)*1.6,vy:1.4,vz:sin(a)*1.6,age:0})
  }

  // ===== 9. Cherry-blossom Pavilion petal shower & Rainbow Bubbles =====
  const showerCount=64
  const showerMesh=new T.InstancedMesh(new T.OctahedronGeometry(.11,0),new T.MeshBasicMaterial(),showerCount)
  showerMesh.frustumCulled=false
  showerMesh.visible=false
  for(let i=0;i<showerCount;i++)showerMesh.setColorAt(i,new T.Color([0xff9ebb,0xffd1e0,0xfff6f2,0xff7da8][i%4]))
  root.add(showerMesh)
  const showerPts=Array.from({length:showerCount},(_,i)=>({
    a:i*2.4,r:.6+Math.random()*5.2,h:Math.random()*6.5,speed:1.1+Math.random()*1.2
  }))
  let showerUntil=0

  const bubbleMax=42
  const bubbleGeo=new T.SphereGeometry(.18,12,10)
  const bubbleMat=new T.MeshStandardMaterial({
    color:0xd8f8ff,emissive:0x6bc7ff,emissiveIntensity:.35,
    roughness:.08,metalness:.2,transparent:true,opacity:.62,depthWrite:false
  })
  const bubblePool=Array.from({length:bubbleMax},()=>{
    const m=new T.Mesh(bubbleGeo,bubbleMat)
    m.visible=false
    root.add(m)
    return {mesh:m,age:99,life:3,vx:0,vy:1,vz:0,phase:Math.random()*6}
  })
  let bubbleStreamUntil=0,nextBubbleAt=0

  function spawnBubbles(origin,count=10){
    let spawned=0
    for(const b of bubblePool){
      if(spawned>=count)break
      if(b.age<b.life)continue
      b.age=0
      b.life=2.2+Math.random()*1.8
      const a=Math.random()*PI*2
      b.mesh.position.set(origin.x+cos(a)*.55,origin.y+1.05+Math.random()*.45,origin.z+sin(a)*.55)
      b.vx=cos(a)*(.35+Math.random()*.55)
      b.vy=.95+Math.random()*.75
      b.vz=sin(a)*(.35+Math.random()*.55)
      b.mesh.scale.setScalar(.55+Math.random()*.75)
      b.mesh.visible=true
      spawned++
    }
  }

  // ===== 10. Five Dynamic Kickable / Bouncing / Floating Beach Balls =====
  const ballTex=beachBallTexture()
  const ballGeo=new T.SphereGeometry(.42,20,16)
  const ballMat=new T.MeshStandardMaterial({map:ballTex,roughness:.38,metalness:.05})
  const ballSpawns=[
    [14.8,9.2],   // 贝壳岛沙滩
    [-58.8,58.7], // 蜜糖沙洲西
    [-51,54],     // 蜜糖沙洲中
    [-33,55.6],   // 蜜糖沙洲东
    [36.5,48.0]   // 椰风岛沙滩
  ]
  const beachBalls=ballSpawns.map(([sx,sz])=>{
    const m=new T.Mesh(ballGeo,ballMat)
    m.castShadow=m.receiveShadow=true
    const sy=Math.max(0,floor(sx,sz))+.42
    m.position.set(sx,sy,sz)
    root.add(m)
    return {mesh:m,homeX:sx,homeZ:sz,vx:0,vy:0,vz:0,kickCd:0}
  })
  const rollAxis=new T.Vector3()
  const tmpObj=new T.Object3D()

  // ===== 11. Playable Sailboat State =====
  const boatHomes=boats.map(b=>({x:b.position.x,z:b.position.z,ry:b.rotation.y}))
  let sailing=null

  function isWaterClear(x,z){
    if(abs(x)>limit-3||abs(z)>limit-3)return false
    if(ground(x,z)>-.22||deckAt(x,z)>-.2)return false
    for(const b of solids){
      if(b.kind==='boat')continue
      if(abs(x-b.x)<b.w/2+1.25&&abs(z-b.z)<b.d/2+1.25&&b.top>-.2)return false
    }
    return true
  }

  function boardBoat(boatIdx){
    clearOutdoorPose(true)
    const boat=boats[boatIdx]
    sailing={boat,index:boatIdx,vx:0,vz:0,yaw:boat.rotation.y}
    isSurfingNow=false
    surfUnder.visible=false
    sound.effect('surf')
    fx.burst('water',boat.position.x,.35,boat.position.z,18)
    const isNew=unlockWonder('boat','在风铃码头登上了小帆船，迎着海风扬帆兜风！')
    say((isNew?'✦ 新奇遇！':'')+'扬帆起航！WASD 掌舵航行，按 F 鸣船笛，按 E 或空格下船 ⛵',4)
  }

  function leaveBoat(){
    if(!sailing)return
    const b=sailing.boat
    sailing=null
    bear.root.position.set(b.position.x,Math.max(.55,floor(b.position.x,b.position.z))+.65,b.position.z)
    onBounce?.(7.2)
    sound.effect('jump')
    say('轻轻跳下小帆船！',1.8)
  }

  // ===== 12. Pine Mountain Brass Telescope Overlook Mode =====
  let scoping=false,scopeYaw=2.15,scopePitch=-.06
  const scopeEl=document.createElement('div')
  scopeEl.id='scopeHud'
  scopeEl.hidden=true
  scopeEl.innerHTML=`
    <div class="scope-vignette"></div>
    <div class="scope-cross"></div>
    <div class="scope-top"><strong id="scopeTarget">松果山观景望远镜</strong><span id="scopeTip">拖动画面或按 A / D 眺望全湾 · E / Esc 退出</span></div>
    <button id="scopeExit" type="button">退出望远镜 (E)</button>
  `
  document.body.append(scopeEl)
  scopeEl.querySelector('#scopeExit').onclick=()=>exitScope()

  function enterScope(){
    clearOutdoorPose(true)
    scoping=true
    scopeYaw=2.18
    scopePitch=-.08
    scopeEl.hidden=false
    sound.effect('chime')
    const isNew=unlockWonder('telescope','爬上松果山顶，透过黄铜望远镜眺望了整片萌萌海湾！')
    if(isNew)say('✦ 新奇遇！透过黄铜望远镜，整片萌萌海湾尽收眼底 🔭',3.8)
  }
  function exitScope(){
    if(!scoping)return
    scoping=false
    scopeEl.hidden=true
  }

  function nearestSpot(pos){
    if(sailing)return {id:'leaveBoat',prompt:'离开小帆船'}
    if(scoping)return {id:'exitScope',prompt:'退出望远镜'}
    if(outdoorPose)return {id:'standUp',prompt:'起身活动'}

    // Lighthouse top observation deck controls!
    if(onLighthouseTop||hypot(pos.x-9.6,pos.z+11)<2.4&&pos.y>7.5){
      return {id:'lighthouseTop',x:9.6,z:-11,prompt:'开关灯塔光束（F 下灯塔）'}
    }

    let best=null,bestD=Infinity
    const tryOffer=(cand,d)=>{if(d<bestD){bestD=d;best=cand}}

    // 1) All 5 sailboats
    boats.forEach((b,idx)=>{
      const d=hypot(pos.x-b.position.x,pos.z-b.position.z)
      if(d<3.55&&pos.y<2.8)tryOffer({id:'boat',boatIdx:idx,prompt:'乘帆船兜风',x:b.position.x,z:b.position.z},d)
    })

    // 2) All 10 striped beach loungers (generous radius so approaching from foot or backrest works effortlessly!)
    for(const l of BEACH_LOUNGERS){
      const d=hypot(pos.x-l.x,pos.z-l.z)
      if(d<2.75&&abs(pos.y-ground(l.x,l.z))<2.0)tryOffer({id:'lounger',lounger:l,prompt:'躺上沙滩椅晒太阳',x:l.x,z:l.z},d)
    }

    // 3) 2 Pine Mountain camping tents
    for(const t of CAMP_TENTS){
      const d=hypot(pos.x-t.x,pos.z-t.z)
      if(d<2.6)tryOffer({id:'tent',tent:t,prompt:'钻进'+t.name+'午睡',x:t.x,z:t.z},d)
    }

    // 4) 11 Cherry Blossom stone lanterns
    for(const fl of lanternFlames){
      const d=hypot(pos.x-fl.x,pos.z-fl.z)
      if(d<2.25)tryOffer({id:'lantern',lantern:fl,prompt:litLanterns.has(fl.idx)?'轻抚石灯笼':'点亮樱花石灯笼',x:fl.x,z:fl.z},d)
    }

    // 5) 2 Pier barrels + Pier-side Surfboard Rental Rack outside 海风杂货铺
    for(const [bx,bz] of PIER_BARRELS){
      const d=hypot(pos.x-bx,pos.z-bz)
      if(d<1.85&&pos.y<2.2)tryOffer({id:'barrel',x:bx,z:bz,prompt:'敲敲码头木桶'},d)
    }
    {
      const d=hypot(pos.x-1.55,pos.z-14.35)
      if(d<2.45&&pos.y<2.4)tryOffer({id:'surfboard',x:1.55,z:14.35,prompt:'借一块冲浪板去冲浪'},d)
    }

    // 6) Named BAY_WONDERS landmarks
    for(const spot of BAY_WONDERS){
      if(!spot.prompt||spot.id==='boat')continue
      const d=hypot(pos.x-spot.x,pos.z-spot.z)
      if(d<spot.r)tryOffer(spot,d)
    }

    // 7) Shakeable citrus & coconut trees (check slightly lower priority if a landmark is right beside it)
    for(const [tx,tz,kind] of FRUIT_TREES){
      const d=hypot(pos.x-tx,pos.z-tz)
      if(d<2.35&&d+0.3<bestD){
        tryOffer({id:'treeShake',tx,tz,kind,x:tx,z:tz,prompt:kind==='orange'?'摇橘子树摘橘子':'摇椰子树摘椰子'},d+0.3)
      }
    }

    return best
  }

  function triggerSpot(spot,time){
    if(!spot)return false
    const pos=bear.root.position
    if(spot.id==='leaveBoat'){leaveBoat();return true}
    if(spot.id==='exitScope'){exitScope();return true}
    if(spot.id==='standUp'){clearOutdoorPose();return true}
    switch(spot.id){
      case 'boat':
        boardBoat(spot.boatIdx)
        return true
      case 'bell':{
        sound.effect('bell')
        fx.burst('shell',1.74,2.45,4.28,22)
        const isNew=unlockWonder('bell','敲响了风铃码头的黄铜大铃，整片港湾都在回响！')
        say((isNew?'✦ 新奇遇！':'')+'当——！清脆的铜铃传遍风铃码头，海鸥们在头顶盘旋致意 🔔',4)
        return true
      }
      case 'barrel':{
        sound.effect('bounce')
        fx.burst('shell',spot.x,1.55,spot.z,14)
        say('咚咚~木桶里跑出一只举着小钳子的红螃蟹，冲你挥挥爪子躲回去啦 🦀',3.4)
        return true
      }
      case 'lighthouse':{
        // Climb up onto the real 3D lighthouse observation deck!
        onLighthouseTop=true
        beaconOn=true
        beaconPivot.visible=true
        bear.root.position.set(9.6,8.95,-9.55)
        bear.root.rotation.y=0
        party.members.forEach((m,i)=>{
          const a=i*1.3+.7
          m.root.position.set(9.6+sin(a)*1.1,8.95,-11+cos(a)*1.1)
        })
        sound.effect('horn')
        fx.burst('shell',9.6,9.7,-11,26)
        const isNew=unlockWonder('lighthouse','登上了红白灯塔顶层观景台，点亮旋转探照光束并拉响了雾笛！')
        say((isNew?'✦ 新奇遇！':'')+'呜——！登上灯塔顶层观景台，旋转灯束已照亮海湾！（按 E 开关光束，按 F 回到地面）🚨',5)
        return true
      }
      case 'lighthouseTop':{
        beaconOn=!beaconOn
        beaconPivot.visible=beaconOn
        sound.effect('horn')
        fx.burst('shell',9.6,9.7,-11,22)
        say(beaconOn?'呜——！灯塔旋转光束重新亮起，照亮整片海面 🚨（按 F 下灯塔）':'灯塔光束已轻声熄灭（按 F 下灯塔）',3.8)
        return true
      }
      case 'windmill':{
        windUntil=time+15
        vortex.visible=true
        // Lift player onto the windmill's 2nd-floor wrap-around wooden gallery if standing right at door!
        const wy=ground(-7,-62)
        if(pos.y<wy+3){
          bear.root.position.set(-7,wy+5.25,-59.15)
          bear.root.rotation.y=0
        }
        sound.effect('surf')
        fx.burst('shell',-7,wy+5.2,-59,24)
        const isNew=unlockWonder('windmill','登上风车花田大风车二层露台，迎着金色花瓣气流俯瞰整片郁金香花田！')
        say((isNew?'✦ 新奇遇！':'')+'登上风车二层木露台，大风车加速卷起金色气流！跳进前方气流可乘风滑翔 🌀',4.6)
        return true
      }
      case 'hives':{
        sound.effect('cookie')
        onEat?.(2.6)
        fx.burst('shell',-21.1,ground(-21.1,-66)+1.5,-66,18)
        const isNew=unlockWonder('hives','在风车花田的彩色蜂箱旁尝了一口甜丝丝的野花蜜！')
        say((isNew?'✦ 新奇遇！':'')+'咔哧舔一口郁金香野花蜜，甜到连耳朵尖都在晃 🍯',4)
        return true
      }
      case 'haycart':{
        sound.effect('bounce')
        onBounce?.(11.2)
        fx.burst('dust',16.65,ground(16.65,-49.6)+1.5,-49.6,22)
        const isNew=unlockWonder('haycart','跳进风车花田的干草马车里弹跳打滚！')
        say((isNew?'✦ 新奇遇！':'')+'噗通——松软香甜的干草堆把你弹上了半空 🌾',3.6)
        return true
      }
      case 'picnic':{
        const py=ground(47,-6)+.08
        const comps=party.members.map((_,i)=>{
          const a=(i+1)*1.5
          const cx=47+cos(a)*1.15,cz=-6+sin(a)*.85
          return {x:cx,y:ground(cx,cz)+.08,z:cz,yaw:atan2(47-cx,-6-cz),mode:'sit'}
        })
        outdoorPose={
          kind:'picnic',mode:'sit',x:46.2,y:py,z:-6.1,yaw:1.1,
          exitX:45.4,exitY:ground(45.4,-6.1),exitZ:-6.1,companions:comps
        }
        sound.effect('chime')
        onEat?.(3.4)
        fx.burst('heart',47.2,py+1.4,-6,22)
        const isNew=unlockWonder('picnic','在樱花岛的红格子野餐毯上，和伙伴们围坐一圈享用了樱花野餐！')
        say((isNew?'✦ 新奇遇！':'')+'全员围坐上红格子野餐毯吃水果点心啦 🌸🧺（移动或按 E 起身）',4.5)
        return true
      }
      case 'pavilion':{
        showerUntil=time+9
        showerMesh.visible=true
        sound.effect('chime')
        fx.burst('heart',62,ground(62,-31)+3.5,-31,26)
        const isNew=unlockWonder('pavilion','摇响了樱花亭风铃，唤来一场浪漫的樱花花瓣雨！')
        say((isNew?'✦ 新奇遇！':'')+'叮铃铃——樱花亭飘起了漫天花瓣雨，快拍照留念吧 🌸',4.4)
        return true
      }
      case 'lantern':{
        const fl=spot.lantern
        litLanterns.add(fl.idx)
        fl.orb.visible=true
        sound.effect('chime')
        fx.burst('shell',fl.x,fl.y+.3,fl.z,14)
        const isNew=unlockWonder('lantern','点亮了樱花岛小路旁的石灯笼，暖黄灯火映着飘落的樱花！')
        say((isNew?'✦ 新奇遇！':'')+`点亮樱花石灯笼（已点亮 ${litLanterns.size}/11 盏），暖光温柔极了 🏮`,3.4)
        return true
      }
      case 'campfire':{
        // Sit RIGHT ON the wooden log bench facing the crackling campfire roasting a marshmallow!
        const bx=-65.8,bz=-7.86,by=ground(bx,bz)+.52
        const comps=party.members.map((_,i)=>{
          const lx=i===0?-66.2:-67.1+(i%2)*1.6
          const lz=i===0?-12.14:-7.86
          return {x:lx,y:ground(lx,lz)+.5,z:lz,yaw:atan2(-66-lx,-10-lz),mode:'sit'}
        })
        outdoorPose={
          kind:'campfire',mode:'sit',x:bx,y:by,z:bz,yaw:PI,
          exitX:-65.6,exitY:ground(-65.6,-6.8),exitZ:-6.8,companions:comps
        }
        skewer.visible=true
        roastStart=time
        sound.effect('cookie')
        fx.burst('shell',-66,ground(-66,-10)+1.1,-10,20)
        const isNew=unlockWonder('campfire','坐在松果山篝火旁的原木长凳上，和伙伴一起烤出了焦香棉花糖！')
        say((isNew?'✦ 新奇遇！':'')+'坐上木桩举起棉花糖签滋滋烘烤，渐渐烤出金黄焦糖色啦 🔥（移动或按 E 起身）',4.6)
        return true
      }
      case 'tent':{
        const t=spot.tent
        const ty=ground(t.lieX,t.lieZ)+.48
        outdoorPose={
          kind:'tent',mode:'lie',x:t.lieX,y:ty,z:t.lieZ,yaw:0,
          exitX:t.x,exitY:ground(t.x,t.z+.8),exitZ:t.z+.8,
          companions:party.members.map((_,i)=>({
            x:t.x+(i%2===0?-1.4:1.4),y:ground(t.x+(i%2===0?-1.4:1.4),t.z+.9),z:t.z+.9,yaw:0,mode:'sit'
          }))
        }
        sound.effect('chime')
        fx.burst('heart',t.lieX,ty+1.2,t.lieZ,16)
        const isNew=unlockWonder('tent',`钻进了松果山营地的「${t.name}」，盖着软毯子听了阵阵松风！`)
        say((isNew?'✦ 新奇遇！':'')+'钻进'+t.name+'躺下来听松林虫鸣与萤火虫，太舒服啦 ⛺💤（移动或按 E 钻出）',4.5)
        return true
      }
      case 'telescope':
        enterScope()
        return true
      case 'sandcastle':{
        sound.effect('firework')
        const cy=ground(-56,40)+7.8
        fx.burst('shell',-56,cy,40,34)
        fx.burst('heart',-56,cy+1.2,40,26)
        const isNew=unlockWonder('sandcastle','在蜜糖沙洲的黄金沙堡放响了五彩庆祝礼花！')
        say((isNew?'✦ 新奇遇！':'')+'砰——！黄金沙堡上空绽放了海滩庆典礼花 🏰✨',4.2)
        return true
      }
      case 'lounger':{
        // ACTUALLY LIE BACK ON THE STRIPED BEACH LOUNGER (+ Companion #1 lies on the twin lounger!)
        const l=spot.lounger
        const ly=ground(l.x,l.z)+.52
        const twinY=ground(l.twinX,l.twinZ)+.52
        const comps=party.members.map((_,i)=>{
          if(i===0)return {x:l.twinX,y:twinY,z:l.twinZ-.1,yaw:0,mode:'lie'}
          const ox=l.px+(i%2===0?-1.85:1.85),oz=l.pz+.85
          return {x:ox,y:ground(ox,oz),z:oz,yaw:0,mode:'sit'}
        })
        outdoorPose={
          kind:'lounger',mode:'lie',x:l.x,y:ly,z:l.z-.1,yaw:0,
          exitX:l.x,exitY:ground(l.x,l.z+1.45),exitZ:l.z+1.45,companions:comps
        }
        sound.effect('wave')
        fx.burst('heart',l.x,ly+1.0,l.z,14)
        const isNew=unlockWonder('lounger','躺上蜜糖沙洲/椰风岛的条纹沙滩椅，和伙伴并排在遮阳伞下晒太阳！')
        say((isNew?'✦ 新奇遇！':'')+'舒舒服服躺上条纹沙滩椅！海风暖洋洋，旁边伙伴也跟着躺平啦 ⛱️😎（移动或按 E 起身）',4.6)
        return true
      }
      case 'surfboard':{
        setSurfEquipped(true,true)
        fx.burst('water',pos.x,pos.y+1,pos.z,20)
        const isNew=unlockWonder('surfboard','在椰风岛拿到了彩色条纹冲浪板，站上浪尖极速冲浪还玩了空中翻板！')
        say((isNew?'✦ 新奇遇！':'')+'拿到专属彩色冲浪板啦！已背在背上——快冲进海面立姿踏浪，按空格还能浪尖 360° 翻转 🏄✨',5)
        return true
      }
      case 'grotto':{
        sound.effect('chime')
        fx.burst('heart',-7,ground(-7,73.45)+2.5,73.45,28)
        fx.burst('shell',-7,ground(-7,73.45)+1.5,73.45,18)
        const wish=GROTTO_WISHES[Math.floor(Math.random()*GROTTO_WISHES.length)]
        const isNew=unlockWonder('grotto','走进珊瑚湾的玫瑰石窟，听见了温柔的海浪许愿回声！')
        say((isNew?'✦ 新奇遇！':'')+wish,5)
        return true
      }
      case 'treeShake':{
        sound.effect('bounce')
        dropFruit(spot.tx,spot.tz,spot.kind)
        fx.burst('dust',spot.tx,Math.max(0,floor(spot.tx,spot.tz))+2.4,spot.tz,14)
        const isNew=unlockWonder('treeShake',spot.kind==='orange'?'摇晃小镇的橘子树，接住了掉下来的香甜大橘子！':'摇晃海边椰子树，咚地掉下一颗圆滚滚的甜椰子！')
        say((isNew?'✦ 新奇遇！':'')+(spot.kind==='orange'?'哗啦啦~树梢掉下一颗金灿灿的大橘子，快跑去捡起来吃 🍊':'咚！椰子树掉下一颗大椰子，跑过去就能喝椰汁 🥥'),3.6)
        return true
      }
    }
    return false
  }

  function handleFunKey(time){
    if(onLighthouseTop){
      onLighthouseTop=false
      bear.root.position.set(9.6,.68,-8.3)
      party.reset()
      sound.effect('jump')
      say('顺着旋转楼梯回到灯塔门口！',2.2)
      return
    }
    if(sailing){
      sound.effect('horn')
      fx.burst('water',sailing.boat.position.x,.5,sailing.boat.position.z,16)
      say('呜——！小帆船鸣响欢快汽笛，海鸥跟着飞起来啦 ⛵',2.6)
      return
    }
    blowBubbles(time)
  }

  function blowBubbles(time){
    sound.effect('bubble')
    bubbleStreamUntil=Math.max(bubbleStreamUntil,time+4.5)
    spawnBubbles(bear.root.position,14)
    for(const m of party.members){
      fx.burst('heart',m.root.position.x,m.root.position.y+m.height+.25,m.root.position.z,6)
    }
    say('噗噗噗~吹出一大串彩虹海风泡泡，伙伴们都开心蹦起来啦 🫧',2.8)
  }

  // ===== 13. Click-to-Pet Companions & Friends directly in 3D =====
  const raycaster=new T.Raycaster()
  const ndc=new T.Vector2()
  let lastPetAt=0
  function petAt(clientX,clientY,camera,time){
    if(time-lastPetAt<.45||scoping)return false
    ndc.set((clientX/innerWidth)*2-1,-(clientY/innerHeight)*2+1)
    raycaster.setFromCamera(ndc,camera)
    const targets=[...party.members.map(m=>({root:m.root,idx:m.index,name:names[m.index],h:m.height,isMember:true}))]
    for(const f of pals){
      if(!f.companion)targets.push({root:f.root,idx:-1,name:f.name,h:f.size*1.85,isMember:false})
    }
    for(const t of targets){
      const hits=raycaster.intersectObject(t.root,true)
      if(!hits.length||hits[0].distance>18)continue
      lastPetAt=time
      sound.effect('hello')
      const p=t.root.position
      fx.burst('heart',p.x,p.y+t.h+.2,p.z,14)
      if(t.isMember&&t.idx>=0){
        const lines=PET_BAY_LINES[t.idx]??PET_BAY_LINES[0]
        const line=lines[Math.floor(Math.random()*lines.length)]
        const res=addBond(t.idx,2)
        say(t.name+'「'+line+'」'+(res.leveledUp?' ♥ 羁绊升级：'+res.title:''),3.8)
      }else{
        say('轻轻摸了摸'+t.name+'，'+t.name+'开心地摇摇尾巴向你挥手 ♥',3.2)
      }
      return true
    }
    return false
  }

  function stepOutdoorPose(dt,dir,time){
    if(!outdoorPose)return false
    if(dir.length()>.15){
      clearOutdoorPose(true)
      return false
    }
    bear.root.position.set(outdoorPose.x,outdoorPose.y,outdoorPose.z)
    bear.root.rotation.y=outdoorPose.yaw
    bear.animate(time,dt,false,false,false,outdoorPose.mode)
    party.members.forEach((m,i)=>{
      const c=outdoorPose.companions?.[i]
      if(c){
        m.root.position.set(c.x,c.y,c.z)
        m.root.rotation.y=c.yaw
        m.animate(time+i*.5,dt,false,false,false,c.mode)
      }
    })
    if(skewer.visible){
      skewer.rotation.y=.18*sin(time*4)
      const toasted=clamp((time-roastStart)/5,0,1)
      mallow.material.color.setRGB(1,1-toasted*.24,1-toasted*.58)
    }
    return true
  }

  function stepBoat(dt,dir,yaw,time){
    if(!sailing)return false
    const {boat}=sailing
    const steerX=dir.x*cos(yaw)+dir.y*sin(yaw)
    const steerZ=dir.y*cos(yaw)-dir.x*sin(yaw)
    const speed=10.2
    sailing.vx=T.MathUtils.damp(sailing.vx,steerX*speed,4.5,dt)
    sailing.vz=T.MathUtils.damp(sailing.vz,steerZ*speed,4.5,dt)
    const nx=boat.position.x+sailing.vx*dt
    const nz=boat.position.z+sailing.vz*dt
    if(isWaterClear(nx,boat.position.z))boat.position.x=nx
    else sailing.vx*=-.25
    if(isWaterClear(boat.position.x,nz))boat.position.z=nz
    else sailing.vz*=-.25
    const spd=hypot(sailing.vx,sailing.vz)
    if(spd>.4){
      const targetYaw=atan2(sailing.vx,sailing.vz)-PI/2
      const diff=atan2(sin(targetYaw-sailing.yaw),cos(targetYaw-sailing.yaw))
      sailing.yaw+=diff*(1-Math.exp(-5*dt))
      if(Math.random()<dt*7)fx.burst('water',boat.position.x-sailing.vx*.15,.15,boat.position.z-sailing.vz*.15,3)
    }
    boat.rotation.y=sailing.yaw
    boat.position.y=.08*sin(time*2.6)
    boat.rotation.z=.055*sin(time*1.8)
    bear.root.position.set(boat.position.x,boat.position.y+.98*boat.scale.y,boat.position.z)
    bear.root.rotation.y=sailing.yaw+PI/2
    bear.animate(time,dt,false,false,false,'sit')
    party.members.forEach((m,i)=>{
      const off=(i%2===0?-1:1)*(.62+Math.floor(i/2)*.48)
      const side=(i%2===0?.26:-.26)
      m.root.position.set(
        boat.position.x+cos(sailing.yaw)*off-sin(sailing.yaw)*side,
        boat.position.y+.88*boat.scale.y,
        boat.position.z-sin(sailing.yaw)*off-cos(sailing.yaw)*side
      )
      m.root.rotation.y=bear.root.rotation.y
      m.animate(time+i*.5,dt,false,false,false,'sit')
    })
    return true
  }

  function updateScope(dt,keys,dragDeltaX,dragDeltaY,camera){
    if(!scoping)return false
    const turn=(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)-(keys.has('KeyD')||keys.has('ArrowRight')?1:0)
    const tilt=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)
    scopeYaw+=turn*dt*.75-dragDeltaX*.0024+(turn===0&&dragDeltaX===0?dt*.055:0)
    scopePitch=clamp(scopePitch+tilt*dt*.45-dragDeltaY*.002,-.35,.22)
    const sx=-64,sz=-39,sy=ground(sx,sz)+1.65
    camera.fov=T.MathUtils.damp(camera.fov,22,7,dt)
    camera.updateProjectionMatrix()
    camera.position.set(sx,sy,sz)
    const lookX=sx-sin(scopeYaw)*cos(scopePitch)*40
    const lookY=sy+sin(scopePitch)*40
    const lookZ=sz-cos(scopeYaw)*cos(scopePitch)*40
    camera.lookAt(lookX,lookY,lookZ)
    const dirX=-sin(scopeYaw),dirZ=-cos(scopeYaw)
    let bestName='碧蓝海湾远景',bestDot=.93
    for(const lm of SCOPE_LANDMARKS){
      const lx=lm.x-sx,lz=lm.z-sz,len=hypot(lx,lz)||1
      const dot=(lx/len)*dirX+(lz/len)*dirZ
      if(dot>bestDot){bestDot=dot;bestName=lm.name}
    }
    const lbl=scopeEl.querySelector('#scopeTarget')
    if(lbl&&lbl.textContent!==bestName)lbl.textContent=bestName
    return true
  }

  function triggerSurfFlip(){
    if(!isSurfingNow)return
    surfFlip=1
    sound.effect('surf')
    fx.burst('shell',bear.root.position.x,bear.root.position.y+.3,bear.root.position.z,16)
    say('漂亮！浪尖 360° 空中回旋冲浪 🏄✨',2.2)
  }

  function update(dt,time,overWater,playerSpeed,turnLean=0,inAir=false,inside=false){
    const pos=bear.root.position
    if(onLighthouseTop&&(hypot(pos.x-9.6,pos.z+11)>3.6||pos.y<6))onLighthouseTop=false

    // ===== True Above-Water Surfboard visual sync =====
    const prevSurf=isSurfingNow
    isSurfingNow=surfEquipped&&overWater&&!sailing&&!inside&&!outdoorPose
    surfBack.visible=surfEquipped&&!isSurfingNow&&!sailing&&!outdoorPose&&!inside
    surfUnder.visible=isSurfingNow
    if(isSurfingNow){
      if(!prevSurf){
        sound.effect('surf')
        fx.burst('water',pos.x,.12,pos.z,18)
        onSurfUi?.(hasSurfboard,surfEquipped,true)
      }
      if(surfFlip>0)surfFlip=max(0,surfFlip-dt*1.9)
      const waveBob=.055*sin(time*4.5)
      surfUnder.position.set(pos.x,Math.max(.07,pos.y-.04)+waveBob,pos.z)
      surfUnder.rotation.set(
        -.08*(min(1,playerSpeed/9))-(inAir?.18:0),
        bear.root.rotation.y+surfFlip*PI*2,
        clamp(turnLean,-1,1)*-.38
      )
      wakeMesh.visible=!inAir&&playerSpeed>1.5
      wakeMat.opacity=clamp(playerSpeed/11,.15,.65)
      if(!inAir&&playerSpeed>2.2&&Math.random()<dt*16){
        const bx=pos.x-sin(bear.root.rotation.y)*.9,bz=pos.z-cos(bear.root.rotation.y)*.9
        fx.burst('water',bx,.1,bz,3)
      }
    }else if(prevSurf){
      surfFlip=0
      onSurfUi?.(hasSurfboard,surfEquipped,false)
    }

    if(inside)return

    // Animate floating landmark beacons
    for(const m of markers){
      const done=discovered.has(m.spot.id)
      m.mat.color.setHex(done?0x7eead4:0xffd85e)
      const dist=hypot(pos.x-m.spot.x,pos.z-m.spot.z)
      m.node.visible=dist<34
      if(!m.node.visible)continue
      m.node.position.y=m.baseY+.22*sin(time*2.6+m.spot.x)
      m.gem.rotation.y=time*1.8
    }

    // Rotating lighthouse beam
    if(beaconOn)beaconPivot.rotation.y=time*.52

    // Flickering stone lanterns
    for(const fl of lanternFlames){
      if(!fl.orb.visible)continue
      fl.orb.scale.setScalar(.92+.12*sin(time*8+fl.idx))
    }

    // Automatic Torii Gate cherry-blossom blessing when walking through!
    TORII_GATES.forEach(([gx,gz],i)=>{
      if(time<toriiCooldown[i])return
      if(hypot(pos.x-gx,pos.z-gz)<2.1){
        toriiCooldown[i]=time+12
        sound.effect('chime')
        fx.burst('heart',gx,ground(gx,gz)+2.4,gz,20)
        say('穿过樱花朱红拱门，一阵幸运花瓣雨飘落肩头 🌸',2.8)
      }
    })

    // Windmill petal updraft boost
    if(time<windUntil){
      vortex.visible=true
      vortexRings.forEach((r,i)=>{
        r.rotation.z=time*(3+i)
        r.position.y=((time*2.2+i*.95)%3.8)+.2
      })
      if(hypot(pos.x+7,pos.z+58)<2.25&&pos.y<ground(-7,-58)+3.8){
        onBounce?.(13.8)
        sound.effect('surf')
        fx.burst('shell',pos.x,pos.y+.6,pos.z,14)
      }
    }else vortex.visible=false

    // Cherry-blossom shower at pavilion
    if(time<showerUntil){
      showerMesh.visible=true
      const base=ground(62,-31)
      showerPts.forEach((p,i)=>{
        const y=base+((p.h-time*p.speed)%6.5+6.5)%6.5
        const a=p.a+time*.65
        tmpObj.position.set(62+cos(a)*p.r,y,-31+sin(a)*p.r)
        tmpObj.rotation.set(time*2+i,time+i,i)
        tmpObj.scale.set(1.2,.25,.8)
        tmpObj.updateMatrix()
        showerMesh.setMatrixAt(i,tmpObj.matrix)
      })
      showerMesh.instanceMatrix.needsUpdate=true
    }else showerMesh.visible=false

    // Falling shaken fruits (orange / coconut pickup!)
    for(let i=fallingFruits.length-1;i>=0;i--){
      const f=fallingFruits[i]
      f.age+=dt
      const fp=f.mesh.position
      f.vy-=18*dt
      fp.x+=f.vx*dt;fp.y+=f.vy*dt;fp.z+=f.vz*dt
      const gy=Math.max(0,floor(fp.x,fp.z))+.24
      if(fp.y<gy){
        fp.y=gy
        if(abs(f.vy)>1.4){f.vy=-f.vy*.45;f.vx*=.6;f.vz*=.6;sound.effect('bounce')}
        else{f.vy=f.vx=f.vz=0}
      }
      if(f.age>.35&&hypot(fp.x-pos.x,fp.z-pos.z)<1.15){
        sound.effect('cookie')
        onEat?.(2.4)
        fx.burst('heart',fp.x,fp.y+.5,fp.z,14)
        say(f.kind==='orange'?'剥开一颗现摘大橘子，酸甜多汁超提神 🍊':'咔嚓打开甜椰子喝了一大口椰汁，清凉解暑 🥥',3.2)
        f.mesh.removeFromParent()
        fallingFruits.splice(i,1)
        continue
      }
      if(f.age>25){f.mesh.removeFromParent();fallingFruits.splice(i,1)}
    }

    // Floating soap bubbles
    if(time<bubbleStreamUntil&&time>=nextBubbleAt){
      spawnBubbles(pos,3)
      nextBubbleAt=time+.22
    }
    for(const b of bubblePool){
      if(b.age>=b.life)continue
      b.age+=dt
      if(b.age>=b.life){b.mesh.visible=false;continue}
      b.mesh.position.x+=(b.vx+sin(time*3+b.phase)*.28)*dt
      b.mesh.position.y+=b.vy*dt
      b.mesh.position.z+=(b.vz+cos(time*2.6+b.phase)*.28)*dt
      const fade=1-b.age/b.life
      b.mesh.scale.setScalar((.45+.55*sin(min(1,b.age*4)*PI/2))*(fade<.2?fade*5:1))
    }

    // Physical kickable, bouncing, floating beach balls
    for(const b of beachBalls){
      b.kickCd=max(0,b.kickCd-dt)
      const p=b.mesh.position
      const dx=p.x-pos.x,dz=p.z-pos.z
      const dist=hypot(dx,dz)
      if(dist<.92&&abs(p.y-(pos.y+.45))<1.1&&b.kickCd<=0){
        const nx=dist>.01?dx/dist:sin(bear.root.rotation.y)
        const nz=dist>.01?dz/dist:cos(bear.root.rotation.y)
        const power=max(5.8,playerSpeed*1.45+3.2)
        b.vx=nx*power
        b.vz=nz*power
        b.vy=3.8+min(2.6,playerSpeed*.35)
        b.kickCd=.24
        sound.effect('bounce')
        fx.burst('dust',p.x,p.y-.2,p.z,8)
        const isNew=unlockWonder('beachball','在沙滩上踢飞了五彩充气沙滩球，还一路弹进了海浪里！')
        if(isNew)say('✦ 新奇遇！噗通——把五彩沙滩球踢飞啦 🏖️',3.4)
      }
      const surf=floor(p.x,p.z)
      const inWater=surf<=seaLevel+.05&&p.y<=.22
      if(inWater){
        const targetY=.18+.09*sin(time*3.2+p.x)
        b.vy+=(targetY-p.y)*18*dt
        b.vy*=Math.exp(-4.5*dt)
        b.vx*=Math.exp(-1.8*dt)
        b.vz*=Math.exp(-1.8*dt)
      }else{
        b.vy-=17*dt
        b.vx*=Math.exp(-.95*dt)
        b.vz*=Math.exp(-.95*dt)
      }
      const nextX=p.x+b.vx*dt,nextZ=p.z+b.vz*dt
      const blocked=solids.some(s=>s.kind!=='step'&&s.kind!=='land'&&s.kind!=='dock'&&abs(nextX-s.x)<s.w/2+.42&&abs(nextZ-s.z)<s.d/2+.42&&s.top>p.y-.15)
      if(blocked){b.vx*=-.7;b.vz*=-.7}
      else{p.x=nextX;p.z=nextZ}
      p.y+=b.vy*dt
      const minY=max(seaLevel,surf)+.42
      if(!inWater&&p.y<minY){
        p.y=minY
        if(surf<=seaLevel+.05&&b.vy<-2.2){
          sound.effect('splash')
          fx.burst('water',p.x,.08,p.z,12)
        }
        if(abs(b.vy)>1.4){b.vy=-b.vy*.58;sound.effect('bounce')}
        else b.vy=0
      }
      const spd=hypot(b.vx,b.vz)
      if(spd>.06){
        rollAxis.set(b.vz/spd,0,-b.vx/spd)
        b.mesh.rotateOnWorldAxis(rollAxis,(spd*dt)/.42)
      }
      if(abs(p.x)>limit-2||abs(p.z)>limit-2){
        p.set(b.homeX,max(0,floor(b.homeX,b.homeZ))+.42,b.homeZ)
        b.vx=b.vy=b.vz=0
      }
    }
  }

  function reset(){
    if(sailing)sailing=null
    clearOutdoorPose(true)
    exitScope()
    onLighthouseTop=false
    boats.forEach((b,i)=>{
      b.position.set(boatHomes[i].x,0,boatHomes[i].z)
      b.rotation.y=boatHomes[i].ry
    })
    beachBalls.forEach(b=>{
      b.mesh.position.set(b.homeX,max(0,floor(b.homeX,b.homeZ))+.42,b.homeZ)
      b.vx=b.vy=b.vz=0
    })
    windUntil=showerUntil=bubbleStreamUntil=0
    vortex.visible=skewer.visible=showerMesh.visible=false
  }

  function wonderSummary(){
    return {found:discovered,total:BAY_WONDERS.length,list:BAY_WONDERS}
  }

  return {
    nearestSpot,triggerSpot,blowBubbles,handleFunKey,petAt,
    stepBoat,stepOutdoorPose,updateScope,update,reset,
    leaveBoat,exitScope,clearOutdoorPose,setSurfEquipped,triggerSurfFlip,
    unlockWonder,wonderSummary,
    get sailing(){return !!sailing},
    get scoping(){return scoping},
    get hasSurfboard(){return hasSurfboard},
    get surfEquipped(){return surfEquipped},
    get surfing(){return isSurfingNow},
    get outdoorPosing(){return !!outdoorPose},
    get onLighthouseTop(){return onLighthouseTop}
  }
}
