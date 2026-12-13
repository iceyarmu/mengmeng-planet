import * as T from 'three'
import {group} from './art.js'
import {windmill} from './windmill.js'
import {blossom} from './blossom.js'
import {pine} from './pine.js'
import {lagoon} from './lagoon.js'

const {sin,cos,hypot}=Math
const {clamp,smoothstep,lerp}=T.MathUtils
export const limit=90
export const islands=[
  {name:'风车花田',x:-4,z:-55,w:31,d:24,grass:0x93c640,height:5.4},
  {name:'樱花岛',x:55,z:-22,w:26,d:29,grass:0x9bcd69,height:2.2},
  {name:'松果山',x:-58,z:-20,w:26,d:35,grass:0x65a957,height:4.6},
  {name:'蜜糖沙洲',x:-46,z:46,w:29,d:25,grass:0xa8cf56,height:1.55},
  {name:'椰风岛',x:42,z:44,w:29,d:23,grass:0x93cf63,height:1.45},
  {name:'珊瑚湾',x:0,z:67,w:17,d:14,grass:0x78c868,height:1.1}
]
export const paths=[
  [[-8,-33],[-10,-42],[-4,-50],[-7,-55],[-8,-62]],
  [[-31,-55],[-20,-55],[-7,-55],[5,-55],[13,-52],[22,-55]],
  [[12,-63],[9,-57],[13,-52],[14,-46]],
  [[34,-11],[38,-11],[47,-16],[53,-20],[62,-31]],
  [[47,-39],[52,-35],[53,-20],[55,-13],[54,-4],[54,1]],
  [[-36,-9],[-48,-13],[-58,-18],[-57,-25],[-56,-31],[-55,-39],[-49,-45]],
  [[-58,-18],[-63,-13],[-61,-6],[-54,10]],
  [[-63,-13],[-66,-10],[-69,-6]],
  [[-46,25],[-44,36],[-46,46],[-37,50],[-25,54]],
  [[42,26],[41,36],[42,44],[37,48],[23,53]],
  [[52,27],[49,35],[42,44],[52,48]],
  [[-12,66],[0,67],[12,66]]
]
// Endpoints overlap dry land. Only the original village has flat, fixed elevations.
const crossings=[
  [-.1,-23.8,-8,-36,2.25],[-21.8,-9,-38,-9,.62],[13.8,-11,36,-11,.65],
  [-14,9.8,-37,28,.62],[18.6,12.9,36,28,.54],
  [-49,-44,-29,-55],[20,-55,44,-41],[-54,8,-46,27],
  [54,0,52,28],[-25,54,-12,66],[12,66,23,53]
]
export function radiusAt(isle,angle){
  const a=angle+isle.x*.3
  return 1+.048*sin(4*a)+.028*cos(7*a)+.018*sin(13*a)
}
function inland(isle,x,z){
  const u=(x-isle.x)/isle.w,v=(z-isle.z)/isle.d
  return (radiusAt(isle,Math.atan2(v,u))-hypot(u,v))*Math.min(isle.w,isle.d)
}
export function islandAt(x,z){
  return islands.find(i=>Math.abs(x-i.x)<i.w*1.11&&Math.abs(z-i.z)<i.d*1.11&&inland(i,x,z)>0)
}

function height(i,x,z){
  const rim=inland(i,x,z)
  const hill=smoothstep(rim,2,Math.min(i.w,i.d)*.8)
  const north=i===islands[2]?clamp((6-z)/33,.06,1.4):1
  const wave=.19*sin(x*.35+z*.27)+.29*cos(z*.47)+.27*sin(.21*x)
  const edge=i.z>0?.72:1.48
  return clamp(rim*.32,-1.4,edge)+hill*(i.height*north+wave)
}

function pathDistance(x,z){
  let best=100
  for(const path of paths){
    for(let i=1;i<path.length;i++){
      const [ax,az]=path[i-1],[bx,bz]=path[i]
      const dx=bx-ax,dz=bz-az
      const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1)
      const u=x-ax-dx*t,v=z-az-dz*t
      best=Math.min(best,u*u+v*v)
    }
  }
  return Math.sqrt(best)
}

