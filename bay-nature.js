import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {readSave,recordBayNature,addDiaryEntry,recordTrip} from './world-save.js'

const {sin,cos,PI,hypot,abs,max,min,random}=Math
const clamp=T.MathUtils.clamp

// 12 Collectible Natural Specimens across Mengmeng Bay (Flowers, Herbs/Fungi, Minerals/Crystals)
export const BAY_NATURE=[
  // Flowers & Plants (4)
  {id:'daisy',kind:'flower',crown:'daisy',icon:'🌼',name:'海风雏菊',place:'风铃码头 / 灯塔花崖',color:0xffe266,
    desc:'海风吹拂下摇曳的小雏菊，可以编成金白阳光花环戴在头顶！'},
  {id:'tulip',kind:'flower',crown:'tulip',icon:'🌷',name:'风车郁金香',place:'风车花田',color:0xff5d87,
    desc:'大风车脚下的五彩郁金香花田，走过还会惊起翩翩彩蝶！'},
  {id:'sakura',kind:'flower',crown:'sakura',icon:'🌸',name:'樱花落瓣',place:'樱花岛',color:0xffacc5,
    desc:'樱花树下柔软的粉红花瓣，编成樱花花环戴上超温柔~'},
  {id:'hibiscus',kind:'flower',crown:'tropical',icon:'🌺',name:'热带扶桑花',place:'蜜糖沙洲 / 椰风岛',color:0xff7452,
    desc:'阳光海滩灌木上绽放的珊瑚红热带花朵，充满海岛度假气息！'},
  // Grass, Dandelion, Clover, Berries & Mushrooms (3)
  {id:'dandelion',kind:'grass',icon:'🌬️',name:'蒲公英绒球',place:'灯塔岬 / 花田 / 山坡',color:0xfffdf2,
    desc:'轻轻一吹就化作漫天发光白绒毛，载着小愿望飞向海湾天空！'},
  {id:'clover',kind:'grass',icon:'🍀',name:'幸运四叶草',place:'全湾灌木草丛',color:0x5fd46e,
    desc:'拨开沙沙作响的海边草丛偶然发现的四叶草，带来一整天好运！'},
  {id:'mushroom',kind:'grass',icon:'🍄',name:'松果弹跳蘑菇',place:'松果山 / 樱花林边',color:0xf2523e,
    desc:'踩上去能「咚——」弹向高空的森林弹性大蘑菇，还会飘起荧光孢子！'},
  // Ores & Crystals (5)
  {id:'aquamarine',kind:'ore',pitch:1.0,icon:'💎',name:'海蓝海纹石',place:'灯塔岬 / 贝壳岛海礁',color:0x38d8f0,
    desc:'海浪千年冲刷凝结的蔚蓝水晶，敲响时会发出清澈的水波音色！'},
  {id:'amber',kind:'ore',pitch:1.12,icon:'✨',name:'日落琥珀矿',place:'小镇西岸 / 蜜糖沙洲',color:0xffba3b,
    desc:'裹着暖金阳光的海岸琥珀原石，敲开时宛如握住一束落日余晖~'},
  {id:'amethyst',kind:'ore',pitch:1.25,icon:'🔮',name:'松山紫水晶',place:'松果山巨石拱门',color:0xb570ff,
    desc:'松果山石拱门下共鸣的神秘紫晶簇，敲击时能听见山谷水晶回响！'},
  {id:'sakuraQuartz',kind:'ore',pitch:1.33,icon:'💗',name:'樱花粉石英',place:'樱花岛 / 风车山坡',color:0xff8fc7,
    desc:'樱花岛苔藓石缝里长出的粉红石英，在黄昏下泛着棉花糖光泽。'},
  {id:'moonstone',kind:'ore',pitch:1.5,icon:'🌙',name:'珊瑚月光石',place:'珊瑚湾石窟 / 椰风岛',color:0xb8fbff,
    desc:'珊瑚湾潮汐深处孕育的月光宝石，轻轻一敲就能泛起银蓝光晕！'}
]

const CROWN_PALETTES={
  daisy:{label:'阳光雏菊花环',vine:0x4b9944,petals:[0xfff9e2,0xffd84a,0xfff3c4,0xffa94d]},
  tulip:{label:'五彩郁金香花环',vine:0x4a9b3d,petals:[0xff4d79,0xffbf2e,0xb187f5,0xff7446,0xfff8dc]},
  sakura:{label:'软糯粉樱花环',vine:0x6d9c54,petals:[0xffb0c8,0xffe4ec,0xff86ab,0xfff6f8]},
  tropical:{label:'海岛扶桑花环',vine:0x2e9463,petals:[0xff5d6c,0xffab33,0x37d0d6,0xffe066]}
}

