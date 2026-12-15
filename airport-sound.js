// Procedural Web Audio synth for Chapter 4: Beijing Capital Airport Toy Baggage Tower.
export function createAirportSound(){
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

  function tone(freq,dur=.22,type='sine',vol=.08,delay=0,endFreq=null){
    const ac=ensure()
    if(!ac)return
    const now=ac.currentTime+delay
    const osc=ac.createOscillator()
    const g=ac.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(25,endFreq),now+dur)
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.015)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(g).connect(ac.destination)
    osc.start(now);osc.stop(now+dur+.03)
  }

  function noise(dur=.2,vol=.05,bandFreq=1100,delay=0){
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
    blip(p=420){tone(p,.055,'triangle',.032,0,p*1.08)},
    airportChime(){
      // Classic 4-note Beijing Airport boarding chime!
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.55,'sine',.07,i*.18))
    },
    jump(kind='meng'){
      if(kind==='bunny')tone(410,.2,'sine',.08,0,780)
      else if(kind==='bro')tone(210,.19,'sine',.085,0,380)
      else tone(320,.17,'sine',.075,0,580)
    },
    doubleJump(){tone(540,.22,'triangle',.08,0,980)},
    ball(on){tone(on?410:250,.15,'triangle',.07,0,on?220:460)},
    ribbon(){tone(560,.14,'triangle',.072,0,1040);noise(.1,.035,2300,.02)},
    swap(idx){tone([440,587,330][idx]??440,.14,'triangle',.065,0,[540,720,400][idx]??540)},
    lift(){tone(210,.18,'triangle',.08,0,340)},
    throwBox(){noise(.18,.06,650);tone(280,.2,'sine',.08,0,140)},
    plateClick(){tone(190,.16,'triangle',.09,0,120);tone(540,.22,'sine',.07,.08,760)},
    gateOpen(){
      noise(.4,.05,720)
      tone(240,.35,'triangle',.06,0,460)
      tone(480,.4,'sine',.07,.16,720)
    },
    radarRing(n=0){
      const f=[523.25,587.33,659.25,783.99,1046.5][n%5]
      tone(f,.32,'sine',.085,0,f*1.12)
      tone(f*1.5,.28,'triangle',.04,.04)
    },
    guardKneel(){
      noise(.3,.09,420)
      tone(220,.38,'sawtooth',.06,0,85)
      tone(140,.42,'sine',.09,.1,65)
    },
    keyYank(){
      tone(340,.18,'square',.05,0,680)
      tone(680,.28,'triangle',.08,.12,1020)
    },
    boing(){tone(210,.28,'sawtooth',.045,0,120);tone(160,.24,'sine',.07,.05,310)},
    discover(){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,.38,'sine',.085,i*.085)
        tone(f*1.5,.28,'triangle',.035,i*.085+.02)
      })
    },
    finaleChord(){
      [261.63,329.63,392.0,523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,1.0,'sine',.068,i*.11)
        tone(f*.5,1.15,'triangle',.03,i*.11)
      })
    }
  }
}
