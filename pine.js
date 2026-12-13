import * as T from 'three'

const {sin,cos,PI,hypot}=Math
const bark=0x6c4130, cedar=0xaa6132, brass=0xf1af40, linen=0xffedc1
const flint=[0x636575,0x817d80,0x9c9185,0xa99b89,0x887f83]
const firColors=[
  [0x18574b,0x247758,0x429659],
  [0x224e4a,0x276c60,0x398874],
  [0x3a6e42,0x548e46,0x77b54c],
  [0x91422c,0xe77326,0xffb328]
]

// Leave clearings along the footpath and around the two hiding places.
const clearings=[
  [-38,-10,4],[-43,-12,4.5],[-48,-13,4.8],[-53,-15.5,4.2],[-58,-18,4.9],
  [-57,-23,4.8],[-56,-28,4],[-56,-33,4],[-55,-38,4.3],[-53,-43,4],[-49,-48,4],
  [-62,-14,4.7],[-61,-7,5.1],[-58,0,4.3],[-55,5,4.5],
  [-68,-11,7.5],[-71,-7,4],[-61,-41,5],[-64,-39,2.7],[-62,-31,4.9],[-50,-31,4.9]
]
function open(x,z,padding=0){
  return clearings.some(([u,v,r])=>hypot(x-u,z-v)<r+padding)
}

function forest(parts,ground,block,rand){
  const {part,pole,cube}=parts
  const trees=[]
  function fir(x,z,height,palette){
    const y=ground(x,z)
    const r=height*.041
    pole(bark,x,y+height*.21-.3,z,r,height*.42+.75)
    for(let i=0;i<3;i++){
      const radius=height*(.24-i*.046)
      part('cone',palette[i],x,y+height*(.404+i*.186),z,radius,height*.48,radius,0,i*.37)
    }
    block(x,z,r*2,r*2,y+height*.72,'tree')
    trees.push([x,z])
  }
  for(let i=0;i<240&&trees.length<81;i++){
    const a=i*2.4, r=Math.sqrt(rand())*.874
    const x=-58+26*r*cos(a), z=-20+35*r*sin(a)
    if(open(x,z)||trees.some(([u,v])=>hypot(x-u,z-v)<2.4))continue
    const high=z<-24||x<-68
    fir(x,z,(high?6.8:4.4)+rand()*3.7,firColors[i%12===1?3:i%3])
  }
  for(const [i,[x,z]] of trees.entries()){
    const y=ground(x,z)
    if(i%3===0){
      const r=.5+rand()*.83
      part('rock',flint[i%5],x+.74,y+.04,z,r,r*.88,r*.89,.13,i)
      part('rock',0x789d42,x+.74,y+r*.47,z,r*.86,r*.56,r*.82,0,i)
    }
    if(i%4===2){
      for(let j=0;j<3;j++){
        const u=x+.58+j*.25,v=z+.47+rand()*.26
        const h=.22+rand()*.34
        const base=ground(u,v)
        pole(linen,u,base+h*.45,v,.061,h*.99)
        part('rock',j===2?brass:0xe64626,u,base+h,v,h*.6,h*.34,h*.6,0,i,.13)
        for(let k=-1;k<=1;k++)part('leaf',linen,u+k*h*.28,base+h*1.19,v+.25*h,.04,.038,.042)
      }
    }
  }
  for(let i=0;i<330;i++){
    const a=i*2.4,r=Math.sqrt(rand())*.88
    const x=-58+26*r*cos(a),z=-20+35*r*sin(a)
    if(open(x,z,-2.35))continue
    const y=ground(x,z)
    const color=[0x579134,0x7bad40,0x417b45,0x93b539][i%4]
    for(let j=0;j<6;j++){
      const angle=j*1.047
      part('leaf',color,x+sin(angle)*.22,y+.196,z+cos(angle)*.22,.14,.46,.077,.74,angle)
    }
    if(i%3===0){
      for(let j=0;j<3;j++){
        const u=x+rand()*.41-.2,v=z+rand()*.41-.2
        const height=.47+rand()*.24
        cube(0x468539,u,y+height/2,v,.034,height,.034)
        part('rock',[0xffb535,0xc4a1ff,linen][(i/3)%3],u,y+height,v,.149,.118,.142,0,j)
      }
    }
  }
}

