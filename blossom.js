import * as T from 'three'

const red=0xc93f31, scarlet=0xf15336, ivory=0xfff1cc, gilt=0xffbf52
const teal=0x247177, blue=0x1b4554, bark=0x60343e, stone=0x688483

// Sweep one curved profile along each roof face, lifting the four eaves.
function roof(root,x,y,z,rise,radius){
  const vertices=[],colors=[]
  function point(face,t,u){
    const r=radius*(.11+.89*t)
    const h=rise*((1-t)**2+.31*t*t*u*u)
    const a=face*Math.PI/2
    return [x+r*(u*Math.cos(a)+Math.sin(a)),y+h,z+r*(Math.cos(a)-u*Math.sin(a))]
  }
  function panel(a,b,c,d,color){
    vertices.push(...a,...b,...d,...b,...c,...d)
    const shade=new T.Color(color)
    for(let i=0;i<6;i++)colors.push(shade.r,shade.g,shade.b)
  }
  function down(p,dy){
    return [p[0],p[1]-dy,p[2]]
  }
  const rows=7,columns=18
  for(let face=0;face<4;face++){
    for(let j=0;j<columns;j++){
      const u=2*j/columns-1,v=u+2/columns
      for(let i=0;i<rows;i++){
        const t0=i/rows,t1=(i+1)/rows
        const color=j===0||j===columns-1?blue:(i+j)%2?teal:0x296970
        panel(point(face,t0,u),point(face,t0,v),point(face,t1,v),point(face,t1,u),color)
      }
      const a=point(face,1,u),b=point(face,1,v)
      panel(a,b,down(b,.08),down(a,.08),gilt)
      panel(down(a,.08),down(b,.08),down(b,.25),down(a,.25),blue)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  const tiles=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  tiles.castShadow=tiles.receiveShadow=true
  root.add(tiles)
}

function picnic(root,ground){
  const lawn=new T.PlaneGeometry(4.1,2.6,24,16)
  lawn.rotateX(-Math.PI/2)
  const positions=lawn.attributes.position
  for(let i=0;i<positions.count;i++){
    positions.setY(i,ground(47+positions.getX(i),-6+positions.getZ(i))+.038)
  }
  lawn.computeVertexNormals()
  const fabric=document.createElement('canvas')
  fabric.width=512
  fabric.height=320
  const ctx=fabric.getContext('2d')
  ctx.fillStyle='#fff4cf'
  ctx.fillRect(0,0,512,320)
  ctx.fillStyle='#ee5147a0'
  for(let i=0;i<512;i+=64){
    ctx.fillRect(i,0,32,320)
    ctx.fillRect(0,i,512,32)
  }
  ctx.strokeStyle='#fff3d4'
  ctx.lineWidth=5
  ctx.strokeRect(7,7,498,306)
  const map=new T.CanvasTexture(fabric)
  map.colorSpace=T.SRGBColorSpace
  const cloth=new T.Mesh(lawn,new T.MeshLambertMaterial({map,side:T.DoubleSide}))
  cloth.position.set(47,0,-6)
  cloth.receiveShadow=true
  root.add(cloth)
}

function fallingPetals(root,trees,rand){
  const count=300
  const petals=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),count)
  const drift=Array.from({length:count},(_,i)=>{
    const [x,y,z]=trees[i%trees.length]
    petals.setColorAt(i,new T.Color([0xffb5ca,0xfff3e7,0xff8cad][i%3]))
    return {x:x+rand()*5-2.5,y,z:z+rand()*5-2.5,phase:rand(),rate:.11+rand()*.14}
  })
  root.add(petals)
  const leaf=new T.Object3D()
  leaf.scale.set(.083,.016,.052)
  function tick(t){
    for(let i=0;i<count;i++){
      const {x,y,z,phase,rate}=drift[i]
      const f=(phase+t*rate)%1
      leaf.position.set(x+f*2+Math.sin(t+i)*.44,y+5-f*6,z+.68*Math.sin(i+f*7))
      leaf.rotation.set(i+f*12,t+phase,t*2)
      leaf.updateMatrix()
      petals.setMatrixAt(i,leaf.matrix)
    }
    petals.instanceMatrix.needsUpdate=true
  }
  tick(0)
  petals.boundingSphere=new T.Sphere(new T.Vector3(55,5,-22),32)
  return tick
}

