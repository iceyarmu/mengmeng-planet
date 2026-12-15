// Procedural Web Audio synth for Chapter 3: World Map Storybook x Beijing Study Desk.
export function createStorybookSound(){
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

  function noise(dur=.2,vol=.05,bandFreq=1200,delay=0){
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
    jump(is2D=false){tone(is2D?380:310,.17,'sine',.075,0,is2D?680:560)},
    bounce(){tone(210,.26,'sine',.1,0,520);tone(340,.2,'triangle',.05,.03,690)},
    ball(on){tone(on?410:250,.15,'triangle',.07,0,on?220:460)},
    ribbon(){tone(560,.14,'triangle',.072,0,1040);noise(.1,.035,2300,.02)},
    erase(){noise(.24,.065,1900);tone(480,.14,'triangle',.05,0,760)},
    pageFlip(){noise(.34,.07,950);tone(280,.28,'sine',.055,.04,480)},
    bookTilt(){tone(175,.32,'triangle',.07,0,240);noise(.18,.04,520)},
    wordSnap(){
      [440,554.37,659.25,880].forEach((f,i)=>tone(f,.36,'triangle',.085,i*.075))
    },
    brush(){tone(620+Math.random()*220,.06,'sine',.025)},
    bridgePop(){
      [392,493.88,587.33,783.99,1046.5].forEach((f,i)=>tone(f,.42,'sine',.08,i*.07))
    },
    switchDim(to2D){
      tone(to2D?660:380,.24,'sine',.08,0,to2D?360:720)
      tone(to2D?490:540,.22,'triangle',.05,.06,to2D?280:880)
    },
    globe(){noise(.25,.045,800);tone(360,.3,'sine',.065,0,540)},
    switchClick(){tone(520,.12,'square',.045,0,780);tone(780,.24,'sine',.07,.08,1040)},
    discover(){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,.38,'sine',.085,i*.085)
        tone(f*1.5,.28,'triangle',.035,i*.085+.02)
      })
    },
    wrong(){tone(190,.22,'sawtooth',.05,0,130)},
    finaleChord(){
      [261.63,329.63,392.0,523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,1.0,'sine',.068,i*.11)
        tone(f*.5,1.15,'triangle',.03,i*.11)
      })
    }
  }
}
