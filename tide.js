import * as T from 'three'
import {group} from './art.js'
import {kit} from './coast.js'
import {islandShore} from './archipelago.js'

const palettes=[
  {
    horizon:0xc7eeee,zenith:0x178edf,shallow:0x2dddc2,deep:0x106abc,foam:0xe6ffff,
    sun:0xffecd1,fill:0xd1eaff,bounce:0xffdec6,brightness:2.52,ambient:1.58,
    direction:[-26,33,19],glint:0xfff4ca
  },
  {
    horizon:0xffc17d,zenith:0x9962a2,shallow:0x56aca7,deep:0x4c5499,foam:0xffe2c7,
    sun:0xffb461,fill:0xffd3e2,bounce:0xe9b99e,brightness:2.68,ambient:1.7,
    direction:[28,12,-29],glint:0xffb04b
  },
  {
    horizon:0x506991,zenith:0x12153c,shallow:0x14758a,deep:0x102254,foam:0x89cee4,
    sun:0x9abfff,fill:0xa3c5ff,bounce:0x977fc1,brightness:1.69,ambient:1.29,
    direction:[23,31,20],glint:0xbfdcff
  }
]

const skyShader=`
  varying vec3 p;
  uniform vec3 horizon,zenith,glint,lightDir;
  uniform float time,night;
  void main(){
    vec3 view=normalize(p-cameraPosition);
    vec3 color=mix(horizon,zenith,smoothstep(-.12,.44,view.y));
    float d=distance(lightDir,view);
    color+=glint*((1.-smoothstep(.051,.055,d))+.26*exp(-9.*d));
    if(night>.5&&view.y>.05){
      vec2 tile=view.xz*122./(view.y+1.);
      vec2 cell=floor(tile);
      float id=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
      float dotSize=length(fract(tile)-.5);
      float star=1.-smoothstep(.015,.18,dotSize);
      color+=star*step(.952,id)*(.68+.25*sin(2.*time+id*400.))*smoothstep(.05,.31,view.y);
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`

const seaShader=`
  uniform sampler2D distanceMap;
  #include <common>
  #include <packing>
  #include <shadowmap_pars_fragment>
  varying vec3 p;
  uniform float time;
  uniform vec3 shallow,deep,horizon,foam,lightDir,glint;
  float hash(vec2 v){
    vec3 p3=fract(v.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 v){
    vec2 a=floor(v), b=fract(v);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
      mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
  }
  float coast(vec2 center,vec2 halfSize){
    vec2 d=abs(p.xz-center)-halfSize;
    return length(max(d,0.));
  }
  float sunlight(){
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow s=directionalLightShadows[0];
      return getShadow(directionalShadowMap[0],s.shadowMapSize,s.shadowIntensity,
        s.shadowBias,s.shadowRadius,vDirectionalShadowCoord[0]);
    #else
      return 1.;
    #endif
  }
  void main(){
    vec2 v=p.xz;
    float pier=coast(vec2(0,8),vec2(2.3,8));
    float shore=min(min(coast(vec2(16,10),vec2(4,3.5)),coast(vec2(-8.5,-12),vec2(13.5,12))),
      min(coast(vec2(9.5,-10.5),vec2(4.5)),coast(vec2(-14,5),vec2(8,5))));
    shore=min(shore,texture2D(distanceMap,v/200.+.5).r*12.);
    float edge=min(pier,shore);
    vec2 drift=vec2(.25,.31)*time;
    float swell=noise(v*.72+drift*.66);
    vec2 wave=v*vec2(1.4,4.6)+swell*2.;
    float crest=noise(wave+drift*1.9);
    float ripple=noise(wave*2.2-drift*2.6);
    float chop=crest+ripple;

    vec3 view=normalize(cameraPosition-p);
    float light=sunlight();
    float depth=smoothstep(.4,9.,edge+2.4*swell);
    vec3 water=mix(shallow,deep,depth);
    water*=.68+.35*swell+.14*chop;
    water*=mix(vec3(.28,.46,.61),vec3(1.),light);
    float fresnel=pow(1.-abs(view.y),4.);
    water=mix(water,horizon,fresnel*(.15+.36*crest));
    water*=.51+.49*smoothstep(0.,.88,edge);

    // Foam arrives in broken ribbons. The wooden jetty leaves a calmer eddy.
    float surge=.22*sin(2.*time+swell*6.);
    float front=abs(shore-.34-.44*swell-surge);
    float lace=(1.-smoothstep(.02,.19,front))*smoothstep(.42,1.31,chop);
    lace+=.47*(1.-smoothstep(.04,.44,edge))*smoothstep(.63,1.53,chop);
    water=mix(water,foam,lace*(.38+.48*light));

    // Break the sun's reflection into short streaks along each wave.
    vec3 normal=normalize(vec3((swell-.5)*.32,1.,(chop-1.)*.45));
    float flash=pow(max(0.,dot(reflect(-view,normal),lightDir)),38.);
    float sparkle=smoothstep(1.52,1.8,chop);
    float sharpness=1.-smoothstep(16.,36.,length(p-cameraPosition));
    water+=light*sharpness*(glint*flash*(.19+1.32*crest)+foam*sparkle*.87);
    water=mix(water,horizon,smoothstep(20.,82.,length(p-cameraPosition)));
    gl_FragColor=vec4(water,1.);
    #include <colorspace_fragment>
  }
`

