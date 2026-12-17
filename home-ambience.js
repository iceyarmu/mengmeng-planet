import * as T from 'three'
import {getMuted} from './world-save.js'

// Gentle indoor atmosphere: floating sunlit dust motes + soft Web Audio rain/snow window ambience.
export function createAmbience(scene){
  // 1. Warm floating golden sun-dust motes near Living Room & Study windows
  const count=46
  const basePos=new Float32Array(count*3)
  const positions=new Float32Array(count*3)
  const seeds=new Float32Array(count)
  for(let i=0;i<count;i++){
    const inStudy=i>=26
    const x=inStudy?(11.8+(Math.random()-.5)*6.2):(-.3+(Math.random()-.5)*6.6)
    const y=.9+Math.random()*2.8
    const z=inStudy?(10+(Math.random()-.5)*5.6):(-1.2+(Math.random()-.5)*5.2)
    basePos[i*3]=positions[i*3]=x
    basePos[i*3+1]=positions[i*3+1]=y
    basePos[i*3+2]=positions[i*3+2]=z
    seeds[i]=Math.random()*20
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  const mat=new T.PointsMaterial({
    color:0xfff1bf,
    size:.085,
    transparent:true,
    opacity:.45,
    depthWrite:false
  })
  const dust=new T.Points(geo,mat)
  scene.add(dust)

  // 2. Soft Web Audio pink-noise rain patter & gentle winter snow breeze
  let ac=null,gain=null,filter=null,started=false,unlocked=false

  function ensureAudio(){
    if(started||!unlocked||getMuted())return
    const AC=window.AudioContext||window.webkitAudioContext
    if(!AC)return
    ac=new AC()
    const len=ac.sampleRate*2
    const buf=ac.createBuffer(1,len,ac.sampleRate)
    const data=buf.getChannelData(0)
    let b0=0,b1=0,b2=0
    for(let i=0;i<len;i++){
      const w=Math.random()*2-1
      b0=.99765*b0+w*.099046
      b1=.963*b1+w*.2965164
      b2=.57*b2+w*1.0526913
      data[i]=(b0+b1+b2+w*.1848)*.08
    }
    const src=ac.createBufferSource()
    src.buffer=buf
    src.loop=true
    filter=ac.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=950
    filter.Q.value=.75
    gain=ac.createGain()
    gain.gain.value=.0001
    src.connect(filter).connect(gain).connect(ac.destination)
    src.start()
    started=true
  }

  function unlock(){
    unlocked=true
    ensureAudio()
  }

  function update(time,night,sky='sun'){
    const sunny=sky==='sun'&&night<.55
    const targetOp=sunny?(1-night*1.6)*.52:0
    mat.opacity+=(targetOp-mat.opacity)*.08
    dust.visible=mat.opacity>.02
    if(dust.visible){
      for(let i=0;i<count;i++){
        const s=seeds[i]
        positions[i*3]=basePos[i*3]+Math.sin(time*.42+s)*.35
        positions[i*3+1]=basePos[i*3+1]+Math.sin(time*.6+s*1.7)*.22
        positions[i*3+2]=basePos[i*3+2]+Math.cos(time*.38+s*1.3)*.28
      }
      geo.attributes.position.needsUpdate=true
    }

    if(unlocked&&!started&&!getMuted()&&(sky==='rain'||sky==='snow'))ensureAudio()
    if(started&&ac&&gain&&filter){
      if(ac.state==='suspended'&&!getMuted())ac.resume().catch(()=>{})
      const muted=getMuted()
      const targetVol=muted?.0001:sky==='rain'?.045:sky==='snow'?.022:.0001
      const targetFreq=sky==='rain'?1050:480
      gain.gain.setTargetAtTime(targetVol,ac.currentTime,.35)
      filter.frequency.setTargetAtTime(targetFreq,ac.currentTime,.35)
    }
  }

  return {unlock,update}
}