function landscape(root,i,rand){
  const sx=Math.ceil(i.w*1.13),sz=Math.ceil(i.d*1.13)
  const cols=sx*3,rows=sz*3
  const geo=new T.PlaneGeometry(2*sx,2*sz,cols,rows)
  geo.rotateX(-Math.PI/2)
  const points=geo.attributes.position
  const colors=new T.BufferAttribute(new Float32Array(points.count*3),3)
  const sand=new T.Color(0xffd793),grass=new T.Color(i.grass),trail=new T.Color(0xecc481)
  const color=new T.Color()
  for(let n=0;n<points.count;n++){
    const x=i.x+points.getX(n),z=i.z+points.getZ(n)
    const y=height(i,x,z)
    points.setY(n,y)
    const noise=sin(x*1.6)*cos(z*1.1)*.095
    const verge=i.z>0?.86:.61
    color.copy(sand).lerp(grass,smoothstep(y+noise,verge-.22,verge+.15))
    if(y>0)color.lerp(trail,1-smoothstep(pathDistance(x,z)+noise,.87,1.52))
    color.multiplyScalar(.93+rand()*.1+.065*sin(.9*x+.7*z)*sin(.63*z))
    colors.setXYZ(n,color.r,color.g,color.b)
  }
  geo.setAttribute('color',colors)
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
  mesh.receiveShadow=true
  mesh.position.set(i.x,0,i.z)
  root.add(mesh)

  // Read back the same two triangles used by the GPU so paws touch the hillside.
  i.sample=(x,z)=>{
    const u=(x-i.x+sx)*1.5,v=(z-i.z+sz)*1.5
    if(u<0||u>=cols||v<0||v>=rows)return -1.4
    const left=Math.floor(u),top=Math.floor(v)
    const index=top*(cols+1)+left
    const a=points.getY(index),b=points.getY(index+1)
    const c=points.getY(index+cols+1),d=points.getY(index+cols+2)
    const dx=u-left,dz=v-top
    return dx+dz<=1?a+(b-a)*dx+(c-a)*dz:d+(b-d)*(1-dz)+(c-d)*(1-dx)
  }
}

export function ground(x,z){
  let y=-1.4
  for(const i of islands){
    if(Math.abs(x-i.x)<i.w*1.13&&Math.abs(z-i.z)<i.d*1.13)y=Math.max(y,i.sample(x,z))
  }
  return y
}

export const bridges=[]
function bridge(root,kit,route,rand){
  const [x,z,ex,ez,start=ground(x,z)]=route
  const end=ground(ex,ez)
  const length=hypot(ex-x,ez-z)
  const dx=(ex-x)/length,dz=(ez-z)/length
  const level=t=>lerp(start,end,t)+.035+sin(t*Math.PI)*.81
  bridges.push({x,z,ex,ez,dx,dz,length,level})
  const deck=group(root,x,0,z)
  deck.rotation.y=Math.atan2(dx,dz)
  const {cube,pole,line,finish}=kit(deck)
  const count=Math.ceil(length/.47),step=length/count
  const wood=[0xc58549,0xe4ac69,0xdaa15e,0xb97840]
  for(let j=0;j<count;j++){
    const y=level((j+.5)/count)
    const pitch=-Math.atan((level((j+1)/count)-level(j/count))/step)
    cube(wood[Math.floor(rand()*4)],0,y-.091,(j+.5)*step,3.28,.18,step/Math.cos(pitch)-.012,pitch)
  }
  const spans=Math.ceil(length/3)
  for(const side of [-1,1]){
    const u=1.56*side
    for(let j=0;j<=spans;j++){
      const t=j/spans,y=level(t),v=t*length
      pole(0x865033,u,y/2,v,.112,y+2.08)
      pole(0xffcb64,u,y+.98,v,.132,.112)
      if(j%3===0){
        pole(0x295660,u,y+1.14,v,.18,.21)
        pole(0xffde8b,u,y+1.41,v,.14,.34)
        pole(0x295660,u,y+1.62,v,.21,.115)
      }
      if(!j)continue
      const mid=(j-.5)/spans
      const anchor=[u,level(mid)+.59,mid*length]
      line(0xfbe2aa,[u,y+.87,v],anchor,.036)
      const prev=(j-1)/spans
      line(0xfbe2aa,anchor,[u,level(prev)+.87,prev*length],.036)
      line(0x714734,[side*1.34,y-.21,v],[side*1.34,level(prev)-.21,prev*length],.1)
    }
  }
  finish()
}