export function blossom(root,kit,ground,block,rand){
  const {part,pole,cube,orb,line,finish}=kit(root)
  const pick=items=>items[Math.floor(rand()*items.length)]
  const trees=[]
  function lantern(x,y,z,size){
    const r=.26*size
    part('rock',0xff834a,x,y,z,r,r*1.35,r)
    for(const s of [-1,1]){
      cube(gilt,x,y+s*r,z,1.46*r,.072*size,1.46*r)
      cube(red,x,y+s*r*.47,z,1.9*r,.021*size,1.9*r)
    }
    line(red,[x,y-r,z],[x,y-r*2.18,z],.023*size)
  }

  function cherry(x,z,s){
    const y=ground(x,z)
    trees.push([x,y,z])
    const tilt=(rand()-.5)*.83*s
    const split=[x+tilt,y+s*2.08,z]
    line(bark,[x,y-.36,z],split,.29*s)
    block(x,z,.52*s,.52*s,y+2.52*s,'tree')
    const shade=pick([0xeb769f,0xff8eb1,0xfbb0bd,0xff829d])
    for(let i=0;i<6;i++){
      const a=i*2.4+x
      const height=s*(3.64+rand()*.74+i*.32)
      const r=i===5?.15:s*(1.36+rand()*.86)
      const u=x+tilt+Math.cos(a)*r,v=z+Math.sin(a)*r
      const joint=[(u+x)/2,y+height*.72,(v+z)/2]
      line(bark,split,joint,.154*s)
      line(0x824859,joint,[u,y+height,v],.112*s)
      part('rock',shade,u,y+height,v,s*2.13,s*1.33,s*1.76,rand()*.45,a,.18)
      for(let j=0;j<3;j++){
        const b=a+j*2.1
        const scale=s*(.65+rand()*.5)
        const color=j?pick([0xffb1c3,0xffced1,shade]):0xdb6086
        part('rock',color,u+Math.cos(b)*s*1.5,y+height+(j?1:-1)*s*.61,v+Math.sin(b)*s*1.18,
          scale,scale*.78,scale,.18,b,.22)
      }
    }
    for(let j=0;j<7;j++){
      const u=x+rand()*1.8-1,v=z+rand()*1.6-.8
      part('rock',pick([0x649544,0x95be53,0x46834e,0x728e60]),u,ground(u,v),v,.69,.41,.7,.34,j)
    }
    for(let j=0;j<55;j++){
      const a=j*2.4,r=rand()*3.86
      const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r
      const color=pick([0xf77c9b,0xffacc5,0xffdee3,0xf5ecb5])
      const h=ground(u,v)
      part('leaf',color,u,h+.036,v,.117,.039,.084,0,a)
      const picnicArea=Math.abs(u-47)<2.3&&Math.abs(v+6)<1.6
      if(j%4===0&&!picnicArea){
        part('leaf',0x68a93b,u,h+.136,v,.064,.25,.06,0,a,.48)
        part('leaf',0x9ac943,u,h+.126,v,.07,.21,.078,0,a,-.62)
        part('rock',color,u,h+.31,v,.13,.118,.13)
      }
    }
  }
  const grove=[
    [37,-18,1.03],[38,-24,1.18],[39,-30,.98],[46,-29,1.16],[43,-22,.83],
    [48,-34,.9],[52,-42,1.14],[56,-37,.89],[63,-42,1.07],[68,-38,.85],
    [72,-35,1.2],[71,-26,1.4],[75,-20,.9],[66,-17,1.12],[69,-10,.85],
    [58,-14,1.21],[62,-5,.89],[59,-2,.82],[48,-12,1],[42,-8,1.13],
    [45,-3.8,.91],[51,-8,.84],[49,-1.8,.97],[53,-26,.88],[65,-22,.76]
  ]
  for(const [x,z,s] of grove)cherry(x,z,s)

  function gate(x,z,angle){
    const y=ground(x,z)+4.4
    const local=t=>[x+Math.cos(angle)*t,z-Math.sin(angle)*t]
    for(const s of [-1,1]){
      const [px,pz]=local(2.12*s)
      const base=ground(px,pz)
      pole(red,px,(base+y)/2,pz,.178,y-base+.22)
      pole(blue,px,base+.26,pz,.204,.74)
      pole(gilt,px,base+.65,pz,.212,.068)
      pole(gilt,px,y-.077,pz,.24,.126)
      const [lx,lz]=local(s*2.83)
      lantern(lx,y-.58,lz,1.1)
      const [u,v]=local(2.75*s)
      cube(blue,u,y+.22,v,1.68,.2,.65,0,angle,s*.21)
    }
    cube(blue,x,y+.065,z,4.08,.2,.65,0,angle)
    cube(scarlet,x,y-.092,z,6.26,.19,.53,0,angle)
    cube(red,x,y-.87,z,5.5,.156,.22,0,angle)
    cube(gilt,x,y-.48,z,.58,.78,.27,0,angle)
    cube(blue,x,y-.48,z,.46,.65,.3,0,angle)
    cube(ivory,x,y-.48,z,.175,.175,.334,0,angle,Math.PI/4)
  }
  gate(38,-11,Math.PI*.5+.22)
  gate(47,-39,.6)
  gate(54,-4,0)

  const x=62,z=-31
  const y=ground(x,z)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const cx=x+2.65*s,cz=z+2.65*t
      const base=ground(cx,cz)
      pole(red,cx,(base+y+4.6)/2,cz,.24,y+4.92-base)
      pole(stone,cx,base+.18,cz,.334,.56)
      pole(gilt,cx,base+.49,cz,.304,.09)
      block(cx,cz,.5,.5,y+4.57,'tree')
      cube(scarlet,cx,y+4.04,cz,.79,.49,.79)
      cube(gilt,cx,y+3.77,cz,.69,.09,.69)
      line(bark,[cx,y+4.42,cz],[x+s*3.26,y+4.42,z+t*3.26],.08)
      lantern(x+s*3.26,y+3.91,z+t*3.26,1.48)
    }
    cube(red,x,y+4.32,z+2.65*s,7.55,.38,.33)
    cube(red,x+2.65*s,y+4.32,z,.33,.38,7.55)
    for(let i=-2;i<=2;i++){
      cube(scarlet,x+i,y+4.46,z,.178,.211,7.63)
      cube(scarlet,x,y+4.45,z+i,7.63,.207,.18)
    }
  }
  roof(root,x,y+4.67,z,2.35,4.64)
  cube(red,x,y+6.26,z,4.18,1.75,4.18)
  for(let j=-2;j<=2;j++){
    cube(ivory,x+j*.69,y+6.29,z,.54,1.24,4.23)
    cube(ivory,x,y+6.29,z+j*.69,4.23,1.24,.54)
  }
  roof(root,x,y+7.04,z,2.91,3.64)
  pole(gilt,x,y+10.32,z,.113,1.31)
  for(let i=0;i<5;i++)pole(gilt,x,y+9.91+i*.205,z,.47-.068*i,.087)
  orb(gilt,x,y+11.05,z,.195)

  for(const [u,v] of [[42,-16],[45,-10],[49,-21],[55,-26],[60,-25],[65,-26],[57,-34],[53,-37],[57,-10],[62,-9],[67,-32]]){
    const h=ground(u,v)
    cube(stone,u,h+.11,v,.67,.35,.67)
    cube(stone,u,h+.544,v,.291,.656,.291)
    cube(stone,u,h+.953,v,.758,.179,.758)
    cube(0xffcc69,u,h+1.25,v,.446,.456,.446)
    for(const s of [-1,1])for(const t of [-1,1]){
      cube(stone,u+s*.221,h+1.26,v+t*.221,.092,.493,.092)
    }
    cube(stone,u,h+1.55,v,.868,.173,.868)
    part('rock',0x789449,u,h+1.68,v,.485,.214,.478)
    part('rock',stone,u,h+1.96,v,.159,.181,.159)
  }
  picnic(root,ground)
  const basket=ground(48.44,-5.32)
  cube(0xba7237,48.44,basket+.241,-5.32,.78,.42,.53)
  cube(0xf1b967,48.44,basket+.447,-5.32,.84,.072,.57)
  part('loop',0x9b5027,48.44,basket+.447,-5.32,.261,.329,.222)
  for(let i=0;i<3;i++)orb([red,scarlet,gilt][i],48.2+i*.21,basket+.477,-5.25,.115)
  finish()
  return fallingPetals(root,trees,rand)
}
