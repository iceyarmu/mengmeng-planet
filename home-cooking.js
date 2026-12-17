import * as T from 'three'
import {ball,box,disc,group,paint} from './art.js'
import {getMuted,addBond,addDiaryEntry} from './world-save.js'
import {playPlushVoice} from './home-voice.js'
import {remember} from './memories.js'
import './home-cooking.css'

const {sin,cos,PI,abs,min,max}=Math
const lerp=T.MathUtils.lerp
const clamp=T.MathUtils.clamp

export const RECIPES=[
  {
    id:0,
    icon:'🥞',
    name:'蜂蜜松饼',
    badge:'搅面糊 · 煎锅抛翻 · 淋蜜',
    food:48,energy:14,
    stages:[
      {type:'whisk',title:'搅拌松饼面糊',short:'搅面糊',action:'🥣 搅拌面糊',hint:'连点按钮、按空格或点面盆，把鸡蛋牛奶打成丝滑面糊！',target:8,batterColor:0xffdc82,spot:'prep'},
      {type:'flip',title:'煎锅抛翻松饼',short:'煎烤翻面',action:'🍳 掂锅翻面！',hint:'等指针滑进绿色「金黄焦香区」再翻面，共煎 3 张厚松饼！',flips:3,spot:'stove'},
      {type:'garnish',title:'淋蜜黄油摆盘',short:'淋蜜摆盘',action:'🍯 淋上黄金蜂蜜',hint:'一步步给热腾腾的松饼塔浇蜂蜜、放黄油、点缀鲜草莓！',
        layers:['🍯 浇上琥珀蜂蜜流心','🧈 放上融化小黄油','🍓 点缀三颗红草莓','✨ 插上金色星星旗'],spot:'plate'}
    ]
  },
  {
    id:1,
    icon:'🍜',
    name:'番茄浓汤面',
    badge:'切番茄 · 熬汤搅面 · 装碗',
    food:58,energy:12,
    stages:[
      {type:'chop',title:'哒哒切番茄葱花',short:'切菜备料',action:'🔪 哒哒切菜！',hint:'有节奏地点击或按空格，把饱满红番茄切成鲜嫩小块！',target:7,veg:'tomato',spot:'prep'},
      {type:'simmer',title:'熬煮番茄浓汤面',short:'熬汤下面',action:'🥄 顺时针搅锅',hint:'点按或按空格搅拌炖锅，让火候保持在绿色「香气四溢区」！',brothColor:0xd94b2b,spot:'stove'},
      {type:'garnish',title:'卧蛋撒葱装碗',short:'盛面摆盘',action:'🍜 盛入番茄浓汤',hint:'把热乎乎的番茄面盛进白瓷碗，卧上荷包蛋和罗勒叶！',
        layers:['🍜 盛入爽滑金面条','🍳 放上溏心荷包蛋','🍅 摆上鲜切番茄片','🌿 撒上翠绿罗勒叶'],spot:'plate'}
    ]
  },
  {
    id:2,
    icon:'🍰',
    name:'草莓奶油蛋糕',
    badge:'打发面糊 · 烤箱烘焙 · 裱花',
    food:38,energy:20,
    stages:[
      {type:'whisk',title:'打发草莓奶油糊',short:'打发面糊',action:'🥣 快速打发！',hint:'快速点按或按空格打发，看粉色蛋糕糊越来越蓬松绵密！',target:8,batterColor:0xffb8c9,spot:'prep'},
      {type:'bake',title:'烤箱控温烘焙',short:'烤箱烘焙',action:'🔥 轻调烘烤火力',hint:'按空格或点按钮保持烤温在绿色区，看着蛋糕胚慢慢膨胀！',spot:'oven'},
      {type:'garnish',title:'挤奶油摆草莓',short:'裱花装饰',action:'🍓 抹上雪白奶油',hint:'一层层抹奶油、挤花边、摆大草莓，插上金色星星蜡烛！',
        layers:['🥛 抹上绵密白奶油','🍥 挤出一圈奶油花边','🍓 摆上三颗大红草莓','⭐ 插上闪亮星星装饰'],spot:'plate'}
    ]
  },
  {
    id:3,
    icon:'🍛',
    name:'萌萌小熊咖喱饭',
    badge:'切胡萝卜 · 炖咖喱 · 捏饭团',
    food:62,energy:16,
    stages:[
      {type:'chop',title:'切胡萝卜与土豆',short:'切配蔬菜',action:'🔪 哒哒切块！',hint:'哒哒切好脆甜胡萝卜和金黄土豆，准备下锅慢炖！',target:7,veg:'curry',spot:'prep'},
      {type:'simmer',title:'慢火炖黄金咖喱',short:'慢炖咖喱',action:'🥄 搅动浓香咖喱',hint:'轻搅炖锅让咖喱香浓顺滑，把火候稳稳留在绿色区！',brothColor:0xd98a24,spot:'stove'},
      {type:'garnish',title:'捏小熊饭团盖被',short:'捏熊摆盘',action:'🐻 捏出小熊饭团',hint:'捏出圆滚滚睡觉小熊饭团，给它盖上暖呼呼的黄金咖喱被！',
        layers:['🍚 捏出圆滚滚小熊脸','🐻 贴上耳朵和芝麻眼睛','🍛 盖上暖呼呼咖喱被子','🥦 摆上胡萝卜花和西兰花'],spot:'plate'}
    ]
  }
]

const BUDDY_LINES={
  select:[
    '今天想露哪一手拿手好菜呀？我都拿好小勺子等着啦！',
    '厨房里暖洋洋的，不管做什么全家肯定抢着吃 ✨'
  ],
  whisk:[
    '哇！面糊搅得越来越细腻顺滑啦，香气都冒出来咯~',
    '手速好稳！蓬松松的一定超好吃！'
  ],
  chop:[
    '哒哒哒！切得好整齐，大厨刀工满分 👏',
    '汁水看着好新鲜，我都快流口水啦~'
  ],
  flip:[
    '注意看边缘冒小泡泡！现在准备——高高抛起来！',
    '哇哦！那一下抛翻太帅啦，金黄焦香刚刚好 ✨'
  ],
  simmer:[
    '咕嘟咕嘟——浓汤的香味飘满整个客厅啦 🍲',
    '火候稳稳的！再搅几圈就彻底入味咯~'
  ],
  bake:[
    '快看烤箱玻璃里！蛋糕胚正一寸寸蓬起来呢 🍰',
    '好香的奶香味！再守一会儿就叮咚出炉啦~'
  ],
  garnish:[
    '最后一步点睛摆盘！看着像绘本里的梦幻大餐 ✨',
    '太精致啦，一会儿一定要先拍一张美食照存相册！'
  ],
  done3:[
    '米其林三星毛绒大厨诞生！！这盘香到耳朵都在抖 ♥',
    '完美无瑕！快端上餐桌喊大家一起来开饭吧 ✨'
  ],
  done2:[
    '好香好美味！金灿灿热腾腾的，看着就幸福感爆棚 ♥',
    '真棒！家里满屋子都是幸福的饭菜香~'
  ],
  done1:[
    '嘿嘿，带一点点可爱的家常焦香，自己亲手做的最暖心啦 ♥',
    '热乎乎出锅啦！一家人围在一起吃什么都最香！'
  ]
}