// 18 Interactive Flower Patches mapped to REAL Bay gardens, pier pots, tulip ribbons & cherry groves!
const FLOWER_SPOTS=[
  [-1.87,12.64,'daisy','码头青花盆',1.85],
  [1.77,11.93,'daisy','码头陶花盆',1.85],
  [-7.1,-1.1,'daisy','面包房街角花丛',1.9],
  [-11.3,6.9,'daisy','杂货铺窗边花圃',1.9],
  [5.6,-6.35,'daisy','灯塔山崖雏菊丛',2.1],
  [9.8,-6.35,'daisy','灯塔岬海风花圃',2.1],
  [-18.5,-51.5,'tulip','风车西侧郁金香田',2.6],
  [-1.5,-52.0,'tulip','风车前彩虹郁金香',2.6],
  [14.2,-45.2,'tulip','农舍南坡郁金香',2.5],
  [-13.5,-65.0,'tulip','蜂箱旁野花郁金香',2.5],
  [2.0,-68.0,'tulip','花田北坡郁金香',2.5],
  [42.5,-12.5,'sakura','樱花岛入口花瓣丛',2.4],
  [52.5,-18.5,'sakura','樱花小径粉花丛',2.4],
  [60.0,-28.0,'sakura','樱花亭畔落英',2.4],
  [-52.0,43.0,'hibiscus','蜜糖沙洲海岛花丛',2.3],
  [-35.0,40.0,'hibiscus','沙洲海风扶桑花',2.3],
  [32.0,29.5,'hibiscus','椰风岛北岸热带花',2.3],
  [47.0,46.2,'hibiscus','椰风木屋扶桑花丛',2.3]
]

// 8 Fluffy 3D Dandelions (blow away into floating glowing seeds!)
const DANDELION_SPOTS=[
  [7.2,-10.2,'灯塔岬蒲公英'],
  [-13.5,-16.8,'山顶花园蒲公英'],
  [-10.8,-54.8,'风车花田蒲公英'],
  [5.8,-54.5,'郁金香坡蒲公英'],
  [45.5,-18.8,'樱花草坡蒲公英'],
  [-54.5,-16.2,'松果山道蒲公英'],
  [-44.0,48.2,'蜜糖沙洲蒲公英'],
  [38.8,43.0,'椰风草坡蒲公英']
]

// 12 Rustling Clover / Berry Bushes across the Bay!
const BUSH_SPOTS=[
  [-18.6,4.5,'小镇山坡灌木'],
  [16.2,9.2,'贝壳岛绿草丛'],
  [-62.0,42.0,'沙洲西侧灌木'],
  [-57.0,52.0,'沙洲伞边草丛'],
  [-31.0,54.0,'沙洲东侧野草丛'],
  [27.2,51.8,'椰风岛海滩灌木'],
  [51.5,33.2,'椰风岛北林草丛'],
  [58.0,57.5,'椰风岛南坡灌木'],
  [-49.5,-14.5,'松果山蕨草丛'],
  [-61.0,-8.5,'松果营地三叶草'],
  [49.0,-13.5,'樱花岛三叶草丛'],
  [-5.2,-42.5,'花田坡边四叶草']
]

// 6 Bouncy + Pickable Giant Red-Spotted Mushrooms (Pine Mountain + Garden + Blossom)!
const MUSHROOM_SPOTS=[
  [-50.5,-13.8,'松果山弹跳大蘑菇'],
  [-58.5,-15.2,'松林红伞大蘑菇'],
  [-62.2,-23.0,'溪谷荧光大蘑菇'],
  [-56.0,-35.5,'拱门北侧大蘑菇'],
  [-17.2,-16.8,'山顶花园蘑菇伞'],
  [48.2,-28.0,'樱花林下弹性蘑菇']
]

// 16 Glowing 3D Crystal & Mineral Ore Veins across all coastal cliffs, rocks & arches!
const ORE_SPOTS=[
  [6.4,-6.9,'aquamarine',false],
  [15.2,8.1,'aquamarine',false],
  [18.2,10.2,'aquamarine',false],
  [11.2,-6.9,'amber',false],
  [-17.6,8.8,'amber',false],
  [-46.2,31.5,'amber',false],
  [-51.8,-31.0,'amethyst',true],   // Giant Resonance Crystal by Pine Arch East!
  [-60.2,-31.0,'amethyst',true],   // Giant Resonance Crystal by Pine Arch West!
  [-61.5,-18.5,'amethyst',false],
  [-47.2,-12.5,'amethyst',false],
  [43.2,-14.2,'sakuraQuartz',false],
  [59.2,-21.2,'sakuraQuartz',false],
  [-17.5,-45.2,'sakuraQuartz',false],
  [-3.3,72.2,'moonstone',true],    // Giant Resonance Crystal by Coral Grotto East!
  [-10.7,72.2,'moonstone',true],   // Giant Resonance Crystal by Coral Grotto West!
  [40.2,31.0,'moonstone',false]
]

