// Procedural Web Audio synth for Chapter 6 (Final): 5:00 AM -> 6:00 AM Beijing Home Grand Reunion!
export function createReunionSound(){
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

  function noise(dur=.2,vol=.045,bandFreq=1200,delay=0){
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
    jump(kind='meng'){
      if(kind==='bunny')tone(420,.2,'sine',.08,0,800)
      else if(kind==='bro')tone(210,.19,'sine',.085,0,380)
      else if(kind==='bubu')tone(290,.18,'sine',.075,0,540)
      else tone(340,.17,'sine',.075,0,610)
    },
    doubleJump(){tone(560,.22,'triangle',.08,0,980)},
    glideWhoosh(){noise(.24,.04,1750);tone(440,.22,'sine',.045,0,660)},
    ribbon(){tone(560,.14,'triangle',.07,0,1040);noise(.1,.035,2300,.02)},
    swap(idx){tone([440,360,587,310][idx]??440,.14,'triangle',.065,0,[540,450,720,390][idx]??540)},
    timeFreeze(on){
      if(on){
        // Deep dramatic time-stop bass drop + crystal chime freeze!
        tone(980,.42,'sine',.085,0,220)
        tone(1480,.36,'triangle',.048,.03,330)
        tone(160,.45,'sine',.07,0,65)
      }else{
        tone(260,.32,'sine',.075,0,820)
        tone(420,.28,'triangle',.045,.04,1160)
      }
    },
    shutterOpen(){
      tone(520,.14,'triangle',.07,0,780)
      tone(780,.2,'sine',.06,.06,1046)
    },
    scaleClunk(){
      // Deep satisfying hydraulic brass counterweight lock-in!
      noise(.18,.06,420,0)
      tone(145,.32,'triangle',.095,0,92)
      tone(392,.45,'sine',.075,.09)
      tone(587.33,.52,'sine',.07,.16)
      tone(783.99,.62,'triangle',.06,.24)
    },
    gravityFlip(inverted){
      tone(inverted?300:640,.34,'triangle',.08,0,inverted?680:300)
      noise(.2,.04,1500)
    },
    pedestalLit(n=0){
      const f=[392,493.88,587.33,783.99][n%4]
      tone(f,.45,'sine',.08,0)
      tone(f*1.5,.38,'triangle',.05,.07)
    },
    clockAdvance(){
      tone(523.25,.5,'sine',.08,0)
      tone(659.25,.55,'sine',.08,.14)
      tone(783.99,.65,'triangle',.07,.28)
    },
    lift(){tone(210,.18,'triangle',.08,0,340)},
    drop(){noise(.15,.05,600);tone(240,.18,'sine',.075,0,140)},
    boing(){tone(200,.24,'sawtooth',.045,0,120);tone(160,.22,'sine',.065,.04,300)},
    discover(){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,.38,'sine',.08,i*.085)
        tone(f*1.5,.28,'triangle',.035,i*.085+.02)
      })
    },
    firework(){
      noise(.26,.05,2400,0)
      ;[880,1174.66,1567.98].forEach((f,i)=>tone(f,.32,'sine',.045,i*.045))
    },
    cameraSnap(){
      noise(.08,.075,3200,0)
      tone(1200,.06,'triangle',.05,0,500)
      tone(1046.5,.45,'sine',.06,.12)
      tone(1318.5,.5,'sine',.055,.18)
    },
    montageChime(step=0){
      const roots=[261.63,293.66,329.63,349.23,392.0,523.25]
      const r=roots[step%roots.length]
      ;[1,1.25,1.5,2].forEach((m,i)=>{
        tone(r*m,.9,'sine',.052,i*.09)
        tone(r*m*1.5,.65,'triangle',.022,i*.09+.03)
      })
    },
    sixOClockChime(){
      // Spine-tingling Westminster Quarters + 6:00 AM Golden Sunrise Symphony Bloom!
      const westminster=[[659.25,0],[523.25,.32],[587.33,.64],[392.0,.98],[392.0,1.45],[587.33,1.76],[659.25,2.08],[523.25,2.42]]
      for(const [f,d] of westminster){
        tone(f,.72,'sine',.072,d)
        tone(f*2,.42,'triangle',.024,d+.02)
      }
      // Sweeping sunrise major-9th chord bloom right as the velvet curtains part!
      ;[130.81,196.0,261.63,329.63,392.0,493.88,587.33,783.99,1046.5,1318.5].forEach((f,i)=>{
        tone(f,2.6,'sine',.052,2.85+i*.11)
        tone(f*.5,2.6,'triangle',.022,2.85+i*.11)
      })
    }
  }
}
