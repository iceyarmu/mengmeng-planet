// Procedural Micro-Horror Audio, Distorted Carousel Waltz, Wooden Mannequin Joint Clacks & Chinese Voice-Over
// for Prequel Chapter 2: 《布布的悉尼长夜梦魇 02 · 雾夜月亮公园 · 遗忘玩具屋》

export function createLunaSound(){
  let ctx=null,master=null,bgmTimer=null
  let muted=false,voiceEnabled=true,running=false
  let tension=0,chasing=false,zone=0 // zone: 0 pier, 1-3 toyhouse, 4 carousel, 5 finale chase
  let beatAcc=0,stepIdx=0

  function ensure(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return null
      ctx=new AC()
      master=ctx.createGain()
      master.gain.value=muted?0:.85
      master.connect(ctx.destination)

      // Eerie midnight harbour fog wind & distant wooden pier creak bed
      const len=ctx.sampleRate*2
      const buf=ctx.createBuffer(1,len,ctx.sampleRate)
      const d=buf.getChannelData(0)
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1
      const src=ctx.createBufferSource()
      src.buffer=buf;src.loop=true
      const rf=ctx.createBiquadFilter()
      rf.type='bandpass';rf.frequency.value=420;rf.Q.value=1.1
      const g=ctx.createGain();g.gain.value=.026
      src.connect(rf).connect(g).connect(master)
      src.start()
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function tone(freq,dur=.24,type='sine',vol=.07,delay=0,endFreq=null){
    const ac=ensure()
    if(!ac||muted)return
    const now=ac.currentTime+delay
    const osc=ac.createOscillator()
    const g=ac.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),now+dur)
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.014)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(g).connect(master)
    osc.start(now);osc.stop(now+dur+.04)
  }

  function noise(dur=.18,vol=.05,bandFreq=1200,delay=0){
    const ac=ensure()
    if(!ac||muted)return
    const len=Math.floor(ac.sampleRate*dur)
    const buf=ac.createBuffer(1,len,ac.sampleRate)
    const d=buf.getChannelData(0)
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1
    const src=ctx.createBufferSource()
    src.buffer=buf
    const f=ctx.createBiquadFilter()
    f.type='bandpass';f.frequency.value=bandFreq
    const g=ctx.createGain()
    const now=ac.currentTime+delay
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.01)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    src.connect(f).connect(g).connect(master)
    src.start(now);src.stop(now+dur+.03)
  }

  // Eerie Slightly-Detuned Vintage Carousel Music-Box Waltz (3/4 Time — Haunted Luna Park signature!)
  const WALTZ=[
    392.00, 466.16, 523.25,  493.88, 466.16, 392.00,
    349.23, 415.30, 466.16,  440.00, 392.00, 0,
    523.25, 587.33, 622.25,  587.33, 523.25, 466.16,
    440.00, 0,      392.00,  329.63, 0,      0
  ]
  const WBASS=[130.81, 0, 196.00, 116.54, 0, 174.61, 103.83, 0, 155.56, 98.00, 0, 146.83]

  function bgmTick(){
    if(!running)return
    if(ctx&&!muted&&!document.hidden){
      if(chasing){
        // Frantic Midnight Clockwork Chase Ostinato!
        const b=stepIdx%2===0?73.42:87.31
        tone(b,.22,'sawtooth',.068,0,b*.86)
        tone(b*2,.15,'triangle',.044,0)
        if(stepIdx%3===1)noise(.08,.055,1100)
        if(stepIdx%6===0)tone(554.37,.16,'sawtooth',.024,0,523.25)
      }else{
        const n=WALTZ[stepIdx%WALTZ.length]
        // Haunted detuned carousel pitch wobble!
        const wobble=1+Math.sin(stepIdx*.9)*.012+(zone===3?.008:0)
        if(n)tone(n*wobble,.58,zone===3?'triangle':'sine',.023*(1-tension*.3))
        const bass=WBASS[stepIdx%WBASS.length]
        if(bass)tone(bass*wobble,.85,'triangle',.022+.012*tension)
      }
      stepIdx++
    }
    bgmTimer=setTimeout(bgmTick,chasing?190:(zone===3?340:420))
  }

  // ===== Chinese Voice-Over (Web Speech API) =====
  let zhVoice=null
  function pickVoice(){
    if(typeof speechSynthesis==='undefined')return null
    const list=speechSynthesis.getVoices()
    if(!list.length)return null
    return list.find(v=>/zh-CN/i.test(v.lang)&&/Xiaoxiao|Xiaoyi|Yunxi|Huihui|Yaoyao|Natural/i.test(v.name))
      ||list.find(v=>/zh/i.test(v.lang))
      ||null
  }
  if(typeof speechSynthesis!=='undefined'){
    zhVoice=pickVoice()
    speechSynthesis.onvoiceschanged=()=>{zhVoice=pickVoice()}
  }

  function speak(text,who='bubu'){
    if(!voiceEnabled||muted||typeof speechSynthesis==='undefined'||!text)return
    try{
      speechSynthesis.cancel()
      const clean=text.replace(/[「」【】♥★✨🔦🗝️🎪🕯️⚡🚨]/g,'').trim()
      if(!clean)return
      const u=new SpeechSynthesisUtterance(clean)
      u.lang='zh-CN'
      if(!zhVoice)zhVoice=pickVoice()
      if(zhVoice)u.voice=zhVoice
      if(who==='bubu'){u.pitch=1.22;u.rate=1.02;u.volume=.88}
      else if(who==='radio'){u.pitch=.72;u.rate=.92;u.volume=.80}
      else if(who==='meng'){u.pitch=1.32;u.rate=1.06;u.volume=.86}
      else{u.pitch=.95;u.rate=.95;u.volume=.84}
      speechSynthesis.speak(u)
    }catch{}
  }

  function stopVoice(){
    try{if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel()}catch{}
  }

  return {
    unlock:ensure,
    startBgm(){ensure();if(!running){running=true;bgmTick()}},
    setMuted(v){
      muted=!!v
      if(master&&ctx)master.gain.setTargetAtTime(muted?0:.85,ctx.currentTime,.06)
      if(muted)stopVoice()
    },
    get muted(){return muted},
    setVoiceEnabled(v){voiceEnabled=!!v;if(!voiceEnabled)stopVoice()},
    get voiceEnabled(){return voiceEnabled},
    speak,stopVoice,
    setTension(v){tension=Math.max(0,Math.min(1,v))},
    setChasing(v){chasing=!!v},
    setZone(z){zone=z},
    tickHeartbeat(dt){
      const t=chasing?1:tension
      if(t<.15||muted||document.hidden){beatAcc=0;return}
      const interval=chasing?.32:(1.15-t*.78)
      beatAcc+=dt
      if(beatAcc>=interval){
        beatAcc=0
        const vol=.055+.13*t
        tone(70,.12,'sine',vol,0,42)
        tone(56,.14,'sine',vol*.84,.14,34)
      }
    },
    blip(p=380){tone(p,.05,'triangle',.025,0,p*1.05)},
    jump(){tone(280,.15,'sine',.06,0,500)},
    crouch(on){tone(on?220:300,.1,'triangle',.04,0,on?140:380)},
    slideWhoosh(){noise(.24,.065,980);tone(280,.22,'sine',.045,0,115)},
    footstep(sprint=false){
      noise(sprint?.065:.04,sprint?.04:.016,sprint?820:540)
      if(sprint)tone(115,.055,'sine',.03,0,70)
    },
    flashlight(on){
      noise(.045,.045,2800)
      tone(on?820:520,.06,'square',.035,0,on?1000:380)
    },
    // Creepy wooden ball-joint clicking when a Mannequin stalks Bubu in the dark!
    mannequinClack(vol=.06){
      if(vol<=.004)return
      noise(.045,vol*1.1,2100)
      tone(680+Math.random()*240,.045,'square',vol*.55,0,340)
    },
    // Sharp crisp wooden FREEZE SNAP when Bubu's flashlight beam catches a Mannequin!
    mannequinFreeze(){
      noise(.055,.065,2600)
      tone(980,.06,'triangle',.05,0,420)
    },
    // Wind-up music box crank & chime!
    musicBoxWind(){
      [523.25,622.25,783.99,987.77].forEach((f,i)=>tone(f,.45,'sine',.055,i*.09))
    },
    // Heavy Iron Cage crashing down to trap a Mannequin!
    cageSlam(){
      noise(.38,.12,420)
      tone(92,.48,'sawtooth',.09,0,42)
      tone(340,.25,'square',.045,.06,180)
    },
    // Lever / Heavy Iron Gate open!
    leverPull(){
      noise(.22,.07,850)
      tone(180,.24,'sawtooth',.05,0,320)
      tone(440,.35,'triangle',.055,.16,587)
    },
    keyPickup(){
      [587.33,739.99,880,1174.66].forEach((f,i)=>tone(f,.42,'sine',.065,i*.07))
    },
    bellToll(){
      // Ominous Midnight Carnival Bell announcing Finale Chase!
      tone(146.83,2.2,'sine',.13,0,144)
      tone(293.66,1.6,'triangle',.075,0,290)
      tone(440.00,1.1,'sine',.045,0,432)
      noise(.3,.07,650)
    },
    grabImpact(){
      // Dramatic wooden snap + bass slam + tumbling flashlight!
      tone(58,.62,'sawtooth',.15,0,28)
      noise(.42,.13,520)
      tone(1080,.09,'triangle',.07,.34,820)
      tone(920,.08,'triangle',.055,.48,680)
      noise(.2,.05,2100,.34)
    },
    checkpointChime(){
      [392,493.88,587.33].forEach((f,i)=>tone(f,.55,'sine',.055,i*.1))
    },
    radioCrackle(){
      noise(.55,.06,1650)
      tone(986,.18,'sine',.025,.12,986)
      noise(.4,.05,2200,.45)
    },
    escapeChord(){
      [261.63,329.63,392.00,523.25,659.25].forEach((f,i)=>tone(f,1.3,'sine',.06,i*.12))
    }
  }
}