function arch(parts,ground,block,rand){
  const {part,line,cube}=parts
  const y=ground(-56,-31)
  for(const side of [-1,1]){
    const x=-56+side*6
    const bottom=ground(x,-31)
    for(let i=0;i<5;i++){
      const level=bottom+(y+7-bottom)*i/4
      const radius=3.16-i*.35
      part('rock',flint[i],x+.34*sin(i),level,-31,radius,2.1,radius,.06,i,.08*side)
      if(i%2===1)part('rock',0x7c9e4d,x+.37,level+1.11,-30.75,radius*.94,.64,radius*.96)
    }
    block(x,-31,4.32,4.3,y+7.7,'tree')
    for(let j=0;j<12;j++){
      const a=j*.54,r=2.69+rand()*.9
      const u=x+r*sin(a),v=-31+r*cos(a)
      const size=.45+rand()*.6
      part('rock',flint[j%5],u,ground(u,v)+.15,v,size,size*.83,size*.92,0,a)
    }
  }
  for(let i=0;i<=10;i++){
    const a=i*PI/10
    const x=-56+6*cos(a),h=y+6.34+4.3*sin(a)
    part('rock',flint[(i+2)%5],x,h,-31,1.96,1.73,2.17,0,0,a)
    part('rock',0x6e943c,x,h+1.17,-31,1.65,.9,2.04,.17,i)
    for(let j=0;j<3;j++){
      const u=x+rand()-.5
      const len=.58+rand()*2.38
      line(0x497044,[u,h+.97,-29.12],[u-.18,h+.94-len,-29.04],.033)
      for(let v=0;v<len;v+=.29){
        const s=sin(v*11)>.05?-1:1
        part('leaf',j%2?0x78b147:0x498642,u-v*.18/len+s*.084,h+.9-v,-29,.134,.201,.075,.19,0,.62*s)
      }
    }
  }
  // Trail bunting hung between the arch's two piers.
  const knot=t=>[-60.5+9*t,y+6.59-1.04*sin(t*PI),-29.39]
  for(let j=0;j<17;j++){
    line(bark,knot(j/17),knot((j+1)/17),.022)
    const [x,h,z]=knot((j+.5)/17)
    part('flag',[brass,linen,0xe95535,0x1f938a][j%4],x,h-.28,z,.25,.51,.045,.12,0,PI)
  }
  // Lookout telescope on the far side of the arch.
  const x=-64,z=-39,h=ground(x,z)
  for(let i=0;i<3;i++){
    const u=x+.66*sin(i*2.094),v=z+.66*cos(i*2.094)
    line(cedar,[u,ground(u,v)-.13,v],[x,h+1.24,z],.067)
  }
  const lens=t=>[x+t*.68,h+1.31+.34*t,z+t*.67]
  line(0x25445c,lens(-1.08),lens(.78),.143)
  line(brass,lens(-1.1),lens(-.68),.24)
  line(0x85dff2,lens(-1.12),lens(-1.1),.19)
  line(brass,lens(.61),lens(.82),.172)
  cube(brass,x,h+1.21,z,.33,.26,.29)
}

