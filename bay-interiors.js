import * as T from 'three'
import {ball,box,disc,group} from './art.js'
import {houses} from './coast.js'

const {sin,cos,PI,hypot,abs,min,max}=Math
const clamp=T.MathUtils.clamp
export const INTERIOR_Y=-45

const HOUSE_PALETTES=[
  [0xf6a267,0x227c7b,'海风杂货铺','shop'],
  [0xfce9c4,0x41779a,'蓝窗贝壳小屋','cottage'],
  [0xf9dbaa,0x337487,'海风画室小屋','cottage'],
  [0xffce84,0xd34136,'蜂蜜面包房','bakery'],
  [0xb4d6b7,0x227c7b,'青柠花园小屋','cottage'],
  [0xffb990,0x254968,'屋顶观船阁楼','cottage'],
  [0xfff1c8,0x227c7b,'贝壳邮局','postoffice'],
  [0xf9c883,0xd34136,'橘子果酱小屋','cottage'],
  [0xf2a780,0x254968,'山顶望海小屋','cottage'],
  [0xfee9b7,0x41779a,'星光音乐小屋','cottage'],
  [0xffda8e,0x227c7b,'山坡蜂蜜小屋','cottage']
]

const COTTAGE_NOTES=[
  '屋主留下一张淡蓝便条：「爬上屋顶能同时看见灯塔、风车和樱花岛哦！」',
  '窗台画本上画着一只戴草帽的小熊，旁边写着：「海风大时，去椰风岛借冲浪板最爽啦！」',
  '书桌上摆着一瓶装满彩色贝壳的玻璃罐，摇一摇就能听见潮水声~',
  '柜子上的小本子写着：「松果山的篝火旁烤棉花糖，比蜂蜜饼干还要香三分！」',
  '桌角的明信片写着：「别忘了在夕阳时段切到黄昏，灯塔光束照亮海面超级美！」',
  '厨房台面留着一盒蜜橘果酱：「给路过的小毛绒留一份甜甜的能量 ♥」',
  '窗边挂着海鸥羽毛风铃：「蜜糖沙洲和椰风岛的沙滩椅都可以直接躺上去晒太阳哦！」',
  '门后贴着航海小地图：「码头边每一艘小帆船都能直接登船出海！」',
  '农舍木桌上摆满鲜榨郁金香蜂蜜：「去大风车门前拉起气流，能顺风飞过整片花田！」'
]

const HUT_SPECS=[
  [28,37,0xf25763,'珊瑚红冲浪木屋'],
  [33,37,0xffab31,'芒果黄椰风木屋'],
  [51,48,0x139aaa,'碧海蓝潜水木屋'],
  [56,48,0x648ad9,'晴空蓝冲浪木屋'],
  [61,48,0xff797c,'西瓜粉海滩木屋']
]

const GACHAPON_PRIZES=[
  ['🫧 彩虹海风泡泡瓶','摇一摇就能吹出七彩泡泡！',true],
  ['🐚 迷你螺旋黄金贝','在阳光下闪着珍珠光泽的小摆件~',false],
  ['🍭 海盐薄荷棒棒糖','甜咸清爽，咬一口喀嚓响！',false],
  ['⛵ 玻璃瓶迷你帆船','装在透明小瓶里的精致海湾纪念品！',false]
]

