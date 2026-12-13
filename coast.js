import {pier} from './pier.js'
import * as T from 'three'
import {group} from './art.js'
import {village} from './village.js'

// Batch repeated shapes in local coordinates, keeping moving objects independent.
const shapes = {
  cube:new T.BoxGeometry(),
  orb:new T.SphereGeometry(1,10,7),
  rock:new T.DodecahedronGeometry(1,0),
  leaf:new T.OctahedronGeometry(1,0),
  pole:new T.CylinderGeometry(1,1,1,12),
  cone:new T.CylinderGeometry(.04,1,1,20),
  taper:new T.CylinderGeometry(.86,1,1,28),
  loop:new T.TorusGeometry(1,.18,8,32),
  flag:new T.ConeGeometry(1,1,3)
}
const matte=new T.MeshLambertMaterial()
export function kit(root){
  const sets=new Map()
  const part=(type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
    const item=new T.Object3D()
    item.position.set(x,y,z)
    item.scale.set(w,h,d)
    item.rotation.set(rx,ry,rz,'YXZ')
    if(!sets.has(type))sets.set(type,[])
    sets.get(type).push({item,color})
    return item
  }
  const cube=(...args)=>part('cube',...args)
  const orb=(color,x,y,z,w,h=w,d=w)=>part('orb',color,x,y,z,w,h,d)
  const pole=(color,x,y,z,r,h)=>part('pole',color,x,y,z,r,h,r)
  function line(color,a,b,r){
    const p=new T.Vector3(...a), q=new T.Vector3(...b)
    const mid=p.clone().lerp(q,.5)
    const rod=pole(color,...mid.toArray(),r,p.distanceTo(q))
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize())
  }
  function finish(){
    for(const [type,list] of sets){
      const mesh=new T.InstancedMesh(shapes[type],matte,list.length)
      list.forEach(({item,color},i)=>{
        item.updateMatrix()
        mesh.setMatrixAt(i,item.matrix)
        mesh.setColorAt(i,new T.Color(color))
      })
      root.add(mesh)
      mesh.castShadow=mesh.receiveShadow=true
    }
  }
  return {part,cube,orb,pole,line,finish}
}

const cream=0xfff5cf, red=0xe84433, sea=0x178ca3, gold=0xffb536, navy=0x234560
const wood=0xa76037
export const plots=[
  // centre x,z, width, depth, elevation, surface
  [-8.5,-12,27,24,.62,0xffdfad],
  [-14,5,16,10,.62,0xffdfad],
  [9.5,-10.5,9,9,.65,0xb4d964],
  [-10,-20,24,8,2.25,0x99d359],
  [-19,3,6,14,1.8,0x9ad153],
  [16,10,8,7,.34,0xffdc92],
  [17,9,6,5,.54,0x9cd661],
  [0,8,4.6,16,.68,0xcd9053]
]
export const houses=[
  // x,z,width,depth,wall height
  [-9.5,4.5,4.6,4,4.2],[-15,2.9,4.2,4,5.5],
  [-10,-3.1,5,4,5.9],[-4.9,-3.6,4.6,4,4.25],
  [-16,-5,4.4,4,4.6],[-6.4,-11.2,5,4,5.65],
  [-.8,-11.7,5,4.6,4.4],[-14,-12,5.3,4,5.2],
  [-16.8,-20,4.5,4,5.5],[-10.8,-20.6,5,4,4.4],
  [-4,-20,5.2,4,6.2]
]
export function coast(scene){
  const land=group(scene)
  const parts=kit(land)
  const {part,finish}=parts
  let seed=37
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const solids=[]
  const lamps=[]
  const boats=[]
  const block=(x,z,w,d,top,kind)=>solids.push({x,z,w,d,top,kind})
  village(land,parts,plots,houses,block,lamps,rand)
  pier(land,kit,block)
  for(let j=0;j<42;j++){
    const a=j*2.4, r=122+rand()*22
    const h=2+rand()*8
    const x=Math.sin(a)*r,z=Math.cos(a)*r
    if(Math.abs(x)<104&&Math.abs(z)<104)continue
    part('rock',0x4a8492,x,-2,z,11,h+1,9,0,a,.18)
    part('rock',0x669987,x,h*.34,z,8,h*.59,8,0,a,.18)
    for(let j=0;j<9;j++){
      const slope=Math.abs(j-4)*.07
      part('cone',j%2?0x3a8271:0x4b8f77,x+j-4,h*(.96-slope),z+Math.sin(a+j)*2,.88,1.8+rand()*2,.85)
    }
  }
  finish()
  for(const [x,z,size,angle,c] of [[6.3,5.5,1,-.53,red],[-5,16,.8,.4,sea],[19,-4,1.3,.6,gold],[-29,7,1.2,.3,red],[8,22,.7,1,sea]]){
    const boat=group(scene,x,0,z)
    boat.scale.setScalar(size)
    boat.rotation.y=angle
    const b=kit(boat)
    b.orb(navy,0,.28,0,1.8,.6,.74)
    b.orb(cream,0,.48,0,1.84,.32,.76)
    b.orb(wood,0,.64,0,1.76,.2,.72)
    b.pole(wood,0,2.56,0,.055,4.38)
    b.part('flag',c,.46,4.58,0,.27,.94,.055,0,0,-1.57)
    for(const s of [-1,1]){
      const sail=new T.Shape()
      sail.moveTo(.09*s,1.08)
      sail.lineTo(1.7*s,1.08)
      sail.quadraticCurveTo(.67*s,2.3,.09*s,s===1?4.22:3.85)
      const cloth=new T.Mesh(new T.ShapeGeometry(sail),new T.MeshLambertMaterial({color:s===1?cream:c,side:T.DoubleSide}))
      boat.add(cloth)
      b.line(wood,[0,1,0],[1.73*s,1,0],.038)
    }
    for(const zOffset of [-.68,.68]){
      for(const xOffset of [-.8,0,.8]){
        b.pole(cream,xOffset,.52,zOffset,.074,.18)
        b.orb(navy,xOffset,.41,zOffset,.081,.056,.081)
      }
      b.line(0xe6cd94,[0,4.35,0],[1.73,.63,zOffset*.31],.014)
      b.line(0xe6cd94,[0,4.35,0],[-1.73,.63,zOffset*.31],.014)
    }
    b.part('loop',red,-.87,.63,.67,.2,.2,.27)
    b.cube(cream,.46,.87,0,.97,.36,.75)
    b.cube(navy,.46,1.067,0,1.05,.044,.81)
    for(const xOffset of [.24,.64])b.cube(sea,xOffset,.91,0,.24,.134,.774)
    b.finish()
    const reflection=new T.Mesh(new T.CircleGeometry(1,30),new T.MeshBasicMaterial({color:0x086988,transparent:true,opacity:.42}))
    reflection.rotation.x=-Math.PI/2
    reflection.scale.set(1.92,1,1)
    const shade=group(scene,x,.012,z)
    shade.rotation.y=angle
    shade.scale.setScalar(size)
    shade.add(reflection)
    boats.push(boat)
    block(x,z,2.7*size,1.35*size,.8*size,'boat')
  }
  return {solids,lamps,boats,land}
}