const SHOTS={
  select:{at:[-3.45,1.56,6.35],yaw:.03,pitch:.31,w:5.6,h:3.55},
  prep:{at:[-3.15,1.46,6.22],yaw:.06,pitch:.36,w:4.55,h:2.85},
  stove:{at:[-3.52,1.56,6.18],yaw:.03,pitch:.34,w:4.65,h:2.95},
  oven:{at:[-3.55,.76,6.32],yaw:.03,pitch:.14,w:4.35,h:2.75},
  plate:{at:[-3.02,1.48,6.18],yaw:.05,pitch:.35,w:4.05,h:2.55},
  finish:{at:[-3.32,1.52,6.28],yaw:.04,pitch:.31,w:4.95,h:3.1}
}

// ===== Procedural WebAudio Kitchen Foley Synthesizer =====
function createKitchenAudio(){
  let ac=null,noiseBuf=null
  function ensure(){
    if(getMuted())return null
    const AC=window.AudioContext||window.webkitAudioContext
    if(!AC)return null
    ac??=new AC()
    if(ac.state==='suspended')ac.resume().catch(()=>{})
    if(!noiseBuf){
      noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
      const ch=noiseBuf.getChannelData(0)
      for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1
    }
    return ac
  }
  function tone(t,dur,f0,f1,vol=.08,type='triangle'){
    const ctx=ensure();if(!ctx)return
    const o=ctx.createOscillator(),g=ctx.createGain()
    o.type=type
    o.frequency.setValueAtTime(f0,t)
    o.frequency.exponentialRampToValueAtTime(max(40,f1),t+dur)
    g.gain.setValueAtTime(.0001,t)
    g.gain.linearRampToValueAtTime(vol,t+min(.015,dur*.25))
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    o.connect(g).connect(ctx.destination)
    o.start(t);o.stop(t+dur+.02)
  }
  function noise(t,dur,freq,q,vol=.06){
    const ctx=ensure();if(!ctx)return
    const src=ctx.createBufferSource()
    src.buffer=noiseBuf
    const f=ctx.createBiquadFilter()
    f.type='bandpass';f.frequency.value=freq;f.Q.value=q
    const g=ctx.createGain()
    g.gain.setValueAtTime(.0001,t)
    g.gain.linearRampToValueAtTime(vol,t+.02)
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    src.connect(f).connect(g).connect(ctx.destination)
    src.start(t);src.stop(t+dur+.02)
  }
  return function play(kind){
    const ctx=ensure();if(!ctx)return
    const t=ctx.currentTime+.005
    if(kind==='chop'){
      // Crisp wooden board thwack + knife slice
      tone(t,.055,210,75,.11,'triangle')
      noise(t,.045,2200,1.6,.07)
    }else if(kind==='whisk'){
      noise(t,.11,1600,2.2,.055)
      tone(t,.09,520,760,.045,'sine')
    }else if(kind==='sizzle'){
      noise(t,.28,3800,1.1,.055)
    }else if(kind==='flip'){
      tone(t,.18,240,680,.075,'sine')
      noise(t+.14,.22,3400,1.3,.065)
    }else if(kind==='bubble'){
      tone(t,.08,260+Math.random()*90,520+Math.random()*140,.06,'sine')
    }else if(kind==='oven'){
      tone(t,.08,330,390,.04,'triangle')
    }else if(kind==='ding'){
      for(const r of [1,2.02,3.01]){
        tone(t,1.0/r,1174.66*r,1174.66*r,.075/r,'sine')
      }
    }else if(kind==='garnish'){
      tone(t,.12,587.33,880,.075,'triangle')
      tone(t+.07,.16,880,1174.66,.065,'sine')
    }else if(kind==='perfect'){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(t+i*.055,.22,f,f*1.02,.07,'triangle'))
    }else if(kind==='finish'){
      [523.25,659.25,783.99,987.77,1046.5].forEach((f,i)=>tone(t+i*.085,.34,f,f,.085,'triangle'))
    }
  }
}