export function createBayInteriors({
  scene,bear,party,ground,fx,sound,say,
  onEat,onOpenPostOffice,onEquipSurf,onBubbles,onWonder,onPoseChange
}){
  // Build list of ALL 17 enterable doors across Town, Windmill Farm & Coconut Island!
  const doors=[]
  houses.forEach(([x,z,w,d],i)=>{
    const [wallColor,trimColor,name,kind]=HOUSE_PALETTES[i]
    const y=z<-16?2.25:.62
    doors.push({
      id:`house-${i}`,kind,name,wallColor,trimColor,noteIdx:i%COTTAGE_NOTES.length,
      x,y,z:z+d/2+.72,exitX:x,exitY:y,exitZ:z+d/2+1.25
    })
  })
  // Windmill Farmhouse (12, -63, depth 4 -> front door at 12, -61)
  {
    const fy=ground(12,-60.3)
    doors.push({
      id:'farmhouse',kind:'cottage',name:'风车花田农舍',wallColor:0xffc55a,trimColor:0x20716e,noteIdx:8,isFarm:true,
      x:12,y:fy,z:-60.35,exitX:12,exitY:fy,exitZ:-59.8
    })
  }
  // Coconut Island 5 colorful beach huts (depth 3.1 -> front door at z + 1.95)
  HUT_SPECS.forEach(([hx,hz,col,name],i)=>{
    const hy=ground(hx,hz+2.1)
    doors.push({
      id:`hut-${i}`,kind:'hut',name,wallColor:col,trimColor:0x22485b,noteIdx:i%COTTAGE_NOTES.length,
      x:hx,y:hy,z:hz+2.15,exitX:hx,exitY:hy,exitZ:hz+2.65
    })
  })

  // Subtle glowing door indicators outdoors when player walks within 14m of a house door!
  const markerRoot=group(scene)
  const doorGeo=new T.ConeGeometry(.18,.32,4)
  doorGeo.rotateX(PI)
  const doorMat=new T.MeshBasicMaterial({color:0xfff1a8,transparent:true,opacity:.88})
  const doorBadges=doors.map(d=>{
    const m=new T.Mesh(doorGeo,doorMat)
    m.position.set(d.x,d.y+2.55,d.z-.45)
    m.visible=false
    markerRoot.add(m)
    return {door:d,mesh:m,baseY:d.y+2.55}
  })

  // ===== Walkable 3D Interior Stage at (0, INTERIOR_Y, 0) =====
  const stage=group(scene,0,INTERIOR_Y,0)
  stage.visible=false

  const warmLight=new T.PointLight(0xffdfb0,28,18,1.2)
  warmLight.position.set(0,3.8,.4)
  const fillLight=new T.HemisphereLight(0xfff5e0,0xc68a5c,1.25)
  stage.add(warmLight,fillLight)

  // Floor, Walls (back + left + right, open front for clear 3rd-person view), Ceiling beam, Exit Mat
  const wallMat=new T.MeshStandardMaterial({color:0xfff1d6,roughness:.85})
  const trimMat=new T.MeshStandardMaterial({color:0x2b7d7c,roughness:.7})
  const rugMat=new T.MeshStandardMaterial({color:0xea6d5c,roughness:.9})
  box(stage,0xc6864f,0,-.15,0,10.2,.3,8.8,0) // wood floor
  box(stage,wallMat,0,2.3,-4.15,10.2,4.6,.25,0) // back wall
  box(stage,wallMat,-5.0,2.3,0,.25,4.6,8.8,0) // left wall
  box(stage,wallMat,5.0,2.3,0,.25,4.6,8.8,0) // right wall
  // Wainscoting & trim
  box(stage,trimMat,0,.6,-3.98,9.9,1.2,.08,0)
  box(stage,trimMat,-4.83,.6,0,.08,1.2,8.5,0)
  box(stage,trimMat,4.83,.6,0,.08,1.2,8.5,0)
  // Cozy round carpet
  disc(stage,rugMat,0,.025,.25,2.55,.04)
  disc(stage,0xfff6dc,0,.03,.25,2.2,.025)
  disc(stage,rugMat,0,.035,.25,1.95,.02)
  // Sunny window on back wall
  box(stage,0xfff5dc,0,2.75,-3.96,2.4,1.5,.12,.04)
  box(stage,0x8ad8ff,0,2.75,-3.9,2.1,1.22,.05,0).castShadow=false
  box(stage,0xfff5dc,0,2.75,-3.86,.08,1.25,.05,0)
  box(stage,0xfff5dc,0,2.75,-3.86,2.14,.08,.05,0)
  // Glowing exit welcome mat at doorway (z = 3.55)
  box(stage,0xf5b947,0,.03,3.55,2.1,.06,1.05,.04)
  box(stage,0xfff7dc,0,.055,3.55,1.7,.03,.7,.02)
  const exitBeacon=new T.Mesh(new T.OctahedronGeometry(.10,0),new T.MeshBasicMaterial({color:0xffdf6b}))
  exitBeacon.position.set(0,.34,3.78)
  stage.add(exitBeacon)

  // Dynamic themed prop container rebuilt cleanly per room template
  const propsGroup=group(stage)
  let roomProps=[] // [{id,x,z,r,prompt,action,seat,lie}]
  let roomSolids=[] // [{x,z,hw,hd}]
  let currentDoor=null
  let indoorPose=null // null | {mode:'sit'|'lie', x,y,z,yaw}
  let gachaIdx=0

  function addSolid(x,z,w,d){roomSolids.push({x,z,hw:w/2,hd:d/2})}
  function addProp(p){
    roomProps.push(p)
    const gem=new T.Mesh(new T.OctahedronGeometry(.14,0),new T.MeshBasicMaterial({color:0xffe270}))
    gem.position.set(p.x,p.gemY??2.1,p.z)
    gem.userData.bobBase=gem.position.y
    propsGroup.add(gem)
  }

  function buildTemplate(door){
    propsGroup.clear()
    roomProps=[]
    roomSolids=[]
    wallMat.color.setHex(door.wallColor).lerp(new T.Color(0xfff7e6),.48)
    trimMat.color.setHex(door.trimColor)
    rugMat.color.setHex(door.trimColor).lerp(new T.Color(0xffc978),.35)

    // Exit door interaction always available at front doormat
    roomProps.push({
      id:'exit',x:0,z:3.55,r:1.85,prompt:'走出'+door.name,
      action:()=>exitInterior()
    })

    if(door.kind==='bakery'){
      // Brick bread oven (left back)
      const oven=group(propsGroup,-3.1,0,-2.9)
      box(oven,0xb84a32,0,1.1,0,2.1,2.2,1.5,.1)
      box(oven,0x3a2018,0,.95,.72,1.15,.85,.12,.06)
      const glow=box(oven,new T.MeshBasicMaterial({color:0xff9c38}),0,.88,.78,.9,.55,.04,0)
      glow.castShadow=false
      box(oven,0x993a28,0,2.6,-.2,.75,1.2,.75,.05)
      addSolid(-3.1,-2.9,2.2,1.6)
      addProp({
        id:'oven',x:-3.1,z:-1.6,r:1.95,gemY:2.45,prompt:'烤一炉小熊蜂蜜面包',
        action:()=>{
          sound.effect('cookie')
          onEat?.(2.8)
          fx.burst('shell',-3.1,INTERIOR_Y+1.4,-2.2,20)
          onWonder?.('interior','走进海风小镇的小屋里逛了一圈，还烤了香喷喷的蜂蜜面包！')
          say('叮——！金黄松软的小熊蜂蜜面包出炉啦，咔哧一口超治愈 🥐✨',3.8)
        }
      })
      // Display counter with bear buns (right back)
      const counter=group(propsGroup,1.8,0,-2.8)
      box(counter,0xd59254,0,.62,0,3.2,1.24,1.2,.08)
      box(counter,0xfff2d2,0,1.26,0,3.34,.12,1.32,.04)
      for(let i=-2;i<=2;i++){
        ball(counter,0xea9a42,i*.55,1.44,0,.2,.14,.18)
        ball(counter,0xea9a42,i*.55-.12,1.55,.04,.07,.07,.06)
        ball(counter,0xea9a42,i*.55+.12,1.55,.04,.07,.07,.06)
      }
      disc(counter,0xffc947,-1.2,1.38,.36,.16,.12) // service bell
      addSolid(1.8,-2.8,3.3,1.3)
      addProp({
        id:'counterBell',x:.6,z:-1.7,r:1.85,gemY:2.1,prompt:'敲响柜台小铃铛',
        action:()=>{
          sound.effect('bell')
          fx.burst('heart',.6,INTERIOR_Y+1.5,-2.4,12)
          say('叮——！面包房柜台小铃清脆一响，店里飘满黄油和蜂蜜香气 🔔',3.2)
        }
      })
      // Cafe table + 2 chairs (right mid)
      const cafe=group(propsGroup,3.0,0,1.0)
      disc(cafe,0xa75c34,0,.45,0,.12,.9)
      disc(cafe,0xfff2d2,0,.92,0,.85,.1)
      ball(cafe,0xea9a42,0,1.06,0,.22,.13,.22)
      disc(cafe,0x278886,-1.15,.35,0,.38,.55)
      disc(cafe,0x278886,1.15,.35,0,.38,.55)
      addSolid(3.0,1.0,1.7,1.5)
      addProp({
        id:'cafeSeat',x:1.85,z:1.0,r:1.7,gemY:1.85,prompt:'坐下品尝蜂蜜下午茶',
        action:()=>{
          indoorPose={mode:'sit',x:1.85,y:INTERIOR_Y+.58,z:1.0,yaw:PI/2}
          onEat?.(3.2)
          sound.effect('cookie')
          fx.burst('heart',3.0,INTERIOR_Y+1.5,1.0,16)
          say('坐在暖洋洋的窗边餐桌旁喝蜂蜜红茶、吃小熊饼干，超惬意 🍵',3.6)
        }
      })
    }else if(door.kind==='shop'){
      // Surfboard & Beach Gear Rack (left back)
      const rack=group(propsGroup,-3.1,0,-2.9)
      box(rack,0xa95e36,0,.9,0,2.2,1.8,.6,.06)
      for(let i=-1;i<=1;i++){
        ball(rack,[0x19b8c8,0xff627a,0xffc344][i+1],i*.62,1.18,.34,.22,.96,.08)
      }
      addSolid(-3.1,-2.9,2.3,.9)
      addProp({
        id:'gearRack',x:-3.1,z:-1.8,r:1.95,gemY:2.4,prompt:'借一块冲浪板去踏浪',
        action:()=>{
          onEquipSurf?.(true)
          sound.effect('surf')
          fx.burst('water',-3.1,INTERIOR_Y+1.4,-2.4,16)
          onWonder?.('shop','在海风杂货铺挑了一块彩色冲浪板，准备冲向浪花！')
          say('挑中了一块超帅的条纹冲浪板！出门跳进海里就能立姿冲浪 🏄',3.8)
        }
      })
      // Gachapon Capsule Machine (center back)
      const gacha=group(propsGroup,.2,0,-3.0)
      box(gacha,0xff627a,0,.65,0,1.1,1.3,1.0,.1)
      ball(gacha,new T.MeshStandardMaterial({color:0xdff8ff,transparent:true,opacity:.6}),0,1.75,0,.58,.58,.58)
      for(let i=0;i<6;i++){
        const a=i*PI/3
        ball(gacha,[0xffbf36,0x45d1c6,0xff7b91][i%3],cos(a)*.25,1.65+(i%2)*.18,sin(a)*.25,.14)
      }
      addSolid(.2,-3.0,1.3,1.2)
      addProp({
        id:'gacha',x:.2,z:-1.8,r:1.85,gemY:2.55,prompt:'扭一颗海湾惊喜扭蛋',
        action:()=>{
          const [prize,desc,bub]=GACHAPON_PRIZES[gachaIdx++%GACHAPON_PRIZES.length]
          sound.effect(bub?'bubble':'chime')
          fx.burst('shell',.2,INTERIOR_Y+1.6,-2.5,20)
          if(bub)onBubbles?.()
          else onEat?.(2.2)
          onWonder?.('shop','逛了海风杂货铺，还扭到了可爱的海湾纪念扭蛋！')
          say('咔哒叮咚！扭出：'+prize+'——'+desc,4.0)
        }
      })
      // Souvenir Shelf (right back)
      const shelf=group(propsGroup,3.2,0,-2.9)
      box(shelf,0xc67c44,0,1.1,0,2.1,2.2,.8,.06)
      for(let r=0;r<3;r++)box(shelf,0xfff3d4,0,.45+r*.68,.12,1.9,.08,.65,0)
      ball(shelf,0xffc947,-.5,1.3,.2,.18);ball(shelf,0x46c9d6,.4,1.3,.2,.22)
      addSolid(3.2,-2.9,2.2,1.0)
      addProp({
        id:'bottleShip',x:3.2,z:-1.8,r:1.85,gemY:2.4,prompt:'摇晃玻璃瓶帆船',
        action:()=>{
          sound.effect('bell')
          fx.burst('heart',3.2,INTERIOR_Y+1.5,-2.5,14)
          onWonder?.('shop','在海风杂货铺摇晃了可爱的玻璃瓶帆船！')
          say('叮铃~瓶子里的小红帆船轻轻晃起迷你波浪 ⛵✨',3.2)
        }
      })
    }else if(door.kind==='postoffice'){
      // Sorting counter & brass stamp press
      const desk=group(propsGroup,0,0,-2.7)
      box(desk,0x257b7a,0,.62,0,4.2,1.24,1.2,.08)
      box(desk,0xfff3d4,0,1.26,0,4.34,.12,1.32,.04)
      box(desk,0xffc947,0,1.46,.1,.45,.32,.36,.04)
      for(let i=-2;i<=2;i++)box(desk,0xfff7e4,i*.72,1.36,-.18,.48,.05,.32,0)
      addSolid(0,-2.7,4.4,1.35)
      addProp({
        id:'postDesk',x:0,z:-1.45,r:2.1,gemY:2.15,prompt:'查看/打印伙伴合影明信片',
        action:()=>{
          sound.effect('chime')
          onWonder?.('interior','走进贝壳邮局室内，整理了大家的海湾合影明信片！')
          onOpenPostOffice?.()
        }
      })
      // Writing desk & chair (right)
      const wdesk=group(propsGroup,3.2,0,1.0)
      box(wdesk,0xc67c44,0,.85,0,1.4,.12,1.8,.04)
      for(const lx of [-.56,.56])for(const lz of [-.74,.74])box(wdesk,0x9d5830,lx,.42,lz,.1,.84,.1,.02)
      box(wdesk,0xfff7e4,0,.95,0,.6,.04,.8,0)
      disc(wdesk,0xea6d5c,-1.05,.35,0,.38,.55)
      addSolid(3.2,1.0,1.6,1.9)
      addProp({
        id:'writeChair',x:2.1,z:1.0,r:1.75,gemY:1.85,prompt:'坐下写一张海湾明信片',
        action:()=>{
          indoorPose={mode:'sit',x:2.15,y:INTERIOR_Y+.58,z:1.0,yaw:PI/2}
          sound.effect('chime')
          fx.burst('heart',3.0,INTERIOR_Y+1.4,1.0,14)
          say('提起蘸水笔写下今天的冒险：「海风很甜，想把浪声寄回家 📮」',3.8)
        }
      })
    }else if(door.kind==='hut'){
      // Coconut Island Beach Hut Interior!
      // Beach Daybed / Hammock (left)
      const bed=group(propsGroup,-2.7,0,-1.8)
      box(bed,0xb46938,0,.32,0,2.3,.32,3.1,.08)
      box(bed,0xfff6dc,0,.56,0,2.1,.24,2.9,.08)
      box(bed,door.wallColor,0,.62,.45,2.12,.22,1.6,.08)
      box(bed,0xfff9ea,0,.74,-1.05,1.4,.22,.58,.08)
      addSolid(-2.7,-1.8,2.4,3.2)
      addProp({
        id:'hutBed',x:-1.3,z:-1.8,r:2.1,gemY:1.9,prompt:'躺上沙滩木屋吊床小憩',
        action:()=>{
          indoorPose={mode:'lie',x:-2.7,y:INTERIOR_Y+.92,z:-1.65,yaw:0}
          sound.effect('wave')
          fx.burst('heart',-2.7,INTERIOR_Y+1.4,-1.8,14)
          onWonder?.('interior','钻进了椰风岛的彩色海滩木屋里，躺在软软的木屋小床上听海浪！')
          say('钻进彩色沙滩木屋躺下来听椰风海浪，太治愈啦 🌴💤（移动或按 E 起身）',4.0)
        }
      })
      // Surfboard rack (center-right back)
      const sRack=group(propsGroup,2.8,0,-2.9)
      box(sRack,0xb46938,0,.95,0,2.1,1.9,.5,.06)
      for(let i=-1;i<=1;i++)ball(sRack,[0x19b8c8,0xffab31,0xf25763][i+1],i*.58,1.15,.3,.2,.92,.08)
      addSolid(2.8,-2.9,2.2,.8)
      addProp({
        id:'hutSurf',x:2.8,z:-1.8,r:1.95,gemY:2.35,prompt:'挑一块木屋冲浪板',
        action:()=>{
          onEquipSurf?.(true)
          sound.effect('surf')
          fx.burst('water',2.8,INTERIOR_Y+1.4,-2.4,16)
          say('背好彩色冲浪板啦！跑出木屋直接冲进碧蓝海面踏浪吧 🏄',3.8)
        }
      })
      // Tropical Coconut Drink Bar (center back)
      const bar=group(propsGroup,.2,0,-3.0)
      box(bar,0xdfa45b,0,.55,0,1.9,1.1,1.0,.06)
      for(let i=-1;i<=1;i++){
        ball(bar,0x7c4a26,i*.48,1.22,0,.17,.19,.17)
        box(bar,0xff627a,i*.48+.08,1.44,0,.03,.28,.03,0)
      }
      addSolid(.2,-3.0,2.0,1.1)
      addProp({
        id:'cocoDrink',x:.2,z:-1.85,r:1.85,gemY:2.1,prompt:'喝一口冰镇椰子水',
        action:()=>{
          sound.effect('cookie')
          onEat?.(2.6)
          fx.burst('shell',.2,INTERIOR_Y+1.4,-2.6,14)
          say('咕嘟咕嘟~现开冰椰子水带着阳光甜香，满血复活 🥥✨',3.4)
        }
      })
    }else{
      // Cozy Cottage / Windmill Farmhouse Interior!
      // Soft cottage bed (left)
      const bed=group(propsGroup,-2.8,0,-1.8)
      box(bed,0xa96238,0,.35,0,2.3,.38,3.1,.08)
      box(bed,0xfff7e2,0,.62,0,2.15,.26,2.95,.08)
      box(bed,door.trimColor,0,.68,.4,2.18,.22,1.65,.08)
      box(bed,0xfffbf0,0,.8,-1.05,1.45,.22,.56,.08)
      addSolid(-2.8,-1.8,2.4,3.2)
      addProp({
        id:'cotBed',x:-1.35,z:-1.8,r:2.1,gemY:1.95,prompt:'躺上软绵绵小床歇会儿',
        action:()=>{
          indoorPose={mode:'lie',x:-2.8,y:INTERIOR_Y+.98,z:-1.65,yaw:0}
          sound.effect('chime')
          fx.burst('heart',-2.8,INTERIOR_Y+1.5,-1.8,14)
          onWonder?.('interior',`走进「${door.name}」参观，还在屋里软软的小床上歇了会儿！`)
          say('陷进暖融融的海边小屋被窝里歇一会儿~ 🛏️✨（移动或按 E 起身）',3.8)
        }
      })
      // Bookshelf / Honey Cabinet (center-right back)
      const cab=group(propsGroup,1.8,0,-3.0)
      box(cab,0x9e5934,0,1.15,0,2.4,2.3,.9,.06)
      for(let r=0;r<3;r++){
        box(cab,0xfff2d2,0,.45+r*.7,.1,2.2,.08,.7,0)
        for(let k=-2;k<=2;k++)box(cab,[0xff6b84,0x45b8c6,0xffc645,0x67b87a][abs(k+r)%4],k*.38,.74+r*.7,.12,.26,.46,.52,.02)
      }
      addSolid(1.8,-3.0,2.5,1.0)
      addProp({
        id:'cotShelf',x:1.8,z:-1.85,r:1.95,gemY:2.55,prompt:door.isFarm?'品尝花田蜂蜜罐':'翻看屋主的海湾笔记',
        action:()=>{
          sound.effect(door.isFarm?'cookie':'chime')
          if(door.isFarm)onEat?.(2.6)
          fx.burst('shell',1.8,INTERIOR_Y+1.6,-2.5,14)
          onWonder?.('interior',`参观了「${door.name}」，还读到了屋主藏着的秘密笔记！`)
          say(COTTAGE_NOTES[door.noteIdx],4.6)
        }
      })
      // Tea Table & Chair (right mid)
      const tbl=group(propsGroup,2.9,0,1.1)
      disc(tbl,0xa75c34,0,.45,0,.12,.9)
      disc(tbl,0xfff2d2,0,.92,0,.85,.1)
      ball(tbl,0xffc745,-.15,1.08,0,.18,.16,.18) // teapot
      disc(tbl,door.trimColor,-1.15,.35,0,.38,.55)
      addSolid(2.9,1.1,1.7,1.5)
      addProp({
        id:'teaSeat',x:1.8,z:1.1,r:1.75,gemY:1.85,prompt:'坐下喝杯海风花茶',
        action:()=>{
          indoorPose={mode:'sit',x:1.8,y:INTERIOR_Y+.58,z:1.1,yaw:PI/2}
          onEat?.(2.6)
          sound.effect('cookie')
          fx.burst('heart',2.9,INTERIOR_Y+1.4,1.1,14)
          say('在「'+door.name+'」坐下喝了杯温热花茶，屋里好香呀 🍵',3.6)
        }
      })
    }
  }

  function enterInterior(door){
    currentDoor=door
    indoorPose=null
    buildTemplate(door)
    stage.visible=true
    bear.root.position.set(0,INTERIOR_Y+.04,2.45)
    bear.root.rotation.y=PI
    party.members.forEach((m,i)=>{
      const side=(i%2===0?-1:1)*(1.28+Math.floor(i/2)*.7)
      m.root.position.set(clamp(side,-3.6,3.6),INTERIOR_Y+.04,2.95-.35*Math.floor(i/2))
      m.root.rotation.y=PI
      m.root.visible=true
    })
    sound.effect('hello')
    onWonder?.('interior',`推开门走进了「${door.name}」，探索了温馨的屋里摆设！`)
    if(door.kind==='shop')onWonder?.('shop','推门逛了热闹的海风杂货铺，里面摆满冲浪板和扭蛋机！')
    say('欢迎来到「'+door.name+'」！点屋里家具都能互动，走到门口按 E 即可出门 🏡',4.2)
  }

  function exitInterior(){
    if(!currentDoor)return
    const d=currentDoor
    currentDoor=null
    indoorPose=null
    stage.visible=false
    onPoseChange?.('')
    bear.root.position.set(d.exitX,d.exitY+.04,d.exitZ)
    bear.root.rotation.y=0
    party.reset()
    sound.effect('wave')
    say('推门回到了阳光灿烂的海湾！',2.2)
  }

  function nearestDoor(pos){
    if(currentDoor)return null
    let best=null,bestD=Infinity
    for(const d of doors){
      if(abs(pos.y-d.y)>1.8)continue
      const dist=hypot(pos.x-d.x,pos.z-d.z)
      if(dist<2.35&&dist<bestD){bestD=dist;best=d}
    }
    return best
  }

  function nearestIndoorProp(pos){
    if(!currentDoor)return null
    if(indoorPose)return {id:'standUp',prompt:'起身活动',action:()=>{indoorPose=null;bear.root.position.y=INTERIOR_Y+.04;say('轻轻起身啦！',1.4)}}
    let best=null,bestD=Infinity
    for(const p of roomProps){
      const d=hypot(pos.x-p.x,pos.z-p.z)
      if(d<p.r&&d<bestD){bestD=d;best=p}
    }
    return best
  }

  function stepIndoor(dt,dir,yaw,time){
    if(!currentDoor)return false
    const pos=bear.root.position
    const walking=dir.length()>.08
    if(indoorPose){
      if(walking){
        indoorPose=null
        pos.y=INTERIOR_Y+.04
      }else{
        pos.set(indoorPose.x,indoorPose.y,indoorPose.z)
        bear.root.rotation.y=indoorPose.yaw
        bear.animate(time,dt,false,false,false,indoorPose.mode)
        party.members.forEach((m,i)=>{
          m.animate(time+i*.5,dt,false,false,false,'sit')
        })
        return true
      }
    }
    const speed=4.3
    const dx=(dir.x*cos(yaw)+dir.y*sin(yaw))*speed*dt
    const dz=(dir.y*cos(yaw)-dir.x*sin(yaw))*speed*dt
    const canMove=(nx,nz)=>{
      if(abs(nx)>4.4||nz<-3.5||nz>3.75)return false
      return !roomSolids.some(s=>abs(nx-s.x)<s.hw+.35&&abs(nz-s.z)<s.hd+.35)
    }
    if(canMove(pos.x+dx,pos.z))pos.x+=dx
    if(canMove(pos.x,pos.z+dz))pos.z+=dz
    pos.y=INTERIOR_Y+.04
    if(walking){
      const targetRot=Math.atan2(dx,dz)
      const diff=Math.atan2(sin(targetRot-bear.root.rotation.y),cos(targetRot-bear.root.rotation.y))
      bear.root.rotation.y+=diff*(1-Math.exp(-14*dt))
    }
    bear.animate(time,dt,walking,false,false,'',{speed:walking?4.3:0})
    // Gentle indoor companion follow (stay neatly inside walls & face with player when idle!)
    party.members.forEach((m,i)=>{
      const side=(i%2===0?-1:1)*(1.25+Math.floor(i/2)*.55)
      const tx=clamp(pos.x+side,-4.1,4.1)
      const tz=clamp(pos.z+.65+.35*Math.floor(i/2),-3.1,3.3)
      const mp=m.root.position
      const dist=hypot(tx-mp.x,tz-mp.z)
      const mov=dist>.32
      if(mov){
        mp.x=T.MathUtils.lerp(mp.x,tx,min(1,dt*4.5))
        mp.z=T.MathUtils.lerp(mp.z,tz,min(1,dt*4.5))
        const a=Math.atan2(tx-mp.x,tz-mp.z)
        m.root.rotation.y+=Math.atan2(sin(a-m.root.rotation.y),cos(a-m.root.rotation.y))*(1-Math.exp(-10*dt))
      }else{
        const a=bear.root.rotation.y
        m.root.rotation.y+=Math.atan2(sin(a-m.root.rotation.y),cos(a-m.root.rotation.y))*(1-Math.exp(-7*dt))
      }
      mp.y=INTERIOR_Y+.04
      m.animate(time+i*.5,dt,mov,false,false,'',{speed:mov?3.2:0})
    })
    // Animate indoor gems & exit beacon
    exitBeacon.position.y=.34+.08*sin(time*3)
    exitBeacon.rotation.y=time*2
    propsGroup.children.forEach(c=>{
      if(c.userData.bobBase!=null){
        c.position.y=c.userData.bobBase+.12*sin(time*2.8+c.position.x)
        c.rotation.y=time*2
      }
    })
    return true
  }

  function updateOutdoorMarkers(time,pos){
    if(currentDoor){
      for(const b of doorBadges)b.mesh.visible=false
      return
    }
    for(const b of doorBadges){
      const d=hypot(pos.x-b.door.x,pos.z-b.door.z)
      b.mesh.visible=d<14
      if(b.mesh.visible){
        b.mesh.position.y=b.baseY+.16*sin(time*3+b.door.x)
        b.mesh.rotation.y=time*2
      }
    }
  }

  return {
    doors,enterInterior,exitInterior,nearestDoor,nearestIndoorProp,stepIndoor,updateOutdoorMarkers,
    get inside(){return !!currentDoor},
    get roomName(){return currentDoor?.name??''},
    get isPosing(){return !!indoorPose},
    clearPose(){indoorPose=null}
  }
}
