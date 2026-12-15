// Procedural Micro-Horror Audio, FM 98.6 Radio Resonance Pulses, Storm Wipers, Thunder & Chinese Voice-Over
// for Prequel Chapter 3 (Finale): 《布布的悉尼长夜梦魇 03 · 午夜车厢深渊 · 破晓的 98.6》

export function createAbyssSound(){
  let ctx=null,master=null,bgmTimer=null
  let muted=false,voiceEnabled=true,running=false,bgmPaused=false
  let tension=0,chasing=false,dawnMode=false,zone=1
  let beatAcc=0,stepIdx=0

  function ensure(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return null
      ctx=new AC()
      master=ctx.createGain()
      master.gain.value=muted?0:.85
      master.connect(ctx.destination)

      // Stormy midnight rain drumming on giant car roof + subtle radio static bed
      const len=ctx.sampleRate*2
      const buf=ctx.createBuffer(1,len,ctx.sampleRate)
      const d=buf.getChannelData(0)
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1
      const src=ctx.createBufferSource()
      src.buffer=buf;src.loop=true
      const rf=ctx.createBiquadFilter()
      rf.type='bandpass';rf.frequency.value=560;rf.Q.value=.85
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
    const osc=ctx.createOscillator()
    const g=ctx.createGain()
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
    const buf=ctx.createBuffer(1,len,ctx.sampleRate)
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

  // Haunting Radio-Signal Minor Arpeggio -> transforms into Warm Hopeful Major Dawn Melody when shattered!
  const DARK_ARP=[220.00, 261.63, 329.63, 311.13,  220.00, 0, 293.66, 261.63,  196.00, 246.94, 293.66, 261.63,  174.61, 0, 220.00, 0]
  const DAWN_ARP=[261.63, 329.63, 392.00, 523.25,  587.33, 523.25, 392.00, 329.63,  349.23, 440.00, 523.25, 659.25,  587.33, 523.25, 392.00, 523.25]
  const BASS=[110.0, 98.0, 87.31, 82.41]

  function bgmTick(){
    if(!running)return
    if(ctx&&!muted&&!bgmPaused&&!document.hidden){
      if(dawnMode){
        const n=DAWN_ARP[stepIdx%DAWN_ARP.length]
        tone(n,.75,'sine',.032)
        if(stepIdx%4===0)tone(n*.5,1.2,'triangle',.024)
      }else if(chasing){
        // Epic Finale Shadow-of-Loneliness Chase Ostinato!
        const b=stepIdx%2===0?65.41:73.42
        tone(b,.22,'sawtooth',.075,0,b*.85)
        tone(b*2,.16,'triangle',.048,0)
        if(stepIdx%4===0)tone(523.25,.18,'sawtooth',.028,0,493.88)
        if(stepIdx%2===1)noise(.08,.055,1050)
      }else{
        const n=DARK_ARP[stepIdx%DARK_ARP.length]
        if(n)tone(n,.55,'sine',.024*(1-tension*.25))
        if(stepIdx%4===0){
          const b=BASS[Math.floor(stepIdx/4)%BASS.length]
          tone(b,1.15,'triangle',.026+.014*tension)
        }
        // Faint rhythmic clockwork dashboard tick in Room 3
        if(zone===3&&stepIdx%2===0)noise(.03,.022,2600)
      }
      stepIdx++
    }
    bgmTimer=setTimeout(bgmTick,chasing?185:(dawnMode?320:390))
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
      const clean=text.replace(/[「」【】♥★✨📻🔦⚡🚨🔔]/g,'').trim()
      if(!clean)return
      const u=new SpeechSynthesisUtterance(clean)
      u.lang='zh-CN'
      if(!zhVoice)zhVoice=pickVoice()
      if(zhVoice)u.voice=zhVoice
      if(who==='bubu'){u.pitch=1.22;u.rate=1.02;u.volume=.88}
      else if(who==='meng'){u.pitch=1.34;u.rate=1.06;u.volume=.90}
      else if(who==='radio'){u.pitch=.76;u.rate=.94;u.volume=.82}
      else{u.pitch=.65;u.rate=.88;u.volume=.84}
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
    setDawn(v){dawnMode=!!v},
    setBgmPaused(v){
      bgmPaused=!!v
      if(master&&ctx)master.gain.setTargetAtTime((muted||bgmPaused)?0:.85,ctx.currentTime,.08)
    },
    setZone(z){zone=z},
    tickHeartbeat(dt){
      if(dawnMode){beatAcc=0;return}
      const t=chasing?1:tension
      if(t<.15||muted||document.hidden){beatAcc=0;return}
      const interval=chasing?.30:(1.12-t*.75)
      beatAcc+=dt
      if(beatAcc>=interval){
        beatAcc=0
        const vol=.055+.13*t
        tone(68,.12,'sine',vol,0,40)
        tone(54,.14,'sine',vol*.84,.14,34)
      }
    },
    blip(p=380){tone(p,.05,'triangle',.025,0,p*1.05)},
    jump(){tone(285,.15,'sine',.06,0,510)},
    crouch(on){tone(on?220:300,.1,'triangle',.04,0,on?140:380)},
    slideWhoosh(){noise(.24,.065,980);tone(280,.22,'sine',.045,0,115)},
    footstep(sprint=false){
      noise(sprint?.065:.04,sprint?.04:.016,sprint?820:540)
      if(sprint)tone(115,.055,'sine',.03,0,70)
    },
    // Signature FM 98.6 Radio Resonance Pulse!
    radioPulse(){
      noise(.14,.055,2100)
      tone(523.25,.36,'sine',.075,0,783.99)
      tone(659.25,.42,'triangle',.05,.06,987.77)
      tone(986,.32,'sine',.035,.10,1174.66)
    },
    // Shattering static shadow vines or staggering Wraith!
    staticShatter(){
      noise(.28,.09,1850)
      tone(840,.22,'sawtooth',.06,0,210)
      tone(587.33,.32,'sine',.06,.08,880)
    },
    // Giant Windshield Wiper rubber-on-glass sweep + thump!
    wiperSweep(vol=.065){
      if(vol<=.004)return
      noise(.28,vol*1.1,720)
      tone(145,.26,'triangle',vol*.8,0,82)
    },
    thunder(){
      noise(.95,.095,210)
      tone(76,.85,'sawtooth',.055,0,34)
    },
    leverPull(){
      noise(.2,.065,900)
      tone(220,.22,'sawtooth',.048,0,440)
      tone(523.25,.35,'sine',.06,.12,659.25)
    },
    coilLock(){
      [440,554.37,659.25,880].forEach((f,i)=>tone(f,.42,'sine',.06,i*.07))
    },
    titanRoar(){
      noise(.75,.12,480)
      tone(110,.82,'sawtooth',.11,0,46)
      tone(233.08,.65,'sawtooth',.055,.04,116.54)
    },
    grabImpact(){
      tone(54,.65,'sawtooth',.15,0,26)
      noise(.45,.13,440)
      tone(980,.08,'triangle',.065,.34,640)
    },
    checkpointChime(){
      [392,493.88,587.33].forEach((f,i)=>tone(f,.55,'sine',.055,i*.1))
    },
    // Emotional Climax: Massive 98.6 Golden Dawn Shockwave + Crystalline Shatter + Triumphant Fanfare!
    dawnBreak(){
      // 1) Huge cinematic sub-bass impact drop + FM 98.6 resonance sweep!
      tone(98,.95,'sawtooth',.14,0,26)
      tone(196,.75,'triangle',.09,0,48)
      noise(.65,.11,1400,0)
      tone(261.63,.55,'sine',.09,.08,1046.5)
      // 2) Crystalline glass-shatter bursts as the Loneliness Titan explodes into shards!
      noise(.38,.12,2600,.18)
      noise(.42,.09,3400,.26)
      tone(1760,.18,'triangle',.06,.19,880)
      tone(2093,.22,'sine',.055,.24,1318.5)
      tone(2637,.25,'sine',.045,.30,1567.98);
      // 3) Grand soaring sunlit major-9th harmonic chord & music-box fanfare!
      [261.63,329.63,392.00,493.88,523.25,587.33,659.25,783.99,1046.5].forEach((f,i)=>{
        tone(f,1.9,'sine',.075,.36+i*.11)
        tone(f*.5,2.2,'triangle',.032,.36+i*.11)
      })
    },
    titanShatterBoom(){
      tone(72,.85,'sawtooth',.16,0,24)
      noise(.55,.14,980,0)
      noise(.35,.10,2900,.08)
      tone(1318.5,.45,'sine',.07,.06,523.25)
    }
  }
}
