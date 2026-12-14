// Procedural Web Audio soundscape for Chapter 7: Micro Forest on the Balcony.
export function createBalconySound(){
  let ctx=null
  let muted=false
  let chimeTimer=0
  let chimeStep=0

  function ensure(){
    if(muted)return null
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(Audio)ctx=new Audio()
    }
    if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function tone(freq,dur=.25,type='sine',vol=.08,delay=0,endFreq=null){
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

  function noise(dur=.24,vol=.05,bandFreq=1500,delay=0){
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
    filter.Q.value=1.0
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

  function jump(glide=false){
    if(glide){
      tone(420,.26,'sine',.07,0,760)
      noise(.18,.035,2200,0)
    }else tone(310,.18,'sine',.075,0,590)
  }

  function mushroom(){
    tone(190,.3,'sine',.11,0,480)
    tone(310,.22,'triangle',.06,.04,640)
  }

  function windGust(){
    noise(.6,.06,950,0)
    tone(220,.45,'sine',.04,0,340)
  }

  function rainSplash(){
    noise(.26,.065,1100,0)
    tone(240,.18,'sine',.07,0,150)
  }

  function catBoop(){
    tone(680,.14,'sawtooth',.05,0,920)
    tone(220,.22,'sine',.11,.05,110)
    tone(520,.2,'triangle',.06,.09,320)
  }

  function snailBell(){
    tone(523,.18,'triangle',.07,0,659)
    tone(784,.24,'sine',.075,.08,1046)
  }

  function mistSpray(){
    noise(.55,.06,2600,0)
    tone(660,.3,'sine',.06,.05,990)
    tone(880,.35,'triangle',.05,.12,1320)
  }

  function stringShoot(){
    tone(540,.14,'triangle',.075,0,1040)
    tone(820,.1,'sine',.04,.03,1280)
  }

  function sunChime(){
    const chord=[523.25,659.25,783.99,1046.5,1318.5,1567.98]
    chord.forEach((f,i)=>tone(f,.75,'sine',.085,i*.09))
  }

  function chime(step=0){
    const notes=[523.25,587.33,659.25,783.99,880,1046.5]
    const f=notes[step%notes.length]
    tone(f,.46,'sine',.085,0)
    tone(f*1.5,.5,'triangle',.04,.06)
  }

  function fanfare(){
    const melody=[523.25,659.25,783.99,1046.5,1174.66,1318.5,1567.98]
    melody.forEach((f,i)=>{
      tone(f,.45,'sine',.085,i*.11)
      tone(f*.5,.52,'triangle',.04,i*.11)
    })
  }

  const pentatonic=[523.25,587.33,659.25,783.99,880,1046.5,880,783.99,659.25]
  function tickPorchChime(dt,active){
    if(!active||muted){chimeTimer=0;return}
    chimeTimer-=dt
    if(chimeTimer<=0){
      const f=pentatonic[chimeStep%pentatonic.length]
      tone(f,.65,'sine',.055,0)
      tone(f*2,.35,'triangle',.02,.03)
      chimeStep++
      chimeTimer=.45
    }
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    jump,mushroom,windGust,rainSplash,catBoop,snailBell,mistSpray,stringShoot,sunChime,chime,fanfare,tickPorchChime
  }
}
