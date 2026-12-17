import {pieces} from './home-furniture.js'
import {rooms} from './home-world.js'

export function size(id,r=0){
  const {w,d}=pieces[id]
  return r%2?{w:d,d:w}:{w,d}
}

function bounds(id,{room,x,z,r}){
  const {w,d}=size(id,r)
  return {x:rooms[room].x+x,z:rooms[room].z+z,hw:w/2,hd:d/2}
}

function nearby(a,b,gap){
  return Math.abs(a.x-b.x)<a.hw+b.hw+gap&&Math.abs(a.z-b.z)<a.hd+b.hd+gap
}

function initial(id){
  const {room,x,z}=pieces[id]
  return {room,x,z,r:id==='piano'?2:0}
}

// Match the navigation grid. A valid edit keeps every interaction point connected.
function accessCheck(world){
  const width=49
  const grid=new Uint8Array(width*41)
  for(let i=0;i<grid.length;i++){
    if(world.clear(i%width*.5-6,Math.floor(i/width)*.5-5))grid[i]=1
  }
  const queue=new Int16Array(grid.length)
  const goals=Object.values(world.places).map(p=>p.approach)
  goals.push(...rooms)
  const required=goals.map(({x,z})=>{
    let nearest=-1,distance=Infinity
    grid.forEach((open,i)=>{
      if(!open)return
      const d=(x-i%width*.5+6)**2+(z-Math.floor(i/width)*.5+5)**2
      if(d<distance){distance=d;nearest=i}
    })
    return nearest
  })
  return blocks=>{
    const free=grid.slice()
    for(const {x,z,hw,hd} of blocks.values()){
      const left=Math.ceil(2*(x-hw-.405)),right=Math.floor(2*(x+hw+.405))
      for(let row=Math.ceil(2*(z-hd-.405));row<=2*(z+hd+.405);row++){
        const start=(row+10)*width+12
        free.fill(0,start+left,start+right+1)
      }
    }
    if(!free[required[0]])return false
    queue[0]=required[0]
    let tail=1
    free[queue[0]]=2
    for(let i=0;i<tail;i++){
      const at=queue[i]
      for(const next of [at+1,at-1,at+width,at-width]){
        if(free[next]!==1)continue
        free[next]=2
        queue[tail++]=next
      }
    }
    return required.every(i=>free[i]===2)
  }
}

export function createLayout(world){
  const connected=world&&accessCheck(world)
  const positions=new Map()
  const obstacles=world?.furniture??new Map()
  // Keep doors, initial poses and scripted scenes free.
  const reserved=[
    [4.32,-3.98,2.55,1.55],[0,1.05],[1.47,1.12],[2.4,-.46],[-2.62,-.22],[-1.38,-.45],
    [-.98,-1.06],[.37,-.92],[2.74,-2.02],[4.11,-1.86],
    [11.94,-1.73],[11.36,-.46,2.98,1],[14.64,7.42],[16.01,7.56],
    [0,5,2,2],[12,5,2,2],[6,0,2,2],[6,10,2,2]
  ].map(([x,z,w=0,d=0])=>({x,z,hw:w/2,hd:d/2}))

  function canPlace(id,pos){
    if(!pieces[id]||!pos||!Number.isInteger(pos.room)||!rooms[pos.room])return false
    if(!Number.isFinite(pos.x)||!Number.isFinite(pos.z)||![0,1,2,3].includes(pos.r))return false
    const b=bounds(id,pos)
    if(Math.abs(pos.x)+b.hw>5.85||Math.abs(pos.z)+b.hd>4.85)return false
    if(id==='rug')return true
    if(!world)return true
    if(world.solid.some(other=>nearby(b,other,.09)))return false
    if(reserved.some(other=>nearby(b,other,.45)))return false
    for(const [key,other] of obstacles)if(key!==id&&nearby(b,other,.08))return false
    const layout=new Map(obstacles)
    layout.set(id,b)
    for(const {approach:p} of Object.values(world.places)){
      if(!world.clear(p.x,p.z,layout))return false
    }
    return connected(layout)
  }
  function placement(id){
    if(!pieces[id])return null
    return positions.get(id)??initial(id)
  }
  function fallback(id,pos){
    const start=initial(id)
    if(canPlace(id,start))return start
    for(const room of new Set([pos.room,start.room,0,1,2,3])){
      for(let z=-4;z<=4;z+=.5){
        for(let x=-5;x<=5;x+=.5){
          const p={room,x,z,r:0}
          if(canPlace(id,p))return p
        }
      }
    }
  }
  function sync(items,design){
    world?.applyDesign(design)
    obstacles.clear()
    positions.clear()
    const ids=Object.keys(pieces).sort((a,b)=>Number(!!design?.placements?.[b])-Number(!!design?.placements?.[a]))
    for(const id of ids){
      let pos=design?.placements?.[id]??initial(id)
      if(!items.has(id)){
        positions.set(id,pos)
        continue
      }
      if(!canPlace(id,pos))pos=fallback(id,pos)??pos
      positions.set(id,pos)
      if(id!=='rug')obstacles.set(id,bounds(id,pos))
    }
  }
  return {placement,canPlace,sync}
}