function camp(parts,ground,block){
  const {cube,line,part,pole}=parts
  function tent(x,z,scale,color){
    const y=ground(x,z)
    const s=scale
    cube(bark,x,y-.52,z,s*4,1.24,s*3.8)
    cube(cedar,x,y+.12,z,s*4.2,.116,s*3.9)
    for(const side of [-1,1]){
      for(let i=-3;i<=3;i++){
        cube(Math.abs(i)===3?linen:color,x+side*.87*s,y+1.34*s,z+i*.56*s,3.22*s,.118,.57*s,0,0,-side*.965)
      }
      line(cedar,[x,y+2.77*s,z+side*2.05*s],[x+1.77*s,y,z+side*2.05*s],.065)
      line(cedar,[x,y+2.77*s,z+side*2.05*s],[x-1.77*s,y,z+side*2.05*s],.065)
      line(linen,[x+side*1.39*s,y+.67*s,z+1.59*s],[x+side*2.23*s,y-.24,z+2.14*s],.023)
    }
    line(cedar,[x,y+2.71*s,z-2.32*s],[x,y+2.71*s,z+2.32*s],.075)
    cube(0xb73827,x,y+.23,z+.2,2.3*s,.086,3.21*s)
    for(let i=-3;i<=3;i++)cube(linen,x+i*.32*s,y+.281,z+1.46*s,.158*s,.022,.67*s)
    cube(0xffd74b,x,y+.38,z-.54*s,1.64*s,.34,1.02*s)
    block(x,z,3.4*s,3.4*s,y+2.69*s,'tower')
  }
  tent(-69.8,-12.22,1,0xed7733)
  tent(-64.86,-15.97,.85,0x10888c)
  // Hammock of festival bulbs marking the clearing from the trail.
  const high=ground(-67,-13)+4.19
  for(const u of [-72.45,-62.3]){
    const h=ground(u,-14)
    pole(bark,u,(high+h)/2,-14,.078,high-h+.35)
    pole(brass,u,high+.15,-14,.105,.117)
  }
  const knot=t=>[-72.45+t*10.15,high-.67*sin(t*PI),-14]
  for(let j=0;j<18;j++){
    line(bark,knot(j/18),knot((j+1)/18),.019)
    const [u,h,v]=knot((j+.5)/18)
    pole(bark,u,h-.08,v,.037,.18)
    part('rock',j%3===0?brass:linen,u,h-.21,v,.096,.14,.096)
  }
  const x=-66,z=-10,y=ground(x,z)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    part('rock',flint[i%5],x+.97*cos(a),y+.13,z+.97*sin(a),.333,.314,.31,0,a)
  }
  for(const i of [-1,1]){
    line(bark,[x-.61,y+.27,z-i*.44],[x+.61,y+.27,z+i*.44],.154)
    const u=x+i*.23,v=z+i*2.14
    const h=ground(u,v)
    line(bark,[u-1.36,h+.31,v],[u+1.36,h+.31,v],.296)
    for(const j of [-1,1])line(0xffc684,[u+j*1.33,h+.31,v],[u+j*1.385,h+.31,v],.259)
  }
  for(let j=0;j<5;j++){
    const u=-68.83+j*1.6,v=-6.15+j*.82
    const h=ground(u,v)
    pole(cedar,u,h+.4,v,.104,1.33)
    if(j>0){
      const last=ground(u-1.6,v-.82)
      for(const offset of [.4,.87])line(cedar,[u,h+offset,v],[u-1.6,last+offset,v-.82],.08)
    }
  }
  return [x,y+.31,z]
}

function lights(root,ground,hearth,rand){
  const flies=Array.from({length:74},(_,i)=>{
    const x=-60+sin(i*2.4)*rand()*15,z=-22+cos(i*2.4)*rand()*23
    return [x,ground(x,z)+.69+rand()*1.59,z]
  })
  const fire=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),9+flies.length)
  const item=new T.Object3D()
  const [x,y,z]=hearth
  fire.frustumCulled=false
  for(let i=0;i<fire.count;i++){
    const color=i>=9?0xffef76:[0xff6428,0xffae27,0xffec60][i%3]
    fire.setColorAt(i,new T.Color(color))
  }
  root.add(fire)
  function tick(time){
    for(let i=0;i<9;i++){
      const a=i*2.4,r=i%3===2?.46:.29
      const height=.66+.21*sin(time*7+i*3)-i%3*.095
      item.position.set(x+cos(a)*r,y+height*.53,z+sin(a)*r)
      item.scale.set(.275,height,.264)
      item.rotation.z=cos(a)*.31+sin(time*6+i)*.12
      item.updateMatrix()
      fire.setMatrixAt(i,item.matrix)
    }
    flies.forEach(([u,v,w],i)=>{
      item.position.set(u+cos(time+i)*.56,v+sin(time*1.6+i)*.46,w+sin(time+i)*.54)
      item.scale.setScalar(.048+.034*sin(time*2+i))
      item.updateMatrix()
      fire.setMatrixAt(i+9,item.matrix)
    })
    fire.instanceMatrix.needsUpdate=true
  }
  tick(0)
  return tick
}

export function pine(root,kit,ground,block,rand){
  const parts=kit(root)
  forest(parts,ground,block,rand)
  arch(parts,ground,block,rand)
  const hearth=camp(parts,ground,block)
  parts.finish()
  return lights(root,ground,hearth,rand)
}
