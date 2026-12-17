import * as T from 'three'

const cream=0xfff1c9, chocolate=0x58352d, oak=0x99613b, brass=0xeaac49
const navy=0x254968, mint=0x227c7b, red=0xd34136, blue=0x41779a
const palettes=[
  [0xf6a267,mint,0xa44234], [0xfce9c4,blue,0x944738],
  [0xf9dbaa,blue,0x337487], [0xffce84,red,0xb64a30],
  [0xb4d6b7,mint,0x9c4733], [0xffb990,navy,0xb3432b],
  [0xfff1c8,mint,0x316e83], [0xf9c883,red,0x8f4034],
  [0xf2a780,navy,0x9d462f], [0xfee9b7,blue,0x438084],
  [0xffda8e,mint,0xbf5133]
]

function paintedPlane(parent,x,y,z,w,h,rx,ry,map){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map}))
  mesh.position.set(x,y,z)
  mesh.rotation.set(rx,ry,0,'YXZ')
  mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}

function canvasMap(width,height,paint){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  paint(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// Staggered courses with a darker recessed mortar edge and a sun-worn crown.
function paving(w,d,rand){
  const density=32
  const width=Math.round(w*density),height=Math.round(d*density)
  return canvasMap(width,height,ctx=>{
    ctx.scale(.5,.5)
    const cw=w*64,ch=d*64
    ctx.fillStyle='#957965'
    ctx.fillRect(0,0,cw,ch)
    for(let y=0;y<ch;y+=32){
      let x=y%64===0?0:-27
      while(x<cw){
        const length=Math.floor(41+rand()*27)
        const tone=Math.round(69+rand()*13)
        const hue=Math.floor(28+rand()*12)
        const gradient=ctx.createLinearGradient(x,y,x,y+31)
        gradient.addColorStop(0,'hsl('+hue+' 33% '+(tone+11)+'%)')
        gradient.addColorStop(.14,'hsl('+hue+' 35% '+(tone+2)+'%)')
        gradient.addColorStop(.83,'hsl('+hue+' 29% '+tone+'%)')
        gradient.addColorStop(1,'hsl('+hue+' 23% '+(tone-15)+'%)')
        ctx.fillStyle=gradient
        ctx.beginPath()
        ctx.roundRect(x+.8,y+.7,length-1.5,30.6,3+rand()*5)
        ctx.fill()
        x+=length
      }
    }
    const pixels=ctx.getImageData(0,0,width,height)
    for(let i=0;i<pixels.data.length;i+=4){
      const grain=rand()*10-5
      pixels.data[i]+=grain
      pixels.data[i+1]+=grain
      pixels.data[i+2]+=grain
    }
    ctx.putImageData(pixels,0,0)
  })
}

function sign(parent,x,y,z,w,h,words,color,rotation=0){
  const map=canvasMap(768,192,c=>{
    c.fillStyle='#'+color.toString(16)
    c.fillRect(0,0,768,192)
    c.strokeStyle='#ffda89'
    c.lineWidth=6
    c.beginPath()
    c.roundRect(15,15,738,162,36)
    c.stroke()
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle='#fff3d4'
    c.font='bold 110px "Microsoft YaHei",sans-serif'
    c.fillText(words,384,100,570)
    for(const u of [61,707]){
      c.save()
      c.translate(u,96)
      c.rotate(.785)
      c.fillStyle='#f7c86a'
      c.fillRect(-14,-14,28,28)
      c.restore()
    }
  })
  paintedPlane(parent,x,y,z,w,h,0,rotation,map)
}

export function village(land,parts,plots,houses,block,lamps,rand){
  const {part,cube,pole,line,orb}=parts
  const pick=a=>a[Math.floor(rand()*a.length)]
  const leaf=(color,x,y,z,w,h,d,ry,rz)=>part('leaf',color,x,y,z,w,h,d,0,ry,rz)

  function garden(x,y,z,r){
    const flower=pick([0xf1546b,0xffb840,0xe95c93,0xf56343])
    for(let i=0;i<13;i++){
      const a=i*2.4
      const u=x+Math.cos(a)*r*(.31+.6*rand())
      const v=z+Math.sin(a)*r*(.31+.6*rand())
      const height=.2+rand()*.19
      leaf(pick([0x519647,0x358559,0x72ad40]),u,y+.125,v,.105,height*.77,.146,a,.55)
      leaf(0x9fc84d,u,y+.11,v,.097,height*.71,.151,a,-.85)
      const c=i%4?flower:cream
      for(let j=0;j<5;j++){
        const rise=Math.sin(j*1.257)*.058
        part('rock',c,u+Math.cos(j*1.257)*.075,y+height+rise,v-rise,.073,.075,.072,0,a)
      }
      leaf(0xffbb37,u,y+height+.035,v+.05,.06,.06,.06,a,0)
    }
  }

  function tree(x,y,z,s,cypress=false){
    block(x,z,.52*s,.52*s,y+2.7*s,'tree')
    part('taper',chocolate,x,y+1.3*s,z,.19*s,2.6*s,.19*s)
    if(cypress){
      for(let i=0;i<3;i++){
        const radius=(.76-i*.135)*s
        part('rock',[0x196952,0x227c59,0x309463][i],x,y+(2+i*.96)*s,z,radius,1.68*s,radius,0,i,0)
      }
    }else{
      for(let i=0;i<6;i++){
        const a=i*2.4
        const u=x+Math.cos(a)*s*.72,v=z+Math.sin(a)*s*.72
        const h=y+s*(2.45+i*.265)
        line(oak,[x,y+s*1.4,z],[u,h,v],s*.098)
        const colors=[0x24734c,0x338440,0x459c43,0x69b137,0x7dbc37,0x96be36]
        part('rock',colors[i],u,h,v,s,.94*s,s,0,a,.32)
        for(let j=0;j<6;j++){
          const t=a+j*1.047
          const px=u+Math.cos(t)*s*.84,pz=v+Math.sin(t)*s*.84
          const r=s*(.31+.15*rand())
          part('rock',colors[Math.min(i+j%2,5)],px,h+.1*s,pz,r,r*.9,r,0,t,.42)
          if(i<4&&j%2===0){
            orb(0xff9129,px,h-.22*s,pz,.135*s)
            leaf(0x438844,px+.09*s,h-.09*s,pz,.155*s,.048*s,.08*s,t,.42)
          }
        }
      }
    }
    garden(x,y,z,.76*s)
  }

  for(const [x,z,w,d,y,color] of plots.slice(0,-1)){
    block(x,z,w,d,y,'land')
    const town=y===.62
    cube(0xa67d69,x,(y-1.12)/2,z,w,y+.88,d)
    cube(color,x,y-.14,z,w,.28,d)
    if(town)paintedPlane(land,x,y+.005,z,w,d,-Math.PI/2,0,paving(w,d,rand))
    const stones=[0xb59274,0x937763,0xc09573,0xa88670]
    for(let i=0;i<w;i++){
      const u=x-w/2+i+.5
      cube(pick(stones),u,y-.36,z+d/2,.974,.51,.17)
      if(town)cube(0xf6d7aa,u,y-.04,z+d/2-.13,.975,.15,.38)
    }
    for(let i=0;i<d;i++){
      const v=z-d/2+i+.5
      cube(pick(stones),x+w/2,y-.36,v,.17,.51,.974)
      if(town)cube(0xf6d7aa,x+w/2-.13,y-.04,v,.38,.151,.975)
    }
    if(!town){
      for(let i=0;i<w*d*1.8;i++){
        const u=x+(rand()-.5)*(w-.45),v=z+(rand()-.5)*(d-.45)
        if(y===.34)part('rock',pick([0xffeece,0xf1bb80]),u,y,v,.14,.025,.08,0,i)
        else leaf(pick([0x8ac14a,0xb8dc50,0x75b14b]),u,y+.027,v,.048,.114,.047,i,.54)
      }
    }
  }
  for(let i=0;i<8;i++){
    const top=.62+(i+1)*.205
    cube(0xd7a779,3.25,(top-.07)/2,-12.25-i*.5,3,top-.07,.5)
    cube(0xffe5b6,3.25,top-.035,-12.25-i*.5,3,.07,.54)
    block(3.25,-12.25-i*.5,3,.5,top,'step')
  }
  // The upper shelf stops at x=2, leaving the east stairs without a landing.
  cube(0xb89472,3.5,1.38,-17.5,3,1.56,3)
  cube(0xffe5b6,3.5,2.21,-17.5,3,.08,3)
  block(3.5,-17.5,3,3,2.25,'land')
  for(let j=0;j<6;j++){
    const z=-16.27-j*.5
    pole(navy,4.85,2.71,z,.054,.96)
    orb(brass,4.85,3.24,z,.084)
  }
  cube(oak,4.85,3.16,-17.5,.14,.113,3)
  garden(4.24,2.25,-18.41,.558)

  function lantern(x,y,z){
    pole(navy,x,y+1.35,z,.068,2.7)
    pole(navy,x,y+.26,z,.15,.52)
    for(const h of [.51,2.51])pole(brass,x,y+h,z,.115,.065)
    pole(navy,x,y+2.67,z,.265,.11)
    part('taper',0xffdd88,x,y+2.99,z,.257,.58,.257,Math.PI)
    for(const dx of [-.17,.17])for(const dz of [-.17,.17]){
      pole(navy,x+dx,y+2.99,z+dz,.029,.64)
    }
    part('cone',navy,x,y+3.45,z,.39,.34,.39)
    orb(brass,x,y+3.67,z,.075)
    lamps.push([x,y+2.97,z])
  }

  function windowBox(x,y,z,trim){
    cube(cream,x,y,z,1.06,1.31,.17)
    cube(0x274960,x,y,z+.105,.88,1.15,.08)
    cube(0x548093,x,y+.24,z+.149,.86,.62,.015)
    cube(cream,x,y,z+.18,.05,1.2,.05)
    cube(cream,x,y-.08,z+.18,.88,.05,.05)
    for(const side of [-1,1]){
      cube(trim,x+side*.687,y,z+.09,.29,1.29,.1)
      for(let i=-3;i<=3;i++)cube(trim,x+side*.687,y+i*.15,z+.154,.27,.11,.045,.24)
    }
    cube(oak,x,y-.726,z+.145,1.29,.24,.44)
    cube(chocolate,x,y-.627,z+.18,1.35,.073,.47)
    const petal=pick([red,cream,0xfe7086])
    for(let i=-4;i<=4;i++){
      const h=y-.51+rand()*.13
      leaf(0x54a741,x+i*.148,h,z+.26,.15,.2,.17,i,.36)
      part('rock',i%3?petal:cream,x+i*.15,h+.12,z+.35,.11,.099,.114,0,i)
    }
  }

  function awning(x,y,z,width,trim){
    const step=width/11
    for(let k=-5;k<=5;k++){
      const color=k%2?trim:cream
      cube(color,x+k*step,y,z+.56,step+.003,.09,1.31,.35)
      cube(color,x+k*step,y-.29,z+1.17,step+.002,.17,.07)
      orb(color,x+k*step,y-.36,z+1.17,step*.5,.15,.038)
    }
    for(const side of [-1,1]){
      const u=x+side*(width/2-.12)
      line(chocolate,[u,y-.56,z],[u,y-.26,z+1.13],.033)
    }
  }

  function bakery(x,y,z,w){
    const trim=0x924332
    cube(trim,x,y+1.31,z+.09,w-.37,2.57,.21)
    for(const s of [-1,1]){
      const u=x+s*1.32
      cube(0x322336,u,y+1.39,z+.224,1.22,1.68,.12)
      cube(0xf4bc72,u,y+1.85,z+.293,1.2,.71,.05)
      for(let k=-2;k<=2;k++)cube(0xcc6143,u+k*.23,y+.31,z+.195,.189,.485,.069)
      for(let j=0;j<2;j++){
        const h=y+.645+j*.54
        cube(oak,u,h,z+.315,1.32,.081,.445)
        cube(brass,u,h+.044,z+.529,1.32,.02,.04)
        for(let k=-1;k<=1;k++){
          const bx=u+k*.37
          orb(j?0xe99038:0xf4af54,bx,h+.164,z+.392,.168,.127,.14)
          if(j){
            for(const side of [-1,1])orb(0xe38b39,bx+side*.124,h+.251,z+.417,.061)
            orb(0xffe2a2,bx,h+.157,z+.517,.07,.045,.033)
            for(const side of [-1,1])orb(chocolate,bx+side*.056,h+.194,z+.507,.02)
          }else{
            for(let t=-1;t<=1;t++)part('orb',0xffda8e,bx+t*.06,h+.245,z+.451,.019,.044,.058,.42,0,-.34)
          }
        }
      }
      cube(chocolate,u,y+1.885,z+.342,.055,.68,.048)
      pole(chocolate,u,y+2.03,z+.43,.019,.38)
      part('cone',trim,u,y+1.81,z+.43,.151,.14,.151)
      orb(0xffef91,u,y+1.744,z+.43,.076)
      pole(cream,x+s*.682,y+1.21,z+.29,.064,2.52)
    }
    cube(mint,x,y+1.09,z+.192,1.187,2.199,.078)
    cube(cream,x,y+1.438,z+.239,.93,1.169,.049)
    cube(0x315764,x,y+1.438,z+.275,.814,1.056,.066)
    cube(cream,x,y+1.438,z+.322,.038,1.061,.036)
    cube(cream,x,y+1.506,z+.322,.84,.039,.036)
    orb(brass,x+.461,y+.781,z+.31,.078)
    awning(x,y+2.75,z,w-.11,red)
    cube(chocolate,x,y+3.529,z+.107,3.266,.856,.21)
    sign(land,x,y+3.529,z+.218,3.2,.789,'蜂蜜面包房',0x83402e)
    for(const s of [-1,1]){
      const u=x+s*1.92
      pole(brass,u,y+3.517,z+.244,.061,.47)
      orb(cream,u,y+3.517,z+.26,.124,.165,.131)
    }
  }

  function postBox(x,y,z){
    pole(0x912c25,x,y+.117,z,.333,.226)
    pole(red,x,y+.854,z,.296,1.34)
    pole(0xad2d25,x,y+1.491,z,.346,.105)
    orb(red,x,y+1.544,z,.347,.186,.347)
    cube(chocolate,x,y+1.205,z+.286,.381,.082,.07)
    cube(brass,x,y+1.274,z+.303,.426,.06,.137)
    cube(cream,x,y+.769,z+.282,.325,.241,.06)
    for(const s of [-1,1]){
      line(red,[x,y+.752,z+.319],[x+s*.152,y+.874,z+.319],.016)
    }
  }

  function vine(x,y,z,length){
    for(let j=0;j<length;j++){
      const u=x+Math.cos(.69*j)*.143
      const h=y-.138*j
      const angle=j*2.411
      const shade=pick([0x388448,0x56933d,0x749935])
      leaf(shade,u,h,z,.186,.15,.189,angle,-.4)
      leaf(0x8fb842,u+Math.cos(angle)*.22,h,z+.035,.184,.064,.138,angle,.7)
      if(j%3===0){
        for(let k=0;k<4;k++){
          const c=k%2?0xed4675:0xff7699
          part('rock',c,u+Math.cos(k*1.56)*.079,h+Math.sin(k*1.56)*.092,z+.137,.092,.121,.105,0,k)
        }
      }
    }
  }

  function roof(x,y,z,w,d,tile){
    const halfDepth=d*.5+.261
    const depth=Math.hypot(halfDepth,1.04)
    const pitch=Math.atan2(1.04,halfDepth)
    const rows=7,cols=Math.ceil((w+.53)/.42)
    const width=(w+.53)/cols
    const tileColor=new T.Color(tile)
    const tones=[.89,1,1.12,1.21].map(k=>tileColor.clone().multiplyScalar(k))
    cube(cream,x,y-.143,z,w+.25,.24,d+.18)
    for(const s of [-1,1]){
      cube(chocolate,x,y+.433,z+s*halfDepth/2,w+.53,.131,depth,s*pitch)
      for(let i=0;i<rows;i++){
        const t=(i+.5)/rows
        for(let j=0;j<cols;j++){
          const u=x+(j-(cols-1)/2)*width
          cube(pick(tones),u,y+1.046-1.04*t,z+s*t*halfDepth,width-.006,.106,depth/rows+.064,s*(pitch+.082))
        }
      }
      const side=x+s*w/2
      for(let j=0;j<d*2;j++){
        const v=z+(j-d+.5)*.5
        cube(cream,side,y+.43-.208*Math.abs(z-v),v,.131,.9-.417*Math.abs(z-v),.505)
      }
      part('loop',chocolate,side+s*.084,y+.341,z,.222,.222,.27,0,Math.PI/2)
      orb(0x395366,side+s*.076,y+.341,z,.034,.21,.21)
    }
    cube(tile,x,y+1.101,z,w+.652,.135,.261)
    cube(0xf7dbac,x+w*.3,y+1,z-.66,.47,1.36,.54)
    cube(tile,x+w*.3,y+1.66,z-.66,.64,.2,.69)
    for(const s of [-1,1])pole(chocolate,x+w*.3+s*.129,y+1.849,z-.66,.107,.21)
  }

  houses.forEach(([x,z,w,d,h],i)=>{
    const y=z<-16?2.25:.62
    const front=z+d/2
    const [paint,trim,tile]=palettes[i]
    block(x,z,w,d,y+h,'house')
    cube(paint,x,y+h/2,z,w,h,d)
    cube(0xb89371,x,y+.215,z,w+.128,.43,d+.13)
    cube(cream,x,y+.445,z,w+.17,.068,d+.173)
    for(const s of [-1,1]){
      const u=x+s*w*.312
      for(const v of [-1,1]){
        cube(cream,x+s*(w/2-.093),y+h/2,z+v*(d/2-.055),.17,h,.18)
        for(let j=0;j<(h>=5?2:1);j++){
          const level=y+(j===0?1.55:h-1.11)
          const side=x+s*w/2
          cube(cream,side,level,z+v,.156,1.34,1.061)
          cube(0x305971,side+s*.083,level,z+v,.079,1.152,.897)
          cube(cream,side+s*.127,level,z+v,.046,1.168,.049)
          cube(cream,side+s*.127,level+.06,z+v,.046,.051,.92)
          for(const direction of [-1,1])cube(trim,side+s*.09,level,z+v+direction*.661,.094,1.241,.263)
        }
      }
      if(i!==3)windowBox(u,y+1.42,front,trim)
      if(h>=5)windowBox(u,y+h-1.105,front,trim)
      cube(cream,u,y+1.5,z-d/2,1.1,1.45,.12)
      cube(trim,u,y+1.5,z-d/2-.089,.948,1.29,.09)
      cube(cream,u,y+1.5,z-d/2-.15,.072,1.29,.09)
    }
    if(i===3){
      bakery(x,y,front,w)
    }else{
      cube(cream,x,y+1.161,front,1.35,2.32,.224)
      cube(trim,x,y+1.084,front+.104,1.122,2.166,.172)
      cube(0x2d5562,x,y+1.495,front+.205,.781,.76,.045)
      cube(cream,x,y+1.495,front+.246,.044,.761,.04)
      cube(cream,x,y+1.495,front+.246,.781,.04,.04)
      orb(brass,x+.395,y+.974,front+.216,.069)
      if(i===0||i===6){
        awning(x,y+2.66,front,w-.185,trim)
        sign(land,x,y+3.45,front+.13,2.94,.68,i===0?'海风杂货铺':'贝壳邮局',trim)
        if(i===6)postBox(x+1.94,y,front+.71)
      }else if(i%2===1){
        cube(oak,x,y+2.422,front+.335,1.823,.107,.864,.17)
        for(const s of [-1,1])line(chocolate,[x+s*.675,y+1.95,front],[x+s*.675,y+2.368,front+.651],.053)
      }
    }
    if(i%3!==2){
      const side=i%2?-1:1
      const corner=x+side*(w/2-.12)
      vine(corner,y+h-.35,front+.18,i===3?9:16)
      vine(corner-side*.379,y+h-.35,front+.18,5)
    }
    if(h>=5){
      cube(cream,x,y+2.78,front+.223,w+.048,.147,.741)
      for(let j=0;j<18;j++)pole(navy,x+(j-8.5)*(w/18),y+3.105,front+.564,.024,.55)
      cube(navy,x,y+3.373,front+.562,w,.049,.067)
    }
    roof(x,y+h,z,w,d,tile)
    garden(x-w*.398,y,front+.48,.461)
  })

  // Citrus in the square, rows of slender coastal cypresses by the beacon.
  const trees=[[-6.85,.62,7.7,1.02],[-11,.62,8.1,1.31],[-15,.62,8,.85,true],[-19,1.8,6,1.3],
    [-20,1.8,1,1],[-2.25,.62,-.72,.84,true],[3.52,.62,-1.5,.92],[4,.62,-7,.85,true],
    [6.35,.65,-9,.81,true],[12.9,.65,-8.2,.95,true],[13,.65,-13,1.2,true],[-12,.62,-7,1],
    [-20,.62,-10,1.6],[-18,.62,-14,1],[-1.9,2.25,-16.8,1.3,true],[-13,2.25,-17.1,1],
    [-20,2.25,-22,1.3],[18.5,.54,8.2,1],[15.4,.54,7.7,.81]]
  trees.forEach(p=>tree(...p))
  for(const x of [-14,-9,-6.98,2.8])lantern(x,.62,x<-8?9.45:-.35)

  const lx=9.6,lz=-11
  block(lx,lz,3.25,3.25,8.7,'tower')
  for(let j=0;j<5;j++){
    const r=1.99*.86**j
    part('taper',j%2?red:cream,lx,1.45+j*1.6,lz,r,1.605,r)
    pole(j%2?0xc6372a:0xf1d29e,lx,.7+j*1.6,lz,r+.034,.12)
    if(j>0){
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2-.15
        const u=lx+Math.sin(a)*r*.939,v=lz+Math.cos(a)*r*.939
        part('loop',brass,u,1.45+j*1.6,v,.226,.226,.31,-.163,a)
        part('orb',navy,u,1.45+j*1.6,v,.219,.219,.062,-.163,a)
      }
    }
  }
  cube(cream,lx,1.62,lz+1.85,1.193,2.15,.31)
  cube(navy,lx,1.62,lz+1.95,.95,1.94,.24)
  orb(brass,lx+.34,1.62,lz+2.11,.069)
  pole(navy,lx,8.72,lz,1.56,.25)
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    pole(navy,lx+1.42*Math.sin(a),9.08,lz+1.42*Math.cos(a),.043,.72)
    if(j%2===0)pole(navy,lx+.85*Math.sin(a),9.63,lz+.85*Math.cos(a),.073,1.8)
  }
  part('loop',navy,lx,9.43,lz,1.44,1.44,.34,Math.PI/2)
  pole(0xffcf4e,lx,9.66,lz,.81,1.7)
  pole(navy,lx,10.4,lz,1.25,.19)
  part('cone',red,lx,11,lz,1.34,1.22,1.34)
  pole(navy,lx,11.87,lz,.047,.89)
  part('flag',red,lx+.55,12.1,lz,.41,1.13,.06,0,0,-1.57)
  lamps.push([lx,9.7,lz])
  for(let j=0;j<22;j++){
    const x=5.4+j*.4
    part('rock',pick([0xb49779,0xa58074,0x897779]),x,.05,-5.95+rand()*.43,.69,rand()*.84,.78,.32,j)
    if(j%4===0)garden(x,.65,-6.35,.62)
  }
}