function buildFlowerCrownMesh(styleKey){
  const pal=CROWN_PALETTES[styleKey]??CROWN_PALETTES.daisy
  const crown=new T.Group()
  // Woven green vine band
  const vine=new T.Mesh(
    new T.TorusGeometry(.34,.032,7,24),
    new T.MeshLambertMaterial({color:pal.vine})
  )
  vine.rotation.x=PI/2
  crown.add(vine)
  // 9 tiny multi-petal blossoms & leaves around the crown
  const blossomGeo=new T.OctahedronGeometry(.065,0)
  const centerGeo=new T.SphereGeometry(.032,7,6)
  const leafGeo=new T.OctahedronGeometry(.048,0)
  const centerMat=new T.MeshBasicMaterial({color:0xffdc55})
  const leafMat=new T.MeshLambertMaterial({color:0x6bc451})
  for(let i=0;i<9;i++){
    const a=(i/9)*PI*2
    const cx=cos(a)*.355,cz=sin(a)*.355
    const col=pal.petals[i%pal.petals.length]
    const f=new T.Mesh(blossomGeo,new T.MeshLambertMaterial({color:col}))
    f.position.set(cx,.028+(i%2)*.018,cz)
    f.scale.set(1.15,.68,1.15)
    f.rotation.y=a
    crown.add(f)
    const c=new T.Mesh(centerGeo,centerMat)
    c.position.set(cx,.052+(i%2)*.018,cz)
    crown.add(c)
    if(i%2===0){
      const lf=new T.Mesh(leafGeo,leafMat)
      lf.position.set(cos(a+.32)*.37,.005,sin(a+.32)*.37)
      lf.scale.set(1.2,.35,.7)
      lf.rotation.y=-a
      crown.add(lf)
    }
  }
  return crown
}

function buildEarFlower(color){
  const g=new T.Group()
  const mat=new T.MeshLambertMaterial({color})
  for(let i=0;i<5;i++){
    const a=(i/5)*PI*2
    const p=new T.Mesh(new T.SphereGeometry(.045,6,5),mat)
    p.position.set(cos(a)*.055,sin(a)*.055,0)
    p.scale.set(1,1,.5)
    g.add(p)
  }
  const c=new T.Mesh(new T.SphereGeometry(.034,6,5),new T.MeshBasicMaterial({color:0xffdf57}))
  c.position.z=.015
  g.add(c)
  return g
}