function skyAndSea(scene,uniforms){
  const vertexShader=`
    #include <shadowmap_pars_vertex>
    varying vec3 p;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      p=world.xyz;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*world;
      #endif
      gl_Position=projectionMatrix*viewMatrix*world;
    }`
  const sky=new T.Mesh(new T.SphereGeometry(110,40,20),new T.ShaderMaterial({
    side:T.BackSide,uniforms,vertexShader,fragmentShader:skyShader
  }))
  const ocean=new T.Mesh(new T.PlaneGeometry(440,440),new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms,distanceMap:{value:islandShore()}},
    lights:true,vertexShader,fragmentShader:seaShader
  }))
  ocean.receiveShadow=true
  ocean.rotation.x=-Math.PI/2
  scene.add(ocean,sky)
  return sky
}

function flock(scene){
  const gulls=Array.from({length:8},(_,i)=>{
    const root=group(scene)
    root.scale.setScalar(.54+(i%3)*.12)
    const bird=kit(root)
    bird.orb(0xfff9e8,0,0,.02,.088,.087,.31)
    bird.orb(0xfff9e8,0,.06,.23,.096)
    bird.orb(0xe89426,0,.035,.344,.053,.032,.082)
    bird.orb(0xd6e2e9,0,-.01,-.28,.121,.033,.16)
    bird.finish()
    const wings=[-1,1].map(s=>{
      const wing=group(root)
      const g=kit(wing)
      g.orb(0xeff4fa,.31*s,0,0,.37,.062,.14)
      g.part('orb',0x3c4e67,.73*s,-.053,-.06,.21,.042,.088,0,s*.39,-s*.32)
      g.finish()
      return wing
    })
    return {root,wings,i}
  })
  return t=>{
    for(const {root,wings,i} of gulls){
      const a=t*(.24+i*.012)+i*2.49
      root.position.set(10*Math.sin(a)+8,5.9+i*.75+.6*Math.sin(t+i),10*Math.cos(a)+3)
      root.rotation.y=a+Math.PI/2
      root.rotation.z=-.23+.19*Math.sin(1.3*a)
      const beat=Math.max(0,Math.sin(1.2*t+i))*.52*Math.sin(t*8+i)
      wings.forEach((wing,j)=>wing.rotation.z=(j*2-1)*(.21+beat))
    }
  }
}

function lampsAtNight(scene,lamps){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const ctx=canvas.getContext('2d')
  const glow=ctx.createRadialGradient(48,48,0,48,48,48)
  glow.addColorStop(0,'#fffadc')
  glow.addColorStop(.2,'#ffbc56bb')
  glow.addColorStop(.48,'#ff801233')
  glow.addColorStop(1,'#ff701000')
  ctx.fillStyle=glow
  ctx.fillRect(0,0,96,96)
  const material=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),blending:T.AdditiveBlending,depthWrite:false})
  const lights=group(scene)
  for(const p of lamps){
    const bulb=new T.PointLight(0xffa245,11,7,1.6)
    bulb.position.set(...p)
    const halo=new T.Sprite(material)
    halo.position.copy(bulb.position)
    const size=p[1]>8?5.7:2
    halo.scale.setScalar(size)
    halo.onBeforeRender=(_renderer,_scene,camera)=>{
      const distance=Math.max(1,camera.position.distanceTo(bulb.position))
      halo.position.copy(bulb.position).lerp(camera.position,size*.175/distance)
      halo.updateMatrixWorld()
    }
    lights.add(bulb,halo)
  }
  return lights
}

export function weather(scene,lamps){
  const sun=new T.DirectionalLight()
  const skyLight=new T.HemisphereLight()
  scene.add(sun,sun.target,skyLight)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:100})
  const shadowSize=innerWidth<900||devicePixelRatio>2?1024:1536
  sun.shadow.mapSize.set(shadowSize,shadowSize)
  sun.shadow.normalBias=.023
  sun.shadow.bias=-.00014
  scene.fog=new T.FogExp2(0xfff9db,.0155)

  const uniforms={time:{value:0},night:{value:0},lightDir:{value:new T.Vector3()}}
  const colors=['horizon','zenith','shallow','deep','foam','glint']
  for(const key of colors)uniforms[key]={value:new T.Color()}
  const sky=skyAndSea(scene,uniforms)
  const clouds=group(scene)
  const cloud=kit(clouds)
  for(let i=0;i<24;i++){
    const a=i*2.4
    const x=Math.cos(a)*53,z=Math.sin(a)*53,y=7+(i%5)*4.2
    for(let j=0;j<8;j++){
      const r=1.23+Math.sin(j*.46)*1.25+.49*Math.sin(i*7+j*2.35)
      cloud.orb(0xfffffc,x+j*1.8,y+r*.61,z,r*1.66,r*.84,r*1.3)
    }
  }
  cloud.finish()
  clouds.children.forEach(mesh=>mesh.castShadow=false)
  const birds=flock(scene)
  const lights=lampsAtNight(scene,lamps)

  function change(mode){
    const palette=palettes[mode]
    for(const key of colors)uniforms[key].value.set(palette[key])
    scene.fog.color.copy(uniforms.horizon.value)
    sun.position.set(...palette.direction)
    uniforms.lightDir.value.copy(sun.position).normalize()
    uniforms.night.value=Number(mode===2)
    sun.color.set(palette.sun)
    skyLight.color.set(palette.fill)
    skyLight.groundColor.set(palette.bounce)
    sun.intensity=palette.brightness
    skyLight.intensity=palette.ambient
    lights.visible=mode>0
  }
  change(0)
  function tick(t,pos){
    sky.position.copy(pos)
    clouds.position.set(pos.x,0,pos.z)
    // Keep nearby shadows detailed even at the edges of the archipelago.
    sun.target.position.set(Math.round(pos.x/3)*3,0,Math.round(pos.z/3)*3)
    sun.position.copy(uniforms.lightDir.value).multiplyScalar(51).add(sun.target.position)
    uniforms.time.value=t
    clouds.rotation.y=t*.004
    birds(t)
  }
  return {change,tick}
}
