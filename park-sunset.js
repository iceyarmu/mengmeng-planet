import * as T from 'three'

function drawSunset(image,aspect){
  const width=960*aspect
  const scale=Math.min(1,Math.sqrt(aspect))
  const c=image.getContext('2d')
  c.setTransform(image.width/width,0,0,1,0,0)
  const sky=c.createLinearGradient(0,0,0,960)
  sky.addColorStop(0,'#a269a6')
  sky.addColorStop(.23,'#fa8286')
  sky.addColorStop(.53,'#ffc07c')
  sky.addColorStop(.85,'#ffe2a5')
  c.fillStyle=sky
  c.fillRect(0,0,width,960)
  const sunX=width*.85
  const halo=c.createRadialGradient(sunX,285,80*scale,sunX,285,380*scale)
  halo.addColorStop(0,'#fff9bc')
  halo.addColorStop(.2,'#ffdb7bd9')
  halo.addColorStop(1,'#ffa06d00')
  c.fillStyle=halo
  c.fillRect(0,0,width,960)
  c.fillStyle='#ffffe0'
  c.beginPath()
  c.arc(sunX,285,79*scale,0,Math.PI*2)
  c.fill()
  c.fillStyle='#fff0c291'
  for(const [x,y,r] of [[.93,338,44],[.07,415,29],[.16,160,35],[.76,100,20]]){
    for(const side of [-1,1,0]){
      c.beginPath()
      c.ellipse(x*width+side*r*1.7*scale,y+Math.abs(side)*r*.36,2.2*r*scale,r*(side===0?1:.64)*scale,0,0,Math.PI*2)
      c.fill()
    }
  }
  c.strokeStyle='#804661'
  c.lineWidth=4
  c.lineCap='round'
  for(const [fraction,y,size] of [[.09,284,16],[.14,306,11],[.153,264,13]]){
    const x=fraction*width,r=size*scale
    c.beginPath()
    c.moveTo(x-r,y)
    c.quadraticCurveTo(x-r/3,y,x,y+.44*r)
    c.quadraticCurveTo(x+r/3,y,x+r,y)
    c.stroke()
  }
}

export function parkSunset(scene,sun){
  const image=document.createElement('canvas')
  image.width=1440
  image.height=960
  const map=new T.CanvasTexture(image)
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false})
  const sky=new T.Mesh(new T.PlaneGeometry(1,1),mat)
  sky.visible=false
  sky.renderOrder=-100
  let aspect
  const rim=new T.DirectionalLight(0xffb256,0)
  rim.position.set(12,7,-8)
  scene.add(sky,rim)
  const dayFog=scene.fog.color.clone()
  const daySun=sun.color.clone()
  const pink=new T.Color(0xf79985)
  const warm=new T.Color(0xffd1a1)

  // Use the same sky for the player's camera and the 3:2 souvenir lens.
  function aim(lens){
    if(aspect!==lens.aspect){
      aspect=lens.aspect
      drawSunset(image,aspect)
      map.needsUpdate=true
    }
    const height=2*340*Math.tan(lens.fov*Math.PI/360)
    sky.scale.set(height*lens.aspect,height,1)
    sky.quaternion.copy(lens.quaternion)
    sky.position.copy(lens.position)
    sky.translateZ(-340)
  }
  function light(amount){
    sky.visible=amount>0
    sky.material.opacity=amount
    rim.intensity=amount*2.75
    scene.fog.color.lerpColors(dayFog,pink,amount)
    sun.color.lerpColors(daySun,warm,amount)
  }
  function snapshot(renderer,seat,prepareView){
    const center=seat.getWorldPosition(new T.Vector3())
    center.y+=.98
    const lens=new T.PerspectiveCamera(36,1.5,.08,420)
    lens.position.copy(center)
    lens.position.z+=5.4
    lens.lookAt(center)
    aim(lens)
    const size=renderer.getSize(new T.Vector2())
    const ratio=renderer.getPixelRatio()
    try{
      renderer.setPixelRatio(1)
      renderer.setSize(900,600,false)
      prepareView(lens)
      renderer.render(scene,lens)
      return renderer.domElement.toDataURL('image/jpeg',.91)
    }finally{
      renderer.setPixelRatio(ratio)
      renderer.setSize(size.x,size.y,false)
    }
  }
  return {aim,light,snapshot}
}
