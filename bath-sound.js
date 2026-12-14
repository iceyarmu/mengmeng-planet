// Procedural Web Audio soundscape for Chapter 4: Great Bathroom Voyage.
export function createBathSound(){
  let ctx=null
  let muted=false
  let xyloTimer=0
  let xyloStep=0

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
    gain.gain.linearRampToValueAtTime(vol,now+.014)
    gain.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now)
    osc.stop(now+dur+.02)
  }

  function noise(dur=.22,vol=.055,bandFreq=1200,delay=0){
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
    filter.Q.value=.9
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

  function jump(wet=false){
    if(wet){
      tone(200,.2,'sine',.09,0,340)
      noise(.14,.04,900,0)
    }else{
      tone(330,.18,'sine',.075,0,640)
    }
  }

  function splash(big=false){
    noise(big?.38:.24,big?.085:.055,big?850:1250,0)
    tone(big?190:260,.22,'sine',.08,0,big?480:560)
    tone(big?340:440,.18,'triangle',.045,.05,big?680:780)
  }

  function shakeOff(){
    for(let i=0;i<5;i++){
      noise(.08,.045,1800+i*250,i*.07)
      tone(320+i*45,.07,'triangle',.04,i*.07,540+i*45)
    }
  }

  function dryer(){
    noise(.65,.075,1600,0)
    tone(240,.55,'sawtooth',.025,0,320)
    tone(520,.38,'sine',.05,.15,860)
  }

  function quack(){
    tone(480,.09,'sawtooth',.065,0,330)
    tone(440,.11,'sawtooth',.06,.11,290)
  }

  function bubbleIn(){
    tone(320,.18,'sine',.085,0,760)
    tone(620,.22,'triangle',.05,.05,1120)
  }

  function bubblePop(){
    tone(280,.09,'sine',.11,0,840)
    tone(720,.12,'triangle',.05,.03,1080)
  }

  function faucet(up=true){
    noise(.42,.065,up?1100:700,0)
    tone(up?260:460,.32,'sine',.08,0,up?560:210)
    tone(up?420:320,.28,'triangle',.05,.08,up?780:180)
  }

  function heavyClick(){
    tone(140,.22,'triangle',.12,0,90)
    tone(520,.26,'sine',.08,.08,780)
  }

  function soapSlip(){
    tone(420,.22,'sine',.08,0,980)
    tone(720,.18,'triangle',.045,.06,1240)
  }

  function stringShoot(){
    tone(540,.14,'triangle',.075,0,1020)
    tone(820,.1,'sine',.04,.03,1280)
  }

  function chime(step=0){
    const notes=[523.25,659.25,783.99,987.77,1174.66]
    const f=notes[step%notes.length]
    tone(f,.44,'sine',.085,0)
    tone(f*1.5,.48,'triangle',.04,.06)
  }

  function plugDrain(){
    tone(130,.32,'sine',.14,0,65)
    noise(.3,.08,650,.02)
    tone(523,.35,'sine',.09,.15,1046)
    tone(784,.45,'triangle',.07,.25,1318)
  }

  function fanfare(){
    const melody=[523.25,659.25,783.99,1046.5,987.77,1174.66,1318.5]
    melody.forEach((f,i)=>{
      tone(f,.42,'sine',.085,i*.12)
      tone(f*.5,.5,'triangle',.04,i*.12)
    })
  }

  const xylo=[523.25,587.33,659.25,783.99,880,783.99,659.25,1046.5,880,783.99,659.25,587.33]
  function tickXylo(dt,active){
    if(!active||muted){xyloTimer=0;return}
    xyloTimer-=dt
    if(xyloTimer<=0){
      const f=xylo[xyloStep%xylo.length]
      tone(f,.34,'sine',.07,0)
      tone(f*2,.18,'triangle',.025,.01)
      xyloStep++
      xyloTimer=.28
    }
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    jump,splash,shakeOff,dryer,quack,bubbleIn,bubblePop,faucet,heavyClick,soapSlip,stringShoot,chime,plugDrain,fanfare,tickXylo
  }
}
