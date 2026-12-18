import * as T from 'three'
import {rooms} from './home-world.js'
import {upgradeScene} from './cinema.js'

export function createView(scene){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  upgradeScene(renderer,scene,{exposure:.92,envIntensity:.12})
  const canvas=renderer.domElement
  document.body.prepend(canvas)
  const camera=new T.PerspectiveCamera(47,1,.06,80)
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(innerWidth,innerHeight)
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize',resize)
  window.addEventListener('orientationchange',()=>{setTimeout(resize,90);setTimeout(resize,280)},{passive:true})
  resize()
  const light=new T.HemisphereLight(0xfff1dc,0xd99b72,1.18)
  const sun=new T.DirectionalLight(0xffe5b8,2.35)
  sun.target.position.set(6,0,5)
  sun.position.set(1,13,12)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-18,top:18,near:.2,far:48})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.00025
  sun.shadow.normalBias=.026
  scene.add(light,sun,sun.target)
  const lamps=rooms.map(room=>{
    const lamp=new T.PointLight(0xffba64,0,10,1.5)
    lamp.position.set(room.x-1,3.7,room.z)
    scene.add(lamp)
    return lamp
  })
  scene.background=new T.Color()
  const daySky=new T.Color(0xf6cf92), nightSky=new T.Color(0x282a48)
  const dayLight=light.color.clone(), nightLight=new T.Color(0x7c90ea)
  const orbit={yaw:0,pitch:.43,zoom:8.7}
  let camGoal=null
  function setCameraGoal(goal){camGoal=goal}
  const focus=new T.Vector3()
  const target=new T.Vector3()
  const ray=new T.Raycaster()
  const plane=new T.Plane(new T.Vector3(0,1,0),0)
  function ground(x,y){
    pointer.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
    return pointer.ray.intersectPlane(plane,new T.Vector3())
  }
  function hitItem(x,y){
    pointer.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
    for(const {object} of pointer.intersectObjects(scene.children,true)){
      if(!visible(object))continue
      for(let node=object;node;node=node.parent){
        if(node.userData.itemId)return node.userData.itemId
      }
    }
    return null
  }
  const pointer=new T.Raycaster()
  const marker=new T.Vector3()
  function project(actor){
    marker.copy(actor.pos)
    marker.y+=actor.height+.38
    marker.project(camera)
    if(marker.z>1||marker.z< -1)return null
    return {x:(1+marker.x)*innerWidth/2,y:(1-marker.y)*innerHeight/2}
  }
  function visible(mesh){
    for(let node=mesh;node;node=node.parent)if(!node.visible)return false
    return true
  }
  function pickActor(x,y,actors){
    if(!actors?.length)return null
    pointer.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
    const roots=actors.filter(a=>!a.locked&&a.root.visible).map(a=>a.root)
    if(!roots.length)return null
    const hit=pointer.intersectObjects(roots,true).find(({object})=>visible(object))
    if(!hit)return null
    let actorId=null,part='body'
    for(let node=hit.object;node;node=node.parent){
      if(node.userData.actorPart==='head')part='head'
      if(Number.isInteger(node.userData.actorId)){actorId=node.userData.actorId;break}
    }
    return actorId===null?null:{actorId,part,distance:hit.distance,point:hit.point}
  }
  function pick(x,y,world,actors){
    const actorHit=pickActor(x,y,actors)
    pointer.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
    const furniture=world.interiors.filter(o=>o.visible)
    const hit=pointer.intersectObjects(furniture,true).find(({object})=>visible(object)&&!faded.has(object))
    if(actorHit&&(!hit||actorHit.distance<=hit.distance+.28)){
      return {actorId:actorHit.actorId,part:actorHit.part}
    }
    if(hit){
      for(let node=hit.object;node;node=node.parent){
        if(node.userData.keepsake)return {keepsake:node.userData.keepsake}
        if(node.userData.storyKeepsake)return {storyKeepsake:node.userData.storyKeepsake}
        if(Number.isInteger(node.userData.souvenirId))return {souvenirId:node.userData.souvenirId,souvenirNode:node}
        if(node.userData.itemId&&node.userData.itemId!=='rug')return {item:node.userData.itemId}
        if(node.userData.fixtureId)return {fixture:node.userData.fixtureId,fixtureNode:node}
      }
      const {x,y,z}=hit.point
      if(x< -5.2&&y>2.2&&z> -2.2&&z<4.4)return {shelf:true}
      const place=Object.values(world.places).find(({bounds:b})=>
        y>.05&&Math.abs(b.x-x)<=b.hw+.06&&Math.abs(b.z-z)<=b.hd+.06)
      if(place)return {place}
    }
    return {end:pointer.ray.intersectPlane(plane,new T.Vector3())}
  }
  const faded=new Map(), translucent=new Map()
  function reveal(actor,world){
    for(const [mesh,mat] of faded)mesh.material=mat
    faded.clear()
    if(!actor)return
    ray.ray.origin.copy(camera.position)
    ray.ray.direction.copy(actor.pos)
    ray.ray.direction.y+=actor.pose==='sleep' ? .38 : actor.pose==='lounge' ? .58 : actor.height*.65
    ray.ray.direction.sub(camera.position)
    ray.far=ray.ray.direction.length()-.24
    ray.ray.direction.normalize()
    for(const {object} of ray.intersectObjects(world.interiors.filter(o=>o.visible),true)){
      if(!visible(object)||faded.has(object))continue
      const mat=object.material
      if(!translucent.has(mat)){
        const ghost=mat.clone()
        ghost.transparent=true
        ghost.opacity=.13
        ghost.depthWrite=false
        translucent.set(mat,ghost)
      }
      faded.set(object,mat)
      object.material=translucent.get(mat)
    }
  }
  const shots={
    shelf:{at:[-5.54,3.32,1.1],yaw:Math.PI/2,pitch:.035,w:7.4,h:3.85},
    lamp:{at:[13.7,1.6,-4],yaw:-.22,pitch:.16,w:2.5,h:2.55},
    rug:{at:[12,.03,10],yaw:0,pitch:1.36,w:5,h:5.5},
    flowers:{at:[4.73,1.65,13.3],yaw:-.26,pitch:.18,w:2.55,h:2.7},
    clock:{at:[-4.32,3.76,-4.71],yaw:.11,pitch:.04,w:2.8,h:2.7}
  }
  function render(world,actor,dt,night,snap,inspect){
    if(camGoal&&!inspect){
      const k=1-Math.exp(-dt*7.5)
      orbit.zoom+=(camGoal.zoom-orbit.zoom)*k
      orbit.pitch+=(camGoal.pitch-orbit.pitch)*k
      if(Math.abs(orbit.zoom-camGoal.zoom)<.03&&Math.abs(orbit.pitch-camGoal.pitch)<.005){
        orbit.zoom=camGoal.zoom;orbit.pitch=camGoal.pitch
        camGoal=null
      }
    }
    scene.background.lerpColors(daySky,nightSky,night)
    light.color.lerpColors(dayLight,nightLight,night)
    light.intensity=1.18-night*.5
    const weather=world.sky??'sun'
    sun.intensity=(2.32-night*1.72)*(weather==='rain'?.72:weather==='snow'?.88:1)
    lamps.forEach(lamp=>lamp.intensity=night*16)
    world.interiors.forEach(obj=>obj.userData.setNight?.(night))
    const shot=typeof inspect==='object'?inspect:shots[inspect]
    const {yaw,pitch,zoom}=shot??orbit
    if(shot){
      focus.set(...shot.at)
    }else{
      target.copy(actor.pos)
      target.y+=actor.pose==='sleep' ? .57 : actor.pose==='lounge' ? .82 : 1.22
      focus.lerp(target,snap?1:1-Math.exp(-dt*8))
    }
    const distance=shot?Math.max(shot.w/camera.aspect,shot.h)/(2*Math.tan(camera.fov*Math.PI/360))
      :zoom*(camera.aspect<.85?1.16:1)
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(focus)
    camera.lookAt(focus)
    if(shot?.lift||shot?.shift){
      camera.setViewOffset(innerWidth,innerHeight,shot.shift,shot.lift,innerWidth,innerHeight)
    }else if(camera.view?.enabled)camera.clearViewOffset()
    world.cutaway(camera.position,focus)
    world.interiors[0].userData.cutDecor?.(camera.position)
    const nowSec=performance.now()*.001
    world.interiors[0].userData.tickTv?.(nowSec)
    world.interiors[2].userData.tickKitchen?.(nowSec)
    world.weather?.update(nowSec,night,weather,world.hour??12,camera.position)
    world.keepsakes.update(nowSec,night,camera.position)
    reveal(shot?null:actor,world)
    renderer.render(scene,camera)
  }
  function snapshot(model,lens){
    const studio=new T.Scene()
    const key=new T.DirectionalLight(0xfff1d4,2.1)
    key.position.set(-2,4,5)
    studio.add(key,new T.HemisphereLight(0xfff9ed,0xffdfd1,2),model)
    renderer.setSize(100,100,false)
    renderer.render(studio,lens)
    const url=canvas.toDataURL()
    resize()
    return url
  }
  function portrait(actor){
    const scale=actor.height/1.9
    const size=.71*scale
    const lens=new T.OrthographicCamera(-size,size,size,-size,.1,10)
    lens.position.set(0,1.38*scale,4)
    const model=actor.root.clone()
    model.position.set(0,0,0)
    model.rotation.set(0,0,0)
    return snapshot(model,lens)
  }
  function thumbnail(item,id){
    const model=item.clone()
    model.visible=true
    model.position.set(0,0,0)
    model.rotation.set(id==='rug'?1.18:.18,-.21,0)
    const bounds=new T.Box3().setFromObject(model,true)
    model.position.sub(bounds.getCenter(new T.Vector3()))
    const size=bounds.getSize(new T.Vector3())
    const r=.55*Math.max(size.x,size.y)
    const lens=new T.OrthographicCamera(-r,r,r,-r,.1,20)
    lens.position.z=8
    return snapshot(model,lens)
  }
  function capture(){
    renderer.render(scene,camera)
    return canvas.toDataURL('image/jpeg',.9)
  }
  return {render,canvas,camera,orbit,setCameraGoal,pick,pickActor,portrait,thumbnail,project,ground,hitItem,capture}
}
