// Procedural Web Audio soundscape for Chapter 5: Magic World on the Desk.
export function createDeskSound(){
  let ctx=null
  let muted=false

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

  function noise(dur=.18,vol=.05,bandFreq=2200,delay=0){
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
    filter.Q.value=1.4
    const gain=ac.createGain()
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.linearRampToValueAtTime(vol,now+.015)
    gain.gain.exponentialRampToValueAtTime(.0001,now+dur)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(ac.destination)
    src.start(now)
    src.stop(now+dur+.02)
  }

  function jump(is2d=false){
    if(is2d){
      // Charming crisp chiptune-paper jump in 2D notebook mode!
      tone(330,.14,'square',.045,0,660)
      tone(660,.12,'triangle',.045,.04,880)
    }else{
      tone(310,.18,'sine',.075,0,590)
    }
  }

  function eraseSwipe(){
    noise(.18,.065,1700,0)
    noise(.14,.05,2400,.08)
    tone(440,.14,'triangle',.055,0,290)
  }

  function erasePoof(){
    noise(.24,.07,2100,0)
    tone(520,.18,'sine',.08,0,940)
    tone(780,.24,'triangle',.06,.06,1240)
  }

  function scribble(){
    noise(.09,.04,2800,0)
    tone(640+Math.random()*280,.06,'triangle',.03,0)
  }

  function paperFold(){
    noise(.28,.07,1800,0)
    const chord=[440,554.37,659.25,880]
    chord.forEach((f,i)=>tone(f,.4,'triangle',.075,i*.07))
  }

  function portalSwitch(to2d){
    if(to2d){
      tone(784,.16,'square',.04,0,392)
      tone(523,.22,'triangle',.07,.06,1046)
    }else{
      tone(392,.16,'triangle',.07,0,784)
      tone(1046,.28,'sine',.08,.07,1318)
    }
    noise(.2,.05,2500,0)
  }

  function stapler(){
    tone(180,.14,'square',.06,0,520)
    tone(420,.26,'sine',.1,.04,880)
  }

  function lampClick(){
    tone(920,.05,'square',.05,0,460)
    tone(620,.14,'sine',.06,.04,880)
  }

  function meow(){
    tone(620,.16,'sine',.065,0,840)
    tone(840,.22,'triangle',.055,.14,560)
  }

  function stringShoot(){
    tone(540,.14,'triangle',.075,0,1040)
    tone(820,.1,'sine',.04,.03,1280)
  }

  function bonk(){
    tone(200,.22,'sawtooth',.055,0,105)
    tone(280,.18,'sine',.07,.04,150)
  }

  function chime(step=0){
    const notes=[523.25,659.25,783.99,987.77,1174.66]
    const f=notes[step%notes.length]
    tone(f,.42,'sine',.085,0)
    tone(f*1.5,.48,'triangle',.04,.06)
  }

  function fanfare(){
    const melody=[523.25,659.25,783.99,1046.5,1174.66,1318.5,1567.98]
    melody.forEach((f,i)=>{
      tone(f,.42,'sine',.085,i*.11)
      tone(f*.5,.5,'triangle',.04,i*.11)
    })
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    jump,eraseSwipe,erasePoof,scribble,paperFold,portalSwitch,stapler,lampClick,meow,stringShoot,bonk,chime,fanfare
  }
}
