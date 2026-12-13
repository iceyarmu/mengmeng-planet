import * as T from 'three'

const plaster=0xffedc6, oak=0x984f2e, dark=0x573328, saffron=0xffbd37
const crimson=0xcb382c, teal=0x20716e, glass=0x284961
const {sin,cos,PI}=Math

function mill(root,kit,ground,block){
  const x=-7,z=-62,y=ground(x,z)
  const tower=new T.Group()
  tower.position.set(x,y,z)
  root.add(tower)
  const {part,cube,orb,line,pole,finish}=kit(tower)
  block(x,z,4.94,4.94,y+10.6,'tower')
  pole(0xa27756,0,-.92,0,2.79,3.4)
  for(let i=0;i<3;i++){
    const radius=2.65*.86**i
    part('taper',plaster,0,2.16+3.13*i,0,radius,3.14,radius)
    pole(i===1?teal:oak,0,.71+3.13*i,0,radius+.17,.19)
    for(let j=0;j<6;j++){
      const a=j*PI/3
      if(i===0&&!j)continue
      const u=sin(a),v=cos(a)
      const r=radius*.94,h=2.17+3.13*i
      cube(teal,u*r,h,v*r,1.09,1.36,.15,0,a)
      cube(glass,u*(r+.07),h,v*(r+.07),.63,1.18,.11,0,a)
      cube(plaster,u*(r+.13),h,v*(r+.13),.66,.062,.084,0,a)
      cube(plaster,u*(r+.13),h,v*(r+.13),.057,1.19,.084,0,a)
      cube(oak,u*(r+.12),h-.68,v*(r+.12),1.15,.105,.36,0,a)
    }
  }
  cube(dark,0,1.23,2.52,1.88,3.25,.31)
  cube(teal,0,1.23,2.71,1.57,3.05,.12)
  for(const side of [-1,1]){
    cube(0xffdd86,side*.385,1.34,2.79,.052,2.7,.042)
    orb(saffron,side*.13,1.27,2.82,.068)
  }
  cube(crimson,0,2.97,2.72,2.32,.18,1.02,.19)
  // A bracketed gallery runs all the way around the tower.
  pole(dark,0,4.85,0,3.15,.34)
  pole(0xdb9959,0,5.05,0,3.17,.1)
  const rim=(a,r,h)=>[sin(a)*r,h,cos(a)*r]
  for(let j=0;j<24;j++){
    const a=j*PI/12
    cube(plaster,...rim(a,3.03,5.53),.091,.92,.091,0,a)
    cube(teal,...rim(a+PI/24,3.005,5.97),.82,.095,.127,0,a+PI/24)
    if(j%2===0)line(oak,rim(a,2,3.62),rim(a,3,4.76),.105)
  }
  pole(dark,0,10,0,2.19,.37)
  part('cone',crimson,0,11.42,0,2.46,2.84,2.46)
  for(let i=0;i<3;i++)pole(0x9c3026,0,10.23+i*.61,0,2.32-i*.51,.12)
  pole(dark,0,13.25,0,.045,1.53)
  orb(saffron,0,12.85,0,.19)
  part('flag',saffron,.63,13.73,0,.46,1.35,.07,0,0,-PI/2)
  line(dark,[0,9.22,1.25],[0,9.22,3.63],.296)
  finish()

  const wheel=new T.Group()
  tower.add(wheel)
  wheel.position.set(0,9.22,3.58)
  const sails=kit(wheel)
  for(let i=0;i<4;i++){
    const a=i*PI/2
    function batten(color,u,v,w,h,d,depth){
      sails.cube(color,cos(a)*u-sin(a)*v,sin(a)*u+cos(a)*v,depth,w,h,d,0,0,a)
    }
    batten(dark,0,3.57,.21,7.27,.19,0)
    batten(oak,1.31,4.71,.09,4.95,.115,0)
    batten(0xfff4d2,.65,4.61,1.25,4.89,.07,-.03)
    batten(crimson,.65,6.84,1.25,.49,.08,.013)
    for(let j=0;j<=8;j++)batten(oak,.65,2.16+j*.626,1.55,.056,.124,.04)
  }
  sails.orb(oak,0,0,.06,.56,.56,.27)
  sails.orb(saffron,0,0,.32,.268,.268,.15)
  sails.finish()
  return t=>{wheel.rotation.z=.72-t*.36}
}