export function createBayNature({
  scene,bear,party,floor,ground,fx,sound,say,
  onEat,onBounce,onWonder,onNatureChange,onCheer,playerIndex=0
}){
  const root=group(scene)
  const collected=new Set(readSave().bayNature??[])
  const metaById=new Map(BAY_NATURE.map(n=>[n.id,n]))

  function unlockNature(id,diaryText){
    const isNew=!collected.has(id)
    const meta=metaById.get(id)
    if(isNew){
      collected.add(id)
      recordBayNature(id)
      if(meta){
        addDiaryEntry({icon:meta.icon,actorId:playerIndex,text:diaryText||`在海湾的${meta.place}收集到了「${meta.name}」！`})
        recordTrip('bay','收集'+meta.name)
      }
      onNatureChange?.(collected)
    }
    return isNew
  }

  // ===== 1. Wearable 3D Flower Crown on Player + Matching Ear Blossoms on Companions! =====
  let crownStyle='' // '' | 'daisy' | 'tulip' | 'sakura' | 'tropical'
  const crownHolder=new T.Group()
  if(bear.head){
    crownHolder.position.set(0,bear.index===4?.46:.435,.01)
    crownHolder.rotation.x=-.08
    bear.head.add(crownHolder)
  }
  const companionBlossoms=party.members.map(m=>{
    const holder=new T.Group()
    if(m.head){
      holder.position.set(.26,m.index===4?.38:.34,.18)
      holder.rotation.set(-.15,.45,-.2)
      m.head.add(holder)
    }
    return holder
  })

  function wearCrown(styleKey,silent=false){
    crownHolder.clear()
    companionBlossoms.forEach(h=>h.clear())
    if(!styleKey||!CROWN_PALETTES[styleKey]){
      crownStyle=''
      if(!silent)say('轻轻摘下了头顶的小花环~（在地图「花草矿石图鉴」里随时可重新佩戴）',2.8)
      return
    }
    crownStyle=styleKey
    crownHolder.add(buildFlowerCrownMesh(styleKey))
    const pal=CROWN_PALETTES[styleKey]
    companionBlossoms.forEach((h,i)=>{
      h.add(buildEarFlower(pal.petals[i%pal.petals.length]))
    })
    if(!silent){
      sound.effect('petal',1.1)
      fx.burst('heart',bear.root.position.x,bear.root.position.y+1.6,bear.root.position.z,14)
      say(`戴上了亲手编织的「${pal.label}」🌸 同行伙伴耳边也别上了小花！`,3.8)
    }
  }
  // Auto-restore a cute crown if player already discovered any flower previously!
  const firstSavedFlower=BAY_NATURE.find(n=>n.kind==='flower'&&collected.has(n.id))
  if(firstSavedFlower)wearCrown(firstSavedFlower.crown,true)

  // ===== 2. 16 Glowing 3D Crystal & Mineral Ore Veins =====
  const rockGeo=new T.DodecahedronGeometry(.58,0)
  const spireGeo=new T.OctahedronGeometry(.26,0)
  const rockMat=new T.MeshLambertMaterial({color:0x6e737c})
  const oreNodes=[]
  const shockRings=[]
  const ringGeo=new T.RingGeometry(.4,.72,24)

  const surfaceY=(x,z)=>Math.max(.08,floor(x,z))

  for(const [x,z,id,isGiant] of ORE_SPOTS){
    const meta=metaById.get(id)
    const y=surfaceY(x,z)
    const scale=isGiant?1.42:1.0
    const node=group(root,x,y,z)
    // Base host boulder
    const base=new T.Mesh(rockGeo,rockMat)
    base.scale.set(1.15*scale,.72*scale,1.05*scale)
    base.position.y=.22*scale
    base.rotation.set(.2,x*.7,.15)
    base.castShadow=base.receiveShadow=true
    node.add(base)
    // Faceted glowing crystal spire cluster
    const crystalGroup=new T.Group()
    node.add(crystalGroup)
    const crystalMat=new T.MeshStandardMaterial({
      color:meta.color,
      emissive:new T.Color(meta.color),
      emissiveIntensity:.38,
      roughness:.18,
      metalness:.22
    })
    const spireDefs=[
      [0,.74,0,.28,.82,.26,0,0,0],
      [-.32,.56,.18,.2,.58,.2,.22,.4,.36],
      [.34,.58,-.14,.21,.62,.2,-.18,1.1,-.34],
      [.06,.5,.32,.18,.48,.18,.38,2.2,.1],
      [-.18,.46,-.3,.17,.45,.17,-.34,1.6,.22]
    ]
    for(const [sx,sy,sz,wx,wy,wz,rx,ry,rz] of spireDefs){
      const sp=new T.Mesh(spireGeo,crystalMat)
      sp.position.set(sx*scale,sy*scale,sz*scale)
      sp.scale.set(wx*scale/.26,wy*scale/.26,wz*scale/.26)
      sp.rotation.set(rx,ry,rz)
      sp.castShadow=false
      crystalGroup.add(sp)
    }
    oreNodes.push({
      x,y,z,id,meta,isGiant,node,crystalGroup,crystalMat,
      hits:0,regrowAt:0,shake:0,scale
    })
  }

  function spawnShockRing(x,y,z,color,maxR=5.5){
    const mat=new T.MeshBasicMaterial({color,transparent:true,opacity:.78,side:T.DoubleSide,depthWrite:false})
    const mesh=new T.Mesh(ringGeo,mat)
    mesh.rotation.x=-PI/2
    mesh.position.set(x,y+.2,z)
    root.add(mesh)
    shockRings.push({mesh,mat,age:0,dur:.85,maxR})
  }

  // ===== 3. 8 Fluffy 3D Dandelion Puffs + Floating Drifting Seeds =====
  const stemGeo=new T.CylinderGeometry(.032,.048,.78,7)
  const stemMat=new T.MeshLambertMaterial({color:0x66ab44})
  const puffGeo=new T.IcosahedronGeometry(.34,1)
  const coreGeo=new T.SphereGeometry(.12,8,6)
  const coreMat=new T.MeshLambertMaterial({color:0xffe46b})
  const seedGeo=new T.OctahedronGeometry(.07,0)
  const seedMat=new T.MeshBasicMaterial({color:0xffffff})

  const dandelions=[]
  const floatingSeeds=[]
  for(const [x,z,label] of DANDELION_SPOTS){
    const y=surfaceY(x,z)
    const node=group(root,x,y,z)
    // Cluster of 3 cute dandelions per spot!
    const puffs=[]
    for(let i=0;i<3;i++){
      const a=i*2.1+.4,r=i===0?0:.36
      const sub=group(node,cos(a)*r,0,sin(a)*r)
      const h=i===0?1.0:(.76+i*.08)
      const st=new T.Mesh(stemGeo,stemMat)
      st.position.y=.39*h
      st.scale.y=h
      sub.add(st)
      const core=new T.Mesh(coreGeo,coreMat)
      core.position.y=.78*h
      sub.add(core)
      const pf=new T.Mesh(puffGeo,new T.MeshLambertMaterial({color:0xfffef8,transparent:true,opacity:.86}))
      pf.position.y=.82*h
      pf.scale.setScalar(i===0?1:.78)
      sub.add(pf)
      puffs.push({pf,baseScale:i===0?1:.78})
    }
    dandelions.push({x,y,z,label,node,puffs,regrowAt:0})
  }

  function blowDandelion(d,time){
    if(time<d.regrowAt)return false
    d.regrowAt=time+22
    for(const p of d.puffs)p.pf.visible=false
    sound.effect('breeze')
    // Launch 22 drifting white glowing dandelion fluff seeds!
    for(let i=0;i<22;i++){
      const m=new T.Mesh(seedGeo,seedMat)
      const a=random()*PI*2,spd=.55+random()*1.4
      m.position.set(d.x+(random()-.5)*.5,d.y+.85+random()*.35,d.z+(random()-.5)*.5)
      root.add(m)
      floatingSeeds.push({
        mesh:m,vx:cos(a)*spd+.55,vy:.75+random()*.9,vz:sin(a)*spd+.25,
        age:0,dur:3.4+random()*2.0,phase:random()*6.28
      })
    }
    const isNew=unlockNature('dandelion','吹散了海湾草坡上的蒲公英绒球，满天小白伞飘向了晴空！')
    onWonder?.('dandelion','在海湾吹散了蒲公英绒球，还拨开草丛找到了幸运四叶草！')
    say((isNew?'✦ 新标本！':'')+'呼——！几十颗毛茸茸的蒲公英小白伞随海风飞上天啦 🌬️✨',3.8)
    return true
  }

  // ===== 4. 6 Bouncy + Pickable Giant Red-Spotted Mushrooms =====
  const mushStemGeo=new T.CylinderGeometry(.32,.46,.78,12)
  const mushCapGeo=new T.SphereGeometry(.96,14,10,0,PI*2,0,PI*.58)
  const mushSpotGeo=new T.SphereGeometry(.14,7,5)
  const mushStemMat=new T.MeshLambertMaterial({color:0xfff2d2})
  const mushSpotMat=new T.MeshBasicMaterial({color:0xfff9ea})
  const mushrooms=[]
  for(const [idx,[x,z,label]] of MUSHROOM_SPOTS.entries()){
    const y=surfaceY(x,z)
    const node=group(root,x,y,z)
    const st=new T.Mesh(mushStemGeo,mushStemMat)
    st.position.y=.38
    st.castShadow=true
    node.add(st)
    const capColor=idx%2===0?0xe94635:0xffa832
    const cap=new T.Mesh(mushCapGeo,new T.MeshLambertMaterial({color:capColor}))
    cap.position.y=.62
    cap.scale.set(1,.72,1)
    cap.castShadow=true
    node.add(cap)
    for(let s=0;s<6;s++){
      const a=s*PI/3+.3
      const sp=new T.Mesh(mushSpotGeo,mushSpotMat)
      sp.position.set(cos(a)*.56,1.02+(s%2)*.14,sin(a)*.56)
      sp.scale.set(1,.45,1)
      node.add(sp)
    }
    mushrooms.push({x,y,z,label,node,squash:0,bounceCooldown:0})
  }

  // ===== 5. 12 Rustling Clover / Berry Bushes =====
  const bushNodes=BUSH_SPOTS.map(([x,z,label],idx)=>{
    const y=surfaceY(x,z)
    const node=group(root,x,y,z)
    // Cute 4-leaf clover & berry cluster markers tucked right in the grass!
    for(let i=0;i<4;i++){
      const a=i*PI/2+.3
      const lf=ball(node,i%2?0x4db853:0x77cf52,cos(a)*.28,.22,sin(a)*.28,.22,.16,.22)
      lf.castShadow=false
    }
    if(idx%2===0){
      for(let b=0;b<3;b++){
        ball(node,0x5a68e8,cos(b*2.1)*.18,.34,sin(b*2.1)*.18,.085).castShadow=false
      }
    }
    return {x,y,z,label,node,cooldown:0,wiggle:0,idx}
  })

  // ===== 6. 8 Animated 3D Butterflies (Dual-lobe rounded wings fluttering around flowers & player!) =====
  const foreWingGeo=new T.CircleGeometry(.11,10)
  const hindWingGeo=new T.CircleGeometry(.075,8)
  const bflyColors=[0xff7eb3,0xffd646,0x5ae2f0,0xc696ff,0xff9452]
  const butterflies=[]
  const bflyHomes=[
    [-1.87,12.64],[6.4,-6.35],[-6.0,-52.0],[8.0,-51.0],
    [47.5,-14.0],[58.0,-26.0],[-44.0,45.0],[38.0,44.0]
  ]
  for(let i=0;i<8;i++){
    const [hx,hz]=bflyHomes[i]
    const hy=surfaceY(hx,hz)+1.15
    const g=group(root,hx,hy,hz)
    const mat=new T.MeshBasicMaterial({color:bflyColors[i%bflyColors.length],side:T.DoubleSide})
    const makeWing=side=>{
      const wg=new T.Group()
      const fw=new T.Mesh(foreWingGeo,mat);fw.position.set(side*.095,.035,0);fw.scale.set(1.15,.85,1)
      const hw=new T.Mesh(hindWingGeo,mat);hw.position.set(side*.075,-.055,0)
      wg.add(fw,hw)
      return wg
    }
    const leftW=makeWing(-1)
    const rightW=makeWing(1)
    g.add(leftW,rightW)
    butterflies.push({
      g,leftW,rightW,hx,hy,hz,phase:i*1.3,orbitUntil:0,orbitAngle:i*.9
    })
  }

  function summonButterflies(x,y,z,time,count=2){
    let n=0
    for(const b of butterflies){
      if(n>=count)break
      b.orbitUntil=time+6.5
      b.g.position.set(x+(random()-.5)*1.4,y+1.1+random()*.6,z+(random()-.5)*1.4)
      n++
    }
  }

  // ===== 7. Physical Bouncy Pickable Gems (dropped when hitting ore veins!) =====
  const gemGeo=new T.OctahedronGeometry(.22,0)
  const droppedGems=[]
  function dropGem(ore){
    const mat=new T.MeshStandardMaterial({
      color:ore.meta.color,emissive:new T.Color(ore.meta.color),emissiveIntensity:.55,roughness:.15,metalness:.25
    })
    const mesh=new T.Mesh(gemGeo,mat)
    mesh.position.set(ore.x,ore.y+1.15*ore.scale,ore.z)
    root.add(mesh)
    const a=random()*PI*2,spd=2.0+random()*1.6
    droppedGems.push({
      mesh,ore,vx:cos(a)*spd,vy:4.8+random()*1.8,vz:sin(a)*spd,age:0
    })
  }

  // ===== Nearest Nature Interaction Query =====
  function nearestNature(pos,time){
    let best=null,bestD=Infinity
    const offer=(cand,d)=>{if(d<bestD){bestD=d;best=cand}}

    // 1) Crystal Ore Veins (highest delight!)
    for(const o of oreNodes){
      if(time<o.regrowAt)continue
      const d=hypot(pos.x-o.x,pos.z-o.z)
      if(d<(o.isGiant?2.85:2.35)&&abs(pos.y-o.y)<2.2){
        offer({id:'ore',ore:o,x:o.x,z:o.z,prompt:'敲敲'+o.meta.name},d)
      }
    }
    // 2) Fluffy Dandelions
    for(const dn of dandelions){
      if(time<dn.regrowAt)continue
      const d=hypot(pos.x-dn.x,pos.z-dn.z)
      if(d<2.15&&abs(pos.y-dn.y)<1.9){
        offer({id:'dandelion',dandelion:dn,x:dn.x,z:dn.z,prompt:'吹散'+dn.label},d)
      }
    }
    // 3) Giant Bouncy Mushrooms
    for(const m of mushrooms){
      const d=hypot(pos.x-m.x,pos.z-m.z)
      if(d<2.15&&abs(pos.y-m.y)<2.0){
        offer({id:'mushroom',mushroom:m,x:m.x,z:m.z,prompt:'拍拍'+m.label},d)
      }
    }
    // 4) Interactive Flower Patches & Pots
    for(const [fx0,fz0,flowerId,label,r] of FLOWER_SPOTS){
      const d=hypot(pos.x-fx0,pos.z-fz0)
      const fy=Math.max(.1,floor(fx0,fz0))
      if(d<r&&abs(pos.y-fy)<2.1){
        const meta=metaById.get(flowerId)
        offer({id:'flower',flowerId,meta,label,x:fx0,z:fz0,prompt:`采${meta.name}编花环`},d+.18)
      }
    }
    // 5) Rustling Clover / Berry Bushes
    for(const b of bushNodes){
      const d=hypot(pos.x-b.x,pos.z-b.z)
      if(d<2.05&&abs(pos.y-b.y)<1.9){
        offer({id:'bush',bush:b,x:b.x,z:b.z,prompt:'拨开'+b.label},d+.22)
      }
    }
    return best
  }

  function triggerNature(spot,time){
    if(!spot)return false
    const pos=bear.root.position
    if(spot.id==='ore'){
      const o=spot.ore
      o.hits++
      o.shake=1
      if(o.hits<2){
        sound.effect('crystalHit',o.meta.pitch)
        fx.burst('shell',o.x,o.y+1.1*o.scale,o.z,14)
        dropGem(o)
        say(`叮当！从「${o.meta.name}」敲下一颗晶莹宝石，再敲一下还有惊喜 ⛏️💎`,3.2)
      }else{
        o.hits=0
        o.regrowAt=time+28
        sound.effect('crystal',o.meta.pitch)
        fx.burst('shell',o.x,o.y+1.2*o.scale,o.z,26)
        dropGem(o)
        dropGem(o)
        if(o.isGiant){
          spawnShockRing(o.x,o.y,o.z,o.meta.color,7.5)
          onCheer?.(`哇！${o.meta.name}发出水晶共鸣光波啦 ✨`)
          say(`叮咚——✨ 巨大的「${o.meta.name}」奏响晶光共鸣，迸出闪亮宝石！快跑过去拾取吧 💎`,4.2)
        }else{
          spawnShockRing(o.x,o.y,o.z,o.meta.color,3.8)
          say(`咔嚓叮铃！敲开了整簇「${o.meta.name}」，快捡起地上的亮晶晶宝石 💎`,3.8)
        }
      }
      return true
    }
    if(spot.id==='dandelion'){
      return blowDandelion(spot.dandelion,time)
    }
    if(spot.id==='mushroom'){
      const m=spot.mushroom
      m.squash=1
      sound.effect('boing')
      fx.burst('shell',m.x,m.y+1.1,m.z,18)
      const isNew=unlockNature('mushroom','在松果山发现了能把毛绒弹上高空的弹性红伞大蘑菇！')
      onWonder?.('mushroom','在松果山踩上了软糯弹性大蘑菇，一跳飞起好几米高！')
      onBounce?.(9.6)
      say((isNew?'✦ 新标本！':'')+'咚——！弹性大蘑菇把你软糯弹向高空，洒出一阵金色孢子雾 🍄✨',4.0)
      return true
    }
    if(spot.id==='flower'){
      const {flowerId,meta,label}=spot
      const isNew=unlockNature(flowerId,`在${label}采到了漂亮的「${meta.name}」，亲手编成了 3D 小花环！`)
      onWonder?.('flower','在海湾采摘了鲜花，还亲手编了 3D 花环戴在头顶！')
      wearCrown(meta.crown,true)
      sound.effect('petal',1.0+random()*.18)
      fx.burst('heart',spot.x,Math.max(.5,floor(spot.x,spot.z))+.9,spot.z,18)
      summonButterflies(pos.x,pos.y,pos.z,time,3)
      const pal=CROWN_PALETTES[meta.crown]
      onCheer?.(`戴上${pal.label}超级可爱呀 🌸`)
      say((isNew?'✦ 新标本！':'')+`在${label}采摘了${meta.name}，编成「${pal.label}」戴在头顶，还招来了小蝴蝶 🦋🌸`,4.4)
      return true
    }
    if(spot.id==='bush'){
      const b=spot.bush
      b.wiggle=1
      sound.effect('rustle')
      fx.burst('dust',b.x,b.y+.5,b.z,14)
      const roll=(b.idx+Math.floor(time))%3
      if(roll===0||!collected.has('clover')){
        const isNew=unlockNature('clover','拨开海边沙沙作响的灌木草丛，惊喜找到了幸运四叶草！')
        onWonder?.('dandelion','在海湾吹散了蒲公英绒球，还拨开草丛找到了幸运四叶草！')
        fx.burst('shell',b.x,b.y+.8,b.z,18)
        say((isNew?'✦ 新标本！':'')+'沙沙~拨开'+b.label+'，竟然翻出一片亮闪闪的幸运四叶草 🍀✨',4.0)
      }else if(roll===1){
        onEat?.(2.4)
        sound.effect('cookie')
        fx.burst('heart',b.x,b.y+.8,b.z,14)
        say('沙沙~草丛里藏着几颗甜滋滋的海岸野蓝莓，咔哧吃一口超清爽 🫐✨',3.6)
      }else{
        summonButterflies(b.x,b.y,b.z,time,3)
        fx.burst('heart',b.x,b.y+.9,b.z,12)
        say('扑棱棱~草丛里惊起三只五彩小蝴蝶，绕着毛绒转圈圈啦 🦋🌿',3.6)
      }
      return true
    }
    return false
  }

  // ===== Frame Update: Ore Regrowth/Pulse, Bouncy Mushroom Stomp, Gem Pickup, Dandelions, Butterflies, Meadow Pollen! =====
  let pollenTimer=0
  function update(dt,time,speed=0,inside=false){
    const pos=bear.root.position
    if(inside)return

    // 1) Crystal Ore Veins pulse, hit-shake, & regrowth
    for(const o of oreNodes){
      const regrowing=time<o.regrowAt
      const targetScale=regrowing?.18:1.0
      o.crystalGroup.scale.setScalar(T.MathUtils.lerp(o.crystalGroup.scale.x,targetScale,min(1,dt*6)))
      if(o.shake>0){
        o.shake=max(0,o.shake-dt*5.5)
        o.node.rotation.z=sin(o.shake*26)*.14*o.shake
      }else o.node.rotation.z=0
      const dist=hypot(pos.x-o.x,pos.z-o.z)
      if(dist<32){
        o.crystalMat.emissiveIntensity=.32+.22*sin(time*2.6+o.x)
      }
    }

    // 2) Crystal Resonance Shockwave Rings
    for(let i=shockRings.length-1;i>=0;i--){
      const r=shockRings[i]
      r.age+=dt
      const t=r.age/r.dur
      if(t>=1){
        root.remove(r.mesh)
        r.mat.dispose()
        shockRings.splice(i,1)
        continue
      }
      r.mesh.scale.setScalar(1+t*r.maxR)
      r.mat.opacity=.78*(1-t)
    }

    // 3) Dropped Bouncy Gems physics + auto-pickup!
    for(let i=droppedGems.length-1;i>=0;i--){
      const g=droppedGems[i]
      g.age+=dt
      g.vy-=16.5*dt
      g.mesh.position.x+=g.vx*dt
      g.mesh.position.y+=g.vy*dt
      g.mesh.position.z+=g.vz*dt
      g.mesh.rotation.y+=dt*3.8
      const gy=Math.max(.18,floor(g.mesh.position.x,g.mesh.position.z)+.24)
      if(g.mesh.position.y<gy){
        g.mesh.position.y=gy
        if(abs(g.vy)>1.4){g.vy*=-.48;g.vx*=.68;g.vz*=.68}
        else{g.vy=0;g.vx*=.8;g.vz*=.8}
      }
      const picked=g.age>.28&&hypot(pos.x-g.mesh.position.x,pos.z-g.mesh.position.z)<1.45
      if(picked||g.age>22){
        if(picked){
          const meta=g.ore.meta
          sound.effect('crystal',meta.pitch*1.12)
          fx.burst('shell',g.mesh.position.x,g.mesh.position.y+.3,g.mesh.position.z,16)
          const isNew=unlockNature(meta.id,`敲开海湾礁石上的晶簇，收集到了珍贵的「${meta.name}」！`)
          onWonder?.('ore','在海湾礁石与山崖敲开了闪亮晶簇，收集到珍稀矿石！')
          say((isNew?`✦ 新矿石收藏！「${meta.name}」已收入自然图鉴 💎`:`捡起一颗闪亮的「${meta.name}」💎`),3.4)
        }
        root.remove(g.mesh)
        g.mesh.material.dispose()
        droppedGems.splice(i,1)
      }
    }

    // 4) Fluffy Dandelions regrowth + wind-blow on fast run-through + drifting seeds!
    for(const d of dandelions){
      if(time>=d.regrowAt){
        for(const p of d.puffs){
          if(!p.pf.visible){p.pf.visible=true;p.pf.scale.setScalar(.05)}
          const s=T.MathUtils.lerp(p.pf.scale.x,p.baseScale,min(1,dt*4))
          p.pf.scale.setScalar(s)
        }
        if(speed>5.2&&hypot(pos.x-d.x,pos.z-d.z)<1.25){
          blowDandelion(d,time)
        }
      }
    }
    for(let i=floatingSeeds.length-1;i>=0;i--){
      const s=floatingSeeds[i]
      s.age+=dt
      if(s.age>=s.dur){
        root.remove(s.mesh)
        floatingSeeds.splice(i,1)
        continue
      }
      s.mesh.position.x+=(s.vx+.4*sin(time*2.2+s.phase))*dt
      s.mesh.position.y+=s.vy*dt
      s.mesh.position.z+=(s.vz+.35*cos(time*1.9+s.phase))*dt
      const fade=1-s.age/s.dur
      s.mesh.scale.setScalar(max(.01,fade))
    }

    // 5) Giant Bouncy Mushrooms squash-and-stretch + direct stomp bounce!
    for(const m of mushrooms){
      if(m.squash>0){
        m.squash=max(0,m.squash-dt*3.8)
        const w=sin(m.squash*PI*2)*.28*m.squash
        m.node.scale.set(1+w,1-w*1.1,1+w)
      }else m.node.scale.set(1,1,1)
      if(time>m.bounceCooldown&&hypot(pos.x-m.x,pos.z-m.z)<1.08&&pos.y>m.y+.45&&pos.y<m.y+1.65){
        m.bounceCooldown=time+.85
        m.squash=1
        sound.effect('boing')
        fx.burst('shell',m.x,m.y+1.1,m.z,18)
        const isNew=unlockNature('mushroom','在松果山踩上了弹性红伞大蘑菇，一跳飞上树梢！')
        onWonder?.('mushroom','在松果山踩上了软糯弹性大蘑菇，一跳飞起好几米高！')
        onBounce?.(10.4)
        say((isNew?'✦ 新标本！':'')+'咚——！一脚踩中松果大蘑菇，软绵绵弹飞上天啦 🍄🚀',3.6)
      }
    }

    // 6) Rustling Bushes wiggle
    for(const b of bushNodes){
      if(b.wiggle>0){
        b.wiggle=max(0,b.wiggle-dt*4.2)
        b.node.rotation.z=sin(b.wiggle*28)*.22*b.wiggle
        b.node.scale.setScalar(1+.12*sin(b.wiggle*18))
      }else{
        b.node.rotation.z=0
        b.node.scale.setScalar(1)
      }
    }

    // 7) 3D Butterflies graceful flight & player-orbiting
    for(const b of butterflies){
      const flap=sin(time*16+b.phase)*.95
      b.leftW.rotation.y=flap
      b.rightW.rotation.y=-flap
      if(time<b.orbitUntil){
        b.orbitAngle+=dt*2.4
        const tx=pos.x+cos(b.orbitAngle)*1.15
        const ty=pos.y+1.45+.28*sin(time*3.2+b.phase)
        const tz=pos.z+sin(b.orbitAngle)*1.15
        const k=min(1,dt*4.5)
        b.g.position.x=T.MathUtils.lerp(b.g.position.x,tx,k)
        b.g.position.y=T.MathUtils.lerp(b.g.position.y,ty,k)
        b.g.position.z=T.MathUtils.lerp(b.g.position.z,tz,k)
        b.g.rotation.y=-b.orbitAngle
      }else{
        const ang=time*.7+b.phase
        const tx=b.hx+cos(ang)*2.4
        const ty=b.hy+.35*sin(time*2.1+b.phase)
        const tz=b.hz+sin(ang*1.3)*2.0
        b.g.position.x=T.MathUtils.lerp(b.g.position.x,tx,min(1,dt*2))
        b.g.position.y=T.MathUtils.lerp(b.g.position.y,ty,min(1,dt*2))
        b.g.position.z=T.MathUtils.lerp(b.g.position.z,tz,min(1,dt*2))
        b.g.rotation.y=ang+PI/2
      }
    }

    // 8) Running through Tulip Meadow / Cherry Blossom Grove kicks up colorful petals & butterflies!
    if(speed>3.6){
      pollenTimer+=dt
      const inTulips=hypot((pos.x+4)/26,(pos.z+55)/20)<.92
      const inSakura=hypot((pos.x-55)/22,(pos.z+22)/24)<.92
      if((inTulips||inSakura)&&pollenTimer>.32){
        pollenTimer=0
        fx.burst(inSakura?'heart':'shell',pos.x,pos.y+.35,pos.z,4)
        if(random()<.16)summonButterflies(pos.x,pos.y,pos.z,time,1)
      }
    }
  }

  return {
    nearestNature,
    triggerNature,
    update,
    wearCrown,
    get crownStyle(){return crownStyle},
    natureSummary(){return {found:collected,total:BAY_NATURE.length,list:BAY_NATURE,crowns:CROWN_PALETTES}},
    playMineralNote(id){
      const m=metaById.get(id)
      if(m?.kind==='ore')sound.effect('crystal',m.pitch)
      else if(m?.kind==='flower')sound.effect('petal',1.1)
      else sound.effect('breeze')
    }
  }
}