export function createCookingStudio({world,actors,view,canvas,onStartMeal,onClose,onPhotoSaved}){
  const kitchen=world.interiors[2]
  const anchors=kitchen.userData.kitchenAnchors
  const stage=anchors.studioStage
  const sfx=createKitchenAudio()

  // ===== Build 3D Cooking Studio Props (lazily toggled visible only while cooking) =====
  const propRoot=group(stage)
  propRoot.visible=false

  // 1) 3D Particle Pool (flour puffs, juice drops, butter sparks, aroma stars!)
  const particleGeo=new T.SphereGeometry(1,10,8)
  const particles=Array.from({length:36},()=>{
    const mat=new T.MeshBasicMaterial({color:0xfff6d8,transparent:true,opacity:1})
    const m=new T.Mesh(particleGeo,mat)
    m.visible=false
    propRoot.add(m)
    return {mesh:m,mat,age:99,life:1,vx:0,vy:0,vz:0,grav:3.8,size:.04}
  })
  function burst(x,y,z,color,count=8,{speed=1.1,up=1.6,grav=4.2,size=.045,life=.65}={}){
    let n=0
    for(const p of particles){
      if(n>=count)break
      if(p.age<p.life)continue
      p.age=0;p.life=life*(.75+Math.random()*.45)
      p.mesh.position.set(x+(Math.random()-.5)*.14,y,z+(Math.random()-.5)*.14)
      const a=Math.random()*PI*2
      const sp=speed*(.45+Math.random()*.8)
      p.vx=cos(a)*sp;p.vz=sin(a)*sp;p.vy=up*(.65+Math.random()*.6)
      p.grav=grav;p.size=size*(.7+Math.random()*.55)
      p.mat.color.setHex(color)
      p.mat.opacity=1
      p.mesh.visible=true
      n++
    }
  }

  // 2) Whisking Bowl Station (on right cutting board: x=1.32, z=0.04)
  const whiskSet=group(propRoot,1.32,.08,.04)
  disc(whiskSet,0xfff6e2,0,.15,0,.35,.28)
  const bowlRim=new T.Mesh(new T.TorusGeometry(.345,.026,10,32),new T.MeshStandardMaterial({color:0x389c94,roughness:.4}))
  bowlRim.rotation.x=PI/2
  bowlRim.position.y=.285
  whiskSet.add(bowlRim)
  const batterMat=new T.MeshStandardMaterial({color:0xffdc82,roughness:.3})
  const batterMesh=disc(whiskSet,batterMat,0,.245,0,.322,.07)
  const swirlBits=group(whiskSet,0,.285,0)
  for(let i=0;i<5;i++){
    const a=i*PI*2/5
    ball(swirlBits,0xfffbf0,cos(a)*.15,0,sin(a)*.15,.055,.022,.085).rotation.y=-a
  }
  const yolkBit=group(swirlBits,.08,.018,.05)
  ball(yolkBit,0xff9e1c,0,0,0,.075,.038,.075)
  const whiskPivot=group(whiskSet,0,.26,0)
  const whiskTool=group(whiskPivot,.08,0,0)
  whiskTool.rotation.z=-.24
  disc(whiskTool,0xc27038,0,.33,0,.034,.28)
  for(let i=0;i<4;i++){
    const loop=new T.Mesh(new T.TorusGeometry(.085,.011,6,18),new T.MeshStandardMaterial({color:0xd8e2ec,metalness:.6,roughness:.25}))
    loop.position.y=.12
    loop.rotation.y=i*PI/4
    whiskTool.add(loop)
  }
  whiskSet.visible=false

  // 3) Chopping Station (x=1.32, z=0.04)
  const chopSet=group(propRoot,1.32,.08,.04)
  const chopVeggies=group(chopSet,-.12,.08,0)
  const chopVegNodes=[]
  // Build both tomato & curry veggie rows, toggle by recipe!
  const tomatoRow=group(chopVeggies)
  for(let i=0;i<4;i++){
    const t=group(tomatoRow,(i-1.5)*.16,0,0)
    ball(t,0xe83b3b,0,.06,0,.09,.075,.09)
    ball(t,0x45a349,0,.12,0,.045,.02,.045)
    chopVegNodes.push({kind:'tomato',node:t})
  }
  const curryRow=group(chopVeggies)
  for(let i=0;i<4;i++){
    const c=group(curryRow,(i-1.5)*.16,0,0)
    if(i%2===0){
      const car=disc(c,0xf57428,0,.05,0,.055,.22)
      car.rotation.z=PI/2
    }else{
      ball(c,0xd8a662,0,.065,0,.095,.075,.08)
    }
    chopVegNodes.push({kind:'curry',node:c})
  }
  // Ceramic side bowl catching chopped pieces
  const prepBowl=group(chopSet,.34,.08,-.15)
  disc(prepBowl,0xfff6e2,0,.07,0,.18,.14)
  const choppedPieces=[]
  for(let i=0;i<7;i++){
    const bit=ball(prepBowl,0xe83b3b,cos(i*2.1)*.08,.11+(i%3)*.03,sin(i*2.1)*.08,.05,.04,.05)
    bit.visible=false
    choppedPieces.push(bit)
  }
  // Miniature gleaming 3D Chef Knife
  const knifePivot=group(chopSet,.12,.38,.08)
  box(knifePivot,0xb46233,.22,0,0,.22,.055,.048,.018)
  box(knifePivot,new T.MeshStandardMaterial({color:0xe5eef6,metalness:.7,roughness:.2}),-.08,-.01,0,.38,.12,.018,.006)
  chopSet.visible=false

  // 4) Interactive Flipping Cast-Iron Skillet Station (x=0.48, z=0.06)
  const flipSet=group(propRoot,.48,.05,.06)
  const panGroup=group(flipSet,0,0,0)
  disc(panGroup,0x303445,0,.04,0,.38,.085)
  disc(panGroup,0x474e66,0,.078,0,.335,.018)
  const panHandle=group(panGroup,0,.06,.36)
  panHandle.rotation.y=.18
  box(panHandle,0xa85b32,0,0,.26,.095,.068,.5,.025)
  // Live frying pancake!
  const flyCake=group(flipSet,0,.11,0)
  const cakeSideA=new T.MeshStandardMaterial({color:0xffe9a8,roughness:.65})
  const cakeSideB=new T.MeshStandardMaterial({color:0xf4b650,roughness:.6})
  disc(flyCake,cakeSideA,0,0,0,.26,.065)
  disc(flyCake,cakeSideB,0,.034,0,.245,.012)
  disc(flyCake,cakeSideB,0,-.034,0,.245,.012)
  // Warm side plate stacking cooked pancakes (on right board)
  const flipStack=group(propRoot,1.32,.08,.04)
  disc(flipStack,0xfff6e2,0,.025,0,.36,.045)
  disc(flipStack,0x3cb5a4,0,.048,0,.33,.015)
  const stackedCakes=[]
  for(let i=0;i<3;i++){
    const c=group(flipStack,0,.085+i*.074,0)
    disc(c,0xf6bc5c,0,0,0,.25,.066)
    disc(c,0xc46927,0,.034,0,.245,.014)
    c.visible=false
    stackedCakes.push(c)
  }
  flipSet.visible=false
  flipStack.visible=false

  // 5) Open Pot Simmer Set (inside real enamel pot at x=-0.34, y=0.52, z=-0.02!)
  const simmerSet=group(propRoot,-.34,.52,-.02)
  const potSwirl=group(simmerSet,0,.01,0)
  const simmerIngredients=[]
  for(let i=0;i<8;i++){
    const a=i*PI/4
    const chunk=ball(potSwirl,0xffd763,cos(a)*.17,.015,sin(a)*.17,.065,.028,.095)
    chunk.rotation.y=-a
    simmerIngredients.push(chunk)
  }
  const ladlePivot=group(simmerSet,0,.02,0)
  const ladle=group(ladlePivot,.16,0,0)
  ladle.rotation.z=-.32
  disc(ladle,0xb56232,0,.34,0,.03,.66)
  ball(ladle,0xc97534,0,.02,0,.1,.055,.1)
  simmerSet.visible=false

  // 6) Glowing Oven Rising Cake Showcase (right at oven window: x=0, y=-0.88, z=0.80)
  const ovenSet=group(propRoot,0,-.86,.79)
  // Dark warm metal rack + glowing backing frame
  box(ovenSet,0x34425c,0,.02,-.01,.92,.04,.22,0)
  const cakeTin=group(ovenSet,0,.05,0)
  disc(cakeTin,0x8c97a8,0,.06,0,.29,.12)
  const risingSponge=disc(cakeTin,0xffd788,0,.14,0,.265,.18)
  const risingCrown=group(cakeTin,0,.22,0)
  ball(risingCrown,0xf7be68,0,0,0,.26,.09,.26)
  ovenSet.visible=false

  // 7) Grand 3D Plating & Garnish Stand (4 handcrafted multi-layer dishes at x=1.32, y=0.08, z=0.04!)
  const plateSet=group(propRoot,1.32,.08,.04)
  const dishRoots=[]

  // Dish 0: Honey Pancakes (Base = 3 stacked golden pancakes, 4 garnish layers!)
  {
    const d=group(plateSet)
    disc(d,0xfff6e2,0,.028,0,.39,.05)
    disc(d,0x3cb5a4,0,.052,0,.36,.016)
    for(let i=0;i<3;i++){
      disc(d,0xf6bc5c,0,.095+i*.078,0,.265,.07)
      disc(d,0xc26527,0,.13+i*.078,0,.26,.016)
    }
    const l0=group(d) // Honey drizzle + drips
    ball(l0,0xea8914,0,.295,0,.225,.026,.225)
    for(let i=0;i<4;i++){
      const drop=group(l0);drop.rotation.y=.4+i*PI/2
      ball(drop,0xea8914,0,.275,.215,.045,.028,.08)
      ball(drop,0xea8914,0,.21,.258,.04,.095,.035)
    }
    const l1=group(d) // Melting golden butter pat
    box(l1,0xffe86b,0,.335,0,.165,.052,.13,.014).rotation.y=.35
    const l2=group(d) // 3 glossy strawberries around butter
    for(let i=0;i<3;i++){
      const a=i*PI*2/3+.4
      const sb=group(l2,cos(a)*.17,.355,sin(a)*.17)
      ball(sb,0xee3e49,0,0,0,.068,.085,.068)
      ball(sb,0x4da84f,0,.078,0,.052,.02,.052)
    }
    const l3=group(d) // Golden star flag topper!
    disc(l3,0xc27038,0,.48,0,.014,.28)
    box(l3,0xffcf46,.08,.56,0,.16,.11,.02,.008)
    dishRoots.push({root:d,layers:[l0,l1,l2,l3]})
  }

  // Dish 1: Tomato Egg Noodles
  {
    const d=group(plateSet)
    ball(d,0xfff6e2,0,.15,0,.35,.18,.35)
    disc(d,0xee4646,0,.21,0,.345,.04)
    disc(d,0xc94220,0,.29,0,.295,.024)
    const l0=group(d) // Golden swirling noodles
    for(let i=0;i<8;i++){
      const strand=new T.Mesh(new T.TorusGeometry(.18,.025,6,24),new T.MeshStandardMaterial({color:0xffd763}))
      strand.rotation.set(PI/2+sin(i)*.2,0,0)
      strand.position.set(.055*cos(i*2),.305+i*.01,.045*sin(i*2))
      l0.add(strand)
    }
    const l1=group(d) // Poached egg
    ball(l1,0xfffdf5,.08,.38,-.04,.13,.032,.12)
    ball(l1,0xffae26,.08,.405,-.04,.065,.04,.065)
    const l2=group(d) // Tomato slices
    for(let i=0;i<3;i++)ball(l2,0xee3d3d,-.12+i*.09,.375,.11-i*.05,.07,.045,.07)
    const l3=group(d) // Basil & scallions
    ball(l3,0x58ad40,-.02,.43,-.02,.06,.024,.12).rotation.y=.52
    for(let i=0;i<5;i++)disc(l3,0x6bc24e,cos(i*1.3)*.13,.405,sin(i*1.3)*.13,.026,.012)
    dishRoots.push({root:d,layers:[l0,l1,l2,l3]})
  }

  // Dish 2: Strawberry Cream Cake
  {
    const d=group(plateSet)
    disc(d,0xfff6e2,0,.028,0,.39,.05)
    disc(d,0xffdb96,0,.18,0,.28,.27)
    disc(d,0xee4646,0,.175,0,.284,.042)
    const l0=group(d) // Thick snow-white frosting cap
    disc(l0,0xfff6eb,0,.325,0,.294,.075)
    const l1=group(d) // 10 piped whipped cream dollops
    for(let i=0;i<10;i++){
      const a=i*PI*2/10
      ball(l1,0xfff8f0,cos(a)*.235,.375,sin(a)*.235,.072,.06,.072)
    }
    const l2=group(d) // 3 plump strawberries
    for(let i=0;i<3;i++){
      const a=i*PI*2/3
      const berry=group(l2,cos(a)*.12,.45,sin(a)*.12)
      berry.rotation.z=-.24*cos(a)
      ball(berry,0xee3d4a,0,0,0,.085,.115,.085)
      ball(berry,0x4da84f,0,.105,0,.062,.025,.062)
    }
    const l3=group(d) // Golden star topper
    disc(l3,0xffcb45,0,.53,0,.018,.18)
    ball(l3,new T.MeshStandardMaterial({color:0xffe46e,emissive:0xff9a26,emissiveIntensity:.65}),0,.64,0,.088,.088,.04)
    dishRoots.push({root:d,layers:[l0,l1,l2,l3]})
  }

  // Dish 3: Mengmeng Bear Curry Rice!
  {
    const d=group(plateSet)
    disc(d,0xfff6e2,0,.03,0,.41,.055)
    disc(d,0x3cb5a4,0,.056,0,.38,.014)
    const l0=group(d) // Chubby white sleeping teddy-bear rice body & head
    ball(l0,0xfffcf2,0,.13,-.08,.18,.13,.155)
    ball(l0,0xfffcf2,0,.115,.08,.16,.11,.17)
    const l1=group(d) // Rice ears + cute black sesame face
    for(const s of [-1,1]){
      ball(l1,0xfffcf2,s*.14,.21,-.14,.065,.052,.065)
      ball(l1,0x2d1e1b,s*.065,.22,.015,.022,.016,.016)
      ball(l1,0xf48b82,s*.1,.19,.015,.024,.012,.012)
    }
    ball(l1,0x2d1e1b,0,.2,.055,.028,.02,.02)
    const l2=group(d) // Warm golden curry blanket tucked over tummy!
    disc(l2,0xd98722,0,.085,0,.345,.046)
    ball(l2,0xe69528,0,.14,.12,.25,.088,.165)
    const l3=group(d) // Carrot flowers & broccoli florets
    for(const [x,z,col] of [[-.22,.16,0xf26e2c],[.23,.14,0xf26e2c],[-.25,-.05,0x49a651],[.24,-.06,0x49a651],[0,.26,0xffcf5a]]){
      ball(l3,col,x,.135,z,.062,.052,.062)
    }
    dishRoots.push({root:d,layers:[l0,l1,l2,l3]})
  }
  plateSet.visible=false

  // ===== Build Cozy Cooking Studio HTML HUD =====
  const layer=document.createElement('div')
  layer.id='cookingLayer'
  layer.hidden=true
  document.body.append(layer)

  const topBar=document.createElement('div')
  topBar.className='ck-top'
  const titlePill=document.createElement('div')
  titlePill.className='ck-title-pill'
  const stepsBar=document.createElement('div')
  stepsBar.className='ck-steps'
  const exitBtn=document.createElement('button')
  exitBtn.className='ck-exit'
  exitBtn.textContent='退出厨房'
  topBar.append(titlePill,stepsBar,exitBtn)

  const midArea=document.createElement('div')
  midArea.className='ck-mid'
  const buddyBubble=document.createElement('div')
  buddyBubble.className='ck-buddy-bubble hidden'
  midArea.append(buddyBubble)

  const callout=document.createElement('div')
  callout.className='ck-callout'
  layer.append(callout)

  const bottomSlot=document.createElement('div')
  bottomSlot.style.cssText='display:flex;flex-direction:column;align-items:center'
  layer.append(topBar,midArea,bottomSlot)

  // ===== Studio State =====
  let active=false
  let mode='select' // 'select' | 'play' | 'finish'
  let recipe=RECIPES[0]
  let stageIdx=0
  let chef=null,buddy=null,savedActors=null
  let studioTime=0
  let currentShot={...SHOTS.select}
  let targetShot=SHOTS.select

  // Per-stage gameplay state
  let progress=0
  let scorePts=0,maxPts=0
  let cookPulse=0,cookAct=''
  let knifeAnim=0
  // Flip minigame state
  let flipsDone=0,flipZone=0,flipDir=1,flipAir=0,flipQuality=0
  // Simmer / Bake heat zone state
  let heatPos=.35,sizzleTimer=0,bubbleTimer=0
  // Garnish state
  let garnishIdx=0
  let calloutTimer=0

  let dockUi=null

  function flashCallout(text){
    callout.textContent=text
    callout.classList.add('show')
    calloutTimer=1.05
  }

  function buddySay(key,voice='happy'){
    if(!buddy)return
    const pool=BUDDY_LINES[key]??BUDDY_LINES.select
    const text=pool[Math.floor(Math.random()*pool.length)]
    buddyBubble.innerHTML=`<strong>${buddy.name}（试吃小帮手）</strong>${text}`
    buddyBubble.classList.remove('hidden')
    playPlushVoice(buddy.id,voice)
    buddy.poke?.(.14)
  }

  function renderStepsBar(){
    stepsBar.replaceChildren()
    if(mode==='select'){stepsBar.style.display='none';return}
    stepsBar.style.display='flex'
    recipe.stages.forEach((st,i)=>{
      const pill=document.createElement('span')
      pill.className='ck-step'+(mode==='finish'||i<stageIdx?' done':i===stageIdx?' active':'')
      pill.textContent=`${i+1}. ${st.short}`
      stepsBar.append(pill)
    })
  }

  function setDishVisible(idx,layersShown){
    dishRoots.forEach((d,i)=>{
      d.root.visible=i===idx
      if(i===idx){
        d.layers.forEach((l,li)=>{l.visible=li<layersShown})
      }
    })
  }

  function showPicker(){
    mode='select'
    targetShot=SHOTS.select
    titlePill.textContent='🍳 萌萌的暖心小厨房 · 选一道拿手好菜'
    renderStepsBar()
    whiskSet.visible=chopSet.visible=flipSet.visible=flipStack.visible=simmerSet.visible=ovenSet.visible=plateSet.visible=false
    kitchen.userData.setKitchenCook?.({potFire:.35,panFire:0,lidOpen:0,ovenGlow:0,hideDefaultItems:false,hideSkillet:false,casualCook:false})
    buddySay('select','greet')

    const picker=document.createElement('div')
    picker.className='ck-picker'
    picker.innerHTML=`<h3>今天想做什么大餐？</h3><p class="ck-sub">${chef.name}已戴好厨师帽！选一道菜亲手掌勺，端上桌给全家人品尝~</p>`
    const grid=document.createElement('div')
    grid.className='ck-recipe-grid'
    for(const r of RECIPES){
      const card=document.createElement('button')
      card.className='ck-recipe-card'
      card.innerHTML=`<strong>${r.icon} ${r.name}</strong><span class="ck-tag">${r.badge}</span><small>全家饱食 +${r.food} · 精力 +${r.energy}</small>`
      card.onclick=()=>startRecipe(r.id)
      grid.append(card)
    }
    const foot=document.createElement('div')
    foot.className='ck-picker-foot'
    const quick=document.createElement('button')
    quick.className='ck-ghost-btn'
    quick.textContent='⚡ 跳过烹饪直接吃蜂蜜松饼'
    quick.onclick=()=>{
      const cId=chef.id
      close(false)
      onStartMeal?.(0,2,cId)
    }
    foot.append(quick)
    picker.append(grid,foot)
    bottomSlot.replaceChildren(picker)
    dockUi=null
  }

  function startRecipe(recipeIndex){
    recipe=RECIPES[recipeIndex]??RECIPES[0]
    stageIdx=0
    scorePts=0;maxPts=0
    mode='play'
    setupStage(0)
  }

  function setupStage(idx){
    stageIdx=idx
    const st=recipe.stages[idx]
    titlePill.textContent=`${recipe.icon} 正在制作：${recipe.name}`
    renderStepsBar()
    targetShot=SHOTS[st.spot]??SHOTS.stove

    // Reset all stage props
    whiskSet.visible=chopSet.visible=flipSet.visible=flipStack.visible=simmerSet.visible=ovenSet.visible=plateSet.visible=false
    progress=0;cookPulse=0;knifeAnim=0
    flipsDone=0;flipZone=.12;flipDir=1;flipAir=0;flipQuality=0
    heatPos=.36;garnishIdx=0

    kitchen.userData.setKitchenCook?.({
      potFire:st.type==='simmer'?1:0,
      panFire:st.type==='flip'?1:0,
      lidOpen:st.type==='simmer'?1:0,
      ovenGlow:st.type==='bake'?1:0,
      brothColor:st.brothColor??0xf3a13b,
      hideDefaultItems:true,
      hideSkillet:st.type==='flip',
      casualCook:false
    })

    if(st.type==='whisk'){
      cookAct='whisk'
      whiskSet.visible=true
      batterMat.color.setHex(st.batterColor)
      batterMesh.position.y=.225
      batterMesh.scale.set(1,1,1)
      yolkBit.visible=true
      yolkBit.scale.setScalar(1)
      maxPts+=2
      buddySay('whisk','happy')
    }else if(st.type==='chop'){
      cookAct='chop'
      chopSet.visible=true
      tomatoRow.visible=st.veg==='tomato'
      curryRow.visible=st.veg==='curry'
      chopVegNodes.forEach(v=>{v.node.visible=true;v.node.scale.setScalar(1)})
      choppedPieces.forEach((b,i)=>{
        b.visible=false
        b.material=new T.MeshStandardMaterial({color:st.veg==='tomato'?0xe83b3b:i%2?0xf57428:0xdcb268})
      })
      maxPts+=2
      buddySay('chop','notice')
    }else if(st.type==='flip'){
      cookAct='flip'
      flipSet.visible=true
      flipStack.visible=true
      stackedCakes.forEach(c=>{c.visible=false})
      flyCake.visible=true
      flyCake.position.set(0,.11,0)
      flyCake.rotation.set(0,0,0)
      cakeSideA.color.setHex(0xffe9a8)
      cakeSideB.color.setHex(0xf6bc5c)
      maxPts+=st.flips*2
      buddySay('flip','happy')
    }else if(st.type==='simmer'){
      cookAct='stir'
      simmerSet.visible=true
      const col=st.brothColor===0xd94b2b?0xffd763:0xf48c32
      simmerIngredients.forEach(m=>{m.material=new T.MeshStandardMaterial({color:col})})
      maxPts+=3
      buddySay('simmer','happy')
    }else if(st.type==='bake'){
      cookAct='bake'
      ovenSet.visible=true
      risingSponge.scale.set(1,.35,1)
      risingCrown.position.y=.17
      risingCrown.scale.set(.95,.45,.95)
      maxPts+=3
      buddySay('bake','notice')
    }else if(st.type==='garnish'){
      cookAct='decorate'
      plateSet.visible=true
      setDishVisible(recipe.id,0)
      maxPts+=2
      buddySay('garnish','happy')
    }

    buildStageDock(st)
  }

  function buildStageDock(st){
    const dock=document.createElement('div')
    dock.className='ck-dock'
    const head=document.createElement('div')
    head.className='ck-dock-head'
    const hTitle=document.createElement('strong')
    hTitle.textContent=`第 ${stageIdx+1}/3 步 · ${st.title}`
    const hCount=document.createElement('span')
    head.append(hTitle,hCount)

    const hint=document.createElement('p')
    hint.className='ck-hint'
    hint.textContent=st.hint

    const meterWrap=document.createElement('div')
    meterWrap.className='ck-meter-wrap'
    const bar=document.createElement('div')
    bar.className='ck-bar'
    const fill=document.createElement('div')
    fill.className='ck-bar-fill'+(st.type==='garnish'?' sweet':'')
    bar.append(fill)
    meterWrap.append(bar)

    let needle=null
    if(st.type==='flip'||st.type==='simmer'||st.type==='bake'){
      const zBar=document.createElement('div')
      zBar.className='ck-zone-bar'
      const sweet=document.createElement('div')
      sweet.className='ck-zone-sweet'
      const [sL,sR]=st.type==='flip'?[58,86]:[46,78]
      sweet.style.left=sL+'%'
      sweet.style.width=(sR-sL)+'%'
      needle=document.createElement('div')
      needle.className='ck-zone-needle'
      needle.style.left='20%'
      zBar.append(sweet,needle)
      meterWrap.append(zBar)
    }

    const row=document.createElement('div')
    row.className='ck-action-row'
    const btn=document.createElement('button')
    btn.className='ck-main-btn'+(st.type==='garnish'?' teal':'')
    const btnText=document.createElement('span')
    btnText.textContent=st.type==='garnish'?st.layers[0]:st.action
    const kbd=document.createElement('span')
    kbd.className='ck-kbd'
    kbd.textContent='空格'
    btn.append(btnText,kbd)
    btn.onclick=()=>triggerAction()
    row.append(btn)

    dock.append(head,hint,meterWrap,row)
    bottomSlot.replaceChildren(dock)
    dockUi={hCount,fill,needle,btn,btnText}
    refreshDock()
  }

  function refreshDock(){
    if(!dockUi||mode!=='play')return
    const st=recipe.stages[stageIdx]
    if(st.type==='whisk'||st.type==='chop'){
      const pct=clamp(progress/st.target,0,1)
      dockUi.fill.style.width=Math.round(pct*100)+'%'
      dockUi.hCount.textContent=`${Math.min(progress,st.target)} / ${st.target}`
    }else if(st.type==='flip'){
      dockUi.fill.style.width=Math.round((flipsDone/st.flips)*100)+'%'
      dockUi.hCount.textContent=`已煎好 ${flipsDone} / ${st.flips} 张`
      if(dockUi.needle)dockUi.needle.style.left=Math.round(flipZone*100)+'%'
    }else if(st.type==='simmer'||st.type==='bake'){
      dockUi.fill.style.width=Math.round(clamp(progress,0,1)*100)+'%'
      dockUi.hCount.textContent=`${Math.round(clamp(progress,0,1)*100)}%`
      if(dockUi.needle)dockUi.needle.style.left=Math.round(clamp(heatPos,0,1)*100)+'%'
    }else if(st.type==='garnish'){
      dockUi.fill.style.width=Math.round((garnishIdx/st.layers.length)*100)+'%'
      dockUi.hCount.textContent=`摆盘 ${garnishIdx} / ${st.layers.length}`
      if(garnishIdx<st.layers.length)dockUi.btnText.textContent=st.layers[garnishIdx]
    }
  }

  function advanceStage(){
    sfx('perfect')
    if(stageIdx+1<recipe.stages.length){
      setTimeout(()=>{
        if(active&&mode==='play')setupStage(stageIdx+1)
      },420)
    }else{
      setTimeout(()=>{
        if(active&&mode==='play')showFinish()
      },520)
    }
  }

  function triggerAction(){
    if(!active||mode!=='play')return
    const st=recipe.stages[stageIdx]
    cookPulse=1
    chef.poke?.(.12)

    if(st.type==='whisk'){
      progress++
      sfx('whisk')
      burst(1.32,.42,.04,st.batterColor===0xffb8c9?0xffd6e2:0xfff9e6,8,{speed:.9,up:1.4,size:.04})
      const frac=clamp(progress/st.target,0,1)
      batterMesh.position.y=.225+frac*.04
      batterMesh.scale.set(1,1+frac*.55,1)
      yolkBit.scale.setScalar(max(.01,1-frac*1.25))
      if(progress>=st.target){
        scorePts+=2
        flashCallout('✨ 面糊丝滑蓬松！')
        advanceStage()
      }
      refreshDock()
      return
    }

    if(st.type==='chop'){
      progress++
      knifeAnim=1
      sfx('chop')
      const col=st.veg==='tomato'?0xee3d3d:progress%2?0xf57428:0xffd878
      burst(1.24,.22,.04,col,9,{speed:1.1,up:1.6,size:.036})
      const piece=choppedPieces[progress-1]
      if(piece)piece.visible=true
      const remain=max(0,4-Math.floor(progress*4/st.target))
      const rowNodes=chopVegNodes.filter(v=>v.kind===st.veg)
      rowNodes.forEach((v,i)=>{v.node.visible=i<remain})
      if(progress>=st.target){
        scorePts+=2
        flashCallout('🔪 刀工整齐满分！')
        advanceStage()
      }
      refreshDock()
      return
    }

    if(st.type==='flip'){
      if(flipAir>0)return
      sfx('flip')
      flipAir=1
      const inSweet=flipZone>=.58&&flipZone<=.86
      const ok=flipZone>=.42&&flipZone<=.94
      flipQuality=inSweet?2:ok?1:0
      scorePts+=flipQuality
      if(inSweet){
        cakeSideA.color.setHex(0xea9a36)
        cakeSideB.color.setHex(0xc46722)
        flashCallout('✨ 完美金黄翻面！')
        burst(.48,.35,.06,0xffd858,12,{speed:1.25,up:2.0,size:.042})
      }else if(ok){
        cakeSideA.color.setHex(0xf4c76a)
        cakeSideB.color.setHex(0xd68934)
        flashCallout('👍 软糯香甜翻面！')
        burst(.48,.3,.06,0xffe8a0,8,{speed:1.0,up:1.6,size:.038})
      }else{
        cakeSideA.color.setHex(flipZone>.86?0x9e5224:0xffe9a8)
        cakeSideB.color.setHex(flipZone>.86?0x803f18:0xf5c869)
        flashCallout(flipZone>.86?'🔥 微焦酥香风味！':'🥞 嫩滑奶香风味！')
        burst(.48,.28,.06,0xffb86b,7,{speed:.9,up:1.5,size:.035})
      }
      refreshDock()
      return
    }

    if(st.type==='simmer'){
      heatPos=clamp(heatPos+.22,0,1)
      sfx('bubble')
      burst(-.34,.55,-.02,st.brothColor===0xd94b2b?0xff8c66:0xffd864,7,{speed:.75,up:1.5,grav:1.8,size:.038})
      refreshDock()
      return
    }

    if(st.type==='bake'){
      heatPos=clamp(heatPos+.22,0,1)
      sfx('oven')
      burst(0,-.48,.82,0xffd778,6,{speed:.6,up:1.2,grav:1.0,size:.032})
      refreshDock()
      return
    }

    if(st.type==='garnish'){
      garnishIdx++
      setDishVisible(recipe.id,garnishIdx)
      sfx('garnish')
      burst(1.32,.46,.04,[0xffd858,0xff7a94,0x6ae8cf,0xfff3b0][garnishIdx%4],12,{speed:1.1,up:1.75,size:.042})
      flashCallout(st.layers[garnishIdx-1])
      if(garnishIdx>=st.layers.length){
        scorePts+=2
        advanceStage()
      }
      refreshDock()
    }
  }

  function showFinish(){
    mode='finish'
    targetShot=SHOTS.finish
    titlePill.textContent=`${recipe.icon} ${recipe.name} · 香喷喷出锅啦！`
    renderStepsBar()
    whiskSet.visible=chopSet.visible=flipSet.visible=flipStack.visible=simmerSet.visible=ovenSet.visible=false
    plateSet.visible=true
    setDishVisible(recipe.id,4)
    kitchen.userData.setKitchenCook?.({potFire:.25,panFire:0,lidOpen:0,ovenGlow:0,hideDefaultItems:true,hideSkillet:false,casualCook:false})

    const ratio=maxPts>0?scorePts/maxPts:1
    const stars=ratio>=.82?3:ratio>=.52?2:1
    const rankText=stars===3?'米其林三星毛绒大厨':stars===2?'暖心金牌小厨神':'可爱家常料理手'
    sfx('finish')
    burst(1.32,.58,.04,0xffd858,18,{speed:1.4,up:2.3,size:.046,life:.95})
    buddySay(stars===3?'done3':stars===2?'done2':'done1','happy')
    addBond(chef.id,stars+1)
    if(buddy)addBond(buddy.id,stars)
    addDiaryEntry({
      icon:recipe.icon,
      actorId:chef.id,
      text:`${chef.name}系上围裙亲手做了「${recipe.name}」（${'★'.repeat(stars)}），${buddy?buddy.name+'在灶台旁闻得直咽口水！':'满厨房都是幸福的香味！'}`
    })

    const dock=document.createElement('div')
    dock.className='ck-dock'
    dock.style.textAlign='center'
    const sEl=document.createElement('div')
    sEl.className='ck-finish-stars'
    sEl.textContent='⭐'.repeat(stars)+'☆'.repeat(3-stars)
    const rEl=document.createElement('div')
    rEl.className='ck-finish-rank'
    rEl.textContent=rankText
    const subEl=document.createElement('div')
    subEl.className='ck-finish-sub'
    const bonus=stars*4
    subEl.textContent=`厨艺加成：全家饱食 +${recipe.food+bonus} · 精力 +${recipe.energy+stars*2} · 亲密度 +${stars+1}`

    const row=document.createElement('div')
    row.className='ck-action-row'
    const serveBtn=document.createElement('button')
    serveBtn.className='ck-main-btn'
    serveBtn.textContent='🍽️ 端上餐桌全家开饭！'
    serveBtn.onclick=()=>{
      const rid=recipe.id,cid=chef.id
      close(false)
      onStartMeal?.(rid,stars,cid)
    }
    const photoBtn=document.createElement('button')
    photoBtn.className='ck-ghost-btn'
    photoBtn.textContent='📸 拍美食照存相册'
    photoBtn.onclick=()=>{
      view.render(world,chef,0,0,true,SHOTS.plate)
      remember('home-cook-'+recipe.id,chef.name+'亲手做的'+recipe.name,canvas)
      sfx('ding')
      photoBtn.textContent='✓ 已存入成长相册'
      photoBtn.disabled=true
      onPhotoSaved?.(recipe.name)
    }
    const againBtn=document.createElement('button')
    againBtn.className='ck-ghost-btn'
    againBtn.textContent='🍳 再做一道'
    againBtn.onclick=()=>showPicker()
    row.append(serveBtn,photoBtn,againBtn)

    dock.append(sEl,rEl,subEl,row)
    bottomSlot.replaceChildren(dock)
    dockUi=null
  }

  function open(recipeIndex=null,chefActor=actors[0]){
    if(active)return
    active=true
    studioTime=0
    chef=chefActor
    buddy=actors.find(a=>a!==chef&&!a.locked&&(a.id===1||a.id===0))??actors.find(a=>a!==chef&&!a.locked)??null

    // Snapshot & stage actors in kitchen!
    savedActors=actors.map(a=>({
      pos:a.root.position.clone(),
      yaw:a.root.rotation.y,
      visible:a.root.visible,
      pose:a.pose
    }))
    for(const a of actors){
      a.root.visible=(a===chef||a===buddy)
    }
    chef.root.position.set(-4.68,0,6.92)
    chef.root.rotation.y=1.18
    chef.setChefGear?.(true)
    if(buddy){
      buddy.root.position.set(-1.62,0,6.92)
      buddy.root.rotation.y=-1.18
    }

    propRoot.visible=true
    currentShot={...SHOTS.select}
    document.body.classList.add('cooking-mode')
    layer.hidden=false

    if(Number.isInteger(recipeIndex)&&RECIPES[recipeIndex]){
      startRecipe(recipeIndex)
    }else{
      showPicker()
    }
  }

  function close(notify=true){
    if(!active)return
    active=false
    propRoot.visible=false
    kitchen.userData.setKitchenCook?.({potFire:0,panFire:0,lidOpen:0,ovenGlow:0,hideDefaultItems:false,hideSkillet:false,casualCook:false})
    chef?.setChefGear?.(false)
    if(savedActors){
      actors.forEach((a,i)=>{
        a.root.position.copy(savedActors[i].pos)
        a.root.rotation.y=savedActors[i].yaw
        a.root.visible=savedActors[i].visible
        a.pose=savedActors[i].pose
        a.animate(0,0,a.pose)
      })
      savedActors=null
    }
    document.body.classList.remove('cooking-mode')
    layer.hidden=true
    if(notify)onClose?.()
  }

  exitBtn.onclick=()=>close(true)

  // Keyboard & Canvas click shortcuts while cooking!
  addEventListener('keydown',e=>{
    if(!active)return
    if(e.code==='Escape'){e.preventDefault();close(true);return}
    if(e.code==='Space'&&mode==='play'&&!e.repeat){
      e.preventDefault()
      triggerAction()
    }
  })
  canvas.addEventListener('pointerdown',()=>{
    if(active&&mode==='play')triggerAction()
  })

  function tick(dt){
    if(!active)return null
    studioTime+=dt
    cookPulse=max(0,cookPulse-dt*2.4)
    if(calloutTimer>0){
      calloutTimer-=dt
      if(calloutTimer<=0)callout.classList.remove('show')
    }

    // Smooth camera interpolation between cooking zones
    const k=1-Math.exp(-dt*5.5)
    for(let i=0;i<3;i++)currentShot.at[i]=lerp(currentShot.at[i],targetShot.at[i],k)
    currentShot.yaw=lerp(currentShot.yaw,targetShot.yaw,k)
    currentShot.pitch=lerp(currentShot.pitch,targetShot.pitch,k)
    currentShot.w=lerp(currentShot.w,targetShot.w,k)
    currentShot.h=lerp(currentShot.h,targetShot.h,k)

    // Update 3D particles
    for(const p of particles){
      if(p.age>=p.life)continue
      p.age+=dt
      if(p.age>=p.life){p.mesh.visible=false;continue}
      p.vy-=p.grav*dt
      p.mesh.position.x+=p.vx*dt
      p.mesh.position.y+=p.vy*dt
      p.mesh.position.z+=p.vz*dt
      const f=1-p.age/p.life
      p.mesh.scale.setScalar(p.size*(.45+f*.8))
      p.mat.opacity=clamp(f*1.4,0,1)
    }

    // Animate current interactive stage 3D cookware!
    if(mode==='play'){
      const st=recipe.stages[stageIdx]
      if(st.type==='whisk'){
        const spd=2.2+cookPulse*16
        whiskPivot.rotation.y+=dt*spd
        swirlBits.rotation.y-=dt*(1.5+cookPulse*9)
        whiskTool.position.x=.08+sin(studioTime*12)*.025
      }else if(st.type==='chop'){
        knifeAnim=max(0,knifeAnim-dt*7.5)
        knifePivot.position.y=.38-sin(knifeAnim*PI)*.24
        knifePivot.rotation.z=-sin(knifeAnim*PI)*.32
      }else if(st.type==='flip'){
        sizzleTimer-=dt
        if(sizzleTimer<=0&&flipAir<=0){
          sizzleTimer=.38
          burst(.48,.16,.06,0xffe8a2,2,{speed:.45,up:.8,grav:1.2,size:.024,life:.45})
          if(Math.random()<.4)sfx('sizzle')
        }
        if(flipAir>0){
          flipAir=max(0,flipAir-dt*1.65)
          const p=1-flipAir
          // Pan tosses upward then settles
          const kick=sin(clamp(p*3,0,1)*PI)
          panGroup.position.y=kick*.18
          panGroup.rotation.x=-kick*.34
          // Pancake soars in a juicy 180° flip arc!
          flyCake.position.y=.11+sin(p*PI)*1.02
          flyCake.rotation.x=p*PI
          if(flipAir<=0){
            panGroup.position.y=0;panGroup.rotation.x=0
            flipsDone++
            if(stackedCakes[flipsDone-1])stackedCakes[flipsDone-1].visible=true
            sfx('sizzle')
            if(flipsDone>=st.flips){
              flyCake.visible=false
              advanceStage()
            }else{
              flipZone=.12;flipDir=1
              flyCake.position.set(0,.11,0);flyCake.rotation.set(0,0,0)
              cakeSideA.color.setHex(0xffe9a8);cakeSideB.color.setHex(0xf6bc5c)
            }
            refreshDock()
          }
        }else{
          // Oscillating sear/timing gauge
          const speed=.52+flipsDone*.14
          flipZone+=flipDir*dt*speed
          if(flipZone>=.98){flipZone=.98;flipDir=-1}
          if(flipZone<=.06){flipZone=.06;flipDir=1}
          // Live pancake browning color preview!
          const brown=clamp((flipZone-.2)/.75,0,1)
          cakeSideA.color.setRGB(lerp(1,.82,brown),lerp(.92,.48,brown),lerp(.68,.18,brown))
          refreshDock()
        }
      }else if(st.type==='simmer'||st.type==='bake'){
        // Drift heat needle gently downward; tapping keeps it in green sweet zone [0.46, 0.78]!
        heatPos=clamp(heatPos-dt*.24,0.06,0.98)
        const inZone=heatPos>=.46&&heatPos<=.78
        const rate=inZone?.27:.11
        progress=min(1,progress+dt*rate)
        if(st.type==='simmer'){
          ladlePivot.rotation.y+=dt*(1.8+cookPulse*9)
          potSwirl.rotation.y+=dt*(1.4+cookPulse*5)
          bubbleTimer-=dt
          if(bubbleTimer<=0){
            bubbleTimer=inZone?.22:.42
            burst(-.34,.55,-.02,0xfff3d4,2,{speed:.4,up:1.05,grav:.5,size:.028,life:.6})
          }
        }else{
          // Oven sponge visibly rises taller & puffier!
          risingSponge.scale.y=.35+progress*.95
          risingSponge.position.y=.08+progress*.09
          risingCrown.position.y=.15+progress*.17
          risingCrown.scale.set(.95+progress*.08,.45+progress*.7,.95+progress*.08)
        }
        if(progress>=1){
          if(st.type==='bake')sfx('ding')
          scorePts+=inZone?3:2
          flashCallout(st.type==='bake'?'🔔 叮——蓬松出炉！':'🍲 浓汤香气四溢！')
          advanceStage()
        }
        refreshDock()
      }
    }else if(mode==='finish'){
      plateSet.rotation.y=sin(studioTime*.9)*.35
    }else{
      plateSet.rotation.y=0
    }

    // Animate Chef & Tasting Buddy!
    const chefPose=mode==='finish'?'cheer':mode==='play'?'cook':'wave'
    chef.animate(studioTime,dt,chefPose,false,{
      mood:'happy',wag:.9,hideCookProp:true,cookAct,cookPulse,
      gazeYaw:-.18,gazePitch:.08
    })
    if(buddy){
      const bPose=mode==='finish'?'cheer':cookPulse>.35?'cheer':'idle'
      buddy.animate(studioTime+1.4,dt,bPose,false,{
        mood:'happy',wag:.85,gazeYaw:.16,gazePitch:.04
      })
    }

    return currentShot
  }

  return {
    open,
    close,
    tick,
    get active(){return active}
  }
}
