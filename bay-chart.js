import {islands,paths,radiusAt,bridges} from './archipelago.js'
import {plots,houses} from './coast.js'

const chartSpan=226
const density=9
const tau=Math.PI*2
const cream='#fff7d6',ink='#225059'
function dot(c,x,z,r,color,edge,width=.22){
  c.beginPath()
  c.arc(x,z,r,0,tau)
  c.fillStyle=color
  c.fill()
  if(edge){
    c.lineWidth=width
    c.strokeStyle=edge
    c.stroke()
  }
}
function drawWorld(solids,boats){
  const map=document.createElement('canvas')
  map.width=map.height=chartSpan*density
  const c=map.getContext('2d')
  c.translate(map.width/2,map.height/2)
  c.scale(density,density)
  c.lineCap=c.lineJoin='round'
  const water=c.createLinearGradient(-90,-65,72,94)
  water.addColorStop(0,'#399eae')
  water.addColorStop(.5,'#65ccca')
  water.addColorStop(1,'#379cba')
  c.fillStyle=water
  c.fillRect(-113,-113,226,226)
  function line(points,color,width){
    c.beginPath()
    for(const p of points)c.lineTo(...p)
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  }
  function fill(points,color){
    c.beginPath()
    for(const p of points)c.lineTo(...p)
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  for(let z=-110;z<=110;z+=4){
    for(let x=-110;x<=110;x+=7){
      const left=x+Math.sin(x*24+z)*2
      line([[left,z],[left+.62,z+.3],[left+1.24,z],[left+1.86,z+.3],[left+2.48,z]],'#cbfff280',.22)
    }
  }
  for(const [idx,i] of islands.entries()){
    const rim=new Path2D()
    for(let k=0;k<128;k++){
      const a=k*tau/128,r=radiusAt(i,a)
      rim.lineTo(i.x+Math.cos(a)*i.w*r,i.z+Math.sin(a)*i.d*r)
    }
    rim.closePath()
    for(const [w,color] of [[6,'#aef5e05c'],[2.4,'#93eada'],[.8,cream]]){
      c.strokeStyle=color
      c.lineWidth=w
      c.stroke(rim)
    }
    c.fillStyle='#ffdd97'
    c.fill(rim)
    c.save()
    c.translate(i.x,i.z)
    const scale=idx<3?.9:.78
    c.scale(scale,scale)
    c.translate(-i.x,-i.z)
    c.fillStyle=['#b0d363','#c7db82','#7eb678','#c9da72','#aeda71','#aade8b'][idx]
    c.fill(rim)
    c.restore()
    for(let n=0;n<110;n++){
      const a=n*2.4,r=.78*Math.abs(Math.sin(173*n))
      dot(c,i.x+i.w*r*Math.cos(a),i.z+i.d*r*Math.sin(a),.29+n%4*.11,n%3?'#ffffbd80':'#578d4052')
    }
  }
  for(const p of paths)line(p,'#ffe1a5',2.12)
  for(const [x,z,w,d] of plots){
    c.fillStyle='#94e6cd'
    c.fillRect(x-w/2-.86,z-d/2-.86,w+1.72,d+1.72)
  }
  for(const [x,z,w,d,,color] of plots){
    c.fillStyle='#'+color.toString(16)
    c.fillRect(x-w/2,z-d/2,w,d)
  }
  for(const {x,z,ex,ez,dx,dz,length} of bridges){
    line([[x,z],[ex,ez]],'#985f41',3.16)
    line([[x,z],[ex,ez]],'#f8c07b',2.26)
    for(let j=1;j<length;j+=1.5){
      const u=x+dx*j,v=z+dz*j
      line([[u-dz,v+dx],[u+dz,v-dx]],'#ae7350',.28)
    }
  }
  function house(x,z,w,d,roof){
    c.fillStyle='#934639'
    c.fillRect(x-w/2,z-d/2,w,d+.41)
    c.fillStyle=roof
    c.fillRect(x-w/2,z-d/2,w,d)
    c.fillStyle='#ffffff59'
    c.fillRect(x-w/2,z-d/2,w,d/2)
  }
  for(const [x,z,w,d] of houses)house(x,z,w,d,'#db7047')
  for(const b of solids){
    if(b.kind!=='tree')continue
    const {x,z}=b
    if(x < -30){
      fill([[x,z-3.5],[x-1.7,z+1],[x+1.7,z+1]],'#347762')
      fill([[x,z-3.5],[x-1.7,z+1],[x,z]],'#599864')
    }else{
      const blossom=x>30&&z<8
      dot(c,x,z,blossom?2.38:1.37,blossom?'#e67991':'#53934d')
      dot(c,x-.29,z-.47,blossom?2.08:1.13,blossom?'#ffa9b8':'#96c854')
    }
  }
  for(const boat of boats){
    const {x,z}=boat.position
    fill([[x,z-1.55],[x-1.06,z+.21],[x+1,z+.21]],cream)
    line([[x-1,z+.58],[x+1,z+.58]],'#8a5645',.53)
  }
  // Miniature landmarks follow the orientation and positions of their 3D counterparts.
  house(12,-63,6,4,'#cf5c37')
  fill([[-10,-60],[-9,-67],[-5,-67],[-4,-60]],cream)
  fill([[-11,-66],[-7,-70],[-3,-66]],'#ce5639')
  for(let i=0;i<4;i++){
    const a=.65+i*Math.PI/2
    const x=Math.cos(a),z=Math.sin(a)
    line([[-7,-65],[-7+6*x,-65+6*z]],'#885038',.8)
    line([[-7+x*2,-65+z*2],[-7+5.7*x,-65+5.7*z]],cream,1.23)
  }
  dot(c,-7,-65,.99,'#914a37')
  for(const x of [59,65])line([[x,-32],[x,-28]],'#ac3d27',1.3)
  for(const z of [-37,-34]){
    fill([[56,z+2],[62,z-2],[68,z+2]],'#2f5260')
    line([[57,z+2],[67,z+2]],'#d8513a',.84)
  }
  for(const x of [-66,-59]){
    fill([[x-4,-9],[x,-16],[x+4,-9]],'#f59438')
    fill([[x-2,-9],[x,-14],[x+2,-9]],'#a45131')
  }
  for(const x of [32,43,54])house(x,42,7,5,x===43?'#318d98':'#e96155')
  for(const x of [-52,-46,-40]){
    house(x,43,5,7,'#dc9851')
    fill([[x-3,40],[x,35],[x+3,40]],'#ed6643')
  }
  line([[-6,67],[-4,62],[2,60],[6,64],[7,67]],'#fa7960',2.7)
  dot(c,9.6,-11,1.8,'#eb5847',cream)
  dot(c,1.14,-8.69,.99,'#be4733')
  dot(c,-4.9,-1.55,1,'#efb34e','#84472e')
  return map
}

export function bayChart(solids,boats,shells,hunt){
  const map=drawWorld(solids,boats)
  return function draw(canvas,big,pos,angle,gold,pals,met,target){
    const c=canvas.getContext('2d'),size=canvas.width
    c.save()
    c.translate(size/2,size/2)
    const scale=size/(big?193:43)
    c.scale(scale,scale)
    if(!big)c.translate(-pos.x,-pos.z)
    c.drawImage(map,-chartSpan/2,-chartSpan/2,chartSpan,chartSpan)
    shells.forEach(([x,z],i)=>{
      if(!gold.has(i))dot(c,x,z,big?1.37:.77,'#ffb311',cream,big?.54:.29)
    })
    hunt?.chart((...args)=>dot(c,...args))
    for(const f of pals){
      if(f.companion||!met.has(f.id))continue
      dot(c,f.x,f.z,big?2:1.1,'#167660','white',big?.64:.36)
      if(target===f)dot(c,f.x,f.z,big?3.6:2,'transparent','#fa6968',.68)
    }
    if(big){
      c.textAlign='center'
      c.textBaseline='middle'
      c.font='bold 5.25px Microsoft YaHei, sans-serif'
      for(const [x,z,name] of [[-4,-43,islands[0].name],[59,-15,islands[1].name],[-61,-22,islands[2].name],
          [-46,51,islands[3].name],[42,54,islands[4].name],[0,74,islands[5].name],[-12,-30,'海风小镇'],[18,1,'灯塔岬']]){
        const w=c.measureText(name).width+4.6
        c.beginPath()
        c.roundRect(x-w/2,z-4.4,w,8.8,3)
        c.fillStyle=ink
        c.fill()
        c.fillStyle=cream
        c.fillText(name,x,z+.27)
      }
      c.fillText('N',82,-85)
      fillNeedle(c,82,-77,1.2,'#eb5143')
    }
    c.translate(pos.x,pos.z)
    c.rotate(-angle)
    fillNeedle(c,0,0,big?1.82:1.15,'#2253c4')
    c.restore()
  }
}

function fillNeedle(c,x,z,s,color){
  c.beginPath()
  c.moveTo(x,z-2.4*s)
  c.lineTo(x+1.65*s,z+1.72*s)
  c.lineTo(x,z+1.12*s)
  c.lineTo(x-1.65*s,z+1.72*s)
  c.closePath()
  c.fillStyle=color
  c.fill()
  c.strokeStyle='white'
  c.lineWidth=.39*s
  c.stroke()
}
