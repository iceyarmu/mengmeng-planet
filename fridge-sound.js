// Procedural Web Audio soundscape for Chapter 3: Secret Continent Inside the Fridge.
export function createFridgeSound(){
  let ctx=null
  let muted=false
  let jingleTimer=0
  let jingleStep=0

  function ensure(){
    if(muted)return null
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(Audio)ctx=new Audio()
    }
    if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function tone(freq,dur=.24,type='sine',vol=.08,delay=0,endFreq=null){
    const ac=ensure()
    if(!ac)return
    const now=ac.currentTime+delay
    const osc=ac.createOscillator()
    const gain=ac.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),now+dur)
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.linearRampToValueAtTime(vol,now+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now)
    osc.stop(now+dur+.02)
  }

  function noise(dur=.18,vol=.05,bandFreq=1600,delay=0){
    const ac=ensure()
    if(!ac)return
    const now=ac.currentTime+delay
    const len=Math.max(1,Math.floor(ac.sampleRate*dur))
    const buf=ac.createBuffer(1,len,ac.sampleRate)
    const data=buf.getChannelData(0)
    for(let i=0;i<len;i++)data[i]=Math.random()*2-1
    const src=ac.createBufferSource()
    src.buffer=buf
    const filter=ac.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=bandFreq
    filter.Q.value=1.2
    const gain=ac.createGain()
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.linearRampToValueAtTime(vol,now+.02)
    gain.gain.exponentialRampToValueAtTime(.0001,now+dur)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(ac.destination)
    src.start(now)
    src.stop(now+dur+.02)
  }

  function jump(ski=false){
    if(ski){
      tone(380,.22,'triangle',.08,0,760)
      noise(.14,.035,2400,0)
    }else{
      tone(310,.18,'sine',.075,0,580)
    }
  }

  function toastToggle(on){
    if(on){
      tone(330,.12,'triangle',.08,0,540)
      tone(660,.16,'sine',.06,.05,880)
    }else{
      tone(480,.14,'triangle',.07,0,260)
    }
  }

  function skateSlide(){
    noise(.14,.032,3200,0)
    tone(980,.1,'sine',.025,0,1320)
  }

  function splash(){
    noise(.24,.06,900,0)
    tone(220,.18,'sine',.07,0,410)
    tone(340,.14,'triangle',.04,.05,520)
  }

  function jellyBoing(){
    tone(175,.34,'sine',.12,0,460)
    tone(280,.26,'triangle',.06,.05,620)
    tone(360,.18,'sine',.04,.12,240)
  }

  function shiver(){
    noise(.35,.065,2800,0)
    for(let i=0;i<6;i++){
      tone(740+(i%2?120:-70),.06,'triangle',.05,i*.055)
    }
  }

  function toastPop(){
    tone(520,.08,'square',.045,0,780)
    tone(880,.28,'sine',.09,.06,1320)
    tone(1174,.32,'triangle',.06,.12)
  }

  function melt(){
    noise(.32,.045,1400,0)
    tone(420,.32,'sine',.07,0,760)
    tone(630,.36,'triangle',.05,.08,990)
  }

  function shatter(big=false){
    noise(big?.35:.2,big?.09:.06,3600,0)
    const freqs=big?[880,1174,1480,1760,2093]:[987,1318,1661]
    freqs.forEach((f,i)=>tone(f,.26,'triangle',.08,i*.035,f*1.15))
  }

  function valve(warm){
    tone(warm?260:480,.26,'sawtooth',.045,0,warm?560:220)
    tone(warm?520:320,.32,'sine',.08,.07,warm?820:190)
    noise(.28,.05,warm?1200:2600,.04)
  }

  function stringShoot(){
    tone(560,.14,'triangle',.075,0,1040)
    tone(840,.1,'sine',.04,.03,1320)
  }

  function chime(step=0){
    const notes=[587.33,739.99,880,1174.66,1318.5]
    const f=notes[step%notes.length]
    tone(f,.44,'sine',.085,0)
    tone(f*1.5,.5,'triangle',.04,.06)
  }

  function bonk(){
    tone(180,.22,'sawtooth',.06,0,92)
    tone(260,.2,'sine',.08,.04,135)
  }

  function fanfare(){
    const melody=[587.33,739.99,880,1174.66,1108.73,1174.66,1479.98]
    melody.forEach((f,i)=>{
      tone(f,.45,'sine',.085,i*.12)
      tone(f*.5,.52,'triangle',.04,i*.12)
    })
  }

  // Cheerful ice-cream truck chime!
  const creamTune=[659.25,783.99,1046.5,783.99,880,1046.5,1174.66,1046.5,880,783.99,659.25,587.33]
  function tickCreamBell(dt,active){
    if(!active||muted){jingleTimer=0;return}
    jingleTimer-=dt
    if(jingleTimer<=0){
      const f=creamTune[jingleStep%creamTune.length]
      tone(f,.36,'sine',.065,0)
      tone(f*2,.22,'triangle',.022,.02)
      jingleStep++
      jingleTimer=.32
    }
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    jump,toastToggle,skateSlide,splash,jellyBoing,shiver,toastPop,melt,shatter,valve,stringShoot,chime,bonk,fanfare,tickCreamBell
  }
}
