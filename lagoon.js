import * as T from 'three'
import {group} from './art.js'

const cream=0xfff6d5,berry=0xf14c63,tangerine=0xff952e,lagoonBlue=0x139aaa
const sky=0x47c9d4,navy=0x22485b,driftwood=0xb46938,rope=0xfbdba0
const sand=0xeaa651,sunlit=0xffcd77
const tau=Math.PI*2

// Alternating canvas panels, with a little overhang along the scalloped hem.
function parasolCloth(){
  const geo=new T.BufferGeometry()
  const vertices=[],colors=[]
  for(let i=0;i<12;i++){
    const a=tau*i/12,b=tau*(i+1)/12
    const color=new T.Color(i%2?cream:berry)
    const start=[Math.cos(a),0,Math.sin(a)]
    const end=[Math.cos(b),0,Math.sin(b)]
    vertices.push(0,.42,0,...end,...start,...start,...end,
      Math.cos((a+b)/2),-.14,Math.sin((a+b)/2))
    for(let j=0;j<6;j++)colors.push(color.r,color.g,color.b)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}

export function lagoon(root,kit,ground,block,rand){
  const fabric=parasolCloth()
  const stripe=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const pick=colors=>colors[Math.floor(rand()*colors.length)]

  function beach(name){
    const island=group(root)
    island.name=name
    const {part,cube,pole,line,finish}=kit(island)
    const rock=(...args)=>part('rock',...args)
    function palm(x,z,h){
      const base=ground(x,z),y=base+h
      const lean=(rand()-.5)*.76
      const width=h*.044
      block(x,z,width*2,width*2,y,'tree')
      for(let i=0;i<5;i++){
        const d=i/5
        const offset=lean*d*d
        part('taper',i%2?0xa66136:driftwood,x+offset,base+(d+.09)*h,z,
          width*(1.3-d*.42),h*.245,width*(1.3-d*.42),0,0,-lean*2*d/h)
      }
      const cx=x+lean
      for(let i=0;i<11;i++){
        const angle=i*2.4
        const length=h*(.33+rand()*.16)
        const elevation=i<7?.18:.7
        const green=pick(i<7?[0x198665,0x26964d,0x349650]:[0x8dc638,0x77bc32,0x52b044])
        const dx=Math.sin(angle)*length,dz=Math.cos(angle)*length
        part('leaf',green,cx+dx*.33,y+elevation*length*.35,z+dz*.33,
          length*.21,.14,length*.5,-elevation,angle,.19)
        part('leaf',green,cx+dx*.78,y+(elevation*.59-.16)*length,z+dz*.78,
          length*.18,.09,length*.39,.49,angle,.16)
      }
      for(let j=0;j<3;j++){
        rock(0x9a5323,cx+Math.sin(j*2.1)*.23,y-.15,z+Math.cos(j*2.1)*.23,.17,.21,.17)
      }
    }
    function shrub(x,z,r){
      const y=ground(x,z)
      for(let j=0;j<11;j++){
        const a=j*2.4
        part('leaf',pick([0x55a844,0x74bb32,0x149174,0xb1c232]),x+Math.sin(a)*r*.41,
          y+r*(.28+rand()*.32),z+Math.cos(a)*r*.41,r*.19,r*.81,r*.1,.53+rand()*.62,a)
      }
      for(let j=0;j<4;j++){
        const a=j*1.57
        rock(j%2?berry:0xffce37,x+Math.sin(a)*r*.47,y+r*.8,z+Math.cos(a)*r*.47,.13,.15,.13)
      }
    }
    function shore(cx,cz,rx,rz){
      for(let j=0;j<43;j++){
        const angle=tau*(j+rand())/43
        const x=cx+rx*Math.cos(angle)*(.73+rand()*.16)
        const z=cz+rz*Math.sin(angle)*(.74+rand()*.15)
        if(Math.abs(x-cx)<2.9||Math.abs(z-cz)<2.9)continue
        const size=.23+rand()*.61
        rock(pick([0x97807c,0xcea17c,0xa88c80]),x,ground(x,z)-.12,z,size,size*.78,size*.91,.24,angle)
        if(j%2===0)shrub(x+.5,z+.5,.42+rand()*.6)
      }
    }
    function parasol(x,z,r){
      const y=ground(x,z)
      const umbrella=new T.Mesh(fabric,stripe)
      umbrella.position.set(x,y+2.53,z)
      umbrella.scale.setScalar(r)
      umbrella.castShadow=umbrella.receiveShadow=true
      island.add(umbrella)
      pole(driftwood,x,y+1.5,z,.05,3.12)
      rock(cream,x,y+2.55+r*.42,z,.084,.087,.084)
      for(const s of [-1,1]){
        const u=x+s*.72
        const base=ground(u,z)
        for(let i=-2;i<=2;i++){
          cube(i%2?cream:lagoonBlue,u+i*.17,base+.35,z,.172,.091,1.3)
          cube(i%2?cream:lagoonBlue,u+i*.17,base+.71,z-.91,.172,.091,.98,1)
        }
        for(const v of [-1,1]){
          cube(driftwood,u+v*.379,base+.091,z,.073,.7,.087,.67)
          cube(driftwood,u+v*.379,base+.091,z,.073,.7,.087,-.67)
        }
      }
    }
    return {part,cube,pole,line,finish,rock,palm,shrub,shore,parasol}
  }

  // Western beach. The two outer drums and the tall keep are climbable.
  function castle(){
    const {part,cube,pole,finish,rock,palm,shrub,shore,parasol}=beach('蜜糖沙洲')
    shore(-46,46,29,25)
    for(const p of [[-66,40,5],[-64,38,4],[-50,29,5],[-56,34,6],[-32,34,5.4],[-34,36,4],
      [-26,52,5],[-34,59,4.7],[-61,56,4.8],[-51,62,4.7],[-53,63,4]])palm(...p)
    const x=-56,z=40
    function drum(u,v,h,r){
      const y=ground(u,v)+h
      part('taper',sand,u,y-h*.5-.47,v,r,h+.94,r)
      pole(sunlit,u,y-.25,v,r*.94,.5)
      block(u,v,r*1.65,r*1.65,y,'tower')
      for(let i=0;i<10;i++){
        const a=tau*i/10
        cube(sunlit,u+Math.sin(a)*r*.78,y+.179,v+Math.cos(a)*r*.78,.47,.39,.42,0,a)
        if(i%2===0)cube(0x9f5933,u+Math.sin(a)*r*.899,y-1.5,v+Math.cos(a)*r*.899,.28,.86,.106,0,a)
      }
      pole(driftwood,u,y+1.24,v,.057,2.55)
      part('flag',h>6?berry:lagoonBlue,u+.83,y+2.17,v,.52,1.76,.12,0,0,-Math.PI/2)
    }
    drum(x,z,7.5,2.4)
    for(const s of [-1,1]){
      drum(x+s*4,z,4.6,1.56)
      const u=x+s*2.38
      const y=ground(x,z)+3
      cube(sand,u,y-2.18,z,2.25,4.32,2.6)
      cube(sunlit,u,y,z,2.3,.32,2.79)
      block(u,z,2.25,2.6,y+.16,'tower')
      for(const side of [-1,1]){
        const front=z+2.32*side
        cube(0x9f5933,x,y-2.1,front,1.59,3.61,.18)
        for(let j=-2;j<=2;j++){
          cube(0xb56b39,x+j*.31,y-2.1,front+.094*side,.29,3.57,.028)
        }
        for(const dy of [-.8,-1.91])cube(0x7f4936,x,y+dy,front+.124*side,1.57,.097,.051)
        rock(cream,x+.41,y-1.47,front+.156*side,.098,.098,.087)
        for(let i=-3;i<=3;i++){
          const a=i*.444
          cube(sunlit,x+Math.sin(a),y-.26+Math.cos(a),front,.42,.51,.42,0,0,-a)
        }
        for(let i=-3;i<=3;i++){
          const a=i*.31
          part('leaf',i%2?0xffde8a:cream,x+Math.sin(a)*.42,y+1.56+Math.cos(a)*.42,front,.21,.66,.18,0,0,-a)
        }
      }
    }
    for(const [u,v] of [[-62,42],[-52,43],[-50,36],[-57,52],[-31,54],[-60,33],[-35,40]])shrub(u,v,1.3)
    parasol(-58,54,1.71)
    parasol(-52,56,1.53)
    parasol(-34,53,1.73)
    // Inflatable beach balls with a white seam.
    for(const [u,v] of [[-58.8,58.7],[-33,55.6],[-51,54]]){
      const h=ground(u,v)+.34
      rock(berry,u,h,v,.393,.393,.393)
      rock(cream,u,h,v,.401,.398,.225,.3,.43)
      rock(sky,u,h,v,.413,.177,.404,.3,.43)
    }
    finish()
  }

  function cabins(){
    const {part,cube,pole,line,finish,palm,shrub,shore,parasol}=beach('椰风岛')
    shore(42,44,29,23)
    for(const p of [[22,37,4.7],[26,53,5.2],[27,55,6.2],[37,28,5.7],[50,29,6.1],
      [60,33,5.1],[64,49,6.4],[61,52,4.8],[47,61,5.4],[35,60,4.6],[33,57,5.6]])palm(...p)
    function hut(x,z,color){
      const y=ground(x,z)
      cube(color,x,y+.98,z,3.44,4,3.1)
      block(x,z,3.5,3.2,y+2.97,'house')
      for(let j=-5;j<=5;j++){
        cube(color,x+j*.316,y+1.03,z,.31,3.95,3.23)
        cube(color,x+j*.316,y+3,z,.31,(6-Math.abs(j))*.302,3.23)
      }
      for(const s of [-1,1]){
        cube(cream,x+s*1.7,y+1.24,z,.18,3.66,3.32)
        cube(navy,x+s*.94,y+3.52,z,2.26,.17,3.77,0,0,-s*.5)
        cube(cream,x+s*.94,y+3.49,z,2.28,.15,3.84,0,0,-s*.5)
        const v=z+1.65*s
        cube(cream,x,y+1.5,v,1.32,2.54,.127)
        cube(color,x,y+1.49,v+.067*s,1.07,2.3,.1)
        cube(cream,x,y+1.91,v+.14*s,.76,.72,.043)
        cube(navy,x,y+1.91,v+.17*s,.63,.56,.04)
        cube(driftwood,x,y+.02,v+.21*s,1.78,.47,.58)
        part('loop',cream,x,y+3.11,v+.05*s,.23,.23,.37)
        part('loop',berry,x+1.11,y+1.61,v+.11*s,.383,.383,.51)
        for(let i=0;i<4;i++){
          const a=i*Math.PI/2
          cube(cream,x+1.11+.38*Math.sin(a),y+1.61+.38*Math.cos(a),v+.11*s,.18,.2,.2)
        }
      }
    }
    hut(28,37,0xf25763)
    hut(33,37,0xffab31)
    hut(51,48,lagoonBlue)
    hut(56,48,0x648ad9)
    hut(61,48,0xff797c)
    for(const [x,z] of [[27,52],[51,33],[53,34],[58,58],[32,29],[47,46],[47,49]])shrub(x,z,1.29)
    parasol(35,53,1.72)
    parasol(55,37,1.65)
    // A fan of surfboards beside the board rental huts.
    for(let i=-1;i<=1;i++){
      const x=48.01+i*.54,z=49.3,y=ground(x,z)
      part('rock',[berry,cream,tangerine][i+1],x,y+1.17,z,.32,1.43,.102,-.1,0,-i*.21)
      line(navy,[x-i*.19,y+.2,z+.18],[x+i*.187,y+2.08,z+.011],.022)
    }
    for(const [x,z] of [[28,39],[33,39]])pole(driftwood,x,ground(x,z)+1.84,z,.047,3.95)
    for(let j=0;j<10;j++){
      const x=28+j*.5
      const knot=u=>[u,ground(u,39)+3.8-.5*Math.sin((u-28)*Math.PI/5),39]
      line(rope,knot(x),knot(x+.5),.021)
      part('flag',[berry,cream,lagoonBlue,tangerine][j%4],x+.25,knot(x+.25)[1]-.21,39,.245,.429,.04,0,0,Math.PI)
    }
    finish()
  }

  function reef(){
    const {part,finish,rock,palm,shrub,shore}=beach('珊瑚湾')
    shore(0,67,17,14)
    function coral(x,z,r,color){
      const y=ground(x,z)
      for(let j=0;j<6;j++){
        const a=j*2.4
        const h=r*(.42+rand()*.52)
        const u=x+Math.sin(a)*r*.41,v=z+Math.cos(a)*r*.41
        rock(color,u,y+h*.48,v,.15*r,h*.69,.15*r,.27,a)
        rock(color,u+.16*r,y+h*.61,v,.092*r,h*.41,.083*r,0,0,-.71)
        rock(0xffaf96,u+.31*r,y+h*.93,v,.113*r,.128*r,.113*r)
      }
    }
    // Rose-coloured pillars curve together, leaving a walk-through grotto.
    const x=-7,z=73.45
    const base=ground(x,z)
    for(const s of [-1,1]){
      const u=x+s*3.37
      block(u,z,2.29,2.23,base+4,'tower')
      for(let i=0;i<7;i++){
        const a=i*.244
        rock(i%2?0xbf6f66:0xd68a76,x+s*Math.cos(a)*3.37,base+.12+Math.sin(a)*5.43,z,1.41,1.59,1.47,.1,a,-s*a)
      }
      for(const v of [z-1.52,z+1.52])coral(u,v,1.52,berry)
      shrub(u+s*.86,z,.87)
    }
    for(let i=-4;i<=4;i++){
      const a=i*.314
      part('leaf',i%2?0xff8d8d:0xffcd88,x+Math.sin(a)*1.22,base+6.42+Math.cos(a)*1.23,z,.529,1.84,.441,0,0,-a)
    }
    for(const s of [-1,1]){
      part('orb',cream,x,base+6.72,z+s*1.05,.76)
      for(let j=0;j<5;j++){
        const a=.37+j*.597
        rock(0xffbfa7,x+Math.cos(a)*3.31,base+.12+Math.sin(a)*5.42,z+s*1.22,.39,.44,.44)
      }
    }
    for(const p of [[-11,62,4.3],[-9,60,5.1],[9,72,4.5],[11,70,4],[7,61,5]])palm(...p)
    for(const [u,v] of [[-4,59],[5,59],[10,62],[12,64],[-12,70],[-9,75],[5,75],[9,74],[4,72]]){
      coral(u,v,1.23,pick([berry,tangerine,0xea787c,0x9872cf]))
      rock(0xa57177,u+.53,ground(u,v),v,.54,.51,.71)
    }
    finish()
  }
  castle()
  cabins()
  reef()
}