export function deckAt(x,z){
  for(const b of bridges){
    const u=x-b.x,v=z-b.z
    if(Math.abs(u*b.dz-v*b.dx)>1.64)continue
    const t=(u*b.dx+v*b.dz)/b.length
    if(t>=0&&t<=1)return b.level(t)
  }
  return -1.4
}

// Small clusters break up the grass and mark the bends of the walking trails.
function groundCover(parent,kit,isle,rand){
  const root=group(parent)
  const {part,finish}=kit(root)
  const petals=[0xffedce,0xffb42b,0xff90a5,0xffffed]
  for(let n=0;n<isle.w*isle.d*.79;n++){
    const x=isle.x+isle.w*(rand()*2-1),z=isle.z+isle.d*(rand()*2-1)
    const y=isle.sample(x,z)
    if(y<.08)continue
    const path=pathDistance(x,z)
    if(path<1.3||y<.84){
      const size=rand()*.15+.051
      part('rock',rand()<.5?0xe7b57b:0xffe5b4,x,y+.008,z,size,.038,size*.58,0,rand()*6)
      continue
    }
    const flowers=n%5===1
    const tint=petals[n%4]
    for(let j=0;j<3;j++){
      const a=j*2.09+n
      const u=x+cos(a)*.16,v=z+sin(a)*.16
      const h=rand()*.104+.085,bottom=isle.sample(u,v)
      part('leaf',j===0?0x8bbe38:0x659f37,u,bottom+.062,v,.061,h,.048,.54,a)
      if(flowers)part('rock',tint,u,bottom+.064+h*.77,v,.082,.06,.082)
    }
  }
  finish()
  for(const mesh of root.children)mesh.castShadow=false
  return root
}

export function islandShore(){
  // Signed coast distance for the water shader, computed only when loading.
  const size=768
  const data=new Uint8Array(size*size)
  for(let row=0;row<size;row++){
    const z=(row/size-.5)*200
    for(let col=0;col<size;col++){
      const x=(col/size-.5)*200
      let d=12
      for(const i of islands){
        if(Math.abs(i.x-x)<i.w+16&&Math.abs(i.z-z)<i.d+16)d=Math.min(d,-inland(i,x,z))
      }
      data[row*size+col]=clamp(d/12*255,0,255)
    }
  }
  const map=new T.DataTexture(data,size,size,T.RedFormat)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// Clear a soft sightline through overhanging branches without hiding the whole grove.
function foliageMaterial(focus){
  const material=new T.MeshLambertMaterial()
  material.onBeforeCompile=shader=>{
    shader.uniforms.focusPoint={value:focus}
    shader.fragmentShader='uniform vec3 focusPoint;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
       float reach=length(focusPoint-cameraPosition);
       float front=reach-vViewPosition.z;
       if(front>.33){
         float radius=min(1.12, reach*.24)+.24*front;
         float fade=smoothstep(radius*.67,radius,length(vViewPosition.xy));
         float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
         if(grain>fade)discard;
       }`)
  }
  return material
}

export function archipelago(scene,kit,block){
  let seed=1947
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const terrain=group(scene)
  for(const i of islands)landscape(terrain,i,rand)
  bridges.length=0
  for(const link of crossings)bridge(terrain,kit,link,rand)
  const focus=new T.Vector3()
  const material=foliageMaterial(focus)
  const animations=[windmill,blossom,pine,lagoon].map(build=>{
    const root=group(terrain)
    const tick=build(root,kit,ground,block,rand,pathDistance)
    root.traverse(mesh=>{
      if(mesh.isInstancedMesh&&mesh.material.isMeshLambertMaterial)mesh.material=material
    })
    return tick
  })
  const patches=islands.map(i=>groundCover(terrain,kit,i,rand))
  return (t,pos)=>{
    focus.copy(pos)
    focus.y+=1.16
    for(const [index,patch] of patches.entries()){
      const i=islands[index]
      patch.visible=hypot(pos.x-i.x,pos.z-i.z)<Math.max(i.w,i.d)+22
    }
    for(const tick of animations)if(tick)tick(t)
  }
}
