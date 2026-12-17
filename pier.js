import * as T from 'three'
import {group} from './art.js'

const cream=0xfff1cb,red=0xd73c27,brass=0xe4ac55,teal=0x146c75,navy=0x223f52
const wood=0x9c5635,dark=0x573828

// A single weathered deck texture. Each row aligns to a separate plank.
function deckTexture(rand){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=2048
  const ctx=canvas.getContext('2d')
  ctx.scale(.5,.5)
  for(let row=0;row<32;row++){
    const top=row*128
    const value=rand()*16
    ctx.fillStyle='hsl('+(27+rand()*5)+' 56% '+(58+value)+'%)'
    ctx.fillRect(0,top,1024,128)
    const knotX=rand()*1024,knotY=top+28+rand()*70
    for(let i=0;i<110;i++){
      const y=top+rand()*128
      const start=rand()*1324-300,length=rand()*520
      ctx.lineWidth=.5+rand()*2.2
      ctx.strokeStyle=rand()>.5?'#71402529':'#ffefd524'
      ctx.beginPath()
      for(let x=start;x<start+length;x+=8){
        const warp=Math.exp(-(((x-knotX)/55)**2))*(knotY>y?-1:1)
        ctx.lineTo(x,y+Math.sin(x/63+i)*1.8+warp*Math.max(0,14-Math.abs(y-knotY)*.4))
      }
      ctx.stroke()
    }
    ctx.fillStyle='#532b1d55'
    ctx.beginPath()
    ctx.ellipse(knotX,knotY,6+rand()*15,2+rand()*4,.04,0,Math.PI*2)
    ctx.fill()
    const bevel=ctx.createLinearGradient(0,top,0,top+128)
    for(const [t,color] of [[0,'#673320'],[.026,'#ffebc1'],[.074,'#ffffed00'],[.87,'#73401a00'],[.98,'#6a38168a'],[1,'#45271b']])bevel.addColorStop(t,color)
    ctx.fillStyle=bevel
    ctx.fillRect(0,top,1024,128)
    for(const x of [78,946]){
      for(const y of [31,97]){
        ctx.fillStyle='#573420a1'
        ctx.beginPath()
        ctx.arc(x,top+y,6,0,Math.PI*2)
        ctx.fill()
        ctx.fillStyle='#d7b490'
        ctx.fillRect(x-2,top+y-3,5,2)
      }
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}

export function pier(scene,kit,block){
  let seed=518
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const {cube,pole,orb,line,part,finish}=kit(scene)
  const deck=new T.Mesh(new T.PlaneGeometry(4.6,16),new T.MeshLambertMaterial({map:deckTexture(rand)}))
  deck.position.set(0,.68,8)
  deck.rotation.x=-Math.PI/2
  deck.receiveShadow=true
  scene.add(deck)
  block(0,8,4.6,16,.68,'dock')
  cube(dark,0,.42,8,4.45,.27,15.97)
  for(let j=0;j<32;j++)cube(wood,0,.583,.25+j*.5,4.6,.19,.485)
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const z=.5+j*3,x=s*2.18
      pole(wood,x,.8,z,.158,1.84)
      pole(dark,x,1.67,z,.167,.078)
      pole(0xc68b54,x,1.729,z,.164,.052)
      pole(0x86502f,x,1.757,z,.086,.006)
      for(let i=0;i<3;i++)pole(0xf7cf8c,x,1.38+i*.068,z,.177,.058)
      if(j===5||j===2)continue
      const knot=t=>[x,1.46-Math.sin(Math.PI*t)*.38,z+3*t]
      for(let i=0;i<12;i++)line(0xd9b170,knot(i/12),knot((i+1)/12),.028)
    }
  }
  function flags(x1,x2,z,y,sag){
    for(const x of [x1,x2]){
      pole(wood,x,y/2,z,.058,y+.25)
      orb(brass,x,y+.17,z,.115)
    }
    const point=t=>[x1+t*(x2-x1),y-sag*4*t*(1-t),z]
    const count=Math.round((x2-x1)/.56)
    for(let j=0;j<count;j++){
      const a=point(j/count),b=point((j+1)/count)
      line(dark,a,b,.018)
      part('flag',[red,cream,teal,brass,0xf77c45][j%5],(a[0]+b[0])/2,(a[1]+b[1])/2-.215,z,.254,.45,.033,.17,0,Math.PI+Math.atan2(b[1]-a[1],b[0]-a[0]))
    }
  }
  flags(-2.18,2.18,4.25,4.87,.63)
  flags(-7,3,-6.2,4.4,1.13)
  flags(-15,-6.4,8.7,4.7,.8)
  function barrel(x,z){
    pole(dark,x,1.12,z,.378,.87)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      cube([0x975736,0xb66b38,0xa56137][i%3],x+.365*Math.sin(a),1.12,z+.365*Math.cos(a),.14,.9,.084,0,a)
    }
    for(const h of [.8,1.35,1.49])pole(navy,x,h,z,.422,.06)
    pole(0xe5a055,x,1.55,z,.367,.036)
    block(x,z,.79,.79,1.56,'crate')
  }
  barrel(-1.72,9.2)
  barrel(1.71,3)
  for(const [x,z] of [[-1.56,8.32],[1.74,3.93]]){
    cube(dark,x,1.06,z,.79,.72,.79)
    block(x,z,.85,.85,1.49,'crate')
    for(const s of [-1,1]){
      for(let j=0;j<4;j++){
        cube(wood,x,.8+.18*j,z+s*.398,.82,.165,.038)
        cube(wood,x+s*.398,.8+.18*j,z,.038,.165,.82)
      }
      cube(0xd89855,x,1.08+s*.326,z,.89,.1,.89)
      cube(0xd89855,x+s*.36,1.08,z,.11,.82,.9)
      cube(0xd89855,x,1.08,z+s*.426,.91,.097,.038,0,0,.75)
    }
  }
  function ring(x,y,z,angle){
    const detail=(r,a,c,thickness)=>{
      const point=t=>[x+r*Math.cos(t)*Math.cos(angle),y+r*Math.sin(t),z-r*Math.cos(t)*Math.sin(angle)]
      line(c,point(a-.003),point(a+Math.PI/24+.003),thickness)
    }
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24
      detail(.384,a,i%12<4?cream:red,.102)
      detail(.501,a,cream,.015)
    }
  }
  ring(-1.62,1.16,9.67,.32)
  ring(2.06,1.29,6.49,-.82)
  function flowers(x,z,size,color){
    const h=.68+size
    part('taper',color,x,h-size/2,z,size*.62,size,size*.62,Math.PI)
    pole(color,x,h,z,size*.67,size*.14)
    pole(cream,x,h-size*.14,z,size*.62,size*.04)
    pole(dark,x,h+size*.065,z,size*.59,.023)
    for(let j=0;j<28;j++){
      const a=j*2.4
      const r=size*(.19+rand()*.47)
      const u=x+r*Math.sin(a),v=z+r*Math.cos(a)
      const y=h+size*(.3+rand()*.56)
      part('rock',[0x438b4c,0x77ac36,0x27684a,0xa1b82e][j%4],u,h+.13,v,.083,.36,.064,-.91,a,.25)
      if(j%2)continue
      line(0x52833c,[x,h,z],[u,y,v],.014)
      const petal=[0xf45756,0xffb927,cream,0xf4849d][j%8/2]
      for(let k=0;k<5;k++){
        const theta=k*Math.PI*.4
        const dy=Math.sin(theta)*size*.092
        part('rock',petal,u+size*.118*Math.cos(theta),y+dy,v-dy,.066,.066,.047)
      }
      orb(0xf89b18,u,y+.03,v+.03,.044)
    }
  }
  flowers(1.77,11.93,.53,0xc45f39)
  flowers(-1.87,12.64,.64,teal)
  flowers(1.91,8.13,.41,teal)
  flowers(-1.81,4.36,.48,0xc8643b)
  for(let i=0;i<65;i++){
    const x=(rand()>.5?-1:1)*(.76+rand()*1.39)
    const z=rand()*15
    part('rock',[0xff9d66,0xc4583a,cream,0xffafaf][i%4],x,.692,z,.044,.012,.025,0,rand()*6)
  }
  // The little brass bell marks the landing.
  const bellX=2.16
  cube(wood,bellX,3.01,4.28,1.14,.09,.087)
  line(brass,[1.74,3,4.28],[1.74,2.71,4.28],.028)
  part('cone',brass,1.74,2.58,4.28,.18,.39,.18)
  pole(brass,1.74,2.39,4.28,.21,.055)
  orb(dark,1.74,2.32,4.28,.057)
  finish()
}