function farm(parts,ground,block){
  const {cube,pole,orb,line,part}=parts
  const x=12,z=-63,y=ground(x,z)
  cube(0xd19b6e,x,y-.68,z,6,2.3,4)
  cube(0xffc55a,x,y+1.76,z,6,2.93,4)
  block(x,z,6,4,y+3.25,'house')
  for(const side of [-1,1]){
    for(let row=0;row<6;row++){
      cube(row%2?0xb34329:0xc54c2a,x,y+4.25-row*.198,z+side*(.205+row*.41),6.66,.18,.57,side*.49)
    }
    const w=x+side*1.93
    cube(plaster,w,y+1.79,z+2,1.43,1.56,.14)
    cube(glass,w,y+1.79,z+2.09,1.26,1.36,.084)
    cube(plaster,w,y+1.79,z+2.15,1.29,.08,.055)
    cube(plaster,w,y+1.79,z+2.15,.08,1.4,.055)
    cube(oak,w,y+.99,z+2.15,1.42,.25,.39)
    for(let i=-2;i<=2;i++)orb(i%2?0xff5464:0xffefe1,w+i*.246,y+1.22,z+2.27,.158)
    for(let i=0;i<6;i++)cube(plaster,x+side*3,y+3.25+i*.16,z,.08,.18,4-i*.64)
    cube(teal,x+side*2.94,y+1.72,z+2,.16,3.19,.15)
  }
  cube(dark,x,y+1.14,z+2,1.59,2.87,.25)
  cube(teal,x,y+1.14,z+2.14,1.36,2.68,.084)
  orb(saffron,x+.43,y+1.21,z+2.19,.079)
  cube(0xa95339,x+1.73,y+4.24,z-.64,.72,1.86,.68)
  cube(plaster,x+1.73,y+5.16,z-.64,.86,.17,.82)

  // A row of painted wooden hives above the west crossing.
  for(let i=0;i<3;i++){
    const u=-23+i*1.87,v=-66.37
    const base=ground(u,v)
    block(u,v,1.24,1.19,base+1.56,'tower')
    cube(oak,u,base-.03,v,1.2,.65,1.14)
    for(let j=0;j<4;j++){
      cube([teal,saffron,crimson][i],u,base+.43+j*.31,v,1.18,.29,1.14)
      cube(dark,u,base+.41+j*.31,v+.58,.53,.072,.047)
    }
    cube(plaster,u,base+1.54,v,1.38,.16,1.35)
  }

  const cartX=16.65,cartZ=-49.6,base=ground(cartX,cartZ)
  block(cartX,cartZ,2.73,1.51,base+1.68,'tower')
  cube(oak,cartX,base+.68,cartZ,2.81,.22,1.64)
  for(const side of [-1,1]){
    const front=cartZ+side*.82
    for(let j=0;j<3;j++)cube(oak,cartX,base+.86+j*.19,front,2.8,.137,.076)
    part('loop',dark,cartX,base+.54,front+side*.164,.51,.51,.64)
    orb(saffron,cartX,base+.54,front+side*.164,.14)
    for(let j=0;j<4;j++)cube(oak,cartX,base+.54,front+side*.164,.94,.069,.09,0,0,j*PI/4)
    line(oak,[cartX+1,base+.7,cartZ+side*.65],[cartX+3.6,base+.32,cartZ+side*.61],.077)
    cube(saffron,cartX+side*.623,base+1.27,cartZ,1.21,.98,1.43)
    for(const k of [-1,1])cube(0xd18a26,cartX+side*.623+k*.32,base+1.29,cartZ,.066,1,1.45)
  }
}

export function windmill(root,kit,ground,block,rand,pathDistance){
  const spin=mill(root,kit,ground,block)
  const parts=kit(root)
  farm(parts,ground,block)
  const {cube,part,pole,finish}=parts
  const trees=[[-24,-60],[-26,-63],[-18,-68],[-15,-68],[-4,-68],[2,-72],[4,-71],[6,-72],
    [18,-62],[19,-60],[19,-64],[-22,-47],[-20,-46],[18,-45],[-14,-38],[-4,-40],[3,-38]]
  for(const [x,z] of trees){
    const y=ground(x,z),h=3.6+rand()*3.1
    pole(dark,x,y+.63,z,.17,1.61)
    block(x,z,.64,.64,y+h,'tree')
    part('rock',0x246754,x,y+h*.46,z,.98,h*.38,.96)
    part('rock',0x388451,x,y+h*.67,z,.83,h*.37,.85)
    part('leaf',0x62a340,x,y+h*.84,z,.56,h*.34,.56)
  }
  const colors=[0xff4772,0xffb21c,0xfffce6,0xa585ef,0xff6540]
  // Bent ribbons leave the main crossroads and the two hiding places open.
  function tulips(left,right,center,rows){
    for(let row=0;row<rows;row++){
      const color=colors[row%colors.length]
      for(let x=left;x<right;x+=.413){
        const u=x+.25*rand()
        const z=center+row*1.53+.97*sin(x*.33)+rand()*1.42
        if(Math.hypot((u+4)/31,(z+55)/24)>.86||pathDistance?.(u,z)<1.48)continue
        const y=ground(u,z),h=.32+rand()*.37
        const a=rand()*PI
        part('leaf',0x579638,u,y+h*.38,z,.094,h*.81,.073,0,a,.43)
        part('leaf',0x8cbd37,u,y+h*.38,z,.11,h*.76,.058,0,a,-.38)
        for(let i=0;i<4;i++){
          const angle=a+i*PI/2
          part('leaf',color,u+.087*sin(angle),y+h,z+.087*cos(angle),.157,.19,.104,.39,angle)
        }
        part('leaf',0xffdc4e,u,y+h+.062,z,.071,.08,.071,0,a)
      }
    }
  }
  tulips(-26,-11.1,-51.9,7)
  tulips(-6.3,9,-52.2,8)
  tulips(10.8,19,-44.8,4)
  tulips(-16,-11,-66,5)
  tulips(-3,6.8,-69,6)
  for(const left of [-20,-3]){
    for(let i=0;i<6;i++){
      const x=left+i*1.6,y=ground(x,-52.8)
      cube(plaster,x,y+.46,-52.8,.112,1.1,.14)
      if(i===5)continue
      const next=ground(x+1.6,-52.8)
      for(const h of [.36,.79]){
        cube(plaster,x+.8,(y+next)*.5+h,-52.8,1.69,.12,.09,0,0,Math.atan2(next-y,1.6))
      }
    }
  }
  finish()
  return spin
}
