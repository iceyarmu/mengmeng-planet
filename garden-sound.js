// Procedural Web Audio synth for Chapter 5: Beijing 4:30 AM Balcony Miniature Forest.
export function createGardenSound(){
  let ctx=null
  let muted=false

  function ensure(){
    if(muted)return null
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(AC)ctx=new AC()
    }
    if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function tone(freq,dur=.25,type='sine',vol=.075,delay=0,endFreq=null){
    const ac=ensure()
    if(!ac)return
    const now=ac.currentTime+delay
    const osc=ac.createOscillator()
    const g=ac.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(25,endFreq),now+dur)
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.018)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(g).connect(ac.destination)
    osc.start(now);osc.stop(now+dur+.03)
  }

  function noise(dur=.22,vol=.045,bandFreq=1200,delay=0){
    const ac=ensure()
    if(!ac)return
    const len=Math.floor(ac.sampleRate*dur)
    const buf=ac.createBuffer(1,len,ac.sampleRate)
    const d=buf.getChannelData(0)
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1
    const src=ac.createBufferSource()
    src.buffer=buf
    const f=ac.createBiquadFilter()
    f.type='bandpass';f.frequency.value=bandFreq
    const g=ac.createGain()
    const now=ac.currentTime+delay
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.02)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    src.connect(f).connect(g).connect(ac.destination)
    src.start(now);src.stop(now+dur+.03)
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    blip(p=430){tone(p,.05,'triangle',.03,0,p*1.08)},
    windChime(){
      // Warm Beijing courtyard copper wind chimes (pentatonic C-D-E-G-A)
      const notes=[523.25,587.33,659.25,783.99,880,1046.5]
      for(let i=0;i<5;i++){
        const f=notes[(i*2+Math.floor(Math.random()*2))%notes.length]
        tone(f,.75,'sine',.055,i*.095)
        tone(f*2,.42,'triangle',.02,i*.095+.02)
      }
    },
    jump(isBubu=false){
      tone(isBubu?290:340,.18,'sine',.075,0,isBubu?540:620)
    },
    mushroomBoing(){
      tone(190,.28,'sine',.095,0,580)
      tone(340,.22,'triangle',.05,.04,760)
    },
    glideWhoosh(){
      noise(.26,.04,1750)
      tone(440,.24,'sine',.045,0,660)
    },
    ball(on){tone(on?420:260,.15,'triangle',.07,0,on?220:460)},
    ribbon(){tone(560,.14,'triangle',.07,0,1040);noise(.1,.035,2300,.02)},
    swap(idx){tone(idx===0?460:340,.15,'triangle',.065,0,idx===0?580:430)},
    waterSprout(){
      noise(.38,.055,900)
      ;[330,392,493.88,587.33,659.25].forEach((f,i)=>tone(f,.36,'sine',.065,i*.07))
    },
    snailRide(){
      tone(240,.22,'triangle',.065,0,360)
      tone(360,.25,'sine',.055,.09,480)
    },
    bloom(){
      ;[392,493.88,587.33,783.99].forEach((f,i)=>tone(f,.4,'sine',.07,i*.075))
    },
    lanternLight(n=0){
      const base=[523.25,659.25,783.99][n%3]
      tone(base,.55,'sine',.08,0)
      tone(base*1.25,.5,'sine',.065,.09)
      tone(base*1.5,.6,'triangle',.06,.18)
    },
    rainSplash(){
      noise(.18,.06,1500)
      tone(260,.16,'sine',.055,0,140)
    },
    thunderRumble(){
      noise(.65,.065,240)
      tone(95,.55,'sawtooth',.035,0,52)
    },
    discover(){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,.38,'sine',.08,i*.085)
        tone(f*1.5,.28,'triangle',.035,i*.085+.02)
      })
    },
    dawnFinale(){
      [261.63,329.63,392.0,523.25,659.25,783.99,880,1046.5].forEach((f,i)=>{
        tone(f,1.25,'sine',.065,i*.11)
        tone(f*.5,1.4,'triangle',.028,i*.11)
      })
    }
  }
}
