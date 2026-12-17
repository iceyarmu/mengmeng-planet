import * as T from 'three'

const {abs,min,max,floor}=Math
const _mat4=new T.Matrix4()
const _pos=new T.Vector3()
const _quat=new T.Quaternion()
const _euler=new T.Euler()
const _scale=new T.Vector3()
const _col=new T.Color()

/**
 * Reusable InstancedMesh batch builder for long-map repeating architecture
 * (steel roof arches, window mullions, runway lights, conveyor rollers, stars, etc.).
 */
export function createInstancedBatch(geometry,material,items,{
  castShadow=false,
  receiveShadow=false,
  frustumCulled=false
}={}){
  const mesh=new T.InstancedMesh(geometry,material,items.length)
  mesh.castShadow=castShadow
  mesh.receiveShadow=receiveShadow
  mesh.frustumCulled=frustumCulled
  let hasColor=false
  for(let i=0;i<items.length;i++){
    const it=items[i]
    _pos.set(it.x??0,it.y??0,it.z??0)
    _euler.set(it.rx??0,it.ry??0,it.rz??0)
    _quat.setFromEuler(_euler)
    _scale.set(it.sx??1,it.sy??1,it.sz??1)
    _mat4.compose(_pos,_quat,_scale)
    mesh.setMatrixAt(i,_mat4)
    if(it.color!==undefined){
      _col.set(it.color)
      mesh.setColorAt(i,_col)
      hasColor=true
    }
  }
  mesh.instanceMatrix.needsUpdate=true
  if(hasColor&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  return mesh
}

/**
 * Dynamic Shadow Frustum Follower with world-space texel snapping so shadows stay
 * razor-sharp across 300m–2000m long maps without edge shimmering.
 */
export function createShadowFollower(dirLight,{
  offset=new T.Vector3(24,46,26),
  halfSize=30,
  mapSize=2048,
  near=2,
  far=135,
  normalBias=.035,
  bias=-.00025,
  smooth=7
}={}){
  dirLight.castShadow=true
  dirLight.shadow.mapSize.set(mapSize,mapSize)
  const sc=dirLight.shadow.camera
  sc.left=-halfSize;sc.right=halfSize
  sc.top=halfSize;sc.bottom=-halfSize
  sc.near=near;sc.far=far
  sc.updateProjectionMatrix()
  dirLight.shadow.normalBias=normalBias
  dirLight.shadow.bias=bias

  const focus=new T.Vector3()
  const snapped=new T.Vector3()
  const texelWorld=(halfSize*2)/mapSize
  let initialized=false

  function update(targetPos,dt=0.016,snapImmediate=false){
    if(!initialized||snapImmediate){
      focus.copy(targetPos)
      initialized=true
    }else{
      const alpha=1-Math.exp(-smooth*dt)
      focus.lerp(targetPos,alpha)
    }
    // Snap shadow anchor to a coarse world grid matching texel resolution to prevent crawl
    const step=texelWorld*4
    snapped.set(
      floor(focus.x/step+.5)*step,
      floor(focus.y/step+.5)*step,
      floor(focus.z/step+.5)*step
    )
    dirLight.target.position.copy(snapped)
    dirLight.position.copy(snapped).add(offset)
    dirLight.target.updateMatrixWorld()
  }

  return {update,focus}
}

/**
 * Bead-on-a-String Zone Streaming Manager.
 * Splits a long chapter into ordered Z-axis Zones, keeping only [active-1..active+1]
 * detailed props & update loops hot while keeping global Vista silhouettes visible.
 */
export function createZoneManager(scene){
  const zones=[]
  const globalSolids=[]
  const activeSolidsBuf=[]
  const activeConveyorsBuf=[]
  const activeHooksBuf=[]
  let currentIdx=0

  function addGlobalSolid(box){
    globalSolids.push(box)
    return box
  }

  function register({
    id,
    label='',
    zMin,
    zMax,
    group=null,
    detailGroup=null,
    solids=[],
    hooks=[],
    conveyors=[],
    update=null,
    alwaysVisible=false
  }){
    const minZ=min(zMin,zMax)
    const maxZ=max(zMin,zMax)
    const zGroup=group||new T.Group()
    if(!zGroup.parent)scene.add(zGroup)
    const zone={
      id,label,minZ,maxZ,
      centerZ:(minZ+maxZ)*.5,
      group:zGroup,
      detailGroup,
      solids,hooks,conveyors,
      update,alwaysVisible
    }
    zones.push(zone)
    return zone
  }

  function indexForZ(z){
    if(!zones.length)return 0
    for(let i=0;i<zones.length;i++){
      if(z>=zones[i].minZ&&z<=zones[i].maxZ)return i
    }
    let best=0,bestD=Infinity
    for(let i=0;i<zones.length;i++){
      const d=abs(z-zones[i].centerZ)
      if(d<bestD){bestD=d;best=i}
    }
    return best
  }

  function updateFocus(focusPos,t,dt,ctx,{wideView=false}={}){
    currentIdx=indexForZ(focusPos.z)
    for(let i=0;i<zones.length;i++){
      const z=zones[i]
      const distIdx=abs(i-currentIdx)
      // Keep structural silhouette visible within ±2 zones (or everywhere during aerial flight)
      // so players always see where they came from & the landmark ahead without pop-in!
      z.group.visible=wideView||z.alwaysVisible||distIdx<=2
      if(z.detailGroup){
        z.detailGroup.visible=!wideView&&(distIdx<=1)
      }
      if(z.update&&(distIdx<=1||wideView)){
        z.update(t,dt,ctx)
      }
    }
    return {index:currentIdx,zone:zones[currentIdx]||null}
  }

  function getActiveSolids(pos,margin=7){
    activeSolidsBuf.length=0
    for(let i=0;i<globalSolids.length;i++)activeSolidsBuf.push(globalSolids[i])
    const pz=pos.z
    for(let i=0;i<zones.length;i++){
      const z=zones[i]
      if(pz>=z.minZ-margin&&pz<=z.maxZ+margin){
        const list=z.solids
        for(let j=0;j<list.length;j++)activeSolidsBuf.push(list[j])
      }
    }
    return activeSolidsBuf
  }

  function getActiveConveyors(pos,margin=4){
    activeConveyorsBuf.length=0
    const pz=pos.z
    for(let i=0;i<zones.length;i++){
      const z=zones[i]
      if(pz>=z.minZ-margin&&pz<=z.maxZ+margin){
        const list=z.conveyors
        for(let j=0;j<list.length;j++)activeConveyorsBuf.push(list[j])
      }
    }
    return activeConveyorsBuf
  }

  function getActiveHooks(pos,margin=16){
    activeHooksBuf.length=0
    const pz=pos.z
    for(let i=0;i<zones.length;i++){
      const z=zones[i]
      if(pz>=z.minZ-margin&&pz<=z.maxZ+margin){
        const list=z.hooks
        for(let j=0;j<list.length;j++)activeHooksBuf.push(list[j])
      }
    }
    return activeHooksBuf
  }

  return {
    zones,
    register,
    addGlobalSolid,
    indexForZ,
    updateFocus,
    getActiveSolids,
    getActiveConveyors,
    getActiveHooks,
    get currentIndex(){return currentIdx},
    get currentZone(){return zones[currentIdx]||null}
  }
}

/**
 * Smoothly blends sky background, linear fog range & color along Z-axis progress,
 * creating the "It Takes Two" mood shift as you travel across a colossal chapter.
 */
export function createAtmosphereAlongZ(scene,stops){
  const sorted=[...stops].sort((a,b)=>b.z-a.z) // +Z (start) -> -Z (end)
  const bgA=new T.Color(),bgB=new T.Color()
  const fogA=new T.Color(),fogB=new T.Color()

  function apply(z){
    if(!sorted.length)return
    let a=sorted[0],b=sorted[sorted.length-1],t=0
    if(z>=sorted[0].z){
      a=b=sorted[0];t=0
    }else if(z<=sorted[sorted.length-1].z){
      a=b=sorted[sorted.length-1];t=0
    }else{
      for(let i=0;i<sorted.length-1;i++){
        if(z<=sorted[i].z&&z>=sorted[i+1].z){
          a=sorted[i];b=sorted[i+1]
          const span=max(.001,a.z-b.z)
          t=(a.z-z)/span
          break
        }
      }
    }
    bgA.set(a.bg);bgB.set(b.bg)
    fogA.set(a.fog??a.bg);fogB.set(b.fog??b.bg)
    if(scene.background?.isColor)scene.background.lerpColors(bgA,bgB,t)
    if(scene.fog){
      scene.fog.color.lerpColors(fogA,fogB,t)
      if('near' in scene.fog&&a.near!==undefined&&b.near!==undefined){
        scene.fog.near=a.near+(b.near-a.near)*t
        scene.fog.far=a.far+(b.far-a.far)*t
      }
    }
  }

  return {apply}
}
