// Procedural Micro-Horror Audio, Dynamic Heartbeat, Ambience & Chinese Voice-Over Engine
// for Prequel Chapter 1: 《布布的悉尼长夜梦魇 · 雨夜地下车库》

export function createNightmareSound(){
  let ctx=null,master=null,bgmTimer=null
  let rainGain=null,humGain=null
  let muted=false,voiceEnabled=true,running=false
  let tension=0,chasing=false // 0 (safe) .. 1 (spotted/danger!)
  let beatAcc=0,stepIdx=0,chasePulse=0

  function ensure(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return null
      ctx=new AC()
      master=ctx.createGain()
      master.gain.value=muted?0:.85
      master.connect(ctx.destination)

      // Distant muffled rain + cavernous underground garage rumble
      const len=ctx.sampleRate*2
      const buf=ctx.createBuffer(1,len,ctx.sampleRate)
      const d=buf.getChannelData(0)
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1
      const src=ctx.createBufferSource()
      src.buffer=buf;src.loop=true
      const rf=ctx.createBiquadFilter()
      rf.type='bandpass';rf.frequency.value=680;rf.Q.value=.7
      rainGain=ctx.createGain()
      rainGain.gain.value=.022
      src.connect(rf).connect(rainGain).connect(master)
      src.start()

      // Faint eerie fluorescent tube 100Hz hum
      const hum=ctx.createOscillator()
      hum.type='sine';hum.frequency.value=108
      humGain=ctx.createGain();humGain.gain.value=.009
      hum.connect(humGain).connect(master)
      hum.start()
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
    g.gain.linearRampToValueAtTime(vol,now+.015)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(g).connect(master)
    osc.start(now);osc.stop(now+dur+.04)
  }

  function noise(dur=.2,vol=.05,bandFreq=1200,delay=0){
    const ac=ensure()
    if(!ac||muted)return
    const len=Math.floor(ac.sampleRate*dur)
    const buf=ac.createBuffer(1,len,ac.sampleRate)
    const d=buf.getChannelData(0)
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1
    const src=ac.createBufferSource()
    src.buffer=buf
    const f=ctx.createBiquadFilter()
    f.type='bandpass';f.frequency.value=bandFreq
    const g=ctx.createGain()
    const now=ac.currentTime+delay
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.012)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    src.connect(f).connect(g).connect(master)
    src.start(now);src.stop(now+dur+.03)
  }

  // Haunted Music-Box Minor Lullaby (Little Nightmares signature!)
  const LULLABY=[329.63,0,392.00,0,440.00,0,392.00,329.63, 293.66,0,329.63,0,246.94,0,0,0, 329.63,0,493.88,0,466.16,0,440.00,392.00, 329.63,0,293.66,0,220.00,0,0,0]
  const BASS=[110.0,110.0,98.0,98.0,87.31,87.31,82.41,82.41]

  function bgmTick(){
    if(!running)return
    if(ctx&&!muted&&!document.hidden){
      if(chasing){
        // Frantic Little Nightmares chase ostinato: pounding low cello + dissonant metallic pulse!
        const cBass=stepIdx%2===0?73.42:82.41
        tone(cBass,.24,'sawtooth',.062,0,cBass*.88)
        tone(cBass*2,.16,'triangle',.04,0)
        if(stepIdx%4===2)noise(.09,.05,950)
        if(stepIdx%4===0)tone(466.16,.14,'sawtooth',.022,0,440)
      }else{
        const n=LULLABY[stepIdx%LULLABY.length]
        // Slight eerie detune when tension rises!
        const detune=1+(tension>.35?Math.sin(stepIdx*1.7)*.008:0)
        if(n)tone(n*detune,.65,'sine',.024*(1-tension*.35))
        if(stepIdx%4===0){
          const b=BASS[Math.floor(stepIdx/4)%BASS.length]
          tone(b,1.2,'triangle',.022+.014*tension)
        }
      }
      stepIdx++
    }
    bgmTimer=setTimeout(bgmTick,chasing?205:410)
  }

  // ===== Expressive Chinese Voice-Over (Web Speech API, graceful & interruptible!) =====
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
      const clean=text.replace(/[「」【】♥★✨🔦🥫🕯️⚡]/g,'').trim()
      if(!clean)return
      const u=new SpeechSynthesisUtterance(clean)
      u.lang='zh-CN'
      if(!zhVoice)zhVoice=pickVoice()
      if(zhVoice)u.voice=zhVoice
      if(who==='bubu'){u.pitch=1.22;u.rate=1.02;u.volume=.88}
      else if(who==='meng'){u.pitch=1.32;u.rate=1.06;u.volume=.86}
      else if(who==='bro'){u.pitch=.84;u.rate=.96;u.volume=.88}
      else if(who==='radio'){u.pitch=.72;u.rate=.92;u.volume=.78}
      else{u.pitch=1.0;u.rate=.95;u.volume=.82}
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
    speak,
    stopVoice,
    setTension(v){tension=Math.max(0,Math.min(1,v))},
    setChasing(v){chasing=!!v},
    // Call each frame with dt to drive dynamic Lub-Dub heartbeat when Stalker is near!
    tickHeartbeat(dt){
      const t=chasing?1:tension
      if(t<.14||muted||document.hidden){beatAcc=0;return}
      const interval=chasing?.32:(1.15-t*.76) // 1.15s slow pulse -> 0.32s frantic panic!
      beatAcc+=dt
      if(beatAcc>=interval){
        beatAcc=0
        const vol=.055+.13*t
        tone(70,.12,'sine',vol,0,42)
        tone(56,.14,'sine',vol*.84,.14,34)
      }
    },
    blip(p=380){tone(p,.05,'triangle',.025,0,p*1.05)},
    jump(){tone(270,.16,'sine',.065,0,490)},
    crouch(on){tone(on?220:300,.1,'triangle',.045,0,on?140:380)},
    slideWhoosh(){
      noise(.24,.065,980)
      tone(280,.22,'sine',.045,0,115)
    },
    footstep(sprint=false){
      noise(sprint?.07:.045,sprint?.042:.018,sprint?900:650)
      if(sprint)tone(120,.06,'sine',.032,0,72)
    },
    stalkerStep(vol=.08){
      if(vol<=.005)return
      noise(.11,vol*.85,260)
      tone(66,.16,'sine',vol,0,34)
    },
    chaseStinger(){
      // Sudden Little Nightmares horror lock-on shriek + bass slam!
      tone(64,.55,'sawtooth',.12,0,38)
      tone(587.33,.42,'sawtooth',.065,0,554.37)
      tone(622.25,.48,'sawtooth',.055,.02,587.33)
      noise(.36,.09,1450)
    },
    grabImpact(){
      // Dramatic capture slam + metal flashlight tumbling on wet garage floor!
      tone(58,.65,'sawtooth',.15,0,28)
      noise(.48,.13,420)
      // Torch hitting wet concrete and bouncing!
      tone(1120,.09,'triangle',.07,.38,880)
      tone(940,.08,'triangle',.055,.52,720)
      tone(820,.07,'triangle',.04,.64,610)
      noise(.22,.05,2200,.38)
    },
    shutterGrind(){
      noise(.45,.07,480)
      tone(95,.38,'sawtooth',.048,0,68)
      tone(190,.16,'square',.028,.12,155)
    },
    flashlight(on){
      noise(.05,.045,2800)
      tone(on?780:520,.07,'square',.035,0,on?960:380)
    },
    canClatter(){
      noise(.14,.07,2600)
      tone(980,.12,'triangle',.065,0,740)
      tone(1240,.1,'triangle',.05,.09,880)
      tone(820,.14,'triangle',.045,.19,610)
    },
    carAlarm(){
      for(let i=0;i<3;i++){
        tone(760,.16,'sawtooth',.048,i*.32,760)
        tone(580,.16,'sawtooth',.042,i*.32+.16,580)
      }
    },
    dustVanish(){
      noise(.24,.055,1900)
      tone(520,.26,'sine',.055,0,220)
    },
    stalkerAlert(){
      tone(150,.38,'sawtooth',.06,0,92)
      noise(.28,.05,520,.05)
    },
    safeLamp(){
      [392,493.88,587.33,783.99].forEach((f,i)=>tone(f,.55,'sine',.06,i*.09))
    },
    fusePlug(){
      noise(.2,.06,1800)
      tone(220,.28,'sawtooth',.05,0,440)
      tone(523.25,.42,'sine',.075,.14,659.25)
    },
    shutterOpen(){
      noise(.95,.075,380)
      tone(110,.85,'sawtooth',.04,0,75)
      tone(293.66,.5,'triangle',.06,.45,440)
    },
    thunder(){
      noise(.9,.08,210)
      tone(82,.75,'sawtooth',.045,0,38)
    },
    caughtGasp(){
      noise(.3,.07,650)
      tone(240,.42,'sawtooth',.065,0,72)
    },
    memoryEcho(){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.5,'sine',.065,i*.1))
    },
    escapeChord(){
      [293.66,369.99,440,587.33,739.99,880].forEach((f,i)=>tone(f,1.2,'sine',.06,i*.12))
    }
  }
}
